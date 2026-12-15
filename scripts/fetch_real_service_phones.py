#!/usr/bin/env python3
"""
Fast Async Real Phone Number Extractor for CampusNet.
Fetches genuine phone numbers from Google Maps for accommodations (`listings.json`)
and local services (`services-extra.json`) that currently have placeholder numbers.
Sets phone to null (`None`) whenever a business does not list a phone number on Google Maps.
"""

import asyncio
import json
import os
import re
import sys
import urllib.parse
from playwright.async_api import async_playwright

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

PLACEHOLDER_PHONES = {
    "",
    "+91 20 2550 0100",
    "+91 20 2553 0000",
    "020 2550 0100",
    "020 2553 0000",
}


def is_placeholder(phone: str | None) -> bool:
    if not phone:
        return True
    cleaned = re.sub(r"\s+", " ", phone.strip())
    return cleaned in PLACEHOLDER_PHONES


def clean_phone(raw: str) -> str | None:
    if not raw:
        return None
    raw = raw.replace("tel:", "").strip()
    digits = re.sub(r"\D", "", raw)
    if len(digits) < 8:
        return None
    if raw in PLACEHOLDER_PHONES:
        return None
    return raw


async def extract_phone_for_query(context, sem, url: str) -> str | None:
    async with sem:
        page = await context.new_page()
        try:
            await page.goto(url, timeout=16000, wait_until="domcontentloaded")
            await page.wait_for_timeout(1800)

            # Check if search results list appeared and click first place link
            first_place = page.locator('a[href*="/maps/place/"]').first
            try:
                if await first_place.is_visible(timeout=900):
                    await first_place.click()
                    await page.wait_for_timeout(1600)
            except Exception:
                pass

            # Extract phone button or tel: anchor
            selectors = [
                'button[data-item-id^="phone:tel:"]',
                'a[href^="tel:"]',
                'button[aria-label^="Phone:"]',
            ]
            for sel in selectors:
                loc = page.locator(sel).first
                try:
                    if await loc.count() > 0:
                        item_id = await loc.get_attribute("data-item-id") or ""
                        href = await loc.get_attribute("href") or ""
                        aria = await loc.get_attribute("aria-label") or ""
                        txt = await loc.inner_text() or ""
                        for cand in [
                            item_id.replace("phone:tel:", ""),
                            href.replace("tel:", ""),
                            aria.replace("Phone:", ""),
                            txt,
                        ]:
                            parsed = clean_phone(cand)
                            if parsed:
                                return parsed
                except Exception:
                    pass
        except Exception:
            pass
        finally:
            await page.close()
    return None


async def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    listings_path = os.path.join(root, "src", "data", "listings.json")
    services_path = os.path.join(root, "src", "data", "services-extra.json")

    with open(listings_path, "r", encoding="utf-8") as f:
        listings = json.load(f)
    with open(services_path, "r", encoding="utf-8") as f:
        services = json.load(f)

    target_listings = [item for item in listings if is_placeholder(item.get("phoneNumber"))]
    target_services = [item for item in services if is_placeholder(item.get("phone"))]

    print(f"Listings needing phone lookup: {len(target_listings)}")
    print(f"Services needing phone lookup: {len(target_services)}")

    async with async_playwright() as p:
        try:
            browser = await p.chromium.launch(channel="msedge", headless=True, args=["--no-sandbox"])
        except Exception:
            browser = await p.chromium.launch(headless=True, args=["--no-sandbox"])

        context = await browser.new_context(
            viewport={"width": 1280, "height": 800},
            locale="en-US",
        )
        sem = asyncio.Semaphore(6)

        async def process_listing(item):
            url = item.get("mapsUrl") or f"https://www.google.com/maps/search/{urllib.parse.quote(item['title'] + ' Pune')}"
            phone = await extract_phone_for_query(context, sem, url)
            item["phoneNumber"] = phone
            return bool(phone)

        async def process_service(item):
            q = f"{item.get('name', '')} {item.get('locality', '')} Pune"
            url = f"https://www.google.com/maps/search/{urllib.parse.quote(q)}"
            phone = await extract_phone_for_query(context, sem, url)
            item["phone"] = phone
            return bool(phone)

        l_results = await asyncio.gather(*(process_listing(x) for x in target_listings))
        s_results = await asyncio.gather(*(process_service(x) for x in target_services))

        await browser.close()

    with open(listings_path, "w", encoding="utf-8") as f:
        json.dump(listings, f, indent=2)
    with open(services_path, "w", encoding="utf-8") as f:
        json.dump(services, f, indent=2)

    print(f"Done! Listings found real phone: {sum(l_results)}/{len(target_listings)}")
    print(f"Done! Services found real phone: {sum(s_results)}/{len(target_services)}")


if __name__ == "__main__":
    asyncio.run(main())
