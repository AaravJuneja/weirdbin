# Weirdbin

Weirdbin is a search and discovery engine for the weird, human-made internet: fan shrines, niche archives, browser toys, serious work on ridiculous subjects, and whatever happened to be funny in 2004.

Live at [weirdbin.squeakyfiddlepro.me](https://weirdbin.squeakyfiddlepro.me).

The public index is for human-made finds. Listings need source evidence before publication.

## Run locally

Install Bun and Node.js 26, then run:

```sh
bun install --frozen-lockfile
bun run db:migrate
bun run dev
```

Open `http://localhost:8787`. The local catalog starts empty. Automated tests create their own fixture rows in isolated databases. Those rows are not part of the application migrations.

```sh
bun run typecheck
bun run test
bun run build
```

The final command is a Wrangler dry run. Production uses a separate D1 binding. From the project’s authorized Cloudflare account, apply its migrations and deploy with:

```sh
bun x wrangler d1 migrations apply weirdbin --remote --env production
bun x wrangler deploy --env production
```

## How it works

The app renders HTML with Hono JSX on a Cloudflare Worker. Drizzle defines the typed D1 catalog schema and generates its migrations. A custom SQL migration defines the SQLite FTS5 index and triggers that keep it in sync with published items. Search gives matches in titles and tags more weight than matches in page text; Rummage picks an eligible domain, then picks a find from that domain.

`GET /api/search?q=penguin` returns paginated JSON. Optional parameters are `from`, `to`, `page`, and `hide=labeled`. On the first website visit, a flashing images choice is saved in a cookie and can be changed under About. Search, Rummage, and direct links honor the preference. API requests without that cookie leave flashing finds out.

The next milestone adds a curator workflow and a reporting path. Scheduled crawling will use Cloudflare Workflows and Queues after that.

## License

The code is available under [MIT](LICENSE). This license does not grant rights to the Weirdbin name or wordmark. The [Lucide icons](src/ui/components/LUCIDE-LICENSE.txt) and [fonts](public/fonts) carry their own licenses.
