import { createClient } from "@libsql/client/web";
import { and, asc, count, eq, gte, lte, or, sql, type SQL } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { drizzle as drizzleLibsql } from "drizzle-orm/libsql/web";
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import type { PreviewPlayback, Result } from "../types";
import { bulkOverridePredicate, items } from "./schema";

export const PAGE_SIZE = 20;
export const MAX_QUERY_LENGTH = 160;
export const PREVIEW_ASSET_ORIGINS = [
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
export const PREVIEW_FRAME_ORIGIN = "https://www.youtube-nocookie.com";

interface Visibility {
  hideLabeled: boolean;
  hideFlashing: boolean;
}

export interface CatalogBindings {
  DB: D1Database;
  TURSO_URL?: string;
  TURSO_AUTH_TOKEN?: string;
}

type SearchOptions = Visibility & { from?: number; to?: number; page: number };

function bulkCatalog({ TURSO_URL: url, TURSO_AUTH_TOKEN: authToken }: CatalogBindings) {
  if (!url || !authToken) return null;
  return drizzleLibsql(createClient({
    url,
    authToken,
    fetch: (request: Request) => fetch(request, { signal: AbortSignal.timeout(3000) }),
  }));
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

function getPreview(row: ItemRow, destination: string | null): Pick<Result, "previewImageUrl" | "previewPlayback"> {
  if (row.labels.includes("adult") || row.labels.includes("shock")) {
    return { previewImageUrl: null, previewPlayback: null };
  }

  const stored = row.previewImageUrl && publicUrl(row.previewImageUrl);
  const image = stored ? new URL(stored) : null;
  const source = destination && row.linkStatus === "live" ? new URL(destination) : null;
  let previewImageUrl: string | null = null;
  let previewPlayback: PreviewPlayback | null = null;

  for (const url of [image, source]) {
    if (!url || !PREVIEW_ASSET_ORIGINS.includes(url.origin)) continue;
    if (/\.(mp4|webm)$/i.test(url.pathname)) {
      previewPlayback ??= { kind: "video", url: url.href };
    } else if (/\.gif$/i.test(url.pathname) && !/(?:_s|_still)\.gif$/i.test(url.pathname)) {
      previewPlayback ??= { kind: "gif", url: url.href };
    } else if (url === image) {
      previewImageUrl = url.href;
    }
  }

  if (source?.origin === "https://giphy.com" || source?.origin === "https://www.giphy.com") {
    const id = /^\/gifs\/(?:[\w-]+-)?([a-z\d]+)\/?$/i.exec(source.pathname)?.[1];
    if (id) {
      const base = `https://media.giphy.com/media/${id}`;
      previewImageUrl ??= `${base}/giphy_s.gif`;
      previewPlayback = { kind: "video", url: `${base}/giphy.mp4` };
    }
  }

  let videoId: string | undefined;
  if (source && ["https://www.youtube.com", "https://youtube.com", "https://m.youtube.com"].includes(source.origin)) {
    videoId = source.pathname === "/watch" ? source.searchParams.get("v") ?? undefined
      : /^\/(?:shorts|embed)\/([^/]+)\/?$/.exec(source.pathname)?.[1];
  } else if (source?.origin === "https://youtu.be") {
    videoId = /^\/([^/]+)\/?$/.exec(source.pathname)?.[1];
  }
  if (videoId && /^[\w-]{11}$/.test(videoId)) {
    previewImageUrl ??= `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    previewPlayback ??= {
      kind: "embed", url: `${PREVIEW_FRAME_ORIGIN}/embed/${videoId}?autoplay=1&mute=1&end=15&playsinline=1`,
    };
  }

  return { previewImageUrl, previewPlayback };
}

function toResult(row: ItemRow): Result {
  const url = publicUrl(row.url);
  const evidence = row.evidence.map(({ kind, detail, url }) => ({
    kind,
    detail,
    url: url ? publicUrl(url) ?? undefined : undefined,
  }));

  return {
    id: row.id,
    url: url ?? "",
    title: row.title,
    curatorNote: row.curatorNote,
    ...getPreview(row, url),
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

function searchQueries<RunResult>(
  db: BaseSQLiteDatabase<"async", RunResult>, match: string, options: SearchOptions,
  limit: number, offset: number, scope?: SQL,
) {
  const filters = and(
    sql`item_search MATCH ${match}`,
    visible(options),
    options.from === undefined ? undefined : gte(items.year, options.from),
    options.to === undefined ? undefined : lte(items.year, options.to),
    scope,
  );
  const index = sql`item_search`;
  const matchRow = sql`item_search.rowid = ${items.rowId}`;
  const score = sql<number>`bm25(item_search, 8, 5, 3, 1)`;
  const isCollection = sql<number>`${items.collection} IS NOT NULL`;
  return [
    db.select({ total: count() }).from(items).innerJoin(index, matchRow).where(filters),
    db.select({ ...resultColumns, score, isCollection }).from(items).innerJoin(index, matchRow).where(filters)
      .orderBy(asc(isCollection), asc(score), asc(items.rowId)).limit(limit).offset(offset),
  ] as const;
}

async function keyHashes(values: string[]) {
  const encoder = new TextEncoder();
  return JSON.stringify(await Promise.all(values.map(async (value) => {
    const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
    return btoa(String.fromCharCode(...new Uint8Array(digest)));
  })));
}

export async function searchCatalog(
  env: CatalogBindings, query: string, options: SearchOptions,
): Promise<{ results: Result[]; total: number }> {
  const match = matchExpression(query);
  if (!match) return { results: [], total: 0 };

  const db = drizzle(env.DB);
  const offset = (options.page - 1) * PAGE_SIZE;
  const bulk = bulkCatalog(env);
  if (bulk) {
    const [totals, curated, overrides] = await db.batch([
      ...searchQueries(db, match, options, PAGE_SIZE, offset, sql`${items.collection} IS NULL`),
      db.select({ id: items.id, url: items.url }).from(items).where(bulkOverridePredicate(items)),
    ]);
    const curatedTotal = totals[0].total;
    // IDs and URLs from D1 can be private. Send only fingerprints to the public snapshot.
    const [ids, urls] = await Promise.all([
      keyHashes(overrides.map(({ id }) => id)),
      keyHashes(overrides.map(({ url }) => url)),
    ]);
    const [countBulk, pageBulk] = searchQueries(bulk, match, options,
      PAGE_SIZE - curated.length, Math.max(0, offset - curatedTotal),
      sql`id_hash NOT IN (SELECT value FROM json_each(${ids})) AND url_hash NOT IN (SELECT value FROM json_each(${urls}))`,
    );
    try {
      const [totals, imported] = curated.length === PAGE_SIZE
        ? [await countBulk, []]
        : await bulk.batch([countBulk, pageBulk]);
      return { total: curatedTotal + totals[0].total, results: diversify([...curated, ...imported]).map(toResult) };
    } catch {
      console.warn("Bulk catalog search unavailable; using D1");
    }
  }

  const [totals, hits] = await db.batch(searchQueries(db, match, options, PAGE_SIZE, offset));

  return {
    total: totals[0].total,
    results: diversify(hits).map(toResult),
  };
}

export async function getItem(env: CatalogBindings, id: string, visibility: Visibility): Promise<Result | null> {
  const db = drizzle(env.DB);
  const bulk = bulkCatalog(env);
  if (bulk) {
    const local = await db.select({ ...resultColumns, visible: sql<boolean>`${visible(visibility)}`.mapWith(Boolean) })
      .from(items).where(and(eq(items.id, id), bulkOverridePredicate(items))).get();
    if (local) return local.visible ? toResult(local) : null;

    // A failed lookup falls back to D1. A successful miss stays a miss in the active snapshot.
    const remote = await bulk.select(resultColumns).from(items)
      .where(and(visible(visibility), eq(items.id, id))).get().then((row) => row ?? null).catch(() => {
        console.warn("Bulk catalog item unavailable; using D1");
        return undefined;
      });
    if (remote === null) return null;
    if (remote) {
      const blocked = await db.select({ id: items.id }).from(items).where(and(
        bulkOverridePredicate(items), or(eq(items.id, remote.id), eq(items.url, remote.url)),
      )).get();
      return blocked ? null : toResult(remote);
    }
  }

  const row = await db.select(resultColumns).from(items).where(and(visible(visibility), eq(items.id, id))).get();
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
