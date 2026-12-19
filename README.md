<p align="center">
  <a href="https://weirdbin.squeakyfiddlepro.me">
    <img src="docs/weirdbin.webp" width="100%" alt="Dark-mode Weirdbin homepage with search suggestions, Rummage, and the Progress link" />
  </a>
</p>

Search for old memes, forgotten browser games, fan shrines, and serious work on ridiculous subjects.

[Open Weirdbin](https://weirdbin.squeakyfiddlepro.me), see [catalog progress](https://weirdbin.squeakyfiddlepro.me/progress), or try [Bing Chilling](https://weirdbin.squeakyfiddlepro.me/search?q=bing+chilling), [Smurf Cat](https://weirdbin.squeakyfiddlepro.me/search?q=smurf+cat), and [penguin](https://weirdbin.squeakyfiddlepro.me/search?q=penguin).

## How it works

- **Search** puts individual listings first, followed by matches from bulk collections. Titles and tags count more than page text. Result cards lead with a still, a short excerpt, or the title.
- **Rummage** gives every visible individual find the same chance. **Rummage again** skips the current find when another is available.
- **Sources** on each published find link to public references. If the original is gone, **Open the archived copy** takes you to the saved page.
- **Report** on a card or item page lets readers flag a mistaken listing, missing or incorrect preview, duplicate, or suspected AI-generated find. Reports go into a private review queue.

GIFs and muted video previews play when visible, unless your device requests reduced motion. YouTube previews play inline when you select **Play preview**. Adult previews load only after you select **Show adult preview**.

Weirdbin asks about flashing images on your first visit and remembers your choice. Change it any time in [About](https://weirdbin.squeakyfiddlepro.me/about). The search filter can hide all labeled finds.

[Catalog progress](https://weirdbin.squeakyfiddlepro.me/progress) shows indexed and prepared finds by source, configured previews, and a sample of reachable media. The [JSON snapshot](https://weirdbin.squeakyfiddlepro.me/api/progress) includes daily history as the tracker is refreshed.

The site renders HTML with Hono JSX on a Cloudflare Worker. Individual listings, Rummage, reports, and removals live in D1. Bulk listings can use a prebuilt Turso libSQL snapshot. Both stores use SQLite FTS5 with the same ranking, filters, and pagination.

## Search API

```sh
curl -fsS 'https://weirdbin.squeakyfiddlepro.me/api/search?q=penguin'
```

`GET /api/search` returns JSON with `results`, `total`, `page`, and `pageSize`. Pages contain up to 20 results. Requests without a saved preference to show flashing images omit flashing finds.

| Parameter | What it does |
| --- | --- |
| `q` | Search terms. Use double quotes to match a phrase. |
| `from`, `to` | Inclusive year bounds. Either is optional. |
| `page` | Page number, starting at `1`. |
| `hide=labeled` | Exclude finds with any content label. |

## Setup

Needs [Bun](https://bun.sh) (version pinned in [`package.json`](package.json)) and [Node.js 26](https://nodejs.org/).

The Worker uses Hono 5.0.4, `cf` 1.3.0, and Wrangler 4.176.2. Tests use the Cloudflare Vitest plugin 1.13.2 from `bun.lock`.

```sh
bun install --frozen-lockfile
bun run db:migrate
bun run dev
```

Open [localhost:8787](http://localhost:8787). The local catalog starts empty. To populate it, load a batch from [Collection imports](#collection-imports).

### Checks

```sh
bun run typecheck
bun run test
bun run build
```

Tests use isolated D1 databases with their own fixtures. `bun run build` writes a local build; `bun run deploy --dry-run` checks the production configuration without uploading it.

## Deploy

The app runs on Cloudflare Workers and D1 on the Free plan. For your own instance, create a D1 database named `weirdbin` and set its production ID and custom domain in [`cloudflare.config.ts`](cloudflare.config.ts). With `cf` signed in to that account, apply migrations before deploying:

```sh
bun run cf d1 migrations apply DATABASE_ID
bun run deploy
```

To enable or switch the bulk snapshot, deploy with `bun run deploy --secrets-file PRIVATE.json`, where the private JSON file contains `TURSO_URL` and `TURSO_AUTH_TOKEN`. Use the HTTPS version of the database connection URL and a database-scoped token from `turso db tokens create NAME --read-only`. The Worker uses D1 if the bulk lookup fails or is unconfigured. To roll back, select the previous version under Deployments in the Cloudflare dashboard.

Bulk search pages are cached for five minutes by snapshot, query, filters, flashing preference, pagination, and live D1 exclusions. D1 counts curated matches from the curated set so common terms do not scan every imported match. The progress page and JSON use aggregate snapshot data and do not query either database per visit.

## Collection imports

With Python 3.12 or newer, put the files for one source group into `SNAPSHOTS` and generate batches in a new `OUTPUT` directory:

```sh
python3 scripts/prepare-collections.py SNAPSHOTS OUTPUT --source initial
```

| `--source` | Filename under `SNAPSHOTS` | Where to get it |
| --- | --- | --- |
| `initial` (default) | `loc-memes.zip` | [Meme Generator dataset mirror](https://www.kaggle.com/datasets/electron0zero/memegenerator-dataset) |
| `initial` | `giphy.csv` | [Library of Congress GIPHY CSV](https://tile.loc.gov/storage-services/master/gdc/gdcdatasets/2018655319/2018655319_20180517.csv) |
| `initial` | `kym-memes.zip` | [Know Your Meme snapshot](https://www.kaggle.com/datasets/podsyp/a-lot-of-memes-info-stats) |
| `initial` | `jaup.csv`, `vistar.csv`, `b95.csv`, `strange.csv` | [The Old Link Scraping Project](https://baccyflap.com/mus/oldlinks/) |
| `directories` | `oldweb.js` | [Monkeon link list](https://www.monkeon.co.uk/90s-web-humor-button/oldweb.js) |
| `directories` | `curlie.tar.gz` | [Curlie download](https://curlie.org/download) |
| `flashpoint`, `flashpoint-legacy` | `flashpoint-source.sqlite` | [Flashpoint database](https://gitlab.unstable.life/flashpoint/components/core/Database) |

Imports store titles, links, and source references. Meme Generator variants get individual records and use the matching public image when available. The older Know Your Meme snapshot has no entry URLs, so its records link to title searches. Apply [`scripts/collection-additions.sql`](scripts/collection-additions.sql) and [`scripts/collection-previews.sql`](scripts/collection-previews.sql) after the numbered batches to add entries from the live catalogs and verified covers, screenshots, and linked sources. Curlie imports cover its Humor branch. The base Flashpoint import covers games and animations cataloged before July 2022 or dated to 2021 or earlier. `flashpoint-legacy` adds Flash and Shockwave entries cataloged from July through October 2022 with a recorded source and no content warnings flagged by the import.

Apply migrations first, then load the numbered files in order. Wrangler still handles bulk SQL files, using [`wrangler.d1.jsonc`](wrangler.d1.jsonc) for the database binding. For the first local batch:

```sh
bun x wrangler d1 execute weirdbin --config wrangler.d1.jsonc --local --persist-to .wrangler/state --file OUTPUT/01.sql
```

For production, use `--remote --env production` instead of the local persistence flags. Keep the production database ID in `wrangler.d1.jsonc` aligned with `cloudflare.config.ts`. Replaying a batch leaves existing and rejected listings in place. When scheduled, D1 imports are capped at 95% of the account's daily read and write limits, counting usage from other projects. For manual imports, check shared headroom and the row counts Wrangler reports before loading each subsequent batch.

### Bulk snapshot

To build the snapshot, export the current D1 exclusions to a private file and supply only the generated public collection batches, in import order:

```sh
umask 077
bun x wrangler d1 execute weirdbin --config wrangler.d1.jsonc --remote --env production --json \
  --command "SELECT id, url FROM items WHERE collection IS NULL OR status <> 'published'" > overrides.json
python3 scripts/build-bulk-catalog.py bulk.db OUTPUT/[0-9][0-9].sql LEGACY/[0-9][0-9].sql \
  scripts/collection-additions.sql scripts/collection-previews.sql --overrides overrides.json
turso db create NAME --group GROUP --from-file bulk.db --wait
```

Use Turso's libSQL engine, which supports FTS5. Check counts, phrase searches, pagination, item links, and the D1 fallback before switching versions. D1 still controls exclusions for both stores: set an existing item's status to `rejected`. For a listing present only in the snapshot, insert a `rejected` row in D1 with the bulk ID and URL, using the item's domain, title, and source kind. Keep the rejected row in D1 so future builds and live queries still exclude it.

Add `--kym-covers KYM.csv KYM-SITEMAP.xml` to the build command to fill missing Know Your Meme covers. Use the [canonical URL and cover CSV](https://www.kaggle.com/datasets/adityaaggarwal27/knowyourmeme-memes) and Know Your Meme's [confirmed-entry sitemap](https://knowyourmeme.com/memes/confirmed/sitemap.xml). The build requires a unique exact title and a standard entry URL in the sitemap, then verifies that the cover path contains the same entry ID as the CSV. It skips labeled finds, sensitive routes, and entries that require content review. Keep the source files local. The progress snapshot samples which configured covers load.

Generate `LEGACY` with `--source flashpoint-legacy`. Add `--flashpoint-screenshots SNAPSHOTS/flashpoint-source.sqlite` to fill missing stills on entries labeled only for flashing, matching the exact screenshot path for each archive ID. The saved flashing preference still controls whether those entries appear.

### Refresh catalog progress

After updating the catalog or its preview rules, regenerate the public aggregate data. Use the active SQLite snapshot and a reference SQLite build of the same batches before exclusions. The reference counts records prepared within each import's scope; the D1 export accounts for individual finds and live exclusions. The same run updates linked source totals from public catalogs and link lists, keeping the last successful check if a source is unavailable. GIPHY and Meme Generator use their published 2018 Library of Congress dataset totals. The JSON retains the prepared count for each import separately.

```sh
umask 077
python3 scripts/build-bulk-catalog.py prepared.db OUTPUT/[0-9][0-9].sql LEGACY/[0-9][0-9].sql scripts/collection-additions.sql
bun x wrangler d1 execute weirdbin --config wrangler.d1.jsonc --remote --env production --json \
  --command "SELECT id, url, labels, preview_image_url, link_status, status FROM items WHERE collection IS NULL OR status <> 'published'" > progress-input.json
bun scripts/update-progress.ts bulk.db prepared.db progress-input.json
```

Commit `src/data/progress.json` only. The SQLite builds and D1 export stay local. The tracker keeps the latest 30 daily checks. The generator samples up to 24 configured previews per source. A successful image or direct playback response counts as reachable; YouTube thumbnails count as stills, and YouTube playback is tested separately in a browser.

## Review reports

Apply the D1 migrations before deploying. Read the open queue in the D1 console or through the authenticated CLI:

```sql
SELECT id, item_id, reason, note, datetime(created_at, 'unixepoch') AS submitted_at
FROM item_reports WHERE resolved_at IS NULL ORDER BY created_at LIMIT 100;
```

Open `/i/ITEM_ID` to review the listing. After reviewing, set `resolved_at = unixepoch()` for that report's ID. If a find needs removal, use the D1 exclusion process described above. The queue keeps one open report per find and reason and accepts up to 200 new reports per UTC day. D1 stores the find ID, reason, optional note and timestamps. It does not store accounts or IP addresses for reports.

## Catalog scope

On December 15, 2026, Weirdbin indexed 290,542 finds, including 195,008 Flashpoint games and animations, 57,652 Meme Generator variants, and 18,204 Know Your Meme entries. Know Your Meme coverage combines records from a 2020 snapshot with entries from the live encyclopedia. The snapshot includes confirmed entries, submissions, and deadpooled entries, so [Catalog progress](https://weirdbin.squeakyfiddlepro.me/progress) compares it with Know Your Meme's [All Entries](https://knowyourmeme.com/memes/all) total. The comparison does not measure overlap between the two catalogs.

## License

The code is [MIT licensed](LICENSE). The Weirdbin name and wordmark are outside that license. [Lucide icons](src/ui/components/LUCIDE-LICENSE.txt) and [fonts](public/fonts) carry their own licenses.
