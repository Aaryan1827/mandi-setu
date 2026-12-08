import type { TranslationKeys } from '../i18n';
import { INPUT_LIMITS } from '../lib/validation';

export interface FormValues {
  commodity: string;
  quantityQuintals: string;
  transportRatePerKmPerQuintal: string;
  handlingCostPerQuintal: string;
  spoilagePercent: string;
  farmerNotes: string;
}

interface HarvestInputFormProps {
  values: FormValues;
  commodities: readonly string[];
  validationErrors: readonly string[];
  onChange: <K extends keyof FormValues>(field: K, value: FormValues[K]) => void;
  t: Record<TranslationKeys, string>;
}

/**
 * Accessible form for entering harvest commodity, quantity, and logistics parameters.
 */
export function HarvestInputForm({
  values,
  commodities,
  validationErrors,
  onChange,
  t,
}: HarvestInputFormProps) {
  return (
    <section
      aria-labelledby="inputs-heading"
      className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <h2 id="inputs-heading" className="mb-4 text-xl font-semibold text-stone-900">
        {t.inputsHeading}
      </h2>

      {validationErrors.length > 0 && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-base text-red-900"
        >
          <ul className="list-disc space-y-1 pl-5">
            {validationErrors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label
            htmlFor="commodity-select"
            className="mb-1.5 block text-base font-medium text-stone-800"
          >
            {t.commodityLabel}
          </label>
          <select
            id="commodity-select"
            value={values.commodity}
            onChange={(e) => onChange('commodity', e.target.value)}
            className="min-h-11 w-full rounded-lg border border-stone-400 bg-white px-3 py-2 text-base text-stone-900"
          >
            {commodities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="quantity-input"
            className="mb-1.5 block text-base font-medium text-stone-800"
          >
            {t.quantityLabel}
          </label>
          <input
            id="quantity-input"
            type="number"
            inputMode="decimal"
            min={INPUT_LIMITS.quantityQuintals.min}
            max={INPUT_LIMITS.quantityQuintals.max}
            step="0.5"
            value={values.quantityQuintals}
            onChange={(e) => onChange('quantityQuintals', e.target.value)}
            className="min-h-11 w-full rounded-lg border border-stone-400 bg-white px-3 py-2 text-base text-stone-900"
          />
        </div>

        <div>
          <label
            htmlFor="transport-input"
            className="mb-1.5 block text-base font-medium text-stone-800"
          >
            {t.transportRateLabel}
          </label>
          <input
            id="transport-input"
            type="number"
            inputMode="decimal"
            min={INPUT_LIMITS.transportRatePerKmPerQuintal.min}
            max={INPUT_LIMITS.transportRatePerKmPerQuintal.max}
            step="0.5"
            value={values.transportRatePerKmPerQuintal}
            onChange={(e) => onChange('transportRatePerKmPerQuintal', e.target.value)}
            className="min-h-11 w-full rounded-lg border border-stone-400 bg-white px-3 py-2 text-base text-stone-900"
          />
        </div>

        <div>
          <label
            htmlFor="handling-input"
            className="mb-1.5 block text-base font-medium text-stone-800"
          >
            {t.handlingCostLabel}
          </label>
          <input
            id="handling-input"
            type="number"
            inputMode="decimal"
            min={INPUT_LIMITS.handlingCostPerQuintal.min}
            max={INPUT_LIMITS.handlingCostPerQuintal.max}
            step="5"
            value={values.handlingCostPerQuintal}
            onChange={(e) => onChange('handlingCostPerQuintal', e.target.value)}
            className="min-h-11 w-full rounded-lg border border-stone-400 bg-white px-3 py-2 text-base text-stone-900"
          />
        </div>

        <div>
          <label
            htmlFor="spoilage-input"
            className="mb-1.5 block text-base font-medium text-stone-800"
          >
            {t.spoilageLabel}
          </label>
          <input
            id="spoilage-input"
            type="number"
            inputMode="decimal"
            min={INPUT_LIMITS.spoilagePercent.min}
            max={INPUT_LIMITS.spoilagePercent.max}
            step="0.5"
            value={values.spoilagePercent}
            onChange={(e) => onChange('spoilagePercent', e.target.value)}
            className="min-h-11 w-full rounded-lg border border-stone-400 bg-white px-3 py-2 text-base text-stone-900"
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-1">
          <label
            htmlFor="farmer-notes-input"
            className="mb-1.5 block text-base font-medium text-stone-800"
          >
            {t.farmerNotesLabel}
          </label>
          <input
            id="farmer-notes-input"
            type="text"
            maxLength={INPUT_LIMITS.farmerNotesMaxLength}
            placeholder={t.farmerNotesPlaceholder}
            value={values.farmerNotes}
            onChange={(e) => onChange('farmerNotes', e.target.value)}
            className="min-h-11 w-full rounded-lg border border-stone-400 bg-white px-3 py-2 text-base text-stone-900"
          />
        </div>
      </div>
    </section>
  );
}
