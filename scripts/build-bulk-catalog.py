#!/usr/bin/env python3
"""Build a Turso SQLite snapshot from Weirdbin's public collection batches."""

import argparse
import base64
import hashlib
import json
import sqlite3
from contextlib import closing
from pathlib import Path


def fingerprint(value):
    return base64.b64encode(hashlib.sha256(value.encode("utf-8")).digest()).decode("ascii")


def build(db, batches, overrides):
    db.execute("PRAGMA journal_mode = WAL")
    migrations = Path(__file__).resolve().parents[1] / "migrations"
    for migration in sorted(migrations.glob("*.sql")):
        db.executescript(migration.read_text(encoding="utf-8"))
    for batch in batches:
        db.executescript("BEGIN;\n" + batch.read_text(encoding="utf-8") + "\nCOMMIT;")

    with db:
        if db.execute("SELECT 1 FROM items WHERE collection IS NULL OR status <> 'published'").fetchone():
            raise ValueError("Snapshot inputs must contain only published bulk collections")
        db.executemany("DELETE FROM items WHERE id = ? OR url = ?", ((row["id"], row["url"]) for row in overrides))
        db.create_function("fingerprint", 1, fingerprint, deterministic=True)
        db.execute("ALTER TABLE items ADD COLUMN id_hash TEXT NOT NULL DEFAULT ''")
        db.execute("ALTER TABLE items ADD COLUMN url_hash TEXT NOT NULL DEFAULT ''")
        db.execute("UPDATE items SET id_hash = fingerprint(id), url_hash = fingerprint(url)")
        db.execute("INSERT INTO item_search(item_search) VALUES ('optimize')")
        db.execute("INSERT INTO item_search(item_search) VALUES ('integrity-check')")

    db.execute("VACUUM")
    if db.execute("PRAGMA quick_check").fetchone() != ("ok",):
        raise ValueError("Snapshot failed SQLite integrity check")
    db.execute("PRAGMA wal_checkpoint(TRUNCATE)")
    return db.execute("SELECT count(*) FROM items").fetchone()[0]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Path to a new SQLite file")
    parser.add_argument("batches", type=Path, nargs="+", help="Public collection SQL batches, in import order")
    parser.add_argument("--overrides", type=Path, help="JSON output from the D1 override query")
    args = parser.parse_args()

    overrides = []
    if args.overrides:
        [query] = json.loads(args.overrides.read_text(encoding="utf-8"))
        if not query["success"]:
            raise ValueError("D1 override query failed")
        overrides = query["results"]

    args.output.touch(mode=0o600, exist_ok=False)
    try:
        with closing(sqlite3.connect(args.output)) as db:
            total = build(db, args.batches, overrides)
    except BaseException:
        args.output.unlink()
        raise
    print(f"{total:,} published bulk listings in {args.output}")


if __name__ == "__main__":
    main()
