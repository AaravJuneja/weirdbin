import { Hono } from "hono";
import type { Context } from "hono";
import { getItem, MAX_QUERY_LENGTH, PAGE_SIZE, rummage, searchCatalog } from "./db/catalog";
import type { SearchView } from "./types";
import { AboutPage } from "./ui/pages/about";
import { ConfirmPage } from "./ui/pages/confirm";
import { ErrorPage } from "./ui/pages/error";
import { HomePage } from "./ui/pages/home";
import { ItemPage } from "./ui/pages/item";
import { SearchPage } from "./ui/pages/search";

type AppEnv = { Bindings: { DB: D1Database } };
type AppContext = Context<AppEnv>;

const app = new Hono<AppEnv>();

function hideLabeled(c: AppContext): boolean {
  return c.req.query("hide") === "labeled";
}

function searchOptions(c: AppContext): Pick<SearchView, "query" | "from" | "to" | "page" | "hideLabeled"> | null {
  const rawQuery = c.req.query("q") ?? "";
  const fromParam = c.req.query("from");
  const toParam = c.req.query("to");
  const pageParam = c.req.query("page");
  const yearLimit = new Date().getUTCFullYear();

  const from = fromParam ? Number(fromParam) : undefined;
  const to = toParam ? Number(toParam) : undefined;
  const page = pageParam ? Number(pageParam) : 1;
  for (const [raw, year] of [[fromParam, from], [toParam, to]] as const) {
    if (year !== undefined && (!/^\d{4}$/.test(raw ?? "") || year < 1900 || year > yearLimit)) return null;
  }
  if (from !== undefined && to !== undefined && from > to) return null;
  if (rawQuery.length > MAX_QUERY_LENGTH || (pageParam && !/^\d+$/.test(pageParam)) ||
    page < 1 || !Number.isSafeInteger(page * PAGE_SIZE)) return null;

  return { query: rawQuery.trim(), from, to, page, hideLabeled: hideLabeled(c) };
}

app.use("*", async (c, next) => {
  c.header("Content-Security-Policy", "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  c.header("Referrer-Policy", "no-referrer");
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Cache-Control", "no-store");
  await next();
});

app.get("/", (c) => c.html(HomePage({ hideLabeled: hideLabeled(c) })));

app.get("/search", async (c) => {
  const options = searchOptions(c);
  if (!options) return c.html(ErrorPage({ status: 400, hideLabeled: hideLabeled(c) }), 400);

  const result = await searchCatalog(c.env.DB, options.query, options);
  return c.html(SearchPage({ ...options, ...result, pageSize: PAGE_SIZE }));
});

app.get("/api/search", async (c) => {
  const options = searchOptions(c);
  if (!options) return c.json({ error: "Invalid query, year range, or page." }, 400);

  const result = await searchCatalog(c.env.DB, options.query, options);
  return c.json({ ...options, ...result, pageSize: PAGE_SIZE });
});

app.get("/rummage", async (c) => {
  const hide = hideLabeled(c);
  const exclude = c.req.query("exclude") ?? "";
  const id = await rummage(c.env.DB, hide, exclude) ?? (exclude ? await rummage(c.env.DB, hide, "") : null);
  if (!id) return c.html(SearchPage({
    query: "", hideLabeled: hide, results: [], total: 0, page: 1, pageSize: PAGE_SIZE, rummageEmpty: true,
  }));

  return c.redirect(`/i/${encodeURIComponent(id)}${hide ? "?hide=labeled" : ""}`, 303);
});

app.get("/i/:id", async (c) => {
  const hide = hideLabeled(c);
  const result = await getItem(c.env.DB, c.req.param("id"), hide);
  if (!result) return c.html(ErrorPage({ status: 404, hideLabeled: hide }), 404);

  return c.html(ItemPage({ result, hideLabeled: hide }));
});

app.get("/go/:id", async (c) => {
  const hide = hideLabeled(c);
  const result = await getItem(c.env.DB, c.req.param("id"), hide);
  const destination = result?.linkStatus === "archived-only" ? result.archiveUrl : result?.url;
  if (!result || !destination) return c.html(ErrorPage({ status: 404, hideLabeled: hide }), 404);

  if (result.labels.length && c.req.query("confirmed") !== "1") {
    return c.html(ConfirmPage({ result, hideLabeled: hide }));
  }
  return c.redirect(destination, 303);
});

app.get("/about", (c) => c.html(AboutPage({ hideLabeled: hideLabeled(c) })));

app.notFound((c) => c.html(ErrorPage({ status: 404, hideLabeled: hideLabeled(c) }), 404));
app.onError((error, c) => {
  console.error("Request failed", error);
  if (c.req.path.startsWith("/api/")) return c.json({ error: "Search failed. Try again." }, 500);
  return c.html(ErrorPage({ status: 500, hideLabeled: hideLabeled(c) }), 500);
});

export default app;
