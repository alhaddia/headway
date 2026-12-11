"""Write the sample replay the static site can load without the API."""

import json
from pathlib import Path

from headway.quality import Position, find_gaps, find_jumps

SAMPLE = Path(__file__).resolve().parents[1] / "data" / "sample.jsonl"
OUT = Path(__file__).resolve().parents[1] / "web" / "public" / "trace.json"


def load_positions(path: Path = SAMPLE) -> list[Position]:
    positions: list[Position] = []
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        row = json.loads(line)
        positions.append(
            Position(row["vehicle_id"], row["route_id"], row["lat"], row["lon"], row["timestamp"])
        )
    return positions


def main() -> None:
    positions = load_positions()
    stamps = [item.timestamp for item in positions]
    payload = {
        "start": min(stamps),
        "end": max(stamps),
        "positions": [
            {
                "vehicle_id": item.vehicle_id,
                "route_id": item.route_id,
                "lat": item.lat,
                "lon": item.lon,
                "timestamp": item.timestamp,
            }
            for item in positions
        ],
        "findings": {
            "gaps": [
                {
                    "vehicle_id": gap.vehicle_id,
                    "route_id": gap.route_id,
                    "start": gap.start,
                    "end": gap.end,
                    "seconds": gap.seconds,
                    "start_lat": gap.start_lat,
                    "start_lon": gap.start_lon,
                    "end_lat": gap.end_lat,
                    "end_lon": gap.end_lon,
                }
                for gap in find_gaps(positions)
            ],
            "jumps": [
                {
                    "vehicle_id": jump.vehicle_id,
                    "route_id": jump.route_id,
                    "timestamp": jump.timestamp,
                    "meters": round(jump.meters),
                    "seconds": jump.seconds,
                    "from_lat": jump.from_lat,
                    "from_lon": jump.from_lon,
                    "to_lat": jump.to_lat,
                    "to_lon": jump.to_lon,
                }
                for jump in find_jumps(positions)
            ],
        },
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload) + "\n")


if __name__ == "__main__":
    main()
