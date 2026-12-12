import { Hono } from "hono";
import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { getItem, MAX_QUERY_LENGTH, PAGE_SIZE, PREVIEW_ASSET_ORIGINS, PREVIEW_FRAME_ORIGIN, rummage, searchCatalog } from "./db/catalog";
import type { CatalogBindings } from "./db/catalog";
import type { SearchView } from "./types";
import { AboutPage } from "./ui/pages/about";
import { ErrorPage } from "./ui/pages/error";
import { FlashingPage } from "./ui/pages/flashing";
import { HomePage } from "./ui/pages/home";
import { ItemPage } from "./ui/pages/item";
import { SearchPage } from "./ui/pages/search";
import { aboutHref, flashingHref } from "./ui/urls";

type AppEnv = { Bindings: CatalogBindings };
type AppContext = Context<AppEnv>;

const app = new Hono<AppEnv>();
const flashingCookie = "weirdbin_flashing";

function hideLabeled(c: AppContext): boolean {
  return c.req.query("hide") === "labeled";
}

function flashingChoice(c: AppContext): "on" | "off" | undefined {
  const value = getCookie(c, flashingCookie);
  return value === "on" || value === "off" ? value : undefined;
}

function visibility(c: AppContext) {
  return { hideLabeled: hideLabeled(c), hideFlashing: flashingChoice(c) !== "on" };
}

function returnPath(value: unknown, origin: string): string {
  if (typeof value !== "string" || !value.startsWith("/") || !URL.canParse(value, origin)) return "/";
  const { origin: targetOrigin, pathname, search } = new URL(value, origin);
  if (targetOrigin !== origin || pathname.startsWith("//") || pathname === flashingHref) return "/";
  return pathname + search;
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

function find(c: AppContext, options: NonNullable<ReturnType<typeof searchOptions>>) {
  return searchCatalog(c.env, options.query, { ...options, ...visibility(c) }, { url: c.req.url, ctx: c.executionCtx });
}

app.use("*", async (c, next) => {
  const previewOrigins = PREVIEW_ASSET_ORIGINS.join(" ");
  c.header("Content-Security-Policy", `default-src 'self'; img-src 'self' ${previewOrigins}; media-src ${previewOrigins}; frame-src ${PREVIEW_FRAME_ORIGIN}; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`);
  c.header("Referrer-Policy", "no-referrer");
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Cache-Control", "no-store");
  await next();
});

app.get(flashingHref, (c) => {
  const hide = hideLabeled(c);
  return c.html(FlashingPage({ hideLabeled: hide, next: aboutHref(hide), choice: flashingChoice(c) }));
});

app.post(flashingHref, async (c) => {
  const { origin, protocol } = new URL(c.req.url);
  const { flashing, next } = await c.req.parseBody();
  if (flashing !== "on" && flashing !== "off") {
    return c.html(ErrorPage({ status: 400, hideLabeled: hideLabeled(c) }), 400);
  }

  setCookie(c, flashingCookie, flashing, {
    path: "/", httpOnly: true, secure: protocol === "https:", sameSite: "Lax", maxAge: 60 * 60 * 24 * 365,
  });
  return c.redirect(returnPath(next, origin), 303);
});

app.use("*", async (c, next) => {
  if (c.req.method === "GET" && !c.req.path.startsWith("/api/") && !flashingChoice(c)) {
    const { pathname, search } = new URL(c.req.url);
    return c.html(FlashingPage({ hideLabeled: hideLabeled(c), next: pathname + search }));
  }
  await next();
});

app.get("/", (c) => c.html(HomePage({ hideLabeled: hideLabeled(c) })));

app.get("/search", async (c) => {
  const options = searchOptions(c);
  if (!options) return c.html(ErrorPage({ status: 400, hideLabeled: hideLabeled(c) }), 400);

  const result = await find(c, options);
  return c.html(SearchPage({ ...options, ...result, pageSize: PAGE_SIZE }));
});

app.get("/api/search", async (c) => {
  const options = searchOptions(c);
  if (!options) return c.json({ error: "Invalid query, year range, or page." }, 400);

  const result = await find(c, options);
  return c.json({ ...options, ...result, pageSize: PAGE_SIZE });
});

app.get("/rummage", async (c) => {
  const view = visibility(c);
  const hide = view.hideLabeled;
  const exclude = c.req.query("exclude") ?? "";
  const id = await rummage(c.env.DB, view, exclude) ?? (exclude ? await rummage(c.env.DB, view, "") : null);
  if (!id) return c.html(SearchPage({
    query: "", hideLabeled: hide, results: [], total: 0, page: 1, pageSize: PAGE_SIZE, rummageEmpty: true,
  }));

  return c.redirect(`/i/${encodeURIComponent(id)}${hide ? "?hide=labeled" : ""}`, 303);
});

app.get("/i/:id", async (c) => {
  const view = visibility(c);
  const hide = view.hideLabeled;
  const result = await getItem(c.env, c.req.param("id"), view);
  if (!result) return c.html(ErrorPage({ status: 404, hideLabeled: hide }), 404);

  return c.html(ItemPage({ result, hideLabeled: hide }));
});

app.get("/go/:id", async (c) => {
  const view = visibility(c);
  const result = await getItem(c.env, c.req.param("id"), view);
  const destination = result?.linkStatus === "archived-only" ? result.archiveUrl : result?.url;
  if (!destination) return c.html(ErrorPage({ status: 404, hideLabeled: view.hideLabeled }), 404);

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
