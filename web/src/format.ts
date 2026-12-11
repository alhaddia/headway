export function formatClock(unix: number): string {
  return new Date(unix * 1000).toISOString().slice(11, 19) + ' UTC';
}

export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes === 0) return `${rest}s`;
  return rest === 0 ? `${minutes}m` : `${minutes}m ${rest}s`;
}

type TimedPosition = { vehicle_id: string; timestamp: number };

/** Last report per vehicle at or before the cursor, within the same window the API uses. */
export function visibleAt<T extends TimedPosition>(positions: T[], cursor: number, tolerance = 45): T[] {
  const latest = new Map<string, T>();
  for (const position of positions) {
    if (position.timestamp > cursor) continue;
    const kept = latest.get(position.vehicle_id);
    if (!kept || position.timestamp > kept.timestamp) latest.set(position.vehicle_id, position);
  }
  return [...latest.values()].filter((position) => cursor - position.timestamp <= tolerance);
}
