"""Download tropical storm images from Radiant MLHub S3 bucket.

Uses 4 workers with retry logic and batch progress reporting.
~114K images at ~10-15KB each ≈ ~1.5 GB total.
"""
import ssl
import sys
import time
import urllib.request
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor, as_completed

import pandas as pd

# Force unbuffered output
sys.stdout.reconfigure(line_buffering=True)

BASE_URL = "https://radiant-mlhub.s3.us-west-2.amazonaws.com/nasa-tropical-storm-challenge"

# SSL context
_ctx = ssl.create_default_context()
_ctx.check_hostname = False
_ctx.verify_mode = ssl.CERT_NONE


def _dl(url: str, dest: Path) -> bool:
    """Download url to dest. Returns True on success."""
    for attempt in range(3):
        try:
            req = urllib.request.Request(url)
            with urllib.request.urlopen(req, context=_ctx, timeout=20) as r:
                data = r.read()
            if len(data) > 50:
                dest.write_bytes(data)
                return True
        except Exception:
            time.sleep(0.3 * (attempt + 1))
    return False


def run(ids: list[str], split: str, out: Path, workers: int = 16):
    """Download images for a split using thread pool."""
    out.mkdir(parents=True, exist_ok=True)
    todo = [i for i in ids if not (out / f"{i}.jpg").exists()]
    print(f"  {split}: {len(ids)} total, {len(ids)-len(todo)} cached, {len(todo)} to download")
    if not todo:
        return 0

    ok = fail = 0
    t0 = time.time()
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futs = {pool.submit(_dl, f"{BASE_URL}/{split}/{i}.jpg", out / f"{i}.jpg"): i for i in todo}
        for n, f in enumerate(as_completed(futs), 1):
            if f.result():
                ok += 1
            else:
                fail += 1
            if n % 100 == 0 or n == len(todo):
                el = time.time() - t0
                r = ok / el if el else 1
                eta = (len(todo) - n) / r / 60 if r else 999
                print(f"  [{n}/{len(todo)}] ok={ok} fail={fail} {r:.1f}/s eta={eta:.0f}m")
    return fail


def main():
    csv = Path("data/raw/csv")
    img = Path("data/raw/images")

    # quick sanity
    print("Testing download...")
    if not _dl(f"{BASE_URL}/train/nhe_000.jpg", img / "nhe_000.jpg"):
        print("FAIL: cannot reach S3")
        sys.exit(1)
    print("OK\n")

    tr = pd.read_csv(csv / "train_values.csv")["Image ID"].tolist()
    te = pd.read_csv(csv / "test_values.csv")["Image ID"].tolist()

    f1 = run(tr, "train", img)
    f2 = run(te, "test", img)

    total = sum(1 for _ in img.glob("*.jpg"))
    print(f"\nDone: {total}/{len(tr)+len(te)} on disk, {f1+f2} failed")


if __name__ == "__main__":
    main()
