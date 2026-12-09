/**
 * Deterministic rule-based market advisory generator used as fallback when Gemini is unavailable.
 * Pure TypeScript module safe for both client and serverless runtimes.
 */
import { API_CONFIG } from '../config/constants.js';
import type { AdviseRequestPayload, AdviseResponsePayload, Language } from '../types/index.js';
import { isQuoteStale } from './stale.js';

type MarketItem = AdviseRequestPayload['topMarkets'][number];

interface AdviceCopyContext {
  commodity: string;
  best: MarketItem;
  nearest: MarketItem;
  netDiff: number;
  hasStale: boolean;
  disclaimer: string;
}

const DISCLAIMERS: Record<Language, string> = {
  hi: 'यह केवल अनुमान है, भाव या मुनाफे की कोई गारंटी नहीं है।',
  mr: 'हा केवळ अंदाज आहे, दर किंवा नफ्याची कोणतीही हमी नाही.',
  en: 'Estimates only, not guaranteed. Always verify live auction rates before dispatch.',
};

function formatRupees(value: number): string {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

function buildMrCopy(c: AdviceCopyContext): Pick<
  AdviseResponsePayload,
  'suggestion' | 'keyRisks' | 'actionChecklist'
> {
  const diffLine =
    c.best.market === c.nearest.market
      ? `सर्वात जवळची ${c.nearest.market} मंडीच सर्वाधिक निव्वळ उत्पन्न देते.`
      : `सर्वात जवळच्या ${c.nearest.market} (${c.nearest.distanceKm} किमी) मंडीपेक्षा अंदाजे ${formatRupees(c.netDiff)} जास्त निव्वळ उत्पन्न आहे.`;
  const staleLine = c.hasStale
    ? 'काही दर ३ दिवसांपेक्षा जुने आहेत; माल पाठवण्यापूर्वी ताजा भाव तपासा.'
    : 'दरांची तारीख तपासली आहे; मंडीतील प्रत्यक्ष लिलाव दर बदलू शकतात.';
  return {
    suggestion: `${c.commodity} साठी ${c.best.market} (${c.best.distanceKm} किमी) येथे सर्वाधिक अंदाजे निव्वळ उत्पन्न ${formatRupees(c.best.estimatedNetRealization)} आहे. ${diffLine} ${staleLine} ${c.disclaimer}`,
    keyRisks: [
      c.hasStale
        ? '३ दिवसांपेक्षा जुना बाजारभाव असू शकतो — ताजा लिलाव दर विचारा.'
        : 'लिलाव आवक आणि प्रतवारीनुसार दर बदलू शकतात.',
      'वाहतूक आणि हमाली खर्च प्रत्यक्ष भारानुसार बदलू शकतो.',
    ],
    actionChecklist: [
      `${c.best.market} मंडीतील आजची आवक आणि प्रतवारी तपासा.`,
      'काटा पावती व मंडी शुल्क आधीच निश्चित करा.',
    ],
  };
}

function buildHiCopy(c: AdviceCopyContext): Pick<
  AdviseResponsePayload,
  'suggestion' | 'keyRisks' | 'actionChecklist'
> {
  const diffLine =
    c.best.market === c.nearest.market
      ? `सबसे नजदीकी ${c.nearest.market} मंडी ही सबसे अधिक शुद्ध प्राप्ति दे रही है।`
      : `सबसे नजदीकी ${c.nearest.market} (${c.nearest.distanceKm} किमी) मंडी से लगभग ${formatRupees(c.netDiff)} अधिक शुद्ध प्राप्ति अनुमानित है।`;
  const staleLine = c.hasStale
    ? 'कुछ भाव 3 दिन से अधिक पुराने हैं; भेजने से पहले ताज़ा दर जांचें।'
    : 'दिनांक सत्यापित है, फिर भी मंडी नीलामी में भाव बदल सकते हैं।';
  return {
    suggestion: `${c.commodity} के लिए ${c.best.market} (${c.best.distanceKm} किमी) में सबसे अधिक अनुमानित शुद्ध प्राप्ति ${formatRupees(c.best.estimatedNetRealization)} है। ${diffLine} ${staleLine} ${c.disclaimer}`,
    keyRisks: [
      c.hasStale
        ? '3 दिन से पुराना भाव मौजूद है — डिस्पैच से पहले पुष्टि करें।'
        : 'मंडी आवक और नमी/ग्रेड के अनुसार भाव घट-बढ़ सकते हैं।',
      'भाड़ा और हमाली वास्तविक लोड के अनुसार बदल सकती है।',
    ],
    actionChecklist: [
      `${c.best.market} मंडी में आज की आवक और ग्रेड की पुष्टि करें।`,
      'तौल पर्ची और मंडी शुल्क की रसीद सुरक्षित रखें।',
    ],
  };
}

function buildEnCopy(c: AdviceCopyContext): Pick<
  AdviseResponsePayload,
  'suggestion' | 'keyRisks' | 'actionChecklist'
> {
  const diffLine =
    c.best.market === c.nearest.market
      ? `The nearest market (${c.nearest.market}) also gives the highest estimated net return.`
      : `This is ${formatRupees(c.netDiff)} higher than the nearest market, ${c.nearest.market} (${c.nearest.distanceKm} km).`;
  const staleLine = c.hasStale
    ? 'Warning: at least one quote is older than 3 days—confirm live rates before dispatch.'
    : 'Quote dates are recent, though live auction prices can still shift.';
  return {
    suggestion: `For ${c.commodity}, ${c.best.market} (${c.best.distanceKm} km) shows the highest estimated net realization at ${formatRupees(c.best.estimatedNetRealization)}. ${diffLine} ${staleLine} ${c.disclaimer}`,
    keyRisks: [
      c.hasStale
        ? 'Stale quote (>3 days) present; verify today’s auction rate.'
        : 'Auction rates fluctuate with daily arrivals and grade.',
      'Actual freight and handling costs may vary from assumptions.',
    ],
    actionChecklist: [
      `Confirm today's arrival volume and grade at ${c.best.market}.`,
      'Keep weighbridge slip and mandi fee receipt for settlement.',
    ],
  };
}

/**
 * Generates deterministic, plain-language advisory in en/hi/mr from ranked market data
 * without inventing any numbers.
 */
export function buildRuleAdvice(payload: AdviseRequestPayload): AdviseResponsePayload {
  const best = [...payload.topMarkets].sort(
    (a, b) => b.estimatedNetRealization - a.estimatedNetRealization,
  )[0];
  const nearest = [...payload.topMarkets].sort((a, b) => a.distanceKm - b.distanceKm)[0] ?? best;
  const disclaimer = DISCLAIMERS[payload.language];

  if (!best || !nearest) {
    return {
      source: 'fallback',
      model: 'rule-based',
      verifiedFacts: [],
      suggestion: disclaimer,
      summary: disclaimer,
      keyRisks: [],
      actionChecklist: [],
      disclaimer,
    };
  }

  const latestDate = payload.topMarkets.reduce(
    (latest, m) => (m.date > latest ? m.date : latest),
    best.date,
  );
  const ctx: AdviceCopyContext = {
    commodity: payload.commodity,
    best,
    nearest,
    netDiff: Math.round(best.estimatedNetRealization - nearest.estimatedNetRealization),
    hasStale: payload.topMarkets.some((m) => isQuoteStale(m.date, latestDate)),
    disclaimer,
  };
  const verifiedFacts = payload.topMarkets
    .slice(0, API_CONFIG.factsPreviewCount)
    .map(
      (m) =>
        `${m.market}: ${formatRupees(m.modalPricePerQuintal)} (${m.unit}, ${m.grade}, ${m.date}, ${m.source})`,
    );

  const copy =
    payload.language === 'mr'
      ? buildMrCopy(ctx)
      : payload.language === 'hi'
        ? buildHiCopy(ctx)
        : buildEnCopy(ctx);

  return { source: 'fallback', model: 'rule-based', verifiedFacts, ...copy, summary: copy.suggestion, disclaimer };
}
