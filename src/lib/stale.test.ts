import { describe, expect, it } from 'vitest';
import { getQuoteAgeDays, getStalenessWarning, isQuoteStale } from './stale';

describe('stale.ts', () => {
  it('marks quotes <= 3 days old as fresh', () => {
    expect(getQuoteAgeDays('2026-12-08', '2026-12-08')).toBe(0);
    expect(getQuoteAgeDays('2026-12-05', '2026-12-08')).toBe(3);
    expect(isQuoteStale('2026-12-05', '2026-12-08')).toBe(false);
    expect(getStalenessWarning('2026-12-06', '2026-12-08').stale).toBe(false);
  });

  it('flags quotes > 3 days old with a staleness warning', () => {
    expect(getQuoteAgeDays('2026-12-04', '2026-12-08')).toBe(4);
    expect(isQuoteStale('2026-12-04', '2026-12-08')).toBe(true);
    const warning = getStalenessWarning('2026-12-02', '2026-12-08');
    expect(warning.stale).toBe(true);
    expect(warning.ageDays).toBe(6);
    expect(warning.message).toContain('6 days old');
  });

  it('treats invalid dates as stale', () => {
    expect(getQuoteAgeDays('bad-date', '2026-12-08')).toBeNull();
    expect(isQuoteStale('bad-date', '2026-12-08')).toBe(true);
  });
});
