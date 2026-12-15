import * as libsql from "@libsql/client/web";
import { env, exports } from "cloudflare:workers";
import { applyD1Migrations, createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import type { D1Migration } from "cloudflare:test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { searchCatalog } from "../src/db/catalog";
import type { SearchView } from "../src/types";

declare global {
  namespace Cloudflare {
    interface Env {
      DB: D1Database;
      TEST_MIGRATIONS: D1Migration[];
    }

    interface GlobalProps {
      mainModule: typeof import("../src/index");
    }
  }
}

async function search(query: string, options: Record<string, string> = {}): Promise<SearchView> {
  const response = await exports.default.fetch(`https://weirdbin.test/api/search?${new URLSearchParams({ q: query, ...options })}`);
  expect(response.status).toBe(200);
  return response.json();
}

function page(path: string, flashing = "off") {
  return exports.default.fetch(`https://weirdbin.test${path}`, {
    headers: { cookie: `weirdbin_flashing=${flashing}` }, redirect: "manual",
  });
}

async function addItem(
  id: string,
  title: string,
  options: { pending?: boolean; labels?: string[]; body?: string; year?: number; archive?: string; image?: string; url?: string; domain?: string } = {},
) {
  await env.DB.prepare(`INSERT INTO items (
    id, url, domain, title, year, body, source_kind, labels, evidence, status, reviewed_at, archive_url, link_status,
    preview_image_url
  ) VALUES (?, ?, ?, ?, ?, ?, 'project', ?, ?, ?, ?, ?, ?, ?)`)
    .bind(
      id, options.url ?? `https://${id}.example/`, options.domain ?? `${id}.example`, `Fixture: ${title}`,
      options.year ?? null, options.body ?? "", JSON.stringify(options.labels ?? []),
      options.pending ? "[]" : JSON.stringify([{ kind: "known-author", detail: "Test fixture evidence" }]),
      options.pending ? "pending" : "published", options.pending ? null : "2026-12-11",
      options.archive ?? null, options.archive ? "archived-only" : "live",
      options.image ?? null,
    ).run();
}

beforeEach(async () => {
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  await env.DB.prepare("DELETE FROM items").run();
  await env.DB.prepare("DELETE FROM item_reports").run();
});

describe("search and publication", () => {
  it("renders populated search and item pages from D1", async () => {
    await addItem("rendered", "Penguin project", { year: 2006 });

    const results = await page("/search?q=penguin");
    expect(results.status).toBe(200);
    expect(await results.text()).toContain("Fixture: Penguin project");

    const item = await page("/i/rendered");
    expect(item.status).toBe(200);
    const html = await item.text();
    expect(html).toContain("Fixture: Penguin project");
    expect(html).toContain("Sources");
    expect(html).not.toMatch(/Why we think a person made this|Checked by a person/);
  });

  it("searches approved text, supports literal phrases and stems, and weights titles", async () => {
    await addItem("title", "Penguin waddle");
    await addItem("body", "Bird notebook", { body: "A penguin walks somewhere else" });
    await addItem("phrase", "Other birds", { body: "We watched a penguin waddle" });
    await addItem("pending", "Penguin waddle", { pending: true });

    const [first, ...rest] = (await search("penguins")).results.map(({ id }) => id);
    expect(first).toBe("title");
    expect(rest.sort()).toEqual(["body", "phrase"]);
    expect((await search('"penguin waddle"')).results.map(({ id }) => id)).toEqual(["title", "phrase"]);
    expect((await search('*()"{}')).results).toEqual([]);
  });

  it("does not publish without evidence and removes rejected items from search and direct links", async () => {
    await addItem("review", "Penguin find", { pending: true });
    await expect(env.DB.prepare("UPDATE items SET status = 'published' WHERE id = 'review'").run()).rejects.toThrow();
    await env.DB.prepare(`UPDATE items SET status = 'published',
      evidence = '[{"kind":"known-author","detail":"Test fixture evidence"}]' WHERE id = 'review'`).run();
    const published = await search("penguin");
    expect(published.total).toBe(1);
    expect(published.results[0].reviewedAt).toBeNull();

    await env.DB.prepare("UPDATE items SET status = 'rejected' WHERE id = 'review'").run();
    expect((await search("penguin")).total).toBe(0);
    expect((await page("/i/review")).status).toBe(404);
    expect((await page("/go/review")).status).toBe(404);
  });

  it("applies year and label filters and rejects malformed options", async () => {
    await addItem("older", "Penguin find", { year: 2003 });
    await addItem("labeled", "Penguin find", { year: 2025, labels: ["shock"] });
    await addItem("undated", "Penguin find");

    expect((await search("penguin", { from: "2000", to: "2025", hide: "labeled" })).results.map(({ id }) => id)).toEqual(["older"]);
    expect((await search("penguin", { page: "2" })).total).toBe(3);
    const bad = await exports.default.fetch("https://weirdbin.test/api/search?q=penguin&page=NaN");
    expect(bad.status).toBe(400);
  });

  it("finds imported variants after individual listings without drawing them in Rummage", async () => {
    await addItem("individual", "Bird notebook", { body: "The penguin is back" });
    await addItem("variant", "Penguin");
    await env.DB.prepare("UPDATE items SET collection = 'meme-generator' WHERE id = 'variant'").run();

    expect((await search("penguin")).results.map(({ id }) => id)).toEqual(["individual", "variant"]);
    expect((await page("/i/variant")).status).toBe(200);
    expect((await page("/rummage")).headers.get("location")).toBe("/i/individual");
  });

  it("reuses successful bulk pages without bypassing flashing choices or new D1 removals", async () => {
    function resultSet(...rows: libsql.Value[][]): libsql.ResultSet {
      return {
        columns: [], columnTypes: [], rowsAffected: 0, lastInsertRowid: undefined, toJSON: () => rows,
        rows: rows.map(row => ({ length: row.length, ...Object.fromEntries(row.map((value, index) => [index, value])) })),
      };
    }

    const id = "snapshot-bird";
    const url = "https://bird.example/";
    const client = libsql.createClient({ url: "https://bulk.example" });
    const batch = vi.spyOn(client, "batch").mockResolvedValueOnce([
      resultSet([1]),
      resultSet([id, url, "bird.example", "Penguin", null, null, "", null, 2000, "other", '["flashing"]', "[]", null,
        null, "live", -1, 1]),
    ]).mockResolvedValue([resultSet([0]), resultSet()]);
    const open = vi.spyOn(libsql, "createClient").mockReturnValue(client);
    const bindings = { DB: env.DB, TURSO_URL: "https://bulk.example", TURSO_AUTH_TOKEN: "fixture" };

    async function find(hideFlashing = false) {
      const ctx = createExecutionContext();
      const page = await searchCatalog(bindings, "penguin", { hideFlashing, hideLabeled: false, page: 1 }, {
        ctx, url: "https://weirdbin.test/api/search",
      });
      await waitOnExecutionContext(ctx);
      return page;
    }

    try {
      expect((await find()).results.map(row => row.id)).toEqual([id]);
      expect((await find()).results.map(row => row.id)).toEqual([id]);
      expect(batch).toHaveBeenCalledTimes(1);
      expect(await find(true)).toEqual({ total: 0, results: [] });
      expect(batch).toHaveBeenCalledTimes(2);

      await addItem(id, "Penguin", { pending: true, url });
      await env.DB.prepare("UPDATE items SET status = 'rejected' WHERE id = ?").bind(id).run();
      expect(await find()).toEqual({ total: 0, results: [] });
      expect(batch).toHaveBeenCalledTimes(3);
    } finally {
      open.mockRestore();
      client.close();
    }
  });
});

describe("outbound navigation", () => {
  it("rummages among visible items and honors a previous find when another is available", async () => {
    await addItem("first", "First find");
    await addItem("second", "Second find");
    await addItem("labeled", "Labeled find", { labels: ["adult"] });
    await addItem("pending", "Pending find", { pending: true });

    const response = await page("/rummage?hide=labeled&exclude=first");
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/i/second?hide=labeled");
    expect((await page("/i/labeled?hide=labeled")).status).toBe(404);
    await env.DB.prepare("UPDATE items SET status = 'rejected' WHERE id = 'second'").run();
    const only = await page("/rummage?hide=labeled&exclude=first");
    expect(only.headers.get("location")).toBe("/i/first?hide=labeled");
  });

  it("does not give a domain with one find the same odds as a domain with many finds", async () => {
    await addItem("singleton", "Only find on its site");
    for (let index = 0; index < 24; index++) {
      await addItem(`shared-${index}`, "Find on a larger site", { domain: "shared.example" });
    }

    const draws = await Promise.all(Array.from({ length: 96 }, () => page("/rummage")));
    expect(draws.every(response => response.status === 303)).toBe(true);
    const singletons = draws.filter(response => response.headers.get("location") === "/i/singleton");
    // The old query made the singleton half the draw. It now has one of 25 slots.
    expect(singletons.length).toBeLessThan(27);
  });

  it("skips per-find confirmations and applies the flashing preference across routes", async () => {
    await addItem("archived", "Archived find", { labels: ["flashing"], archive: "https://archive.example/snapshot" });
    await addItem("shock", "Shock find", { labels: ["shock"] });

    expect((await search("find")).results.map(({ id }) => id)).toEqual(["shock"]);
    expect((await page("/rummage")).headers.get("location")).toBe("/i/shock");
    expect((await page("/i/archived")).status).toBe(404);
    expect((await page("/go/archived?confirmed=1")).status).toBe(404);
    expect((await page("/go/shock")).headers.get("location")).toBe("https://shock.example/");

    const go = await page("/go/archived", "on");
    expect(go.status).toBe(303);
    expect(go.headers.get("location")).toBe("https://archive.example/snapshot");
  });

  it("asks once and resumes the original request after saving the choice", async () => {
    const start = await exports.default.fetch("https://weirdbin.test/search?q=penguin");
    expect(await start.text()).toContain("Show flashing images?");

    const set = (next: string) => exports.default.fetch("https://weirdbin.test/preferences/flashing", {
      method: "POST", body: new URLSearchParams({ next, flashing: "off" }), redirect: "manual",
    });
    const saved = await set("/search?q=penguin");
    expect(saved.status).toBe(303);
    expect(saved.headers.get("location")).toBe("/search?q=penguin");
    expect(saved.headers.get("set-cookie")).toContain("weirdbin_flashing=off");
    expect((await set("//example.org")).headers.get("location")).toBe("/");
    expect(await (await page("/search?q=penguin")).text()).not.toContain("Show flashing images?");
  });

  it("returns link previews only from supported image hosts", async () => {
    await addItem("valid", "Penguin preview", { image: "https://i.ytimg.com/vi/DtpFPON_Bb8/hqdefault.jpg" });
    await addItem("unsupported", "Penguin preview", { image: "https://unsupported.example/image.jpg" });
    const { results } = await search("penguin");
    expect(results.map(({ previewImageUrl }) => previewImageUrl)).toEqual([
      "https://i.ytimg.com/vi/DtpFPON_Bb8/hqdefault.jpg", null,
    ]);
  });

  it("shows the matching Meme Generator variant without exposing labeled images", async () => {
    await addItem("meme-generator-12345", "Penguin macro", { url: "https://memegenerator.net/i/12345" });
    await addItem("mismatched", "Penguin macro", { url: "https://memegenerator.net/i/67890" });
    await addItem("meme-generator-67891", "Penguin macro", { url: "https://memegenerator.net/i/67891", labels: ["shock"] });

    const { results } = await search("penguin");
    expect(results.map(({ previewImageUrl }) => previewImageUrl)).toEqual([
      "https://memegenerator.net/i/12345.jpg", null, null,
    ]);
    const item = await page("/i/meme-generator-12345");
    expect(item.headers.get("Content-Security-Policy")).toContain("https://memegenerator.net");
    expect(await item.text()).toContain('src="https://memegenerator.net/i/12345.jpg"');
  });

  it("renders playable previews from supported sources and loads adult previews on request", async () => {
    const giphy = "https://media.giphy.com/media/148ujdR19pIXWU/giphy.mp4";
    const gif = "https://i.kym-cdn.com/example/preview.gif";
    const youtube = "https://www.youtube-nocookie.com/embed/AWOyEIuVzzQ";
    await addItem("giphy", "Penguin preview", { url: "https://giphy.com/gifs/148ujdR19pIXWU" });
    await addItem("giphy-article", "Penguin preview", { image: "https://giphy.com/gifs/penguin-148ujdR19pIXWU" });
    await addItem("gif", "Penguin preview", { image: gif });
    await addItem("youtube", "Penguin preview", { url: "https://www.youtube.com/watch?v=AWOyEIuVzzQ" });
    await addItem("article", "Penguin preview", { image: "https://youtu.be/AWOyEIuVzzQ" });
    await addItem("adult", "Penguin preview", { labels: ["adult"], url: "https://giphy.com/gifs/separate" });
    await addItem("adult-shock", "Penguin preview", { labels: ["adult", "shock"], url: "https://giphy.com/gifs/hidden" });
    await addItem("flashing", "Penguin preview", { labels: ["flashing"], url: "https://media.giphy.com/media/flashing/preview.webm" });
    await addItem("unsupported-video", "Penguin preview", { url: "https://unsupported.example/preview.mp4" });

    const { results } = await search("penguin");
    const playable = Object.fromEntries(results.map(result => [result.id, result.previewPlayback]));
    expect(playable).toEqual({
      giphy: { kind: "video", url: giphy },
      "giphy-article": { kind: "video", url: giphy },
      gif: { kind: "gif", url: gif },
      youtube: { kind: "embed", url: expect.stringContaining(youtube) },
      article: { kind: "embed", url: expect.stringContaining(youtube) },
      adult: { kind: "video", url: "https://media.giphy.com/media/separate/giphy.mp4" },
      "adult-shock": null,
      "unsupported-video": null,
    });
    const cards = await page("/search?q=penguin");
    expect(cards.headers.get("Content-Security-Policy")).toContain("frame-src https://www.youtube-nocookie.com");
    const searchHtml = await cards.text();
    expect(searchHtml).toContain('data-preview-kind="video"');
    const adultPreview = /<details class="preview-disclosure"><summary>Show adult preview<\/summary><template>.*?src="https:\/\/media\.giphy\.com\/media\/separate\/giphy_s\.gif".*?<\/template>/s;
    expect(searchHtml).toMatch(adultPreview);
    expect(await (await page("/i/youtube")).text()).toContain('data-preview-kind="embed"');
    expect(await (await page("/i/flashing", "on")).text()).toContain('data-preview-kind="video"');
    expect((await page("/i/flashing")).status).toBe(404);
    expect(await (await page("/i/adult")).text()).toMatch(adultPreview);
    expect((await page("/i/adult?hide=labeled")).status).toBe(404);
    expect(await (await page("/i/adult-shock")).text()).not.toContain("Show adult preview");
  });
});

describe("catalog progress and reports", () => {
  it("shows the public progress snapshot and distinguishes configured previews from sample checks", async () => {
    const response = await exports.default.fetch("https://weirdbin.test/progress");
    const html = await response.text();
    expect(response.status).toBe(200);
    expect(html).toContain("Flashpoint Archive");
    expect(html).toContain("Previews reachable in sample");

    const raw = await exports.default.fetch("https://weirdbin.test/api/progress");
    const data = await raw.json<{ sources: { indexed: number; configured: number; checked: number; working: number }[] }>();
    expect(raw.status).toBe(200);
    expect(data.sources.every(row => row.working <= row.checked && row.checked <= row.configured && row.configured <= row.indexed)).toBe(true);
  });

  it("queues reports privately, folds repeat flags into the open report, and leaves finds published", async () => {
    await addItem("penguin", "Penguin", { body: "A penguin find" });
    expect(await (await page("/search?q=penguin")).text()).toContain('/i/penguin/report');
    expect(await (await page("/i/penguin/report")).text()).toContain("This appears AI-generated");

    function report(id: string, reason: string, origin = "https://weirdbin.test", note = "Public source link") {
      return exports.default.fetch(`https://weirdbin.test/i/${id}/report`, {
        method: "POST", redirect: "manual", headers: { origin, cookie: "weirdbin_flashing=off" },
        body: new URLSearchParams({ reason, note }),
      });
    }

    expect((await report("penguin", "wrong-listing", "https://other.example")).status).toBe(403);
    expect((await report("penguin", "other")).status).toBe(400);
    expect((await report("penguin", "wrong-listing", "https://weirdbin.test", "a".repeat(301))).status).toBe(400);
    expect((await report("missing", "wrong-listing")).status).toBe(404);

    const sent = await report("penguin", "wrong-listing");
    expect(sent.status).toBe(303);
    expect(await (await page(sent.headers.get("location")!)).text()).toContain("Report received");
    expect((await report("penguin", "wrong-listing")).status).toBe(303);
    expect(await env.DB.prepare("SELECT item_id, reason, note FROM item_reports").all()).toMatchObject({
      results: [{ item_id: "penguin", reason: "wrong-listing", note: "Public source link" }],
    });
    expect(await (await page("/i/penguin")).text()).not.toContain("Public source link");
    expect((await search("penguin")).total).toBe(1);
  });
});
