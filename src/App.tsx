/**
 * Root MandiSetu container coordinating tabs, hooks, ErrorBoundary, and lazy routes.
 */
import { lazy, Suspense, useState } from 'react';
import { AppOverlays } from './components/AppOverlays.js';
import { ErrorBoundary } from './components/ErrorBoundary.js';
import { FirstRunGuide } from './components/FirstRunGuide.js';
import { Header } from './components/Header.js';
import { RatesTab } from './components/RatesTab.js';
import { TabNav, type AppTab } from './components/TabNav.js';
import { useMandiAppState } from './hooks/useMandiAppState.js';
import { isSpeechSynthesisSupported, speakText } from './lib/voice.js';

const GroupPoolTab = lazy(() => import('./components/GroupPoolTab.js'));
const MySalesTab = lazy(() => import('./components/MySalesTab.js'));

/** Root application shell managing language, active tab, and selling workflow state. */
export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('rates');
  const [adviceOpen, setAdviceOpen] = useState(false);
  const state = useMandiAppState(() => setActiveTab('orders'));
  const { t, cards, debouncedInputs, paramValidation } = state;

  return (
    <div className="min-h-screen bg-bg pb-[calc(var(--bottom-nav-height)+var(--fab-clearance)+env(safe-area-inset-bottom))] text-ink md:pb-[calc(var(--fab-clearance)+env(safe-area-inset-bottom))]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-brand focus:px-4 focus:py-3 focus:text-base focus:font-bold focus:text-surface"
      >
        {t('skipToContent')}
      </a>
      <Header
        language={state.language}
        village={state.village}
        speechSupported={isSpeechSynthesisSupported()}
        priceMode={state.priceFeed.mode}
        priceUpdatedDate={state.priceFeed.updatedDate}
        todayIsoDate={state.todayIsoDate}
        onLanguageChange={state.setLanguage}
        onVillageChange={state.setVillage}
        onSpeakOverview={() =>
          cards[0] ? state.handleSpeakCard(cards[0]) : speakText(t('appTagline'), state.language)
        }
        t={t}
      />
      <TabNav activeTab={activeTab} onSelectTab={setActiveTab} t={t} />
      <main id="main-content" className="mx-auto max-w-5xl space-y-6 px-4 py-5 sm:px-6">
        {!state.guideDismissed && <FirstRunGuide onDismiss={state.dismissGuide} t={t} />}
        {state.toastMsg && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-brand bg-brand-tint px-4 py-2.5 text-base font-bold text-brand"
          >
            {state.toastMsg}
          </div>
        )}
        {activeTab === 'rates' && (
          <RatesTab
            crop={state.crop}
            inputs={state.inputs}
            grades={state.grades}
            validationErrors={paramValidation.errors}
            priceRanges={state.priceRanges}
            priceMode={state.priceFeed.mode}
            priceUpdatedDate={state.priceFeed.updatedDate}
            cards={cards}
            excludedMarkets={state.excludedMarkets}
            explanation={state.explanation}
            language={state.language}
            speechSupported={isSpeechSynthesisSupported()}
            onSelectCrop={state.handleCropChange}
            onInputChange={state.handleInputChange}
            onOpenAdvice={() => setAdviceOpen(true)}
            onSpeakCard={state.handleSpeakCard}
            onCreateRequest={(card) => state.handleCreateSellingRequest(card, 'solo')}
            t={t}
            tPlural={state.tPlural}
          />
        )}
        {activeTab === 'pool' && (
          <ErrorBoundary fallbackMessage={t('errorBoundaryFallback')}>
            <Suspense fallback={<div className="p-6 text-base">{t('loadingTabMessage')}</div>}>
              <GroupPoolTab
                crop={state.crop}
                topCard={cards[0]}
                quantity={debouncedInputs.quantity}
                truckCapacity={debouncedInputs.truckCapacity}
                transportCostPerTrip={debouncedInputs.transportCostPerTrip}
                language={state.language}
                onJoinPool={(pooledNet) =>
                  cards[0] &&
                  state.handleCreateSellingRequest(
                    { ...cards[0], netRealization: pooledNet },
                    'pool',
                  )
                }
                onSendBuyerRequest={(buyer) =>
                  cards[0] && state.handleCreateSellingRequest(cards[0], 'solo', buyer)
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
                requests={state.requests}
                language={state.language}
                onAdvanceStatus={state.advanceRequest}
                t={t}
              />
            </Suspense>
          </ErrorBoundary>
        )}
      </main>
      <footer className="mx-auto max-w-5xl px-4 py-4 text-base text-ink-muted sm:px-6">
        {t('footerDisclaimer')}
      </footer>
      <AppOverlays
        adviceOpen={adviceOpen}
        onCloseAdvice={() => setAdviceOpen(false)}
        crop={state.crop}
        language={state.language}
        quantity={debouncedInputs.quantity}
        transportCostPerTrip={debouncedInputs.transportCostPerTrip}
        handlingPerUnit={debouncedInputs.handlingPerUnit}
        farmerNotes={debouncedInputs.farmerNotes}
        cards={cards}
        hasValidationErrors={!state.isWeightInRange || !paramValidation.ok}
        onVoiceResult={(parsed) => {
          if (parsed.commodity) state.handleCropChange(parsed.commodity);
          if (parsed.quantity !== undefined) state.handleInputChange('quantity', parsed.quantity);
        }}
        t={t}
      />
    </div>
  );
}
