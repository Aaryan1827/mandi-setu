/**
 * Shared typed commodity allowlist and metadata config used by both /api/prices and the client UI.
 */
import type { CommodityConfig, SupportedCrop } from '../types/index.js';

export type { CommodityConfig, SupportedCrop };

export const COMMODITIES: readonly CommodityConfig[] = [
  {
    id: 'Onion',
    agmarknetName: 'Onion',
    labels: { en: 'Onion', hi: 'प्याज', mr: 'कांदा' },
    bilingualLabel: 'कांदा • Onion',
    imagePath: '/crops/onion.webp',
    emoji: '🧅',
    voiceTerms: ['onion', 'kanda', 'pyaz', 'कांदा', 'प्याज', 'प्याज़'],
  },
  {
    id: 'Tomato',
    agmarknetName: 'Tomato',
    labels: { en: 'Tomato', hi: 'टमाटर', mr: 'टोमॅटो' },
    bilingualLabel: 'टोमॅटो • Tomato',
    imagePath: '/crops/tomato.webp',
    emoji: '🍅',
    voiceTerms: ['tomato', 'tamatar', 'टोमॅटो', 'टमाटर'],
  },
  {
    id: 'Soybean',
    agmarknetName: 'Soybean',
    labels: { en: 'Soybean', hi: 'सोयाबीन', mr: 'सोयाबीन' },
    bilingualLabel: 'सोयाबीन • Soybean',
    imagePath: '/crops/soybean.webp',
    emoji: '🫘',
    voiceTerms: ['soybean', 'soya', 'soyabean', 'सोयाबीन'],
  },
  {
    id: 'Maize',
    agmarknetName: 'Maize',
    labels: { en: 'Corn (Maize)', hi: 'मक्का', mr: 'मका' },
    bilingualLabel: 'मका • Corn (Maize)',
    imagePath: null,
    emoji: '🌽',
    voiceTerms: ['maize', 'corn', 'maka', 'makka', 'मका', 'मक्का'],
  },
  {
    id: 'Cotton',
    agmarknetName: 'Cotton',
    labels: { en: 'Cotton (Kapas)', hi: 'कपास', mr: 'कापूस' },
    bilingualLabel: 'कापूस • Cotton',
    imagePath: null,
    emoji: '☁️',
    voiceTerms: ['cotton', 'kapas', 'kapus', 'कापूस', 'कपास'],
  },
] as const;

export const ALLOWED_COMMODITIES: readonly SupportedCrop[] = COMMODITIES.map((c) => c.id);

/**
 * Matches an untrusted commodity string strictly against the allowlist.
 *
 * @param raw - Untrusted commodity filter value.
 * @returns Canonical SupportedCrop id or null if disallowed.
 */
export function matchAllowlistedCommodity(raw: unknown): SupportedCrop | null {
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim().toLowerCase();
  if (!normalized) return null;

  for (const entry of COMMODITIES) {
    if (
      entry.id.toLowerCase() === normalized ||
      entry.agmarknetName.toLowerCase() === normalized
    ) {
      return entry.id;
    }
  }
  return null;
}
