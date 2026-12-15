import { Database } from "bun:sqlite";
import { getPreview, PREVIEW_ASSET_ORIGINS } from "../src/db/catalog";
import type { Label } from "../src/types";

type Row = {
  id: string;
  url: string;
  labels: string;
  preview_image_url: string | null;
  link_status: "live" | "archived-only";
  collection: string | null;
  status: string;
};
type Preview = ReturnType<typeof getPreview>;
type Source = {
  id: string;
  indexed: number;
  available: number | null;
  configured: number;
  playable: number;
  checked: number;
  working: number;
  playbackChecked: number;
  playbackWorking: number;
};

const SAMPLE_SIZE = 24;
const [bulkFile, preparedFile, overridesFile] = process.argv.slice(2);
if (!bulkFile || !preparedFile || !overridesFile) {
  throw new Error("Usage: bun scripts/update-progress.ts BULK.sqlite PREPARED.sqlite OVERRIDES.json");
}

const output = Bun.file(new URL("../src/data/progress.json", import.meta.url));
const bulk = new Database(bulkFile, { readonly: true });
const prepared = new Database(preparedFile, { readonly: true });
const [exported] = await Bun.file(overridesFile).json() as { success: boolean; results: Row[] }[];
if (!exported?.success) throw new Error("The D1 override export did not succeed");

const ids = new Set(exported.results.map(row => row.id));
const urls = new Set(exported.results.map(row => row.url));
const sources = new Map<string, Source>();
const samples = new Map<string, { rank: bigint; preview: Preview }[]>();

function source(id: string, available: number | null = null) {
  let counts = sources.get(id);
  if (!counts) {
    counts = { id, available, indexed: 0, configured: 0, playable: 0, checked: 0, working: 0,
      playbackChecked: 0, playbackWorking: 0 };
    sources.set(id, counts);
    samples.set(id, []);
  }
  return counts;
}

function countRow(row: Row) {
  const counts = source(row.collection ?? "curated");
  counts.indexed++;
  const preview = getPreview({
    id: row.id, url: row.url, labels: JSON.parse(row.labels) as Label[],
    previewImageUrl: row.preview_image_url, linkStatus: row.link_status,
  });
  if (!preview.previewImageUrl && !preview.previewPlayback) return;

  counts.configured++;
  if (preview.previewPlayback) counts.playable++;
  const sample = samples.get(counts.id)!;
  // Keep a repeatable sample spread across each source, independent of title and search rank.
  const rank = Bun.hash(row.id);
  if (sample.length === SAMPLE_SIZE && rank >= sample.at(-1)!.rank) return;
  sample.push({ rank, preview });
  sample.sort((a, b) => a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0);
  if (sample.length > SAMPLE_SIZE) sample.pop();
}

source("curated");
const inventory = prepared.query<{ collection: string; total: number }, []>(
  "SELECT collection, count(*) AS total FROM items WHERE collection IS NOT NULL AND status = 'published' GROUP BY collection",
);
for (const row of inventory.iterate()) source(row.collection, row.total);

for (const row of exported.results) if (row.status === "published") countRow({ ...row, collection: null });
for (const row of bulk.query<Row, []>(`SELECT id, url, labels, preview_image_url, link_status, collection
  FROM items WHERE status = 'published' AND collection IS NOT NULL`).iterate()) {
  if (!ids.has(row.id) && !urls.has(row.url)) countRow(row);
}
bulk.close();
prepared.close();

async function probe(url: string, type: string) {
  const signal = AbortSignal.timeout(8_000);
  try {
    for (let redirects = 0; redirects <= 3; redirects++) {
      if (!PREVIEW_ASSET_ORIGINS.includes(new URL(url).origin)) return false;
      const res = await fetch(url, { redirect: "manual", signal, headers: { Range: "bytes=0-4095" } });
      await res.body?.cancel();
      const redirect = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && redirect) {
        url = new URL(redirect, url).href;
      } else {
        return res.ok && !!res.headers.get("content-type")?.startsWith(type);
      }
    }
  } catch {
    return false;
  }
  return false;
}

const probes = new Map<string, Promise<boolean>>();
function check(url: string, type: string) {
  const key = `${type} ${url}`;
  const cached = probes.get(key);
  if (cached) return cached;
  const result = probe(url, type);
  probes.set(key, result);
  return result;
}

const jobs = [...samples].flatMap(([id, sample]) => sample.map(({ preview }) => ({ id, preview })));
let next = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (next < jobs.length) {
    const { id, preview: { previewImageUrl, previewPlayback } } = jobs[next++];
    const counts = sources.get(id)!;
    const direct = previewPlayback && previewPlayback.kind !== "embed" ? previewPlayback : null;
    if (!previewImageUrl && !direct) continue;
    const [posterWorks, motionWorks] = await Promise.all([
      previewImageUrl ? check(previewImageUrl, "image/") : false,
      direct ? check(direct.url, direct.kind === "gif" ? "image/gif" : "video/") : false,
    ]);
    counts.checked++;
    if (posterWorks || motionWorks) counts.working++;
    if (direct) counts.playbackChecked++;
    if (motionWorks) counts.playbackWorking++;
  }
}));

const checkedAt = new Date().toISOString();
const rows = [...sources.values()];
const sum = (key: keyof Omit<Source, "id" | "available">) => rows.reduce((total, row) => total + row[key], 0);
const point = { date: checkedAt.slice(0, 10), indexed: sum("indexed"), configured: sum("configured"),
  checked: sum("checked"), working: sum("working") };
const prior = await output.exists() ? await output.json() as { history: typeof point[] } : { history: [] };
const history = [...prior.history.filter(row => row.date < point.date).slice(-29), point];
await Bun.write(output, `${JSON.stringify({ checkedAt, sources: rows, history }, null, 2)}\n`);
console.log(`${point.indexed} indexed, ${point.configured} configured, ${point.working}/${point.checked} checked previews reachable`);
