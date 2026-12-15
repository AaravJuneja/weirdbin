#!/usr/bin/env python3
"""Prepare replayable D1 imports from Weirdbin's public collection snapshots."""

import argparse
import csv
import hashlib
import io
import json
import re
import sqlite3
import tarfile
import zipfile
from collections import Counter
from functools import partial
from html import unescape
from itertools import batched
from pathlib import Path
from urllib.parse import quote, urlencode, urlsplit


MEME_GENERATOR = "https://www.loc.gov/item/2018655320/"
GIFS = "https://www.loc.gov/item/2018655319/"
KYM = "https://www.kaggle.com/datasets/podsyp/a-lot-of-memes-info-stats"
OLD = "https://baccyflap.com/mus/oldlinks/"
MONKEON = "https://www.monkeon.co.uk/90s-web-humor-button/"
CURLIE = "https://curlie.org/en/"
FLASHPOINT = "https://flashpointarchive.org/view?id="
FLASHPOINT_IMAGES = "https://infinity.unstable.life/images/"
DIRECTORIES = {
    "jaup": "Just Another Useless Page",
    "vistar": "Vistar’s Weird Site of the Day",
    "b95": "The Bottom 95% of All Websites",
    "strange": "Pretty Strange Sites",
}
DIRECTORY_ROW = re.compile(r"(?m)^([0-9]+);(?=(?:\d{4}-\d{2}-\d{2};)?https?://)")
GENERATED = re.compile(
    r"\b(?:this (?:person|cat|horse) does not exist|deepdream|deep dream|dall.e|midjourney|"
    r"stable diffusion|ai.generated|gan.generated|ai.slop|deepfake[sd]?)\b", re.I
)
WARNING_WORDS = {
    "adult": re.compile(r"\b(?:nsfw|porn(?:ography|ographic)?|hentai|explicit sex|sexual content|naked|nudity|rule 34)\b", re.I),
    "shock": re.compile(r"\b(?:gore|gory|shock site|strong violence|beheading|screamer|jumpscare)\b", re.I),
    "flashing": re.compile(r"\b(?:epilep[st]\w*|strobe|rapid flashing|flashing lights|seizure warning)\b", re.I),
}
INSERT = """INSERT INTO items (id,url,domain,title,year,source_kind,labels,tags,
    evidence,archive_url,link_status,preview_image_url,collection,status) VALUES\n"""


def clean(value):
    return " ".join(unescape(value).replace("\0", "").split())


def zipped_csv(path, name):
    with zipfile.ZipFile(path) as archive, archive.open(name) as member:
        yield from csv.DictReader(io.TextIOWrapper(member, encoding="utf-8-sig"))


def https(url, host):
    parsed = urlsplit(url)
    if parsed.scheme not in {"http", "https"} or parsed.netloc.lower() != host:
        raise ValueError(f"Unexpected URL for {host}")
    return parsed._replace(scheme="https").geturl()


def entry(collection, key, title, url, kind, citation, detail, *, context="", tags="", year=None, archive=None, preview=None):
    labels = [label for label, pattern in WARNING_WORDS.items() if pattern.search(f"{title} {context}")]
    evidence = [{"kind": "other", "url": citation, "detail": detail}]
    if archive and archive not in {citation, url}:
        evidence.append({"kind": "archive-predates", "url": archive, "detail": "The snapshot listed in the collection."})
    return (
        f"{collection}-{key}", url, urlsplit(url).hostname.removeprefix("www."), title,
        year, kind, json.dumps(labels), tags, json.dumps(evidence, ensure_ascii=False),
        archive, "archived-only" if archive == url else "live",
        preview if not {"shock", "flashing"}.intersection(labels) else None, collection, "published",
    )


def meme_generator(root):
    for row in zipped_csv(root / "loc-memes.zip", "memegenerator.csv"):
        key = row["Meme ID"]
        base = clean(row["Base Meme Name"])
        title = f"{base} (#{key})" if base else f"Meme Generator image #{key}"
        yield entry("meme-generator", key, title, f"https://memegenerator.net/i/{key}", "gallery", MEME_GENERATOR,
                    "An image macro in the Library of Congress’s 2018 Meme Generator dataset.",
                    context=row["Alternate Text"], archive=https(row["Archived URL"], "webarchive.loc.gov"))


def giphy(root):
    with (root / "giphy.csv").open(encoding="utf-16", newline="") as source:
        for row in csv.DictReader(source, delimiter="\t"):
            key = row["GIF ID"]
            title = clean(row["GIPHY Title"]) or f"GIPHY reaction {key}"
            yield entry("giphy", key, title, f"https://giphy.com/gifs/{key}", "gallery", GIFS,
                        "A GIF in the Library of Congress’s 2018 GIPHY dataset.",
                        archive=https(row["Web Archive Link"], "webarchive.loc.gov"))


def know_your_meme(root):
    seen = set()
    for row in zipped_csv(root / "kym-memes.zip", "memes_dataset.csv"):
        title = clean(row["name"])
        normalized = title.casefold()
        if not title or normalized in seen or GENERATED.search(title):
            continue
        seen.add(normalized)
        key = hashlib.sha256(normalized.encode()).hexdigest()[:24]
        recorded_year = row["origin_year"].strip()
        year = int(recorded_year) if re.fullmatch(r"(?:19\d{2}|20[01]\d|2020)", recorded_year) else None
        status = row["status"]
        detail = f"The 2020 Know Your Meme dataset listed this as {status.lower()}." if status in {
            "Confirmed", "Submission", "Deadpool",
        } else "Indexed in a 2020 snapshot of Know Your Meme."
        yield entry("kym", key, title, "https://knowyourmeme.com/search?" + urlencode({"q": title}),
                    "wiki", KYM, detail, context=row["tags"], tags=clean(row["type"]), year=year)


def old_sites(root):
    for slug, name in DIRECTORIES.items():
        source = OLD + slug + "/"
        text = (root / f"{slug}.csv").read_text(encoding="utf-8-sig")
        for key, raw in batched(DIRECTORY_ROW.split(text)[1:], 2):
            fields = raw.strip().split(";", 3 if slug != "vistar" else 2)
            date = None if slug == "vistar" else fields.pop(0)
            original, name_field, *description = fields
            title = clean(name_field)
            if not title or GENERATED.search(title):
                continue
            original = original.strip()
            title = re.sub(r"<[^>]*>", "", title).strip()
            if not title:
                continue
            reference = f"{source}#:~:text={quote(title, safe='')}"
            archive = https(original, "web.archive.org") if urlsplit(original).netloc == "web.archive.org" else None
            detail = f"Entry {key} in {name}." if date is None else f"Entry {key} in {name}, listed {date}."
            yield entry(slug, key, title, archive or reference, "personal-site", source, detail,
                        context=" ".join(description), archive=archive)


def monkeon(root):
    text = (root / "oldweb.js").read_text(encoding="utf-8-sig")
    for kind, original in re.findall(r'(?m)^(watched|oldlink)\.push\("([^"\s]+)"\);', text):
        if original.startswith("//"):
            original = "http:" + original
        if not original.startswith(("http://", "https://")):
            original = "http://" + original
        parsed = urlsplit(original)
        host = parsed.hostname.removeprefix("www.")
        title = host + parsed.path.rstrip("/")
        if GENERATED.search(title):
            continue
        key = hashlib.sha256(title.encode()).hexdigest()[:24]
        archive = "https://web.archive.org/web/19950815074707/" + original
        detail = "A link from the archived DMOZ Humor directory." if kind == "watched" else (
            "A site mentioned in Select magazine’s Web Slinger column."
        )
        yield entry("monkeon", key, title, archive, "personal-site", MONKEON, detail, archive=archive)


def curlie(root):
    prefix = "Recreation/Humor"
    with tarfile.open(root / "curlie.tar.gz", "r:gz") as archive:
        categories = {}
        with archive.extractfile("curlie-rdf/rdf-Top-s.tsv") as source:
            for line in source:
                category_id, path, *_ = line.decode().rstrip("\r\n").split("\t")
                if path == prefix or path.startswith(prefix + "/"):
                    categories[category_id] = path
        with archive.extractfile("curlie-rdf/rdf-Top-c.tsv") as source:
            for line in source:
                fields = line.decode().rstrip("\r\n").split("\t")
                if len(fields) != 4 or fields[3] not in categories:
                    continue
                url, title, description, category_id = fields
                path = categories[category_id]
                parsed = urlsplit(url)
                if parsed.scheme not in {"https", "http"} or not parsed.hostname or parsed.username or parsed.password:
                    continue
                title = clean(title)
                if not title or GENERATED.search(f"{title} {description}"):
                    continue
                key = hashlib.sha256(url.encode()).hexdigest()[:24]
                yield entry("curlie", key, title, url, "personal-site", CURLIE + quote(path),
                            "Listed by Curlie in its Humor directory (CC BY 3.0).", context=description)


def flashpoint(root, *, legacy_additions=False):
    path = (root / "flashpoint-source.sqlite").resolve()
    scope = """dateAdded >= '2022-07-01' AND dateAdded < '2022-11-01'
        AND substr(releaseDate, 1, 4) NOT BETWEEN '1900' AND '2021'
        AND platformName IN ('Flash', 'Shockwave') AND broken = 0 AND extreme = 0""" if legacy_additions else (
        "dateAdded < '2022-07-01' OR substr(releaseDate, 1, 4) BETWEEN '1900' AND '2021'"
    )
    with sqlite3.connect(f"{path.as_uri()}?mode=ro", uri=True) as source:
        games = source.execute(f"""SELECT id, title, alternateTitles, releaseDate, library, tagsStr,
                platformsStr, logoPath, screenshotPath, source, originalDescription FROM game
            WHERE library IN ('arcade', 'theatre') AND ({scope}) ORDER BY id""")
        for key, raw_title, aliases, date, library, tags, platforms, logo, screenshot, origin, description in games:
            title = clean(raw_title)
            context = f"{aliases} {tags} {description}" if legacy_additions else tags
            if not title or GENERATED.search(f"{title} {aliases} {tags}"):
                continue
            if legacy_additions:
                archive_tags = {tag.strip().casefold() for tag in tags.split(";")}
                if (not origin.strip() or "adult" in archive_tags or GENERATED.search(description)
                        or any(pattern.search(f"{title} {context}") for pattern in WARNING_WORDS.values())):
                    continue
            kind = "flash" if "Flash" in (platforms or "").split("; ") else "project"
            url = FLASHPOINT + key
            year = int(date[:4]) if re.match(r"(?:19\d{2}|20[012]\d)(?:-|$)", date) else None
            detail = "A browser game cataloged by Flashpoint Archive." if library == "arcade" else (
                "An animation cataloged by Flashpoint Archive."
            )
            preview = None
            path_suffix = f"{key[:2]}/{key[2:4]}/{key}.png"
            if legacy_additions and screenshot == f"Screenshots/{path_suffix}":
                preview = FLASHPOINT_IMAGES + screenshot + "?type=jpg"
            elif logo == f"Logos/{path_suffix}":
                preview = FLASHPOINT_IMAGES + logo + "?type=jpg"
            yield entry("flashpoint", key, title, url, kind, url, detail, context=context,
                        tags=clean(aliases), year=year, preview=preview)


def literal(value):
    if value is None:
        return "NULL"
    if isinstance(value, int):
        return str(value)
    return "'" + value.replace("'", "''") + "'"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshots", type=Path, help="directory containing the source snapshots")
    parser.add_argument("output", type=Path, help="new directory for generated SQL batches")
    parser.add_argument("--batch-size", type=int, default=10_000)
    choices = {
        "initial": (old_sites, giphy, know_your_meme, meme_generator),
        "directories": (monkeon, curlie),
        "flashpoint": (flashpoint,),
        "flashpoint-legacy": (partial(flashpoint, legacy_additions=True),),
    }
    parser.add_argument("--source", choices=choices, default="initial")
    args = parser.parse_args()
    if args.batch_size < 1:
        parser.error("--batch-size must be positive")
    args.output.mkdir()
    counts = Counter()
    urls = set()
    rows = []
    # Distribute the initial writes across collections before filling the rest of the catalog.
    sources = [iter(reader(args.snapshots)) for reader in choices[args.source]]
    first_batches = [next(batched(source, 2_500), ()) for source in sources]
    for reader in (*first_batches, *sources):
        for row in reader:
            if row[1] in urls:
                continue
            urls.add(row[1])
            counts[row[-2]] += 1
            rows.append(row)

    for index, batch in enumerate(batched(rows, args.batch_size), start=1):
        with (args.output / f"{index:02}.sql").open("w", encoding="utf-8") as output:
            for chunk in batched(batch, 50):
                values = ["(" + ",".join(map(literal, row)) + ")" for row in chunk]
                statement = INSERT + ",\n".join(values) + "\nON CONFLICT DO NOTHING;\n"
                if len(statement.encode()) >= 100_000:
                    raise ValueError("Statement exceeds D1’s SQL size limit")
                output.write(statement)
    print(json.dumps({"total": len(rows), "collections": dict(counts)}, indent=2))


if __name__ == "__main__":
    main()
