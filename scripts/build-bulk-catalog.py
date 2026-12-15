#!/usr/bin/env python3
"""Build a Turso SQLite snapshot from Weirdbin's public collection batches."""

import argparse
import base64
import csv
import hashlib
import json
import re
import sqlite3
import xml.etree.ElementTree as ET
from collections import Counter
from contextlib import closing
from pathlib import Path
from urllib.parse import unquote


KYM_ENTRY = re.compile(r"https://knowyourmeme\.com/memes/[^?#\s]+")
KYM_COVER = re.compile(r"https://i\.kym-cdn\.com/entries/icons/original/(\d{3})/(\d{3})/(\d{3})/([^/?#]+)")
KYM_PLACEHOLDERS = {f"{name}.{ext}" for name in ("default", "missing", "placeholder") for ext in ("jpg", "png")}
KYM_REVIEW_TERMS = re.compile(
    r"\b(?:a\s*i\s+(?:generated|art|slop|voices?|covers?|images?|videos?)|artificial\s+intelligence|"
    r"deep\s*(?:dream|fakes?)|midjourney|dall\s*e|stable\s+diffusion|generative\s+ai|"
    r"chatgpt|gan\s+generated|faceapp|this\s+(?:person|cat|horse)\s+does\s+not\s+exist|"
    r"(?:jumpscares?|jump\s+scares?|screamers?|gore|shock\s+sites?|nsfw|hentai|porn|rule\s+34))\b", re.I,
)


def fingerprint(value):
    return base64.b64encode(hashlib.sha256(value.encode("utf-8")).digest()).decode("ascii")


def add_kym_covers(db, csv_path, sitemap_path):
    with csv_path.open(encoding="utf-8-sig", newline="") as stream:
        rows = list(csv.DictReader(stream))
    titles = Counter(row["title"] for row in rows)
    urls = Counter(row["full_url"] for row in rows)
    ids = Counter(row["entry_id"] for row in rows)
    sitemap = ET.parse(sitemap_path)
    current_urls = {node.text.strip() for node in sitemap.findall("./{*}url/{*}loc") if node.text}
    if not current_urls:
        raise ValueError("The Know Your Meme sitemap contains no entry URLs")
    eligible = dict(db.execute("""SELECT title, id FROM items WHERE collection = 'kym'
        AND status = 'published' AND preview_image_url IS NULL AND json_array_length(labels) = 0"""))

    updates = []
    for row in rows:
        title, source, entry_id, image = (row[key] for key in ("title", "full_url", "entry_id", "image_url"))
        if title not in eligible or titles[title] != 1 or urls[source] != 1 or ids[entry_id] != 1:
            continue
        if source not in current_urls or not KYM_ENTRY.fullmatch(source) or not re.fullmatch(r"[0-9]+", entry_id):
            continue

        cover = KYM_COVER.fullmatch(image)
        if not cover or int("".join(cover.groups()[:3])) != int(entry_id):
            continue
        filename = unquote(cover[4]).casefold()
        if filename in KYM_PLACEHOLDERS:
            continue
        for_review = re.sub(r"[\W_]+", " ", unquote(f"{title} {source} {filename}"))
        if KYM_REVIEW_TERMS.search(for_review):
            continue

        updates.append((image, source, eligible[title]))

    cursor = db.executemany("""UPDATE items SET preview_image_url = ?,
        evidence = json_insert(evidence, '$[#]', json_object(
            'kind', 'other', 'url', ?, 'detail', 'Encyclopedia entry and cover at Know Your Meme.'
        )) WHERE id = ?""", updates)
    return cursor.rowcount


def add_flashpoint_screenshots(db, source_path):
    db.execute("ATTACH DATABASE ? AS flashpoint", (f"{source_path.resolve().as_uri()}?mode=ro",))
    try:
        with db:
            updated = db.execute("""UPDATE items SET
                preview_image_url = 'https://infinity.unstable.life/images/' || game.screenshotPath || '?type=jpg'
                FROM flashpoint.game AS game
                WHERE items.id = 'flashpoint-' || game.id AND items.collection = 'flashpoint'
                    AND items.status = 'published' AND items.preview_image_url IS NULL
                    AND json_array_length(items.labels) = 1 AND json_extract(items.labels, '$[0]') = 'flashing'
                    AND game.screenshotPath = 'Screenshots/' || substr(game.id, 1, 2) || '/'
                        || substr(game.id, 3, 2) || '/' || game.id || '.png'
                    AND '; ' || lower(game.tagsStr) || ';' NOT LIKE '%; adult;%'
                    AND game.extreme = 0 AND game.broken = 0""")
        return updated.rowcount
    finally:
        db.execute("DETACH DATABASE flashpoint")


def build(db, batches, overrides, kym_covers=None, flashpoint_screenshots=None):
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
        if kym_covers:
            updated = add_kym_covers(db, *kym_covers)
            print(f"{updated:,} Know Your Meme previews matched to public entries")
        db.create_function("fingerprint", 1, fingerprint, deterministic=True)
        db.execute("ALTER TABLE items ADD COLUMN id_hash TEXT NOT NULL DEFAULT ''")
        db.execute("ALTER TABLE items ADD COLUMN url_hash TEXT NOT NULL DEFAULT ''")
        db.execute("UPDATE items SET id_hash = fingerprint(id), url_hash = fingerprint(url)")
        db.execute("INSERT INTO item_search(item_search) VALUES ('optimize')")
        db.execute("INSERT INTO item_search(item_search) VALUES ('integrity-check')")

    if flashpoint_screenshots:
        updated = add_flashpoint_screenshots(db, flashpoint_screenshots)
        print(f"{updated:,} Flashpoint still previews matched by archive ID")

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
    parser.add_argument("--kym-covers", type=Path, nargs=2, metavar=("CSV", "SITEMAP"),
                        help="Add covers using a public Know Your Meme CSV and current sitemap")
    parser.add_argument("--flashpoint-screenshots", type=Path, metavar="SQLITE",
                        help="Fill missing still previews for flashing-labeled Flashpoint finds")
    args = parser.parse_args()

    overrides = []
    if args.overrides:
        [query] = json.loads(args.overrides.read_text(encoding="utf-8"))
        if not query["success"]:
            raise ValueError("D1 override query failed")
        overrides = query["results"]

    args.output.touch(mode=0o600, exist_ok=False)
    try:
        with closing(sqlite3.connect(args.output, uri=True)) as db:
            total = build(db, args.batches, overrides, args.kym_covers, args.flashpoint_screenshots)
    except BaseException:
        args.output.unlink()
        raise
    print(f"{total:,} published bulk listings in {args.output}")


if __name__ == "__main__":
    main()
