"""Read the sample trace and serve it to the map."""

from __future__ import annotations

import json
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from headway.quality import Position, at_time, find_gaps, find_jumps

SAMPLE = Path(__file__).resolve().parent.parent / "data" / "sample.jsonl"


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


POSITIONS = load_positions()

app = FastAPI(title="Headway")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5173", "http://localhost:5173"],
    allow_methods=["GET"],
    allow_headers=["*"],
)


def _dump(position: Position) -> dict:
    return {
        "vehicle_id": position.vehicle_id,
        "route_id": position.route_id,
        "lat": position.lat,
        "lon": position.lon,
        "timestamp": position.timestamp,
    }


@app.get("/api/range")
def time_range() -> dict:
    stamps = [item.timestamp for item in POSITIONS]
    return {"start": min(stamps), "end": max(stamps)}


@app.get("/api/routes")
def routes() -> list[str]:
    return sorted({item.route_id for item in POSITIONS})


@app.get("/api/vehicles")
def vehicles(t: int, route_id: str | None = None) -> list[dict]:
    chosen = POSITIONS
    if route_id:
        chosen = [item for item in chosen if item.route_id == route_id]
    return [_dump(item) for item in at_time(chosen, t)]


@app.get("/api/findings")
def findings() -> dict:
    return {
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
            for gap in find_gaps(POSITIONS)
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
            for jump in find_jumps(POSITIONS)
        ],
    }
