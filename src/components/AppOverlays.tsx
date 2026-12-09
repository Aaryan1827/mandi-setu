/**
 * Lazy-loaded modal advice dialog and floating voice mic overlay wrapper.
 */
import { lazy, Suspense } from 'react';
import type { Translator } from '../i18n/index.js';
import type { MandiCardViewModel } from '../lib/marketCatalog.js';
import { isSpeechRecognitionSupported } from '../lib/voice.js';
import type { Language, SupportedCrop } from '../types/index.js';
import { ErrorBoundary } from './ErrorBoundary.js';

const AdviceDialog = lazy(() => import('./AdviceDialog.js'));
const AdviceSplitSection = lazy(() => import('./AdviceSplitSection.js'));
const VoiceMicFab = lazy(() => import('./VoiceMicFab.js'));

interface AppOverlaysProps {
  adviceOpen: boolean;
  onCloseAdvice: () => void;
  crop: SupportedCrop;
  language: Language;
  quantity: number;
  transportCostPerTrip: number;
  handlingPerUnit: number;
  farmerNotes: string;
  cards: readonly MandiCardViewModel[];
  hasValidationErrors: boolean;
  onVoiceResult: (parsed: { commodity?: SupportedCrop; quantity?: number }) => void;
  t: Translator;
}

/** Renders lazy-loaded AdviceDialog and VoiceMicFab guarded by ErrorBoundary. */
export function AppOverlays(props: AppOverlaysProps) {
  const {
    adviceOpen,
    onCloseAdvice,
    crop,
    language,
    quantity,
    transportCostPerTrip,
    handlingPerUnit,
    farmerNotes,
    cards,
    hasValidationErrors,
    onVoiceResult,
    t,
  } = props;

  return (
    <>
      {adviceOpen && (
        <ErrorBoundary fallbackMessage={t('errorBoundaryFallback')}>
          <Suspense fallback={null}>
            <AdviceDialog open={adviceOpen} onClose={onCloseAdvice} title={t('aiCardTitle')} t={t}>
              <AdviceSplitSection
                crop={crop}
                language={language}
                quantity={quantity}
                transportCostPerTrip={transportCostPerTrip}
                handlingPerUnit={handlingPerUnit}
                farmerNotes={farmerNotes}
                cards={cards}
                hasValidationErrors={hasValidationErrors}
                t={t}
              />
            </AdviceDialog>
          </Suspense>
        </ErrorBoundary>
      )}
      {isSpeechRecognitionSupported() && (
        <ErrorBoundary fallbackMessage={t('errorBoundaryFallback')}>
          <Suspense fallback={null}>
            <VoiceMicFab language={language} onVoiceResult={onVoiceResult} t={t} />
          </Suspense>
        </ErrorBoundary>
      )}
    </>
  );
}
