CREATE TABLE `__new_items` (
	`row_id` integer PRIMARY KEY NOT NULL,
	`id` text NOT NULL,
	`url` text NOT NULL,
	`domain` text NOT NULL,
	`title` text NOT NULL,
	`curator_note` text,
	`preview_image_url` text,
	`tags` text DEFAULT '' NOT NULL,
	`body` text DEFAULT '' NOT NULL,
	`found_by` text,
	`year` integer,
	`source_kind` text NOT NULL,
	`labels` text DEFAULT '[]' NOT NULL,
	`evidence` text DEFAULT '[]' NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`reviewed_at` text,
	`archive_url` text,
	`link_status` text DEFAULT 'live' NOT NULL,
	CONSTRAINT "item_title" CHECK(length(trim("__new_items"."title")) > 0),
	CONSTRAINT "item_year" CHECK("__new_items"."year" BETWEEN 1900 AND 9999),
	CONSTRAINT "item_source_kind" CHECK("__new_items"."source_kind" IN (
    'personal-site', 'forum', 'wiki', 'blog', 'flash', 'gallery', 'project', 'video', 'other'
  )),
	CONSTRAINT "item_labels" CHECK(json_valid("__new_items"."labels") AND json_type("__new_items"."labels") = 'array'),
	CONSTRAINT "item_evidence" CHECK(json_valid("__new_items"."evidence") AND json_type("__new_items"."evidence") = 'array'),
	CONSTRAINT "item_status" CHECK("__new_items"."status" IN ('pending', 'published', 'rejected')),
	CONSTRAINT "item_link_status" CHECK("__new_items"."link_status" IN ('live', 'archived-only')),
	CONSTRAINT "item_archive_required" CHECK("__new_items"."link_status" = 'live' OR "__new_items"."archive_url" IS NOT NULL),
	CONSTRAINT "item_evidence_required" CHECK("__new_items"."status" <> 'published' OR json_array_length("__new_items"."evidence") > 0)
);
--> statement-breakpoint
INSERT INTO `__new_items`("row_id", "id", "url", "domain", "title", "curator_note", "preview_image_url", "tags", "body", "found_by", "year", "source_kind", "labels", "evidence", "status", "reviewed_at", "archive_url", "link_status") SELECT "row_id", "id", "url", "domain", "title", "curator_note", "preview_image_url", "tags", "body", "found_by", "year", "source_kind", "labels", "evidence", "status", "reviewed_at", "archive_url", "link_status" FROM `items`;--> statement-breakpoint
DROP TABLE `items`;--> statement-breakpoint
ALTER TABLE `__new_items` RENAME TO `items`;--> statement-breakpoint
CREATE UNIQUE INDEX `items_id_unique` ON `items` (`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `items_url_unique` ON `items` (`url`);--> statement-breakpoint
CREATE INDEX `items_published_domain` ON `items` (`domain`) WHERE "items"."status" = 'published';
--> statement-breakpoint
CREATE TRIGGER items_search_insert AFTER INSERT ON items WHEN NEW.status = 'published' BEGIN
  INSERT INTO item_search(rowid, title, tags, curator_note, body)
  VALUES (NEW.row_id, NEW.title, NEW.tags, NEW.curator_note, NEW.body);
END;
--> statement-breakpoint
CREATE TRIGGER items_search_update AFTER UPDATE OF status, title, tags, curator_note, body ON items
WHEN OLD.status = 'published' OR NEW.status = 'published' BEGIN
  DELETE FROM item_search WHERE rowid = OLD.row_id AND OLD.status = 'published';
  INSERT INTO item_search(rowid, title, tags, curator_note, body)
  SELECT NEW.row_id, NEW.title, NEW.tags, NEW.curator_note, NEW.body WHERE NEW.status = 'published';
END;
--> statement-breakpoint
CREATE TRIGGER items_search_delete AFTER DELETE ON items WHEN OLD.status = 'published' BEGIN
  DELETE FROM item_search WHERE rowid = OLD.row_id;
END;
--> statement-breakpoint
DELETE FROM item_search;
--> statement-breakpoint
INSERT INTO item_search(rowid, title, tags, curator_note, body)
SELECT row_id, title, tags, curator_note, body FROM items WHERE status = 'published';
