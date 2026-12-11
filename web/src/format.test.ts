import { describe, expect, it } from 'vitest';
import { formatClock, formatDuration, visibleAt } from './format';

describe('format', () => {
  it('prints a UTC clock time', () => {
    expect(formatClock(1733500800)).toBe('16:00:00 UTC');
  });

  it('prints minutes and leftover seconds', () => {
    expect(formatDuration(240)).toBe('4m');
    expect(formatDuration(90)).toBe('1m 30s');
  });

  it('keeps the latest report that is still inside the window', () => {
    const positions = [
      { vehicle_id: 'bus-a', timestamp: 100 },
      { vehicle_id: 'bus-a', timestamp: 140 },
      { vehicle_id: 'bus-b', timestamp: 90 }
    ];
    expect(visibleAt(positions, 150).map((row) => row.vehicle_id)).toEqual(['bus-a']);
  });
});
