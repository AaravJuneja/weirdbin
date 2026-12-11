import { env, exports } from "cloudflare:workers";
import { applyD1Migrations } from "cloudflare:test";
import type { D1Migration } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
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

async function addItem(
  id: string,
  title: string,
  options: { pending?: boolean; labels?: string[]; body?: string; year?: number; archive?: string } = {},
) {
  await env.DB.prepare(`INSERT INTO items (
    id, url, domain, title, year, body, source_kind, labels, evidence, status, reviewed_at, archive_url, link_status
  ) VALUES (?, ?, ?, ?, ?, ?, 'project', ?, ?, ?, ?, ?, ?)`)
    .bind(
      id, `https://${id}.example/`, `${id}.example`, `Fixture: ${title}`,
      options.year ?? null, options.body ?? "", JSON.stringify(options.labels ?? []),
      options.pending ? "[]" : JSON.stringify([{ kind: "known-author", detail: "Test fixture evidence" }]),
      options.pending ? "pending" : "published", options.pending ? null : "2026-12-11",
      options.archive ?? null, options.archive ? "archived-only" : "live",
    ).run();
}

beforeEach(async () => {
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  await env.DB.prepare("DELETE FROM items").run();
});

describe("search and publication", () => {
  it("renders populated search and item pages from D1", async () => {
    await addItem("rendered", "Penguin project", { year: 2006 });

    const results = await exports.default.fetch("https://weirdbin.test/search?q=penguin");
    expect(results.status).toBe(200);
    expect(await results.text()).toContain("Fixture: Penguin project");

    const item = await exports.default.fetch("https://weirdbin.test/i/rendered");
    expect(item.status).toBe(200);
    expect(await item.text()).toContain("Fixture: Penguin project");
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
    await env.DB.prepare(`UPDATE items SET status = 'published', reviewed_at = '2026-12-11',
      evidence = '[{"kind":"known-author","detail":"Test fixture evidence"}]' WHERE id = 'review'`).run();
    expect((await search("penguin")).total).toBe(1);

    await env.DB.prepare("UPDATE items SET status = 'rejected' WHERE id = 'review'").run();
    expect((await search("penguin")).total).toBe(0);
    expect((await exports.default.fetch("https://weirdbin.test/i/review")).status).toBe(404);
    expect((await exports.default.fetch("https://weirdbin.test/go/review")).status).toBe(404);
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
});

describe("outbound navigation", () => {
  it("rummages among visible items and honors a previous find when another is available", async () => {
    await addItem("first", "First find");
    await addItem("second", "Second find");
    await addItem("labeled", "Labeled find", { labels: ["adult"] });
    await addItem("pending", "Pending find", { pending: true });

    const response = await exports.default.fetch("https://weirdbin.test/rummage?hide=labeled&exclude=first", { redirect: "manual" });
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/i/second?hide=labeled");
    expect((await exports.default.fetch("https://weirdbin.test/i/labeled?hide=labeled")).status).toBe(404);
  });

  it("shows a confirmation before redirecting labeled finds to their approved archive", async () => {
    await addItem("archived", "Archived find", { labels: ["flashing"], archive: "https://archive.example/snapshot" });

    const confirm = await exports.default.fetch("https://weirdbin.test/go/archived", { redirect: "manual" });
    expect(confirm.status).toBe(200);
    expect(await confirm.text()).toContain("/go/archived?confirmed=1");
    expect(confirm.headers.get("content-security-policy")).toContain("default-src 'self'");

    const go = await exports.default.fetch("https://weirdbin.test/go/archived?confirmed=1", { redirect: "manual" });
    expect(go.status).toBe(303);
    expect(go.headers.get("location")).toBe("https://archive.example/snapshot");
  });
});
