/**
 * Pure buyer filtering helpers by selected crop and harvest quantity.
 */
import type { SupportedCrop, VerifiedBuyerItem } from '../types/index.js';

/**
 * Filters demo buyers to those accepting the given crop and accommodating the quantity.
 */
export function filterBuyersByCropAndQty(
  buyers: readonly VerifiedBuyerItem[],
  crop: SupportedCrop,
  quantity: number,
): VerifiedBuyerItem[] {
  return buyers.filter(
    (b) => b.crops.includes(crop) && quantity >= b.minQuintals && quantity <= b.maxQuintals,
  );
}
