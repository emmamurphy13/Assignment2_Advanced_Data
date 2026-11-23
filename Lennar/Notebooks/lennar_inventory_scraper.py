#!/usr/bin/env python3
"""Scrape every available Lennar homesite listing from community pages."""

from __future__ import annotations

import csv
import datetime as dt
import json
import re
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from threading import Lock
from typing import Dict, Iterable, List, Optional

import requests

SITEMAP_URL = "https://www.lennar.com/api/images/sitemapfe.xml"
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/130.0.0.0 Safari/537.36"
    )
}


def slug_title(value: str) -> str:
    return re.sub(r"\s+", " ", value.replace("-", " ").strip()).title()


def sitemap_entries() -> List[Dict[str, str]]:
    resp = requests.get(SITEMAP_URL, headers=HEADERS, timeout=90)
    resp.raise_for_status()
    xml_text = resp.content.decode("utf-8-sig", errors="replace")
    root = ET.fromstring(xml_text)

    entries = []
    for url_el in root.findall(".//{*}url"):
        loc = url_el.find("{*}loc")
        lastmod = url_el.find("{*}lastmod")
        if loc is not None and (loc.text or "").strip():
            entries.append({
                "url": loc.text.strip(),
                "lastmod": (lastmod.text or "").strip() if lastmod is not None else "",
            })
    return entries


def community_urls(entries: Iterable[Dict[str, str]], state_filter: str = "") -> List[Dict[str, str]]:
    """Return /state/market/city/community URLs only."""
    state_filter = state_filter.strip().lower()
    found: Dict[str, Dict[str, str]] = {}

    for entry in entries:
        url = entry["url"]
        match = re.match(
            r"^https://www\.lennar\.com/new-homes/([^/]+)/([^/]+)/([^/]+)/([^/]+)/?$",
            url,
            flags=re.I,
        )
        if not match:
            continue
        state, market, city, community = [x.lower() for x in match.groups()]
        if state_filter and state != state_filter:
            continue
        found[url] = {
            "url": url,
            "state": state,
            "market": market,
            "city": city,
            "community": community,
            "lastmod": entry["lastmod"],
        }

    return sorted(found.values(), key=lambda x: x["url"])


def extract_next_data(html: str) -> Optional[dict]:
    match = re.search(r'<script[^>]*id=["\']__NEXT_DATA__["\'][^>]*>(.*?)</script>', html, re.I | re.S)
    if not match:
        return None
    try:
        return json.loads(match.group(1))
    except json.JSONDecodeError:
        return None


def parse_inventory_page(url: str, community_info: Dict[str, str], scraped_at: str) -> List[Dict[str, str]]:
    try:
        resp = requests.get(url, headers=HEADERS, timeout=30)
        resp.raise_for_status()
        data = extract_next_data(resp.text)
    except requests.RequestException:
        return []

    if not data:
        return []

    state_obj = data.get("props", {}).get("pageProps", {}).get("initialApolloState", {})
    if not isinstance(state_obj, dict):
        return []

    # Homesite records contain the actual availability, address, price, beds, baths and sqft.
    homesites = [v for k, v in state_obj.items() if k.startswith("HomesiteType:") and isinstance(v, dict)]
    rows = []

    for home in homesites:
        plan_ref = home.get("plan")
        plan_name = ""
        if isinstance(plan_ref, dict):
            plan_obj = state_obj.get(plan_ref.get("__ref", ""), {})
            if isinstance(plan_obj, dict):
                plan_name = str(plan_obj.get("name", ""))

        half_baths = home.get("halfBaths")
        baths = home.get("baths")
        baths_display = str(baths or "")
        if half_baths:
            baths_display = f"{baths_display}.5" if baths_display else ".5"

        price = home.get("price")
        price_display = f"${int(price):,}" if isinstance(price, (int, float)) else str(price or "")
        address = str(home.get("address", ""))
        sqft = home.get("sqft")
        beds = home.get("beds")
        status = str(home.get("status", ""))
        lot_id = str(home.get("lotid", ""))
        availability_url = str(home.get("url", ""))
        if availability_url:
            availability_url = requests.compat.urljoin(url, availability_url)

        name = plan_name or str(home.get("name", "")) or "Lennar Home"
        if address:
            name = f"{address} - {plan_name}" if plan_name else address

        rows.append({
            "listing_name": name,
            "address": address,
            "price": price_display,
            "beds": str(beds or ""),
            "baths": baths_display,
            "sqft": str(sqft or ""),
            "status": status,
            "lot_id": lot_id,
            "plan": plan_name,
            "url": availability_url or url,
            "state": slug_title(community_info["state"]),
            "market": slug_title(community_info["market"]),
            "city": slug_title(community_info["city"]),
            "community": slug_title(community_info["community"]),
            "community_url": url,
            "source_lastmod": community_info["lastmod"],
            "scraped_at_utc": scraped_at,
        })

    return rows


def write_csv(rows: List[Dict[str, str]], out_path: Path) -> None:
    fields = [
        "listing_name", "address", "price", "beds", "baths", "sqft", "status",
        "lot_id", "plan", "url", "state", "market", "city", "community",
        "community_url", "source_lastmod", "scraped_at_utc",
    ]
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with out_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)


def scrape_all(state_filter: str = "", workers: int = 10, limit: Optional[int] = None) -> List[Dict[str, str]]:
    entries = sitemap_entries()
    communities = community_urls(entries, state_filter=state_filter)
    if limit:
        communities = communities[:limit]

    scraped_at = dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()
    all_rows: List[Dict[str, str]] = []
    lock = Lock()
    completed = 0

    print(f"Community pages to scrape: {len(communities)}")

    def worker(info: Dict[str, str]) -> List[Dict[str, str]]:
        return parse_inventory_page(info["url"], info, scraped_at)

    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = {pool.submit(worker, info): info for info in communities}
        for future in as_completed(futures):
            completed += 1
            try:
                all_rows.extend(future.result())
            except Exception:
                pass
            if completed % 100 == 0:
                print(f"Processed {completed}/{len(communities)} community pages")

    # Deduplicate by homesite ID/address/listing URL.
    deduped = {}
    for row in all_rows:
        key = row["lot_id"] or row["url"]
        deduped[key] = row

    rows = sorted(deduped.values(), key=lambda r: (r["state"], r["city"], r["community"], r["address"], r["lot_id"]))
    print(f"Available homesites found: {len(rows)}")
    return rows


def main() -> None:
    project = Path(__file__).resolve().parent.parent
    data_dir = project / "Data"

    rows = scrape_all(state_filter="", workers=10)
    latest = data_dir / "lennar_available_listings_all_states.csv"
    write_csv(rows, latest)

    archive_dir = data_dir / "Archive"
    archive_dir.mkdir(parents=True, exist_ok=True)
    stamp = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%d")
    archive = archive_dir / f"lennar_available_listings_all_states_{stamp}.csv"
    write_csv(rows, archive)

    print(f"Latest CSV: {latest}")
    print(f"Archive CSV: {archive}")


if __name__ == "__main__":
    main()
