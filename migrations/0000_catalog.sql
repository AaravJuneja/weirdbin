CREATE TABLE `items` (
	`row_id` integer PRIMARY KEY NOT NULL,
	`id` text NOT NULL,
	`url` text NOT NULL,
	`domain` text NOT NULL,
	`title` text NOT NULL,
	`curator_note` text,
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
	CONSTRAINT "item_title" CHECK(length(trim("items"."title")) > 0),
	CONSTRAINT "item_year" CHECK("items"."year" BETWEEN 1900 AND 9999),
	CONSTRAINT "item_source_kind" CHECK("items"."source_kind" IN (
    'personal-site', 'forum', 'wiki', 'blog', 'flash', 'gallery', 'project', 'video', 'other'
  )),
	CONSTRAINT "item_labels" CHECK(json_valid("items"."labels") AND json_type("items"."labels") = 'array'),
	CONSTRAINT "item_evidence" CHECK(json_valid("items"."evidence") AND json_type("items"."evidence") = 'array'),
	CONSTRAINT "item_status" CHECK("items"."status" IN ('pending', 'published', 'rejected')),
	CONSTRAINT "item_link_status" CHECK("items"."link_status" IN ('live', 'archived-only')),
	CONSTRAINT "item_archive_required" CHECK("items"."link_status" = 'live' OR "items"."archive_url" IS NOT NULL),
	CONSTRAINT "item_review_required" CHECK("items"."status" <> 'published' OR (
    datetime("items"."reviewed_at") IS NOT NULL AND json_array_length("items"."evidence") > 0
  ))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `items_id_unique` ON `items` (`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `items_url_unique` ON `items` (`url`);--> statement-breakpoint
CREATE INDEX `items_published_domain` ON `items` (`domain`) WHERE "items"."status" = 'published';