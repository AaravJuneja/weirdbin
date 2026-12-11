DROP INDEX `items_published_domain`;--> statement-breakpoint
ALTER TABLE `items` ADD `collection` text;--> statement-breakpoint
CREATE INDEX `items_rummage_domain` ON `items` (`domain`) WHERE "items"."status" = 'published' AND "items"."collection" IS NULL;