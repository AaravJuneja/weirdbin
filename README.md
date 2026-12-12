# Weirdbin

Search for old memes, forgotten browser games, fan shrines, and serious work on ridiculous subjects.

[Open Weirdbin](https://weirdbin.squeakyfiddlepro.me/) or try [Bing Chilling](https://weirdbin.squeakyfiddlepro.me/search?q=bing+chilling), [Smurf Cat](https://weirdbin.squeakyfiddlepro.me/search?q=smurf+cat), and [penguin](https://weirdbin.squeakyfiddlepro.me/search?q=penguin).

## How it works

- **Search** puts individual listings first, followed by matches from bulk collections. Titles and tags count more than page text. Result cards lead with a still, a short excerpt, or the title.
- **Rummage** picks a domain at random, then picks an individual find from that domain. A large collection can't take over the draw.
- **Sources** on each published find link to public references. If the original is gone, **Open the archived copy** takes you to the saved page.

GIFs and muted video previews play when visible, unless your device requests reduced motion. YouTube previews play inline when you select **Play preview**.

Weirdbin asks about flashing images on your first visit and remembers your choice. Change it any time in [About](https://weirdbin.squeakyfiddlepro.me/about). The search filter can hide all labeled finds.

The site renders HTML with Hono JSX on a Cloudflare Worker. Drizzle defines the D1 catalog schema, and SQLite triggers keep the FTS5 search index in sync with published listings.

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

Tests use isolated D1 databases with their own fixtures. `build` runs a Wrangler dry run.

## Deploy

The app runs on Cloudflare Workers and D1 on the Free plan. For your own instance, create a D1 database named `weirdbin` and set the production `database_id` and custom domain in [`wrangler.jsonc`](wrangler.jsonc). With Wrangler signed in to that account, apply migrations before deploying:

```sh
bun x wrangler d1 migrations apply weirdbin --remote --env production
bun x wrangler deploy --env production
```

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

Imports store titles, links, and source references. Meme Generator variants get individual records. The Know Your Meme snapshot has no entry URLs, so its records link to title searches. Curlie imports cover its Humor branch. Flashpoint imports cover games and animations cataloged before July 2022 or dated to 2021 or earlier.

Apply migrations first, then load the numbered files in order. For the first batch:

```sh
bun x wrangler d1 execute weirdbin --local --file OUTPUT/01.sql
```

For production, replace `--local` with `--remote --env production`. Replaying a batch leaves existing and rejected listings in place. Weirdbin sizes its scheduled imports to stay within 95% of the account's daily D1 read and write limits, counting usage from other projects. For manual imports, check shared headroom and the row counts Wrangler reports before loading each subsequent batch.

## License

The code is [MIT licensed](LICENSE). The Weirdbin name and wordmark are outside that license. [Lucide icons](src/ui/components/LUCIDE-LICENSE.txt) and [fonts](public/fonts) carry their own licenses.
