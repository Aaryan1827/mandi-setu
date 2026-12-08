import { describe, expect, it } from 'vitest';
import { ALLOWED_COMMODITIES, COMMODITIES, matchAllowlistedCommodity } from './commodities.js';

describe('commodities allowlist', () => {
  it('includes Onion, Tomato, Soybean, Maize, and Cotton', () => {
    expect(ALLOWED_COMMODITIES).toEqual(['Onion', 'Tomato', 'Soybean', 'Maize', 'Cotton']);
    expect(COMMODITIES).toHaveLength(5);
  });

  it('matches allowlisted crops case-insensitively and rejects unknown crops', () => {
    expect(matchAllowlistedCommodity('maize')).toBe('Maize');
    expect(matchAllowlistedCommodity('Cotton')).toBe('Cotton');
    expect(matchAllowlistedCommodity('Wheat')).toBeNull();
    expect(matchAllowlistedCommodity('Sugarcane')).toBeNull();
    expect(matchAllowlistedCommodity('https://evil.test')).toBeNull();
    expect(matchAllowlistedCommodity('')).toBeNull();
  });
});
