export const en = {
  appName: 'MandiSetu',
  appTagline: 'Farmer Market Intelligence — Compare Net Mandi Realization',
  skipToContent: 'Skip to main content',
  languageLabel: 'Language',
  languageEn: 'English',
  languageHi: 'हिन्दी',
  languageMr: 'मराठी',

  // Section headings & badges
  verifiedBadge: 'Verified Market Data',
  aiBadge: 'AI Suggestion (Non-binding)',
  estimateDisclaimer:
    'Figures below are estimates based on verified modal prices and your transport/spoilage inputs. Actual auction prices and profits are not guaranteed.',

  // Form labels
  inputsHeading: 'Harvest & Logistics Inputs',
  commodityLabel: 'Commodity',
  quantityLabel: 'Harvest Quantity (Quintals)',
  transportRateLabel: 'Transport Rate (₹ / km / Quintal)',
  handlingCostLabel: 'Loading & Handling (₹ / Quintal)',
  spoilageLabel: 'Expected Transit Spoilage (%)',
  farmerNotesLabel: 'Optional Question for AI Advisor (max 300 chars)',
  farmerNotesPlaceholder: 'e.g., Should I sell today or hold 2 days if moisture is 14%?',

  // Summary cards
  bestOptionLabel: 'Highest Estimated Net Market',
  netRealizationLabel: 'Estimated Net Realization',
  netRangeLabel: 'Estimated Range (Min–Max)',
  netPerQuintalLabel: 'Estimated Net / Quintal',
  effectiveQtyLabel: 'Saleable Qty after Spoilage',

  // Verified table
  verifiedTableHeading: 'Verified Mandi Quotes & Net Realization Comparison',
  colMarket: 'Market & District',
  colCommodityGrade: 'Commodity / Grade / Unit',
  colVerifiedPrice: 'Verified Modal Price (Range)',
  colDeductions: 'Est. Transport + Mandi Fee + Handling',
  colEstimatedNet: 'Est. Net Realization (Not Guaranteed)',
  colProvenance: 'Date & Source',
  topRankLabel: 'Top Est. Net',
  distanceUnit: 'km',
  feeLabel: 'Mandi fee',

  // AI Advisor
  aiSectionHeading: 'AI Market & Logistics Advisory',
  aiSectionDesc:
    'Uses your verified market comparison above to highlight risks and pre-dispatch checks. Never a guarantee of price or profit.',
  askAiButton: 'Get AI Advisory',
  loadingAiButton: 'Analyzing market data...',
  cachedResultBadge: 'Cached response',
  aiKeyRisksTitle: 'Key Market & Transit Risks',
  aiChecklistTitle: 'Pre-Dispatch Action Checklist',
  aiEmptyPrompt:
    'Select your commodity and logistics inputs, then click "Get AI Advisory" for tailored risk checks.',
  aiErrorPrefix: 'Advisory unavailable:',

  // Validation
  fixInputsMessage: 'Please correct the highlighted input values before requesting AI advice.',
} as const;

export type TranslationKeys = keyof typeof en;

export const hi: Record<TranslationKeys, string> = {
  appName: 'मंडीसेतु',
  appTagline: 'किसान बाज़ार इंटेलिजेंस — शुद्ध मंडी प्राप्ति की तुलना करें',
  skipToContent: 'मुख्य सामग्री पर जाएं',
  languageLabel: 'भाषा',
  languageEn: 'English',
  languageHi: 'हिन्दी',
  languageMr: 'मराठी',

  verifiedBadge: 'सत्यापित बाज़ार डेटा',
  aiBadge: 'AI सुझाव (गैर-बाध्यकारी)',
  estimateDisclaimer:
    'नीचे दिए गए आंकड़े सत्यापित मॉडल भाव और आपके परिवहन/खराबी इनपुट पर आधारित अनुमान हैं। वास्तविक नीलामी भाव या मुनाफे की कोई गारंटी नहीं है।',

  inputsHeading: 'फसल और परिवहन विवरण',
  commodityLabel: 'फसल (Commodity)',
  quantityLabel: 'फसल मात्रा (क्विंटल)',
  transportRateLabel: 'परिवहन दर (₹ / किमी / क्विंटल)',
  handlingCostLabel: 'लदाई व हैंडलिंग (₹ / क्विंटल)',
  spoilageLabel: 'अनुमानित परिवहन खराबी (%)',
  farmerNotesLabel: 'AI सलाहकार के लिए वैकल्पिक प्रश्न (अधिकतम 300 अक्षर)',
  farmerNotesPlaceholder: 'उदा., यदि नमी 14% है तो क्या मुझे आज बेचना चाहिए या 2 दिन रुकना चाहिए?',

  bestOptionLabel: 'उच्चतम अनुमानित शुद्ध मंडी',
  netRealizationLabel: 'अनुमानित शुद्ध प्राप्ति',
  netRangeLabel: 'अनुमानित सीमा (न्यूनतम–अधिकतम)',
  netPerQuintalLabel: 'अनुमानित शुद्ध / क्विंटल',
  effectiveQtyLabel: 'खराबी के बाद बिक्री योग्य मात्रा',

  verifiedTableHeading: 'सत्यापित मंडी भाव व शुद्ध प्राप्ति तुलना',
  colMarket: 'मंडी व जिला',
  colCommodityGrade: 'फसल / ग्रेड / इकाई',
  colVerifiedPrice: 'सत्यापित मॉडल भाव (सीमा)',
  colDeductions: 'अनुमानित परिवहन + मंडी शुल्क + हैंडलिंग',
  colEstimatedNet: 'अनुमानित शुद्ध प्राप्ति (गारंटी नहीं)',
  colProvenance: 'दिनांक व स्रोत',
  topRankLabel: 'शीर्ष अनुमानित शुद्ध',
  distanceUnit: 'किमी',
  feeLabel: 'मंडी शुल्क',

  aiSectionHeading: 'AI बाज़ार और परिवहन सलाह',
  aiSectionDesc:
    'ऊपर दी गई सत्यापित मंडी तुलना के आधार पर जोखिम और भेजने से पहले की जांच बताता है। भाव या लाभ की कोई गारंटी नहीं।',
  askAiButton: 'AI सलाह प्राप्त करें',
  loadingAiButton: 'बाज़ार डेटा का विश्लेषण हो रहा है...',
  cachedResultBadge: 'कैश्ड उत्तर',
  aiKeyRisksTitle: 'प्रमुख बाज़ार और परिवहन जोखिम',
  aiChecklistTitle: 'मंडी भेजने से पहले की जांच सूची',
  aiEmptyPrompt: 'अपनी फसल और परिवहन विवरण चुनें, फिर जोखिम जांच के लिए "AI सलाह प्राप्त करें" पर क्लिक करें।',
  aiErrorPrefix: 'सलाह उपलब्ध नहीं:',

  fixInputsMessage: 'AI सलाह लेने से पहले कृपया गलत इनपुट मान सुधारें।',
};

export const mr: Record<TranslationKeys, string> = {
  appName: 'मंडीसेतू',
  appTagline: 'शेतकरी बाजार माहिती — निव्वळ मंडी उत्पन्नाची तुलना करा',
  skipToContent: 'मुख्य मजकुराकडे जा',
  languageLabel: 'भाषा',
  languageEn: 'English',
  languageHi: 'हिन्दी',
  languageMr: 'मराठी',

  verifiedBadge: 'सत्यापित बाजार डेटा',
  aiBadge: 'AI सल्ला (बंधनकारक नाही)',
  estimateDisclaimer:
    'खालील आकडेवारी सत्यापित मॉडेल दर आणि तुमच्या वाहतूक/नुकसान माहितीवर आधारित अंदाज आहेत. प्रत्यक्ष लिलाव दर किंवा नफ्याची कोणतीही हमी नाही.',

  inputsHeading: 'पीक व वाहतूक तपशील',
  commodityLabel: 'शेतमाल (Commodity)',
  quantityLabel: 'शेतमाल प्रमाण (क्विंटल)',
  transportRateLabel: 'वाहतूक दर (₹ / किमी / क्विंटल)',
  handlingCostLabel: 'हमाली व हाताळणी (₹ / क्विंटल)',
  spoilageLabel: 'अपेक्षित वाहतूक नुकसान (%)',
  farmerNotesLabel: 'AI सल्लागारासाठी ऐच्छिक प्रश्न (कमाल 300 अक्षरे)',
  farmerNotesPlaceholder: 'उदा., आर्द्रता 14% असल्यास आज विकावे की 2 दिवस थांबावे?',

  bestOptionLabel: 'सर्वाधिक अंदाजे निव्वळ मंडी',
  netRealizationLabel: 'अंदाजे निव्वळ उत्पन्न',
  netRangeLabel: 'अंदाजे श्रेणी (किमान–कमाल)',
  netPerQuintalLabel: 'अंदाजे निव्वळ / क्विंटल',
  effectiveQtyLabel: 'नुकसानानंतर विक्रीयोग्य प्रमाण',

  verifiedTableHeading: 'सत्यापित मंडी दर व निव्वळ उत्पन्न तुलना',
  colMarket: 'बाजार समिती व जिल्हा',
  colCommodityGrade: 'शेतमाल / प्रत / एकक',
  colVerifiedPrice: 'सत्यापित मॉडेल दर (श्रेणी)',
  colDeductions: 'अंदाजे वाहतूक + मंडी शुल्क + हमाली',
  colEstimatedNet: 'अंदाजे निव्वळ उत्पन्न (हमी नाही)',
  colProvenance: 'दिनांक व स्रोत',
  topRankLabel: 'सर्वोच्च अंदाजे निव्वळ',
  distanceUnit: 'किमी',
  feeLabel: 'मंडी शुल्क',

  aiSectionHeading: 'AI बाजार व वाहतूक सल्ला',
  aiSectionDesc:
    'वरील सत्यापित मंडी तुलनेच्या आधारे जोखीम आणि पाठवण्यापूर्वीची तपासणी दर्शवते. दर किंवा नफ्याची कोणतीही हमी नाही.',
  askAiButton: 'AI सल्ला मिळवा',
  loadingAiButton: 'बाजार डेटाचे विश्लेषण सुरू आहे...',
  cachedResultBadge: 'कॅश्ड उत्तर',
  aiKeyRisksTitle: 'मुख्य बाजार व वाहतूक जोखीम',
  aiChecklistTitle: 'माल पाठवण्यापूर्वीची तपासणी यादी',
  aiEmptyPrompt:
    'तुमचा शेतमाल आणि वाहतूक तपशील निवडा, नंतर जोखीम तपासणीसाठी "AI सल्ला मिळवा" वर क्लिक करा.',
  aiErrorPrefix: 'सल्ला उपलब्ध नाही:',

  fixInputsMessage: 'AI सल्ला घेण्यापूर्वी कृपया चुकीची माहिती दुरुस्त करा.',
};
