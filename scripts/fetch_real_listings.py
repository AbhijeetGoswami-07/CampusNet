#!/usr/bin/env python3
"""
Automated Real Photo Fetcher for CampusNet using Playwright (Headless Chromium)
Fetches real user-uploaded photos from:
  1. Google Maps place page & photo gallery (googleusercontent.com)
  2. High-precision secondary web image search (Bing / DDG) for exact property name in Pune
Saves photos locally to public/images/listings/{listing_id}_{index}.jpg
Incrementally updates src/data/listings.json and src/data/real-listings.ts
"""

import os
import re
import sys
import json
import time
import hashlib
import argparse
import urllib.parse
import urllib.request

# Ensure UTF-8 output on Windows consoles
if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

try:
    from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeoutError
except ImportError:
    print("\n[!] Playwright is not installed.")
    print("Please install it with:")
    print("    pip install playwright\n")
    sys.exit(1)


def get_high_res_photo_url(url: str) -> str:
    """Transform Google Maps photo thumbnail URL to high resolution."""
    if not url:
        return ""
    if "googleusercontent.com" in url:
        base_url = re.sub(r'=w\d+.*$|=s\d+.*$', '', url)
        return f"{base_url}=w1200-h800-k-no"
    return url


def file_sha256(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def download_image(url: str, dest_path: str, seen_hashes: set | None = None) -> bool:
    """Download image to dest_path with timeout, user-agent, and SHA-256 deduplication."""
    try:
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": (
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) "
                    "Chrome/124.0.0.0 Safari/537.36"
                ),
                "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
                "Referer": "https://www.google.com/"
            }
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            content = resp.read()
            if len(content) > 5000:  # Valid image > 5KB
                digest = hashlib.sha256(content).hexdigest()
                if seen_hashes is not None:
                    if digest in seen_hashes:
                        return False
                    seen_hashes.add(digest)
                with open(dest_path, "wb") as f:
                    f.write(content)
                return True
    except Exception:
        pass
    return False


def normalize_maps_candidate(raw_url: str) -> str:
    if not raw_url or "googleusercontent.com" not in raw_url:
        return ""
    if any(skip in raw_url for skip in ["/a/", "panoid=", "streetviewpixels", "=s32", "=s40", "=s48", "favicon"]):
        return ""
    if any(tok in raw_url for tok in ["/p/", "/gps-cs-s/", "/gps-proxy/", "/grass-cs/", "/geougc/"]):
        return get_high_res_photo_url(raw_url)
    return ""


def extract_photos_from_google_maps(page, maps_url: str, title: str, locality: str, max_photos: int = 3) -> list:
    """Extract multiple user-uploaded / Google Maps gallery photos (img tags + CSS background-image tiles)."""
    photo_urls = []
    seen_keys = set()

    def add_candidate(raw_url: str):
        high_res = normalize_maps_candidate(raw_url)
        if not high_res:
            return
        base_key = re.sub(r'=w\d+.*$|=s\d+.*$', '', high_res)
        if base_key not in seen_keys:
            seen_keys.add(base_key)
            photo_urls.append(high_res)

    try:
        page.goto(maps_url, timeout=18000, wait_until="domcontentloaded")
        page.wait_for_timeout(2000)

        # Handle cookie consent / dialog buttons if present
        try:
            accept_btn = page.locator('button:has-text("Accept all"), button:has-text("I agree")').first
            if accept_btn.is_visible(timeout=800):
                accept_btn.click()
                page.wait_for_timeout(800)
        except Exception:
            pass

        # 1. Grab hero image first
        try:
            hero_img = page.locator('button[jsaction*="heroHeaderImage"] img').first
            if hero_img.is_visible(timeout=1500):
                add_candidate(hero_img.get_attribute("src") or "")
        except Exception:
            pass

        # 2. Open Photos gallery (hero image button or "Photos" section)
        opened = False
        for sel in [
            'button[jsaction*="heroHeaderImage"]',
            'button[aria-label*="Photo"]',
            'button[data-photo-index]',
            'button:has-text("Photos")',
        ]:
            try:
                btn = page.locator(sel).first
                if btn.is_visible(timeout=1200):
                    btn.click()
                    page.wait_for_timeout(2200)
                    opened = True
                    break
            except Exception:
                pass

        if not opened:
            try:
                page.evaluate("window.scrollBy(0, 400)")
                page.wait_for_timeout(1200)
            except Exception:
                pass

        # 3. Extract URLs from both <img> tags and CSS background-image styles (Maps renders thumbnails via style bg)
        try:
            extracted = page.evaluate("""() => {
                const urls = [];
                document.querySelectorAll('img').forEach(img => {
                    if (img.src) urls.push(img.src);
                    if (img.dataset && img.dataset.src) urls.push(img.dataset.src);
                });
                document.querySelectorAll('[style*="googleusercontent.com"]').forEach(el => {
                    const m = (el.getAttribute('style') || '').match(/https?:\\/\\/[^"')\\s]+googleusercontent\\.com[^"')\\s]*/g);
                    if (m) urls.push(...m);
                });
                document.querySelectorAll('.U39Pmb, a[data-photo-index] div').forEach(el => {
                    const bg = getComputedStyle(el).backgroundImage || '';
                    const m = bg.match(/https?:\\/\\/[^"')\\s]+googleusercontent\\.com[^"')\\s]*/g);
                    if (m) urls.push(...m);
                });
                return urls;
            }""")
            for raw in extracted or []:
                add_candidate(raw)
                if len(photo_urls) >= max_photos + 2:
                    break
        except Exception:
            pass

    except Exception:
        pass

    return photo_urls[: max_photos + 2]


def extract_photos_from_web_search(page, title: str, locality: str, max_photos: int = 3) -> list:
    """Secondary lookup: Search web images for the exact PG / Hostel in Pune."""
    photo_urls = []
    # Clean title for clean search query
    clean_title = re.sub(r'[:/,\-()]+', ' ', title).strip()
    clean_title = ' '.join(clean_title.split()[:5])  # first 5 words
    query = f"{clean_title} {locality} Pune hostel room"
    search_url = f"https://www.bing.com/images/search?q={urllib.parse.quote(query)}"

    try:
        page.goto(search_url, timeout=15000, wait_until="domcontentloaded")
        page.wait_for_timeout(2000)

        links = page.locator('a.iusc').all()
        for a in links[:10]:
            m_attr = a.get_attribute('m')
            if m_attr:
                try:
                    data = json.loads(m_attr)
                    murl = data.get('murl')
                    turl = data.get('turl')
                    # Validate URL
                    target = murl if murl and murl.startswith('http') else turl
                    if target and target not in photo_urls:
                        photo_urls.append(target)
                        if len(photo_urls) >= max_photos:
                            break
                except Exception:
                    pass

        # Fallback to direct img tags on search page if iusc links empty
        if not photo_urls:
            imgs = page.locator('.imgpt img, img.mimg').all()
            for img in imgs[:5]:
                src = img.get_attribute('src') or img.get_attribute('data-src') or ''
                if src and src.startswith('http') and src not in photo_urls:
                    photo_urls.append(src)
                    if len(photo_urls) >= max_photos:
                        break
    except Exception:
        pass

    return photo_urls


def main():
    parser = argparse.ArgumentParser(description="Fetch real accommodation photos for CampusNet.")
    parser.add_argument("--limit", type=int, default=0, help="Limit number of listings to process (0 = all)")
    parser.add_argument("--min-photos", type=int, default=3, help="Ensure at least N photos per listing")
    parser.add_argument("--force", action="store_true", help="Re-fetch photos even if listing already has >= min-photos")
    parser.add_argument("--headful", action="store_true", help="Run browser in headful mode (visible)")
    args = parser.parse_args()

    project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    data_path = os.path.join(project_root, "src", "data", "listings.json")
    ts_data_path = os.path.join(project_root, "src", "data", "real-listings.ts")
    images_dir = os.path.join(project_root, "public", "images", "listings")
    os.makedirs(images_dir, exist_ok=True)

    if not os.path.exists(data_path):
        print(f"[-] Error: {data_path} not found.")
        sys.exit(1)

    with open(data_path, "r", encoding="utf-8") as f:
        listings = json.load(f)

    # Index existing files by SHA-256 hash to guarantee zero duplicates
    seen_hashes = set()
    for fname in os.listdir(images_dir):
        fpath = os.path.join(images_dir, fname)
        if os.path.isfile(fpath):
            try:
                seen_hashes.add(file_sha256(fpath))
            except Exception:
                pass

    print("=" * 70)
    print(f"CampusNet Automated Real Multi-Photo Fetcher ({len(listings)} Listings)")
    print("=" * 70)

    to_process = []
    for l in listings:
        existing_valid = [
            rel for rel in (l.get("images") or [])
            if os.path.exists(os.path.join(project_root, "public", rel.lstrip("/")))
        ]
        if args.force or len(existing_valid) < args.min_photos:
            to_process.append(l)

    if args.limit > 0:
        to_process = to_process[:args.limit]

    print(f"Listings needing more photos (target >= {args.min_photos}): {len(to_process)}")
    if not to_process:
        print("[+] All listings already have real photos! Use --force to re-fetch.")
        sys.exit(0)

    print("\nLaunching headless browser with system Chrome / Edge...")

    with sync_playwright() as p:
        launch_kwargs = {
            "headless": not args.headful,
            "args": [
                "--disable-blink-features=AutomationControlled",
                "--lang=en-US",
                "--no-sandbox"
            ]
        }
        try:
            browser = p.chromium.launch(channel="chrome", **launch_kwargs)
        except Exception:
            try:
                browser = p.chromium.launch(channel="msedge", **launch_kwargs)
            except Exception:
                browser = p.chromium.launch(**launch_kwargs)

        context = browser.new_context(
            viewport={"width": 1280, "height": 800},
            user_agent=(
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/124.0.0.0 Safari/537.36"
            ),
            locale="en-US"
        )
        page = context.new_page()

        success_count = 0
        fallback_count = 0

        for index, item in enumerate(to_process, 1):
            title = item.get("title", "Accommodation")
            locality = item.get("locality", "Pune")
            listing_id = item.get("id")

            print(f"\n[{index}/{len(to_process)}] {title} ({locality})")

            existing_imgs = [
                rel for rel in (item.get("images") or [])
                if os.path.exists(os.path.join(project_root, "public", rel.lstrip("/")))
            ]
            if args.force:
                existing_imgs = []

            needed = max(0, args.min_photos - len(existing_imgs))
            if needed == 0:
                continue

            # 1. Try Google Maps first
            maps_url = item.get("mapsUrl")
            if not maps_url or "cid=" not in maps_url:
                search_query = f"{title} {locality} Pune"
                maps_url = f"https://www.google.com/maps/search/{urllib.parse.quote(search_query)}"

            photo_urls = extract_photos_from_google_maps(page, maps_url, title, locality, max_photos=args.min_photos)

            # 2. Only fall back to Bing web search if the property has zero images from Google Maps
            if not photo_urls and not existing_imgs:
                print("    [-] Google Maps yielded 0 URLs. Checking web image search...")
                photo_urls = extract_photos_from_web_search(page, title, locality, max_photos=args.min_photos)

            downloaded_images = list(existing_imgs)
            next_idx = 0
            existing_names = {os.path.basename(rel) for rel in downloaded_images}
            if photo_urls:
                print(f"    Found {len(photo_urls)} candidate photo(s). Downloading up to {args.min_photos}...")
                for photo_url in photo_urls:
                    if len(downloaded_images) >= args.min_photos:
                        break
                    while f"{listing_id}_{next_idx}.jpg" in existing_names:
                        next_idx += 1
                    file_name = f"{listing_id}_{next_idx}.jpg"
                    local_path = os.path.join(images_dir, file_name)

                    if download_image(photo_url, local_path, seen_hashes=seen_hashes):
                        rel_path = f"/images/listings/{file_name}"
                        downloaded_images.append(rel_path)
                        existing_names.add(file_name)
                        next_idx += 1
                        print(f"      [OK] Saved photo {len(downloaded_images)}: {file_name}")

            if downloaded_images:
                item["hasRealPhotos"] = True
                item["images"] = downloaded_images
                item["image"] = downloaded_images[0]
                success_count += 1
                print(f"    [+] Updated with {len(downloaded_images)} real photo(s).")
            else:
                item["hasRealPhotos"] = False
                item["images"] = []
                item["image"] = ""
                fallback_count += 1
                print("    [-] No photos found anywhere -> Using clean architectural fallback card.")

            # Save incrementally after each listing so progress is never lost
            with open(data_path, "w", encoding="utf-8") as f:
                json.dump(listings, f, indent=2)

            # Keep TypeScript sync updated
            ts_content = (
                "// Auto-generated real listings dataset from Google Places / Google Maps\n"
                "import type { PuneListing } from '../data-pune';\n"
                "import listingsData from './listings.json';\n\n"
                "export const realListings: PuneListing[] = listingsData as PuneListing[];\n"
            )
            with open(ts_data_path, "w", encoding="utf-8") as f:
                f.write(ts_content)

            time.sleep(0.5)

        browser.close()

    print("\n" + "=" * 70)
    print("Automated Fetch Complete across All Listings!")
    print(f"Listings with Real Photos: {success_count}")
    print(f"Listings with Architectural Fallback Card: {fallback_count}")
    print(f"Saved: {data_path}")
    print("=" * 70 + "\n")


if __name__ == "__main__":
    main()
