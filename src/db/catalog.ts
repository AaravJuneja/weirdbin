import { drizzle } from "drizzle-orm/d1";
import { and, asc, count, eq, gte, lte, sql } from "drizzle-orm";
import type { Result } from "../types";
import { items } from "./schema";

export const PAGE_SIZE = 20;
export const MAX_QUERY_LENGTH = 160;
export const PREVIEW_IMAGE_ORIGINS = [
  "https://i.ytimg.com",
  "https://cdnb.artstation.com",
  "https://www.acritica.com",
  "https://i.kym-cdn.com",
  "https://theuselessweb.com",
  "https://flashmuseum.net",
  "https://visdeurbel.nl",
  "https://eieio.games",
  "https://globalvoices.org",
  "https://pyxis.nymag.com",
  "https://archive.org",
  "https://16colo.rs",
  "https://images-wixmp-ed30a86b8c4ca887773594c2.wixmp.com",
  "https://news.kbs.co.kr",
  "https://www.airsicknessbags.com",
  "https://www.conservethesound.de",
  "https://www.lileks.com",
  "https://wiki.ytmnd.com",
  "https://media.giphy.com",
  "https://cdn.meme.am",
  "https://infinity.unstable.life",
];

interface Visibility {
  hideLabeled: boolean;
  hideFlashing: boolean;
}

const resultColumns = {
  id: items.id,
  url: items.url,
  domain: items.domain,
  title: items.title,
  curatorNote: items.curatorNote,
  previewImageUrl: items.previewImageUrl,
  body: items.body,
  foundBy: items.foundBy,
  year: items.year,
  sourceKind: items.sourceKind,
  labels: items.labels,
  evidence: items.evidence,
  reviewedAt: items.reviewedAt,
  archiveUrl: items.archiveUrl,
  linkStatus: items.linkStatus,
};

type ItemRow = Pick<typeof items.$inferSelect, keyof typeof resultColumns>;

function visible({ hideLabeled, hideFlashing }: Visibility) {
  return sql`${items.status} = 'published'
    AND (${Number(hideLabeled)} = 0 OR json_array_length(${items.labels}) = 0)
    AND (${Number(hideFlashing)} = 0 OR NOT EXISTS (
      SELECT 1 FROM json_each(${items.labels}) WHERE value = 'flashing'
    ))`;
}

function publicUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if ((url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password) {
      return url.href;
    }
  } catch {
    return null;
  }
  return null;
}

function toResult(row: ItemRow): Result {
  const preview = row.previewImageUrl && !row.labels.includes("adult") && !row.labels.includes("shock")
    ? publicUrl(row.previewImageUrl) : null;
  const evidence = row.evidence.map(({ kind, detail, url }) => ({
    kind,
    detail,
    url: url ? publicUrl(url) ?? undefined : undefined,
  }));

  return {
    id: row.id,
    url: publicUrl(row.url) ?? "",
    title: row.title,
    curatorNote: row.curatorNote,
    previewImageUrl: preview && PREVIEW_IMAGE_ORIGINS.includes(new URL(preview).origin) ? preview : null,
    previewText: row.body.trim().slice(0, 140) || null,
    foundBy: row.foundBy,
    year: row.year,
    sourceKind: row.sourceKind,
    labels: row.labels,
    evidence,
    reviewedAt: row.reviewedAt,
    archiveUrl: row.archiveUrl ? publicUrl(row.archiveUrl) : null,
    linkStatus: row.linkStatus,
  };
}

function matchExpression(query: string): string {
  const parts = query.normalize("NFKC").matchAll(/"([^"]+)"|([\p{L}\p{N}\p{M}]+)/gu);
  return Array.from(parts, ([, phrase, word]) => {
    const terms = (phrase ?? word).match(/[\p{L}\p{N}\p{M}]+/gu);
    return terms?.length ? `"${terms.join(" ")}"` : "";
  }).filter(Boolean).join(" AND ");
}

interface RankedItem extends ItemRow {
  score: number;
  isCollection: number;
}

function diversify(rows: RankedItem[]): RankedItem[] {
  const ranked = [...rows];
  for (let index = 1; index < ranked.length - 1; index++) {
    const previous = ranked[index - 1];
    const current = ranked[index];
    if (current.domain !== previous.domain && current.sourceKind !== previous.sourceKind) continue;

    const alternate = ranked.findIndex((row, position) =>
      position > index && row.isCollection === current.isCollection && row.score <= current.score * 0.85 &&
      row.domain !== previous.domain && row.sourceKind !== previous.sourceKind);
    if (alternate !== -1) {
      const [item] = ranked.splice(alternate, 1);
      ranked.splice(index, 0, item);
    }
  }
  return ranked;
}

export async function searchCatalog(
  binding: D1Database,
  query: string,
  options: Visibility & { from?: number; to?: number; page: number },
): Promise<{ results: Result[]; total: number }> {
  const match = matchExpression(query);
  if (!match) return { results: [], total: 0 };

  const db = drizzle(binding);
  const filters = and(
    sql`item_search MATCH ${match}`,
    visible(options),
    options.from === undefined ? undefined : gte(items.year, options.from),
    options.to === undefined ? undefined : lte(items.year, options.to),
  );
  const index = sql`item_search`;
  const matchRow = sql`item_search.rowid = ${items.rowId}`;
  const score = sql<number>`bm25(item_search, 8, 5, 3, 1)`;
  const isCollection = sql<number>`${items.collection} IS NOT NULL`;
  const [totals, hits] = await db.batch([
    db.select({ total: count() }).from(items).innerJoin(index, matchRow).where(filters),
    db.select({ ...resultColumns, score, isCollection }).from(items).innerJoin(index, matchRow).where(filters)
      .orderBy(asc(isCollection), asc(score), asc(items.rowId)).limit(PAGE_SIZE).offset((options.page - 1) * PAGE_SIZE),
  ]);

  return {
    total: totals[0].total,
    results: diversify(hits).map(toResult),
  };
}

export async function getItem(binding: D1Database, id: string, visibility: Visibility): Promise<Result | null> {
  const row = await drizzle(binding).select(resultColumns).from(items)
    .where(and(visible(visibility), eq(items.id, id))).get();
  return row ? toResult(row) : null;
}

export async function rummage(binding: D1Database, visibility: Visibility, exclude: string): Promise<string | null> {
  const eligible = sql`${visible(visibility)} AND ${items.collection} IS NULL AND ${items.id} <> ${exclude}`;
  const row = await drizzle(binding).get<{ id: string }>(sql`WITH chosen_domain AS MATERIALIZED (
      SELECT ${items.domain} FROM ${items} WHERE ${eligible}
      GROUP BY ${items.domain} ORDER BY random() LIMIT 1
    )
    SELECT ${items.id} FROM chosen_domain d JOIN ${items} ON ${items.domain} = d.domain
    WHERE ${eligible} ORDER BY random() LIMIT 1`);
  return row?.id ?? null;
}
