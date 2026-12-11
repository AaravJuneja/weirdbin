CREATE VIRTUAL TABLE item_search USING fts5(
  title, tags, curator_note, body,
  tokenize = 'porter unicode61'
);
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
