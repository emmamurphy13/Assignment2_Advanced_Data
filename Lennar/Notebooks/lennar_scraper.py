#!/usr/bin/env python3
"""
Lennar all-states scraper using the public sitemap.

This scraper collects city/community URLs across all states and exports a CSV.
It is designed for reliable weekly refreshes (no browser automation required).

Example:
  python lennar_scraper.py \
    --out ../Data/lennar_listings_all_states.csv \
    --archive-dir ../Data/Archive
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import re
import xml.etree.ElementTree as ET
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Tuple
from urllib.parse import urlparse

import requests

SITEMAP_URL = "https://www.lennar.com/api/images/sitemapfe.xml"
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/130.0.0.0 Safari/537.36"
    )
}


@dataclass
class Listing:
    name: str
    location: str
    price: str
    beds: str
    baths: str
    sqft: str
    url: str
    state: str
    market: str
    city: str
    community: str
    row_type: str
    source_lastmod: str
    scraped_at_utc: str

    def to_dict(self) -> Dict[str, str]:
        return {
            "name": self.name,
            "location": self.location,
            "price": self.price,
            "beds": self.beds,
            "baths": self.baths,
            "sqft": self.sqft,
            "url": self.url,
            "state": self.state,
            "market": self.market,
            "city": self.city,
            "community": self.community,
            "row_type": self.row_type,
            "source_lastmod": self.source_lastmod,
            "scraped_at_utc": self.scraped_at_utc,
        }


def _slug_to_title(slug: str) -> str:
    slug = slug.replace("-", " ").strip()
    return re.sub(r"\s+", " ", slug).title()


def fetch_sitemap_xml(url: str = SITEMAP_URL, timeout: int = 90) -> str:
    resp = requests.get(url, headers=HEADERS, timeout=timeout)
    resp.raise_for_status()
    # Lennar currently serves this as ISO-8859-1 but content is UTF-8 with BOM.
    # Decode explicitly so XML parsing doesn't see malformed leading characters.
    return resp.content.decode("utf-8-sig", errors="replace")


def parse_sitemap_entries(xml_text: str) -> List[Tuple[str, str]]:
    """
    Return list of (loc, lastmod) entries.
    Works with namespaced sitemap XML.
    """
    root = ET.fromstring(xml_text)
    entries: List[Tuple[str, str]] = []

    for url_el in root.findall(".//{*}url"):
        loc_el = url_el.find("{*}loc")
        lastmod_el = url_el.find("{*}lastmod")
        if loc_el is None or not (loc_el.text or "").strip():
            continue
        loc = loc_el.text.strip()
        lastmod = (lastmod_el.text or "").strip() if lastmod_el is not None else ""
        entries.append((loc, lastmod))

    return entries


def parse_new_homes_path(url: str) -> Optional[Dict[str, str]]:
    """
    Parse Lennar /new-homes URL structure.

    Valid path levels used:
      /new-homes/{state}/{market}/{city}
      /new-homes/{state}/{market}/{city}/{community}

    Ignore deeper URLs such as floorplans/homesite IDs.
    """
    parsed = urlparse(url)
    parts = [p for p in parsed.path.strip("/").split("/") if p]

    if len(parts) < 4:
        return None
    if parts[0].lower() != "new-homes":
        return None

    tail = parts[1:]
    if len(tail) not in (3, 4):
        return None

    state, market, city = tail[0].lower(), tail[1].lower(), tail[2].lower()
    community = tail[3].lower() if len(tail) == 4 else ""
    row_type = "community" if community else "city"

    return {
        "state": state,
        "market": market,
        "city": city,
        "community": community,
        "row_type": row_type,
    }


def build_rows(entries: List[Tuple[str, str]], state_filter: str = "") -> List[Listing]:
    scraped_at_utc = dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()
    state_filter = state_filter.strip().lower()

    by_url: Dict[str, Listing] = {}
    for url, lastmod in entries:
        parsed = parse_new_homes_path(url)
        if not parsed:
            continue

        if state_filter and parsed["state"] != state_filter:
            continue

        state = parsed["state"]
        market = parsed["market"]
        city = parsed["city"]
        community = parsed["community"]
        row_type = parsed["row_type"]

        state_name = _slug_to_title(state)
        city_name = _slug_to_title(city)
        market_name = _slug_to_title(market)
        community_name = _slug_to_title(community) if community else ""

        if row_type == "community":
            name = f"{community_name} New Home Community - {city_name}, {state_name} | Lennar"
        else:
            name = f"Homes For Sale in {city_name}, {state_name} | Lennar"

        location = f"{city_name}, {state_name}"

        row = Listing(
            name=name,
            location=location,
            price="",
            beds="",
            baths="",
            sqft="",
            url=url,
            state=state_name,
            market=market_name,
            city=city_name,
            community=community_name,
            row_type=row_type,
            source_lastmod=lastmod,
            scraped_at_utc=scraped_at_utc,
        )
        by_url[url] = row

    rows = list(by_url.values())
    rows.sort(key=lambda r: (r.state, r.market, r.city, r.community, r.row_type, r.url))
    return rows


def write_csv(rows: List[Listing], out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)

    fields = [
        "name",
        "location",
        "price",
        "beds",
        "baths",
        "sqft",
        "url",
        "state",
        "market",
        "city",
        "community",
        "row_type",
        "source_lastmod",
        "scraped_at_utc",
    ]

    with out_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader()
        for row in rows:
            writer.writerow(row.to_dict())


def write_archive_copy(rows: List[Listing], archive_dir: Path) -> Path:
    archive_dir.mkdir(parents=True, exist_ok=True)
    stamp = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%d")
    archive_path = archive_dir / f"lennar_listings_all_states_{stamp}.csv"
    write_csv(rows, archive_path)
    return archive_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Scrape Lennar all-states data from sitemap")
    parser.add_argument(
        "--out",
        default="../Data/lennar_listings_all_states.csv",
        help="Output CSV path",
    )
    parser.add_argument(
        "--state",
        default="",
        help="Optional state slug filter (e.g., florida). Blank = all states",
    )
    parser.add_argument(
        "--archive-dir",
        default="",
        help="Optional folder to also save a dated archive CSV",
    )
    args = parser.parse_args()

    xml_text = fetch_sitemap_xml()
    entries = parse_sitemap_entries(xml_text)
    rows = build_rows(entries, state_filter=args.state)

    out_path = Path(args.out).resolve()
    write_csv(rows, out_path)
    print(f"Saved {len(rows)} rows to {out_path}")

    if args.archive_dir:
        archive_path = write_archive_copy(rows, Path(args.archive_dir).resolve())
        print(f"Saved archive copy to {archive_path}")


if __name__ == "__main__":
    main()
