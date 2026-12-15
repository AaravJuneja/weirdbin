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
  "https://memegenerator.net",
  "https://infinity.unstable.life",
  "https://rotatingsandwiches.com",
  "https://content.ytmnd.net",
  "https://live-production.wcms.abc-cdn.net.au",
  "https://www.nyan.cat",
  "https://batstonight.neocities.org",
  "https://bluef00t.neocities.org",
  "https://commtechlab.msu.edu",
  "https://d1v7jayx2s9clc.cloudfront.net",
  "https://dshifter.place",
  "https://media.assettype.com",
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
type SearchCache = { url: string; ctx: Pick<ExecutionContext, "waitUntil"> };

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

function youtubeId(source: URL | null): string | undefined {
  if (!source) return;
  let id: string | undefined;
  if (["https://www.youtube.com", "https://youtube.com", "https://m.youtube.com"].includes(source.origin)) {
    id = source.pathname === "/watch" ? source.searchParams.get("v") ?? undefined
      : /^\/(?:shorts|embed)\/([^/]+)\/?$/.exec(source.pathname)?.[1];
  } else if (source.origin === "https://youtu.be") {
    id = /^\/([^/]+)\/?$/.exec(source.pathname)?.[1];
  }
  return id && /^[\w-]{11}$/.test(id) ? id : undefined;
}

function giphyId(source: URL | null): string | undefined {
  if (source?.origin === "https://giphy.com" || source?.origin === "https://www.giphy.com") {
    return /^\/gifs\/(?:[\w-]+-)?([a-z\d]+)\/?$/i.exec(source.pathname)?.[1];
  }
}

type PreviewItem = Pick<ItemRow, "id" | "labels" | "linkStatus" | "previewImageUrl" | "url">;

export function getPreview(row: PreviewItem, destination = publicUrl(row.url)): Pick<Result, "previewImageUrl" | "previewPlayback"> {
  if (row.labels.includes("shock")) {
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
    } else if (url === image || /\.(?:avif|gif|jpe?g|png|webp)$/i.test(url.pathname)) {
      previewImageUrl ??= url.href;
    }
  }

  if (source?.origin === "https://memegenerator.net" && /^\/i\/\d+$/.test(source.pathname) &&
    row.id === `meme-generator-${source.pathname.slice(3)}`) {
    previewImageUrl ??= `${source.origin}${source.pathname}.jpg`;
  }

  const gifId = giphyId(image) ?? giphyId(source);
  if (gifId) {
    const base = `https://media.giphy.com/media/${gifId}`;
    previewImageUrl ??= `${base}/giphy_s.gif`;
    previewPlayback = { kind: "video", url: `${base}/giphy.mp4` };
  }

  const videoId = youtubeId(image) ?? youtubeId(source);
  if (videoId) {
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
  limit: number, offset: number, scope?: SQL | "curated",
) {
  const curatedOnly = scope === "curated";
  const index = sql`item_search`;
  const matchRow = sql`item_search.rowid = ${items.rowId}`;
  const filters = and(
    sql`item_search MATCH ${match}`,
    visible(options),
    options.from === undefined ? undefined : gte(items.year, options.from),
    options.to === undefined ? undefined : lte(items.year, options.to),
    curatedOnly ? sql`${items.collection} IS NULL AND ${matchRow}` : scope,
  );
  const score = sql<number>`bm25(item_search, 8, 5, 3, 1)`;
  const isCollection = sql<number>`${items.collection} IS NOT NULL`;
  const totals = db.select({ total: count() }).from(items);
  const rows = db.select({ ...resultColumns, score, isCollection }).from(items);
  // Start from the small curated set so broad terms don't scan matches from every collection in D1.
  return [
    (curatedOnly ? totals.crossJoin(index) : totals.innerJoin(index, matchRow)).where(filters),
    (curatedOnly ? rows.crossJoin(index) : rows.innerJoin(index, matchRow)).where(filters)
      .orderBy(asc(isCollection), asc(score), asc(items.rowId)).limit(limit).offset(offset),
  ] as const;
}

const encoder = new TextEncoder();

async function fingerprint(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return btoa(String.fromCharCode(...new Uint8Array(digest)));
}

async function cachedBulkSearch<T>(request: SearchCache | undefined, keyParts: unknown[], load: () => Promise<T>) {
  if (!request) return load();

  const key = await fingerprint(JSON.stringify(keyParts));
  const url = new URL(`/_cache/bulk-search/${encodeURIComponent(key)}`, request.url);
  const cache = await caches.open("weirdbin-bulk-search-v1").catch(() => undefined);
  const cached = await cache?.match(url.href).then((hit) => hit?.json<T>()).catch(() => undefined);
  if (cached !== undefined) return cached;

  const page = await load();
  if (cache) {
    request.ctx.waitUntil(cache.put(url.href, Response.json(page, {
      headers: { "Cache-Control": "public, max-age=300" },
    })).catch(() => {}));
  }
  return page;
}

export async function searchCatalog(
  env: CatalogBindings, query: string, options: SearchOptions, cache?: SearchCache,
): Promise<{ results: Result[]; total: number }> {
  const match = matchExpression(query);
  if (!match) return { results: [], total: 0 };

  const db = drizzle(env.DB);
  const offset = (options.page - 1) * PAGE_SIZE;
  const bulk = bulkCatalog(env);
  if (bulk) {
    const [totals, curated, overrides] = await db.batch([
      ...searchQueries(db, match, options, PAGE_SIZE, offset, "curated"),
      db.select({ id: items.id, url: items.url }).from(items).where(bulkOverridePredicate(items)).orderBy(asc(items.id)),
    ]);
    const curatedTotal = totals[0].total;
    const bulkLimit = PAGE_SIZE - curated.length;
    const bulkOffset = Math.max(0, offset - curatedTotal);
    // Every cached page is tied to the current D1 exclusions, filters, and snapshot.
    const key = [env.TURSO_URL, match, options.from, options.to, options.hideLabeled, options.hideFlashing,
      bulkLimit, bulkOffset, overrides];
    try {
      const imported = await cachedBulkSearch(cache, key, async () => {
        // D1 IDs and URLs can be private. Send only fingerprints to the public snapshot.
        const [ids, urls] = await Promise.all([
          Promise.all(overrides.map(({ id }) => fingerprint(id))),
          Promise.all(overrides.map(({ url }) => fingerprint(url))),
        ]);
        const [countBulk, pageBulk] = searchQueries(bulk, match, options, bulkLimit, bulkOffset,
          sql`id_hash NOT IN (SELECT value FROM json_each(${JSON.stringify(ids)}))
            AND url_hash NOT IN (SELECT value FROM json_each(${JSON.stringify(urls)}))`,
        );
        const [totals, rows] = bulkLimit === 0 ? [await countBulk, []] : await bulk.batch([countBulk, pageBulk]);
        return { total: totals[0].total, rows };
      });
      return { total: curatedTotal + imported.total, results: diversify([...curated, ...imported.rows]).map(toResult) };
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
