CREATE TABLE `item_reports` (
	`id` integer PRIMARY KEY NOT NULL,
	`item_id` text NOT NULL,
	`reason` text NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`resolved_at` integer,
	CONSTRAINT "item_reports_reason" CHECK("item_reports"."reason" IN ('ai-generated', 'wrong-listing', 'duplicate', 'broken-preview')),
	CONSTRAINT "item_reports_note" CHECK(length("item_reports"."note") <= 300)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `item_reports_open` ON `item_reports` (`item_id`,`reason`) WHERE "item_reports"."resolved_at" IS NULL;--> statement-breakpoint
CREATE INDEX `item_reports_created` ON `item_reports` (`created_at`);