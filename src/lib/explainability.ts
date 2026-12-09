/**
 * Plain-language explainability builder ("Why this ranking?") for the top-ranked mandi card.
 */
import type { Language } from '../types/index.js';
import { formatInr } from './format.js';
import type { MandiCardViewModel } from './marketCatalog.js';

export interface RankingExplanation {
  headline: string;
  costLines: string[];
  comparisonLine: string;
}

interface ExplanationTokens {
  best: MandiCardViewModel;
  nearest: MandiCardViewModel;
  gross: string;
  transport: string;
  handling: string;
  commission: string;
  net: string;
  diffStr: string;
  sameMarket: boolean;
}

function buildMrExplanation(t: ExplanationTokens): RankingExplanation {
  const comparisonLine = t.sameMarket
    ? `${t.best.row.market} ही सर्वात जवळची आणि सर्वाधिक निव्वळ उत्पन्न देणारी मंडी आहे.`
    : `सर्वात जवळच्या ${t.nearest.row.market} (${t.nearest.distanceKm} किमी) मंडीपेक्षा अंदाजे ${t.diffStr} जास्त निव्वळ उत्पन्न आहे.`;
  return {
    headline: `${t.best.row.market} (${t.best.distanceKm} किमी) प्रथम क्रमांकावर का आहे?`,
    costLines: [
      `एकूण विक्री (भाव × वजन): ${t.gross}`,
      `वजा वाहतूक (${t.best.trips} फेऱ्या): −${t.transport}`,
      `वजा हमाली व मंडी शुल्क: −${t.handling} आणि −${t.commission}`,
      `अंदाजे निव्वळ उत्पन्न: ${t.net}`,
    ],
    comparisonLine,
  };
}

function buildHiExplanation(t: ExplanationTokens): RankingExplanation {
  const comparisonLine = t.sameMarket
    ? `${t.best.row.market} सबसे नजदीकी और सबसे अधिक शुद्ध कमाई वाली मंडी है।`
    : `सबसे नजदीकी ${t.nearest.row.market} (${t.nearest.distanceKm} किमी) मंडी से लगभग ${t.diffStr} अधिक शुद्ध प्राप्ति है।`;
  return {
    headline: `${t.best.row.market} (${t.best.distanceKm} किमी) सबसे ऊपर क्यों है?`,
    costLines: [
      `कुल बिक्री (भाव × मात्रा): ${t.gross}`,
      `घटाएं भाड़ा (${t.best.trips} फेरे): −${t.transport}`,
      `घटाएं हम्माली व मंडी शुल्क: −${t.handling} और −${t.commission}`,
      `अनुमानित शुद्ध प्राप्ति: ${t.net}`,
    ],
    comparisonLine,
  };
}

function buildEnExplanation(t: ExplanationTokens): RankingExplanation {
  const comparisonLine = t.sameMarket
    ? `${t.best.row.market} is both the nearest market and the highest estimated net return.`
    : `Estimated ${t.diffStr} higher take-home than the nearest market, ${t.nearest.row.market} (${t.nearest.distanceKm} km).`;
  return {
    headline: `Why ${t.best.row.market} (${t.best.distanceKm} km) ranks #1:`,
    costLines: [
      `Gross revenue (rate × qty): ${t.gross}`,
      `Less transport (${t.best.trips} trips): −${t.transport}`,
      `Less handling & mandi fee: −${t.handling} and −${t.commission}`,
      `Estimated net take-home: ${t.net}`,
    ],
    comparisonLine,
  };
}

/**
 * Generates an itemized cost breakdown and comparison against the nearest mandi
 * in Marathi, Hindi, or English without inventing any numbers.
 */
export function buildRankingExplanation(
  cards: readonly MandiCardViewModel[],
  language: Language,
): RankingExplanation | null {
  const best = cards[0];
  if (!best) return null;

  const nearest = [...cards].sort((a, b) => a.distanceKm - b.distanceKm)[0] ?? best;
  const tokens: ExplanationTokens = {
    best,
    nearest,
    gross: formatInr(best.grossRevenue, language),
    transport: formatInr(best.transportCost, language),
    handling: formatInr(best.handlingCost, language),
    commission: formatInr(best.commissionCost, language),
    net: formatInr(best.netRealization, language),
    diffStr: formatInr(Math.round(best.netRealization - nearest.netRealization), language),
    sameMarket: best.id === nearest.id,
  };

  if (language === 'mr') return buildMrExplanation(tokens);
  if (language === 'hi') return buildHiExplanation(tokens);
  return buildEnExplanation(tokens);
}
