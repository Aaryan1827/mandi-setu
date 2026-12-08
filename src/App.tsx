import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { HarvestInputForm, type FormValues } from './components/HarvestInputForm';
import { Header } from './components/Header';
import { MandiComparisonTable } from './components/MandiComparisonTable';
import { RealizationSummary } from './components/RealizationSummary';
import { getAvailableCommodities, getQuotesByCommodity } from './data/mandis';
import { getTranslations } from './i18n';
import { rankMandiRealizations } from './lib/realization';
import type { Language } from './lib/types';
import { useDebouncedValue } from './lib/useDebouncedValue';
import { INPUT_LIMITS, sanitizeText, validateRealizationInput } from './lib/validation';

const AiAdvisorPanel = lazy(() => import('./components/AiAdvisorPanel'));

const COMMODITIES = getAvailableCommodities();

/**
 * Root MandiSetu application component.
 */
export function App() {
  const [language, setLanguage] = useState<Language>('en');
  const [formValues, setFormValues] = useState<FormValues>({
    commodity: COMMODITIES[0] ?? 'Wheat',
    quantityQuintals: '20',
    transportRatePerKmPerQuintal: '3.5',
    handlingCostPerQuintal: '30',
    spoilagePercent: '2',
    farmerNotes: '',
  });

  const t = useMemo(() => getTranslations(language), [language]);
  const debouncedValues = useDebouncedValue(formValues, 200);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function handleFieldChange<K extends keyof FormValues>(field: K, value: FormValues[K]) {
    setFormValues((prev) => ({ ...prev, [field]: value }));
  }

  const validation = useMemo(
    () =>
      validateRealizationInput({
        quantityQuintals: debouncedValues.quantityQuintals,
        transportRatePerKmPerQuintal: debouncedValues.transportRatePerKmPerQuintal,
        handlingCostPerQuintal: debouncedValues.handlingCostPerQuintal,
        spoilagePercent: debouncedValues.spoilagePercent,
      }),
    [debouncedValues],
  );

  const rankedResults = useMemo(() => {
    if (!validation.ok || !validation.value) {
      return [];
    }
    const quotes = getQuotesByCommodity(debouncedValues.commodity);
    return rankMandiRealizations(quotes, validation.value);
  }, [debouncedValues.commodity, validation]);

  const sanitizedNotes = useMemo(
    () => sanitizeText(debouncedValues.farmerNotes, INPUT_LIMITS.farmerNotesMaxLength),
    [debouncedValues.farmerNotes],
  );

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-emerald-900 focus:px-4 focus:py-2 focus:text-base focus:font-semibold focus:text-white"
      >
        {t.skipToContent}
      </a>

      <Header language={language} onLanguageChange={setLanguage} t={t} />

      <main id="main-content" className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <HarvestInputForm
          values={formValues}
          commodities={COMMODITIES}
          validationErrors={validation.errors}
          onChange={handleFieldChange}
          t={t}
        />

        <RealizationSummary topResult={rankedResults[0]} language={language} t={t} />

        {rankedResults.length > 0 && (
          <MandiComparisonTable results={rankedResults} language={language} t={t} />
        )}

        {validation.ok && validation.value && (
          <Suspense
            fallback={
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-6 text-base text-stone-800">
                {t.loadingAiButton}
              </div>
            }
          >
            <AiAdvisorPanel
              commodity={debouncedValues.commodity}
              language={language}
              input={validation.value}
              farmerNotes={sanitizedNotes}
              results={rankedResults}
              hasValidationErrors={!validation.ok}
              t={t}
            />
          </Suspense>
        )}
      </main>

      <footer className="mx-auto max-w-6xl px-4 py-6 text-base text-stone-700 sm:px-6">
        {t.estimateDisclaimer}
      </footer>
    </div>
  );
}

export default App;
