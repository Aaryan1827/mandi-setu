/**
 * Root MandiSetu container coordinating tabs, hooks, ErrorBoundary, and lazy routes.
 */
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import type { CropPriceSummary } from './components/CropSelector.js';
import { ErrorBoundary } from './components/ErrorBoundary.js';
import { FirstRunGuide } from './components/FirstRunGuide.js';
import { Header } from './components/Header.js';
import { RatesTab } from './components/RatesTab.js';
import { TabNav, type AppTab } from './components/TabNav.js';
import type { LogisticsInputs } from './components/WeightStepper.js';
import { DEFAULT_LOGISTICS, UI_CONFIG, WEIGHT_BOUNDS } from './config/constants.js';
import { useDebouncedValue } from './hooks/useDebouncedValue.js';
import { useFirstRunGuide } from './hooks/useFirstRunGuide.js';
import { usePrices } from './hooks/usePrices.js';
import { useSellingRequests } from './hooks/useSellingRequests.js';
import { createPluralTranslator, createTranslator } from './i18n/index.js';
import { COMMODITIES } from './lib/commodities.js';
import { buildRankingExplanation } from './lib/explainability.js';
import { formatInr } from './lib/format.js';
import {
  buildMandiCards,
  getGradesForCrop,
  getValidatedPrices,
  type MandiCardViewModel,
  type VillageHub,
} from './lib/marketCatalog.js';
import { validateNetRealizationParams } from './lib/validate.js';
import {
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakText,
} from './lib/voice.js';
import type { Language, PriceRow, SupportedCrop, VerifiedBuyerItem } from './types/index.js';

const GroupPoolTab = lazy(() => import('./components/GroupPoolTab.js'));
const MySalesTab = lazy(() => import('./components/MySalesTab.js'));
const AdviceDialog = lazy(() => import('./components/AdviceDialog.js'));
const AdviceSplitSection = lazy(() => import('./components/AdviceSplitSection.js'));
const VoiceMicFab = lazy(() => import('./components/VoiceMicFab.js'));

function computeCropPriceRanges(
  activeCrop: SupportedCrop,
  liveOrActiveRows: readonly PriceRow[],
): Partial<Record<SupportedCrop, CropPriceSummary>> {
  const baseline = getValidatedPrices();
  const map: Partial<Record<SupportedCrop, CropPriceSummary>> = {};
  for (const entry of COMMODITIES) {
    const rows =
      entry.id === activeCrop && liveOrActiveRows.length > 0
        ? liveOrActiveRows
        : baseline.filter((r) => r.commodity === entry.id);
    if (rows.length === 0) continue;
    let minPrice = Number.POSITIVE_INFINITY;
    let maxPrice = 0;
    let date = '';
    for (const r of rows) {
      if (r.minPrice < minPrice) minPrice = r.minPrice;
      if (r.maxPrice > maxPrice) maxPrice = r.maxPrice;
      if (r.date > date) date = r.date;
    }
    if (Number.isFinite(minPrice) && maxPrice > 0) map[entry.id] = { minPrice, maxPrice, date };
  }
  return map;
}

/**
 * Root application shell managing language, active tab, and selling workflow state.
 */
export function App() {
  const [language, setLanguage] = useState<Language>('mr');
  const [activeTab, setActiveTab] = useState<AppTab>('rates');
  const [adviceOpen, setAdviceOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [village, setVillage] = useState<VillageHub>('niphad');
  const [crop, setCrop] = useState<SupportedCrop>('Onion');
  const [inputs, setInputs] = useState<LogisticsInputs>({
    quantity: DEFAULT_LOGISTICS.quantity,
    grade: 'ALL',
    transportCostPerTrip: DEFAULT_LOGISTICS.transportCostPerTrip,
    handlingPerUnit: DEFAULT_LOGISTICS.handlingPerUnit,
    commissionPercent: DEFAULT_LOGISTICS.commissionPercent,
    truckCapacity: DEFAULT_LOGISTICS.truckCapacity,
    farmerNotes: '',
  });

  const t = useMemo(() => createTranslator(language), [language]);
  const tPlural = useMemo(() => createPluralTranslator(language), [language]);
  const debouncedInputs = useDebouncedValue(inputs, UI_CONFIG.inputDebounceMs);
  const priceFeed = usePrices(crop);
  const { requests, addRequest, advanceRequest } = useSellingRequests();
  const [guideDismissed, dismissGuide] = useFirstRunGuide();
  const todayIsoDate = useMemo(() => new Date().toISOString().slice(0, 10), []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(null), UI_CONFIG.voiceToastMs);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  const grades = useMemo(() => getGradesForCrop(crop, priceFeed.rows), [crop, priceFeed.rows]);
  const priceRanges = useMemo(
    () => computeCropPriceRanges(crop, priceFeed.rows),
    [crop, priceFeed.rows],
  );
  const isWeightInRange =
    Number.isFinite(debouncedInputs.quantity) &&
    debouncedInputs.quantity >= WEIGHT_BOUNDS.min &&
    debouncedInputs.quantity <= WEIGHT_BOUNDS.max;

  const paramValidation = useMemo(
    () =>
      validateNetRealizationParams({
        quantity: isWeightInRange ? debouncedInputs.quantity : 0,
        truckCapacity: debouncedInputs.truckCapacity,
        transportCostPerTrip: debouncedInputs.transportCostPerTrip,
        handlingPerUnit: debouncedInputs.handlingPerUnit,
        commissionPercent: debouncedInputs.commissionPercent,
      }),
    [debouncedInputs, isWeightInRange],
  );

  const { cards, excludedMarkets } = useMemo(() => {
    if (!isWeightInRange || !paramValidation.ok || !paramValidation.value) {
      return { cards: [], excludedMarkets: [] };
    }
    return buildMandiCards({
      crop,
      grade: debouncedInputs.grade,
      village,
      params: paramValidation.value,
      sourceRows: priceFeed.rows,
    });
  }, [crop, debouncedInputs.grade, village, isWeightInRange, paramValidation, priceFeed.rows]);

  const explanation = useMemo(() => buildRankingExplanation(cards, language), [cards, language]);

  const handleInputChange = useCallback(
    <K extends keyof LogisticsInputs>(field: K, value: LogisticsInputs[K]) => {
      setInputs((prev) => ({ ...prev, [field]: value }));
    },
    [],
  );

  const handleCropChange = useCallback((nextCrop: SupportedCrop) => {
    setCrop(nextCrop);
    setInputs((prev) => ({ ...prev, grade: 'ALL' }));
  }, []);

  const handleSpeakCard = useCallback(
    (card: MandiCardViewModel) => {
      const msg = `${card.row.market} ${t('mandiSuffix')}, ${card.distanceKm} ${t('distanceUnit')}. ${t('takeHomeLabel')} ${formatInr(card.netRealization, language)}. ${t('estimatesNotGuaranteedNote')}`;
      speakText(msg, language);
    },
    [language, t],
  );

  const handleCreateSellingRequest = useCallback(
    (card: MandiCardViewModel, channel: 'solo' | 'pool' = 'solo', buyer?: VerifiedBuyerItem) => {
      addRequest({
        crop,
        quantity: debouncedInputs.quantity,
        targetMandi: `${card.row.market} ${t('mandiSuffix')}`,
        channel,
        buyerName: buyer?.name,
        estimatedNet: card.netRealization,
        provenance: {
          commodity: card.row.commodity,
          grade: card.row.grade,
          unit: card.row.unit,
          date: card.row.date,
          source: card.row.source,
        },
      });
      setToastMsg(t('requestCreatedMsg'));
      setActiveTab('orders');
    },
    [addRequest, crop, debouncedInputs.quantity, t],
  );

  return (
    <div className="min-h-screen bg-bg pb-[calc(var(--bottom-nav-height)+var(--fab-clearance)+env(safe-area-inset-bottom))] text-ink md:pb-[calc(var(--fab-clearance)+env(safe-area-inset-bottom))]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-brand focus:px-4 focus:py-3 focus:text-base focus:font-bold focus:text-surface"
      >
        {t('skipToContent')}
      </a>

      <Header
        language={language}
        village={village}
        speechSupported={isSpeechSynthesisSupported()}
        priceMode={priceFeed.mode}
        priceUpdatedDate={priceFeed.updatedDate}
        todayIsoDate={todayIsoDate}
        onLanguageChange={setLanguage}
        onVillageChange={setVillage}
        onSpeakOverview={() =>
          cards[0] ? handleSpeakCard(cards[0]) : speakText(t('appTagline'), language)
        }
        t={t}
      />
      <TabNav activeTab={activeTab} onSelectTab={setActiveTab} t={t} />

      <main id="main-content" className="mx-auto max-w-5xl space-y-6 px-4 py-5 sm:px-6">
        {!guideDismissed && <FirstRunGuide onDismiss={dismissGuide} t={t} />}
        {toastMsg && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-brand bg-brand-tint px-4 py-2.5 text-base font-bold text-brand"
          >
            {toastMsg}
          </div>
        )}

        {activeTab === 'rates' && (
          <RatesTab
            crop={crop}
            inputs={inputs}
            grades={grades}
            validationErrors={paramValidation.errors}
            priceRanges={priceRanges}
            priceMode={priceFeed.mode}
            priceUpdatedDate={priceFeed.updatedDate}
            cards={cards}
            excludedMarkets={excludedMarkets}
            explanation={explanation}
            language={language}
            speechSupported={isSpeechSynthesisSupported()}
            onSelectCrop={handleCropChange}
            onInputChange={handleInputChange}
            onOpenAdvice={() => setAdviceOpen(true)}
            onSpeakCard={handleSpeakCard}
            onCreateRequest={(card) => handleCreateSellingRequest(card, 'solo')}
            t={t}
            tPlural={tPlural}
          />
        )}

        {activeTab === 'pool' && (
          <ErrorBoundary fallbackMessage={t('errorBoundaryFallback')}>
            <Suspense fallback={<div className="p-6 text-base">{t('loadingTabMessage')}</div>}>
              <GroupPoolTab
                crop={crop}
                topCard={cards[0]}
                quantity={debouncedInputs.quantity}
                truckCapacity={debouncedInputs.truckCapacity}
                transportCostPerTrip={debouncedInputs.transportCostPerTrip}
                language={language}
                onJoinPool={(pooledNet) =>
                  cards[0] &&
                  handleCreateSellingRequest({ ...cards[0], netRealization: pooledNet }, 'pool')
                }
                onSendBuyerRequest={(buyer) =>
                  cards[0] && handleCreateSellingRequest(cards[0], 'solo', buyer)
                }
                t={t}
              />
            </Suspense>
          </ErrorBoundary>
        )}

        {activeTab === 'orders' && (
          <ErrorBoundary fallbackMessage={t('errorBoundaryFallback')}>
            <Suspense fallback={<div className="p-6 text-base">{t('loadingTabMessage')}</div>}>
              <MySalesTab
                requests={requests}
                language={language}
                onAdvanceStatus={advanceRequest}
                t={t}
              />
            </Suspense>
          </ErrorBoundary>
        )}
      </main>

      {adviceOpen && (
        <ErrorBoundary fallbackMessage={t('errorBoundaryFallback')}>
          <Suspense fallback={null}>
            <AdviceDialog
              open={adviceOpen}
              onClose={() => setAdviceOpen(false)}
              title={t('aiCardTitle')}
              t={t}
            >
              <AdviceSplitSection
                crop={crop}
                language={language}
                quantity={debouncedInputs.quantity}
                transportCostPerTrip={debouncedInputs.transportCostPerTrip}
                handlingPerUnit={debouncedInputs.handlingPerUnit}
                farmerNotes={debouncedInputs.farmerNotes}
                cards={cards}
                hasValidationErrors={!isWeightInRange || !paramValidation.ok}
                t={t}
              />
            </AdviceDialog>
          </Suspense>
        </ErrorBoundary>
      )}

      <footer className="mx-auto max-w-5xl px-4 py-4 text-base text-ink-muted sm:px-6">
        {t('footerDisclaimer')}
      </footer>

      {isSpeechRecognitionSupported() && (
        <ErrorBoundary fallbackMessage={t('errorBoundaryFallback')}>
          <Suspense fallback={null}>
            <VoiceMicFab
              language={language}
              onVoiceResult={(parsed) => {
                if (parsed.commodity) handleCropChange(parsed.commodity);
                if (parsed.quantity !== undefined) handleInputChange('quantity', parsed.quantity);
              }}
              t={t}
            />
          </Suspense>
        </ErrorBoundary>
      )}
    </div>
  );
}
