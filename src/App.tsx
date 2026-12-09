import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { CropSelector, type CropPriceSummary } from './components/CropSelector';
import { Header } from './components/Header';
import { ShieldIcon, SparkleIcon } from './components/Icons';
import { MandiResultCard } from './components/MandiResultCard';
import { TabNav, type AppTab } from './components/TabNav';
import {
  MAX_WEIGHT_QTL,
  MIN_WEIGHT_QTL,
  WeightStepper,
  type LogisticsInputs,
} from './components/WeightStepper';
import { createPluralTranslator, createTranslator } from './i18n';
import { COMMODITIES } from './lib/commodities';
import { formatInr } from './lib/format';
import {
  buildMandiCards,
  getGradesForCrop,
  getValidatedPrices,
  type MandiCardViewModel,
  type VillageHub,
} from './lib/marketCatalog';
import type { Language } from './lib/types';
import { useDebouncedValue } from './lib/useDebouncedValue';
import { usePrices } from './lib/usePrices';
import { validateNetRealizationParams } from './lib/validate';
import {
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakText,
  type SupportedCrop,
} from './lib/voice';

const GroupPoolTab = lazy(() => import('./components/GroupPoolTab'));
const MySalesTab = lazy(() => import('./components/MySalesTab'));
const AdviceDialog = lazy(() => import('./components/AdviceDialog'));
const AdviceSplitSection = lazy(() => import('./components/AdviceSplitSection'));
const VoiceMicFab = lazy(() => import('./components/VoiceMicFab'));

/**
 * Root MandiSetu application: Marathi-first, mobile-first farmer market intelligence.
 */
export function App() {
  const [language, setLanguage] = useState<Language>('mr');
  const [activeTab, setActiveTab] = useState<AppTab>('rates');
  const [adviceOpen, setAdviceOpen] = useState(false);
  const [village, setVillage] = useState<VillageHub>('niphad');
  const [crop, setCrop] = useState<SupportedCrop>('Onion');
  const [inputs, setInputs] = useState<LogisticsInputs>({
    quantity: 10,
    grade: 'ALL',
    transportCostPerTrip: 2500,
    handlingPerUnit: 25,
    commissionPercent: 2,
    truckCapacity: 50,
    farmerNotes: '',
  });

  const t = useMemo(() => createTranslator(language), [language]);
  const tPlural = useMemo(() => createPluralTranslator(language), [language]);
  const speechSupported = isSpeechSynthesisSupported();
  const recognitionSupported = isSpeechRecognitionSupported();
  const debouncedInputs = useDebouncedValue(inputs, 150);
  const priceFeed = usePrices(crop);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const grades = useMemo(() => getGradesForCrop(crop, priceFeed.rows), [crop, priceFeed.rows]);

  const todayIsoDate = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const priceRanges = useMemo(() => {
    const allBaseline = getValidatedPrices();
    const map: Partial<Record<SupportedCrop, CropPriceSummary>> = {};

    for (const entry of COMMODITIES) {
      const rows =
        entry.id === crop && priceFeed.rows.length > 0
          ? priceFeed.rows
          : allBaseline.filter((r) => r.commodity === entry.id);
      if (rows.length === 0) continue;

      let minPrice = Number.POSITIVE_INFINITY;
      let maxPrice = 0;
      let latestDate = '';
      for (const r of rows) {
        if (r.minPrice < minPrice) minPrice = r.minPrice;
        if (r.maxPrice > maxPrice) maxPrice = r.maxPrice;
        if (r.date > latestDate) latestDate = r.date;
      }
      if (Number.isFinite(minPrice) && maxPrice > 0) {
        map[entry.id] = { minPrice, maxPrice, date: latestDate };
      }
    }
    return map;
  }, [crop, priceFeed.rows]);

  const isWeightInRange =
    Number.isFinite(debouncedInputs.quantity) &&
    debouncedInputs.quantity >= MIN_WEIGHT_QTL &&
    debouncedInputs.quantity <= MAX_WEIGHT_QTL;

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
      const summary = `${card.row.market} ${t('mandiSuffix')}, ${card.distanceKm} ${t('distanceUnit')}. ${t('takeHomeLabel')} ${formatInr(card.netRealization, language)}. ${t('estimatesNotGuaranteedNote')}`;
      speakText(summary, language);
    },
    [language, t],
  );

  const handleSpeakOverview = useCallback(() => {
    const top = cards[0];
    if (top) {
      handleSpeakCard(top);
    } else {
      speakText(t('appTagline'), language);
    }
  }, [cards, handleSpeakCard, language, t]);

  const handleVoiceParsed = useCallback(
    (parsed: { commodity?: SupportedCrop; quantity?: number }) => {
      if (parsed.commodity) {
        handleCropChange(parsed.commodity);
      }
      if (parsed.quantity !== undefined) {
        handleInputChange('quantity', parsed.quantity);
      }
    },
    [handleCropChange, handleInputChange],
  );

  const dataSourceBadgeText =
    priceFeed.mode === 'live'
      ? t('liveDataBadge').replace('{date}', priceFeed.updatedDate || '—')
      : t('offlineDataBadge');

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
        speechSupported={speechSupported}
        priceMode={priceFeed.mode}
        priceUpdatedDate={priceFeed.updatedDate}
        todayIsoDate={todayIsoDate}
        onLanguageChange={setLanguage}
        onVillageChange={setVillage}
        onSpeakOverview={handleSpeakOverview}
        t={t}
      />

      <TabNav activeTab={activeTab} onSelectTab={setActiveTab} t={t} />

      <main id="main-content" className="mx-auto max-w-5xl space-y-6 px-4 py-5 sm:px-6">
        {activeTab === 'rates' && (
          <>
            <CropSelector
              selectedCrop={crop}
              priceRanges={priceRanges}
              language={language}
              onSelectCrop={handleCropChange}
              t={t}
            />

            <WeightStepper
              inputs={inputs}
              grades={grades}
              validationErrors={paramValidation.errors}
              onChange={handleInputChange}
              t={t}
            />

            <section aria-labelledby="results-heading" aria-live="polite" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="results-heading" className="text-xl font-bold text-ink">
                  {t('resultsHeading')}
                </h2>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-base font-bold ${
                      priceFeed.mode === 'live'
                        ? 'border-verified bg-verified-bg text-verified'
                        : 'border-border bg-surface text-ink-muted'
                    }`}
                  >
                    <ShieldIcon className="h-4 w-4" />
                    <span>{dataSourceBadgeText}</span>
                  </span>
                  <span className="text-base font-semibold text-ink-muted">
                    {t('estimatesNotGuaranteedNote')}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => setAdviceOpen(true)}
                  className="ai-cta-glow inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand to-brand-light px-6 text-base font-bold text-surface transition hover:opacity-95 sm:w-auto"
                >
                  <SparkleIcon />
                  <span>{t('checkAiAdviceBtn')}</span>
                </button>
                <p className="text-base font-medium text-ink-muted">{t('aiAdviceCaption')}</p>
              </div>

              {excludedMarkets.length > 0 && (
                <p className="rounded-xl border border-border bg-surface px-3.5 py-2 text-base text-ink-muted">
                  {t('excludedMarketsNote').replace(
                    '{markets}',
                    `${excludedMarkets.join(', ')} (${t('distanceUnavailable')})`,
                  )}
                </p>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {cards.map((card, index) => (
                  <MandiResultCard
                    key={card.id}
                    card={card}
                    quantity={debouncedInputs.quantity}
                    isBest={index === 0}
                    language={language}
                    speechSupported={speechSupported}
                    onListen={handleSpeakCard}
                    onOpenAdvice={index === 0 ? () => setAdviceOpen(true) : undefined}
                    t={t}
                    tPlural={tPlural}
                  />
                ))}
              </div>
            </section>
          </>
        )}

        {activeTab === 'pool' && (
          <Suspense
            fallback={
              <div className="rounded-2xl border border-border bg-surface p-6 text-base font-semibold text-ink-muted">
                {t('loadingTabMessage')}
              </div>
            }
          >
            <GroupPoolTab
              topCard={cards[0]}
              quantity={debouncedInputs.quantity}
              truckCapacity={debouncedInputs.truckCapacity}
              transportCostPerTrip={debouncedInputs.transportCostPerTrip}
              language={language}
              t={t}
            />
          </Suspense>
        )}

        {activeTab === 'orders' && (
          <Suspense
            fallback={
              <div className="rounded-2xl border border-border bg-surface p-6 text-base font-semibold text-ink-muted">
                {t('loadingTabMessage')}
              </div>
            }
          >
            <MySalesTab t={t} />
          </Suspense>
        )}
      </main>

      {adviceOpen && (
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
      )}

      <footer className="mx-auto max-w-5xl px-4 py-4 text-base text-ink-muted sm:px-6">
        {t('footerDisclaimer')}
      </footer>

      {recognitionSupported && (
        <Suspense fallback={null}>
          <VoiceMicFab language={language} onVoiceResult={handleVoiceParsed} t={t} />
        </Suspense>
      )}
    </div>
  );
}

export default App;
