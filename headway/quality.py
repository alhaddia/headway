"""Find silence, stale reports, and impossible jumps in vehicle positions."""

from __future__ import annotations

import math
from collections import defaultdict
from dataclasses import dataclass


@dataclass(frozen=True)
class Position:
    vehicle_id: str
    route_id: str
    lat: float
    lon: float
    timestamp: int


@dataclass(frozen=True)
class Gap:
    vehicle_id: str
    route_id: str
    start: int
    end: int
    seconds: int
    start_lat: float
    start_lon: float
    end_lat: float
    end_lon: float


@dataclass(frozen=True)
class Jump:
    vehicle_id: str
    route_id: str
    timestamp: int
    meters: float
    seconds: int
    from_lat: float
    from_lon: float
    to_lat: float
    to_lon: float


def meters_between(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    radius = 6_371_000
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlon / 2) ** 2
    return 2 * radius * math.asin(math.sqrt(a))


def find_gaps(positions: list[Position], min_silence: int = 180) -> list[Gap]:
    grouped: dict[str, list[Position]] = defaultdict(list)
    for position in positions:
        grouped[position.vehicle_id].append(position)
    found: list[Gap] = []
    for vehicle_id, points in grouped.items():
        ordered = sorted(points, key=lambda item: item.timestamp)
        for previous, current in zip(ordered, ordered[1:]):
            silence = current.timestamp - previous.timestamp
            if silence >= min_silence:
                found.append(
                    Gap(
                        vehicle_id,
                        current.route_id,
                        previous.timestamp,
                        current.timestamp,
                        silence,
                        previous.lat,
                        previous.lon,
                        current.lat,
                        current.lon,
                    )
                )
    return sorted(found, key=lambda gap: gap.start)


def find_jumps(positions: list[Position], max_speed: float = 45) -> list[Jump]:
    """Flag a step faster than max_speed meters per second. 45 m/s is about 100 mph."""
    grouped: dict[str, list[Position]] = defaultdict(list)
    for position in positions:
        grouped[position.vehicle_id].append(position)
    found: list[Jump] = []
    for vehicle_id, points in grouped.items():
        ordered = sorted(points, key=lambda item: item.timestamp)
        for previous, current in zip(ordered, ordered[1:]):
            elapsed = current.timestamp - previous.timestamp
            if elapsed <= 0:
                continue
            distance = meters_between(previous.lat, previous.lon, current.lat, current.lon)
            if distance / elapsed > max_speed:
                found.append(
                    Jump(
                        vehicle_id,
                        current.route_id,
                        current.timestamp,
                        distance,
                        elapsed,
                        previous.lat,
                        previous.lon,
                        current.lat,
                        current.lon,
                    )
                )
    return sorted(found, key=lambda jump: jump.timestamp)


def at_time(positions: list[Position], cursor: int, tolerance: int = 45) -> list[Position]:
    """Latest point for each vehicle at or before the cursor, if it is still fresh."""
    latest: dict[str, Position] = {}
    for position in positions:
        if position.timestamp > cursor:
            continue
        kept = latest.get(position.vehicle_id)
        if kept is None or position.timestamp > kept.timestamp:
            latest[position.vehicle_id] = position
    return [
        position
        for position in latest.values()
        if cursor - position.timestamp <= tolerance
    ]
