"""Fetch the ten public TokWatt v0.1.0 CSVs into data/ safely."""
from pathlib import Path
from urllib.request import Request, urlopen
import hashlib
import json
import os
import time

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
BASE = "https://raw.githubusercontent.com/AraoufBh/tokwatt/main/data"
TABLES = ["estimates", "sources", "tasks", "task_defaults", "token_factors",
          "macro", "grid_carbon", "equivalents", "boundary_components", "parameters"]


def fetch(url, attempts=3):
    request = Request(url, headers={"User-Agent": "TokWatt-Dashboard/1.0 (dataset build)"})
    last_error = None
    for attempt in range(attempts):
        try:
            with urlopen(request, timeout=40) as response:
                return response.read()
        except Exception as exc:  # retry transient network and upstream errors
            last_error = exc
            if attempt + 1 < attempts:
                time.sleep(2 ** attempt)
    raise RuntimeError(f"Could not fetch {url}: {last_error}")


def main():
    DATA.mkdir(exist_ok=True)
    staging = DATA / ".download-staging"
    staging.mkdir(exist_ok=True)
    manifest = {}
    try:
        for name in TABLES:
            url = f"{BASE}/{name}.csv"
            raw = fetch(url)
            if not raw or b"\n" not in raw or b"," not in raw:
                raise ValueError(f"Downloaded content for {name}.csv does not look like CSV")
            path = staging / f"{name}.csv"
            path.write_bytes(raw)
            manifest[path.name] = {
                "url": url,
                "sha256": hashlib.sha256(raw).hexdigest(),
                "bytes": len(raw),
            }
            print(f"Fetched {path.name}: {len(raw):,} bytes")
        # Only replace the working dataset after all ten downloads have succeeded.
        for name in TABLES:
            os.replace(staging / f"{name}.csv", DATA / f"{name}.csv")
        (DATA / "source_manifest.json").write_text(
            json.dumps({"dataset_version": "0.1.0", "files": manifest}, indent=2),
            encoding="utf-8",
        )
        print("Dataset source manifest written.")
    finally:
        for path in staging.glob("*"):
            path.unlink(missing_ok=True)
        staging.rmdir()


if __name__ == "__main__":
    main()
