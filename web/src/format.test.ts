import { describe, expect, it } from 'vitest';
import { formatClock, formatDuration } from './format';

describe('format', () => {
  it('prints a UTC clock time', () => {
    expect(formatClock(1733500800)).toBe('16:00:00 UTC');
  });

  it('prints minutes and leftover seconds', () => {
    expect(formatDuration(240)).toBe('4m');
    expect(formatDuration(90)).toBe('1m 30s');
  });
});
