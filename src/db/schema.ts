import { sql, type SQLWrapper } from "drizzle-orm";
import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { Evidence, Label, ReportReason, SourceKind } from "../types";

export const bulkOverridePredicate = (table: { collection: SQLWrapper; status: SQLWrapper }) =>
  sql`(${table.collection} IS NULL OR ${table.status} <> 'published')`;

export const items = sqliteTable("items", {
  rowId: integer("row_id").primaryKey(),
  id: text().notNull().unique(),
  url: text().notNull().unique(),
  domain: text().notNull(),
  title: text().notNull(),
  curatorNote: text("curator_note"),
  previewImageUrl: text("preview_image_url"),
  tags: text().notNull().default(""),
  body: text().notNull().default(""),
  foundBy: text("found_by"),
  year: integer(),
  sourceKind: text("source_kind").$type<SourceKind>().notNull(),
  labels: text({ mode: "json" }).$type<Label[]>().notNull().default([]),
  evidence: text({ mode: "json" }).$type<Evidence[]>().notNull().default([]),
  status: text({ enum: ["pending", "published", "rejected"] }).notNull().default("pending"),
  reviewedAt: text("reviewed_at"),
  archiveUrl: text("archive_url"),
  linkStatus: text("link_status", { enum: ["live", "archived-only"] }).notNull().default("live"),
  collection: text(),
}, (table) => [
  index("items_rummage_domain").on(table.domain)
    .where(sql`${table.status} = 'published' AND ${table.collection} IS NULL`),
  index("items_bulk_overrides").on(table.id, table.url).where(bulkOverridePredicate(table)),
  check("item_title", sql`length(trim(${table.title})) > 0`),
  check("item_year", sql`${table.year} BETWEEN 1900 AND 9999`),
  check("item_source_kind", sql`${table.sourceKind} IN (
    'personal-site', 'forum', 'wiki', 'blog', 'flash', 'gallery', 'project', 'video', 'other'
  )`),
  check("item_labels", sql`json_valid(${table.labels}) AND json_type(${table.labels}) = 'array'`),
  check("item_evidence", sql`json_valid(${table.evidence}) AND json_type(${table.evidence}) = 'array'`),
  check("item_status", sql`${table.status} IN ('pending', 'published', 'rejected')`),
  check("item_link_status", sql`${table.linkStatus} IN ('live', 'archived-only')`),
  check("item_archive_required", sql`${table.linkStatus} = 'live' OR ${table.archiveUrl} IS NOT NULL`),
  check("item_evidence_required", sql`${table.status} <> 'published' OR json_array_length(${table.evidence}) > 0`),
]);

// A report can refer to an item that only exists in the bulk snapshot.
export const itemReports = sqliteTable("item_reports", {
  id: integer().primaryKey(),
  itemId: text("item_id").notNull(),
  reason: text().$type<ReportReason>().notNull(),
  note: text().notNull().default(""),
  createdAt: integer("created_at").notNull().default(sql`(unixepoch())`),
  resolvedAt: integer("resolved_at"),
}, (table) => [
  uniqueIndex("item_reports_open").on(table.itemId, table.reason).where(sql`${table.resolvedAt} IS NULL`),
  index("item_reports_created").on(table.createdAt),
  check("item_reports_reason", sql`${table.reason} IN ('ai-generated', 'wrong-listing', 'duplicate', 'broken-preview')`),
  check("item_reports_note", sql`length(${table.note}) <= 300`),
]);
