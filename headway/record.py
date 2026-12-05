"""Append live MBTA bus positions to a JSONL file.

The checked-in sample trace is not from this feed. Run this when you want a
real recording:

    python -m headway.record data/live.jsonl --samples 20 --interval 30
"""

from __future__ import annotations

import argparse
import json
import time
import urllib.request
from datetime import datetime
from pathlib import Path

VEHICLES = "https://api-v3.mbta.com/vehicles?filter[route_type]=3"


def snapshot() -> list[dict]:
    with urllib.request.urlopen(VEHICLES, timeout=20) as response:
        payload = json.load(response)
    rows = []
    for item in payload.get("data", []):
        attributes = item.get("attributes") or {}
        route = ((item.get("relationships") or {}).get("route") or {}).get("data") or {}
        lat = attributes.get("latitude")
        lon = attributes.get("longitude")
        updated = attributes.get("updated_at")
        if lat is None or lon is None or not updated or not route.get("id"):
            continue
        rows.append(
            {
                "vehicle_id": item.get("id"),
                "route_id": route["id"],
                "lat": lat,
                "lon": lon,
                "timestamp": int(datetime.fromisoformat(updated.replace("Z", "+00:00")).timestamp()),
            }
        )
    return rows


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("path", type=Path)
    parser.add_argument("--samples", type=int, default=1)
    parser.add_argument("--interval", type=int, default=30)
    args = parser.parse_args()
    args.path.parent.mkdir(parents=True, exist_ok=True)
    for index in range(args.samples):
        rows = snapshot()
        with args.path.open("a", encoding="utf-8") as handle:
            for row in rows:
                handle.write(json.dumps(row) + "\n")
        print(f"wrote {len(rows)} positions to {args.path}")
        if index + 1 < args.samples:
            time.sleep(args.interval)


if __name__ == "__main__":
    main()
