import { isQuoteStale } from './stale.js';
import type { AdviseRequestPayload, AdviseResponsePayload, Language } from './types.js';

function getFallbackDisclaimer(language: Language): string {
  if (language === 'hi') {
    return 'यह केवल अनुमान है, भाव या मुनाफे की कोई गारंटी नहीं है।';
  }
  if (language === 'mr') {
    return 'हा केवळ अंदाज आहे, दर किंवा नफ्याची कोणतीही हमी नाही.';
  }
  return 'Estimates only, not guaranteed. Always verify live auction rates before dispatch.';
}

function formatRupees(value: number): string {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

/**
 * Generates deterministic, plain-language advisory in en/hi/mr from ranked market data
 * without inventing any numbers.
 *
 * @param payload - Validated advisory request payload.
 * @returns Fallback AdviseResponsePayload with verifiedFacts and deterministic suggestion.
 */
export function buildRuleAdvice(payload: AdviseRequestPayload): AdviseResponsePayload {
  const sortedByNet = [...payload.topMarkets].sort(
    (a, b) => b.estimatedNetRealization - a.estimatedNetRealization,
  );
  const best = sortedByNet[0] ?? payload.topMarkets[0];
  const nearest = [...payload.topMarkets].sort((a, b) => a.distanceKm - b.distanceKm)[0] ?? best;

  if (!best || !nearest) {
    const disclaimer = getFallbackDisclaimer(payload.language);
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

  const netDiff = Math.round(best.estimatedNetRealization - nearest.estimatedNetRealization);
  const latestDate = payload.topMarkets.reduce(
    (latest, m) => (m.date > latest ? m.date : latest),
    best.date,
  );
  const hasStaleQuote = payload.topMarkets.some((m) => isQuoteStale(m.date, latestDate));

  const verifiedFacts = payload.topMarkets
    .slice(0, 3)
    .map(
      (m) =>
        `${m.market}: ${formatRupees(m.modalPricePerQuintal)} (${m.unit}, ${m.grade}, ${m.date}, ${m.source})`,
    );

  const disclaimer = getFallbackDisclaimer(payload.language);
  let suggestion: string;
  let keyRisks: string[];
  let actionChecklist: string[];

  if (payload.language === 'mr') {
    const diffSentence =
      best.market === nearest.market
        ? `सर्वात जवळची ${nearest.market} मंडीच सर्वाधिक निव्वळ उत्पन्न देते.`
        : `सर्वात जवळच्या ${nearest.market} (${nearest.distanceKm} किमी) मंडीपेक्षा अंदाजे ${formatRupees(netDiff)} जास्त निव्वळ उत्पन्न आहे.`;
    const staleSentence = hasStaleQuote
      ? 'काही दर ३ दिवसांपेक्षा जुने आहेत; माल पाठवण्यापूर्वी ताजा भाव तपासा.'
      : 'दरांची तारीख तपासली आहे; मंडीतील प्रत्यक्ष लिलाव दर बदलू शकतात.';
    suggestion = `${payload.commodity} साठी ${best.market} (${best.distanceKm} किमी) येथे सर्वाधिक अंदाजे निव्वळ उत्पन्न ${formatRupees(best.estimatedNetRealization)} आहे. ${diffSentence} ${staleSentence} ${disclaimer}`;
    keyRisks = [
      hasStaleQuote
        ? '३ दिवसांपेक्षा जुना बाजारभाव असू शकतो — ताजा लिलाव दर विचारा.'
        : 'लिलाव आवक आणि प्रतवारीनुसार दर बदलू शकतात.',
      'वाहतूक आणि हमाली खर्च प्रत्यक्ष भारानुसार बदलू शकतो.',
    ];
    actionChecklist = [
      `${best.market} मंडीतील आजची आवक आणि प्रतवारी तपासा.`,
      'काटा पावती व मंडी शुल्क आधीच निश्चित करा.',
    ];
  } else if (payload.language === 'hi') {
    const diffSentence =
      best.market === nearest.market
        ? `सबसे नजदीकी ${nearest.market} मंडी ही सबसे अधिक शुद्ध प्राप्ति दे रही है।`
        : `सबसे नजदीकी ${nearest.market} (${nearest.distanceKm} किमी) मंडी से लगभग ${formatRupees(netDiff)} अधिक शुद्ध प्राप्ति अनुमानित है।`;
    const staleSentence = hasStaleQuote
      ? 'कुछ भाव 3 दिन से अधिक पुराने हैं; भेजने से पहले ताज़ा दर जांचें।'
      : 'दिनांक सत्यापित है, फिर भी मंडी नीलामी में भाव बदल सकते हैं।';
    suggestion = `${payload.commodity} के लिए ${best.market} (${best.distanceKm} किमी) में सबसे अधिक अनुमानित शुद्ध प्राप्ति ${formatRupees(best.estimatedNetRealization)} है। ${diffSentence} ${staleSentence} ${disclaimer}`;
    keyRisks = [
      hasStaleQuote
        ? '3 दिन से पुराना भाव मौजूद है — डिस्पैच से पहले पुष्टि करें।'
        : 'मंडी आवक और नमी/ग्रेड के अनुसार भाव घट-बढ़ सकते हैं।',
      'भाड़ा और हमाली वास्तविक लोड के अनुसार बदल सकती है।',
    ];
    actionChecklist = [
      `${best.market} मंडी में आज की आवक और ग्रेड की पुष्टि करें।`,
      'तौल पर्ची और मंडी शुल्क की रसीद सुरक्षित रखें।',
    ];
  } else {
    const diffSentence =
      best.market === nearest.market
        ? `The nearest market (${nearest.market}) also gives the highest estimated net return.`
        : `This is ${formatRupees(netDiff)} higher than the nearest market, ${nearest.market} (${nearest.distanceKm} km).`;
    const staleSentence = hasStaleQuote
      ? 'Warning: at least one quote is older than 3 days—confirm live rates before dispatch.'
      : 'Quote dates are recent, though live auction prices can still shift.';
    suggestion = `For ${payload.commodity}, ${best.market} (${best.distanceKm} km) shows the highest estimated net realization at ${formatRupees(best.estimatedNetRealization)}. ${diffSentence} ${staleSentence} ${disclaimer}`;
    keyRisks = [
      hasStaleQuote
        ? 'Stale quote (>3 days) present; verify today’s auction rate.'
        : 'Auction rates fluctuate with daily arrivals and grade.',
      'Actual freight and handling costs may vary from assumptions.',
    ];
    actionChecklist = [
      `Confirm today's arrival volume and grade at ${best.market}.`,
      'Keep weighbridge slip and mandi fee receipt for settlement.',
    ];
  }

  return {
    source: 'fallback',
    model: 'rule-based',
    verifiedFacts,
    suggestion,
    summary: suggestion,
    keyRisks,
    actionChecklist,
    disclaimer,
  };
}
