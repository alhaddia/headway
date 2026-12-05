export function formatClock(unix: number): string {
  return new Date(unix * 1000).toISOString().slice(11, 19) + ' UTC';
}

export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes === 0) return `${rest}s`;
  return rest === 0 ? `${minutes}m` : `${minutes}m ${rest}s`;
}
