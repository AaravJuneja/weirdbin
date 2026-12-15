<p align="center">
  <a href="https://weirdbin.squeakyfiddlepro.me">
    <img src="docs/weirdbin.webp" width="100%" alt="Weirdbin homepage with the search box and Rummage tag" />
  </a>
</p>

Search for old memes, forgotten browser games, fan shrines, and serious work on ridiculous subjects.

[Open Weirdbin](https://weirdbin.squeakyfiddlepro.me) or try [Bing Chilling](https://weirdbin.squeakyfiddlepro.me/search?q=bing+chilling), [Smurf Cat](https://weirdbin.squeakyfiddlepro.me/search?q=smurf+cat), and [penguin](https://weirdbin.squeakyfiddlepro.me/search?q=penguin).

## How it works

- **Search** puts individual listings first, followed by matches from bulk collections. Titles and tags count more than page text. Result cards lead with a still, a short excerpt, or the title.
- **Rummage** picks a domain at random, then picks an individual find from that domain. A large collection can't take over the draw.
- **Sources** on each published find link to public references. If the original is gone, **Open the archived copy** takes you to the saved page.

GIFs and muted video previews play when visible, unless your device requests reduced motion. YouTube previews play inline when you select **Play preview**.

Weirdbin asks about flashing images on your first visit and remembers your choice. Change it any time in [About](https://weirdbin.squeakyfiddlepro.me/about). The search filter can hide all labeled finds.

The site renders HTML with Hono JSX on a Cloudflare Worker. Curated listings and Rummage use D1. Bulk listings can use a prebuilt Turso libSQL snapshot. Both use the same SQLite FTS5 schema and search query.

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

To enable the bulk snapshot, set `TURSO_URL` and `TURSO_AUTH_TOKEN` as Worker secrets. Use the HTTPS version of the database connection URL and a database-scoped token from `turso db tokens create NAME --read-only`. Bulk search pages are cached for five minutes, keyed by the snapshot, search filters, flashing preference, and current D1 exclusions. When a Turso lookup fails or Turso is unconfigured, the Worker uses D1. To roll back, select the previous version under Deployments in the Cloudflare dashboard.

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
| `flashpoint` | `flashpoint-source.sqlite` | [Flashpoint database](https://gitlab.unstable.life/flashpoint/components/core/Database) |

Imports store titles, links, and source references. Meme Generator variants get individual records and use the matching public image when available. The Know Your Meme snapshot has no entry URLs, so its records link to title searches. Apply [`scripts/collection-previews.sql`](scripts/collection-previews.sql) after the numbered batches to add verified covers and entry references. Curlie imports cover its Humor branch. Flashpoint imports cover games and animations cataloged before July 2022 or dated to 2021 or earlier.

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
python3 scripts/build-bulk-catalog.py bulk.db OUTPUT/[0-9][0-9].sql scripts/collection-previews.sql --overrides overrides.json
turso db create NAME --group GROUP --from-file bulk.db --wait
```

Use Turso's libSQL engine, which supports FTS5. D1 still controls exclusions for both stores: set an existing item's status to `rejected`. For a listing present only in the snapshot, insert a `rejected` row in D1 with the bulk ID and URL, using the item's domain, title, and source kind. Keep the rejected row in D1 so future builds and live queries still exclude it.

## License

The code is [MIT licensed](LICENSE). The Weirdbin name and wordmark are outside that license. [Lucide icons](src/ui/components/LUCIDE-LICENSE.txt) and [fonts](public/fonts) carry their own licenses.
