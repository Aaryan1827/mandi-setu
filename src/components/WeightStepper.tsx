import type { Translator } from '../i18n';
import { MinusIcon, PlusIcon, TruckIcon } from './Icons';

export interface LogisticsInputs {
  quantity: number;
  grade: string;
  transportCostPerTrip: number;
  handlingPerUnit: number;
  commissionPercent: number;
  truckCapacity: number;
  farmerNotes: string;
}

interface WeightStepperProps {
  inputs: LogisticsInputs;
  grades: readonly string[];
  validationErrors: readonly string[];
  onChange: <K extends keyof LogisticsInputs>(field: K, value: LogisticsInputs[K]) => void;
  t: Translator;
}

export const MIN_WEIGHT_QTL = 1;
export const MAX_WEIGHT_QTL = 1000;

/**
 * Step 2: Accessible weight stepper (1-1000 quintals) with kg conversion, grade filter, and cost assumptions.
 */
export function WeightStepper({
  inputs,
  grades,
  validationErrors,
  onChange,
  t,
}: WeightStepperProps) {
  const isOutOfBounds =
    !Number.isFinite(inputs.quantity) ||
    inputs.quantity < MIN_WEIGHT_QTL ||
    inputs.quantity > MAX_WEIGHT_QTL;

  function stepQuantity(delta: number) {
    const base = Number.isFinite(inputs.quantity) ? inputs.quantity : MIN_WEIGHT_QTL;
    const next = Math.min(MAX_WEIGHT_QTL, Math.max(MIN_WEIGHT_QTL, Math.round(base + delta)));
    onChange('quantity', next);
  }

  return (
    <section
      aria-labelledby="weight-stepper-heading"
      className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <h2 id="weight-stepper-heading" className="text-xl font-bold text-ink">
            {t('stepWeightLabel')}
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              aria-label={t('decreaseQtyLabel')}
              disabled={inputs.quantity <= MIN_WEIGHT_QTL}
              onClick={() => stepQuantity(-1)}
              className="flex min-h-[56px] min-w-[56px] items-center justify-center rounded-2xl border-2 border-brand bg-surface text-brand hover:bg-brand-tint disabled:cursor-not-allowed disabled:opacity-40"
            >
              <MinusIcon />
            </button>

            <div className="flex items-center gap-2 rounded-2xl border-2 border-border bg-bg px-3 py-1">
              <label htmlFor="weight-quintal-input" className="sr-only">
                {t('quantityLabel')}
              </label>
              <input
                id="weight-quintal-input"
                type="number"
                inputMode="numeric"
                min={MIN_WEIGHT_QTL}
                max={MAX_WEIGHT_QTL}
                step={1}
                value={Number.isNaN(inputs.quantity) ? '' : inputs.quantity}
                onChange={(e) => {
                  const val = e.target.value === '' ? Number.NaN : Number(e.target.value);
                  onChange('quantity', val);
                }}
                aria-invalid={isOutOfBounds}
                className="min-h-[48px] w-24 bg-transparent text-center text-[28px] font-bold text-ink focus:outline-none"
              />
              <span className="text-base font-bold text-ink-muted">{t('quintalsUnit')}</span>
            </div>

            <button
              type="button"
              aria-label={t('increaseQtyLabel')}
              disabled={inputs.quantity >= MAX_WEIGHT_QTL}
              onClick={() => stepQuantity(1)}
              className="flex min-h-[56px] min-w-[56px] items-center justify-center rounded-2xl border-2 border-brand bg-brand text-surface hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <PlusIcon />
            </button>

            <span className="rounded-xl bg-bg px-3 py-2 text-base font-semibold text-ink-muted">
              = {Number.isFinite(inputs.quantity) ? Math.round(inputs.quantity * 100) : 0}{' '}
              {t('kgUnit')}
            </span>
          </div>
        </div>

        <div className="min-w-[180px]">
          <label htmlFor="grade-select" className="mb-1 block text-base font-bold text-ink">
            {t('gradeLabel')}
          </label>
          <select
            id="grade-select"
            value={inputs.grade}
            onChange={(e) => onChange('grade', e.target.value)}
            className="min-h-[56px] w-full rounded-2xl border border-border bg-bg px-4 text-base font-semibold text-ink"
          >
            <option value="ALL">{t('gradeAll')}</option>
            {grades.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
      </div>

      {(isOutOfBounds || validationErrors.length > 0) && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-deduction bg-deduction-bg p-3 text-base font-semibold text-deduction"
        >
          {isOutOfBounds ? t('qtyBoundsError') : validationErrors[0]}
        </div>
      )}

      <details className="mt-4 rounded-xl border border-border bg-bg p-3">
        <summary className="flex min-h-[44px] cursor-pointer items-center gap-2 text-base font-bold text-ink">
          <TruckIcon />
          <span>{t('logisticsToggle')}</span>
        </summary>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="transport-trip-input"
              className="mb-1 block text-base font-medium text-ink"
            >
              {t('transportPerTripLabel')}
            </label>
            <input
              id="transport-trip-input"
              type="number"
              min={0}
              max={100000}
              step={100}
              value={inputs.transportCostPerTrip}
              onChange={(e) => onChange('transportCostPerTrip', Number(e.target.value))}
              className="min-h-[56px] w-full rounded-xl border border-border bg-surface px-3 text-base font-semibold text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="handling-unit-input"
              className="mb-1 block text-base font-medium text-ink"
            >
              {t('handlingCostLabel')}
            </label>
            <input
              id="handling-unit-input"
              type="number"
              min={0}
              max={5000}
              step={5}
              value={inputs.handlingPerUnit}
              onChange={(e) => onChange('handlingPerUnit', Number(e.target.value))}
              className="min-h-[56px] w-full rounded-xl border border-border bg-surface px-3 text-base font-semibold text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="commission-pct-input"
              className="mb-1 block text-base font-medium text-ink"
            >
              {t('commissionLabel')}
            </label>
            <input
              id="commission-pct-input"
              type="number"
              min={0}
              max={20}
              step={0.5}
              value={inputs.commissionPercent}
              onChange={(e) => onChange('commissionPercent', Number(e.target.value))}
              className="min-h-[56px] w-full rounded-xl border border-border bg-surface px-3 text-base font-semibold text-ink"
            />
          </div>

          <div>
            <label htmlFor="truck-cap-input" className="mb-1 block text-base font-medium text-ink">
              {t('truckCapacityLabel')}
            </label>
            <input
              id="truck-cap-input"
              type="number"
              min={1}
              max={500}
              step={5}
              value={inputs.truckCapacity}
              onChange={(e) => onChange('truckCapacity', Number(e.target.value))}
              className="min-h-[56px] w-full rounded-xl border border-border bg-surface px-3 text-base font-semibold text-ink"
            />
          </div>
        </div>

        <div className="mt-3">
          <label htmlFor="farmer-notes-input" className="mb-1 block text-base font-medium text-ink">
            {t('farmerNotesLabel')}
          </label>
          <input
            id="farmer-notes-input"
            type="text"
            maxLength={300}
            placeholder={t('farmerNotesPlaceholder')}
            value={inputs.farmerNotes}
            onChange={(e) => onChange('farmerNotes', e.target.value)}
            className="min-h-[56px] w-full rounded-xl border border-border bg-surface px-3 text-base text-ink"
          />
        </div>
      </details>
    </section>
  );
}
