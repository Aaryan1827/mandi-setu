/**
 * Step 2: Accessible weight stepper (1-1000 quintals) with kg conversion and grade pill.
 */
import { WEIGHT_BOUNDS } from '../config/constants.js';
import type { Translator } from '../i18n/index.js';
import { GradePillPopover } from './GradePillPopover.js';
import { MinusIcon, PlusIcon } from './Icons.js';
import { LogisticsPanel, type LogisticsInputs } from './LogisticsPanel.js';

export type { LogisticsInputs };

interface WeightStepperProps {
  inputs: LogisticsInputs;
  grades: readonly string[];
  validationErrors: readonly string[];
  onChange: <K extends keyof LogisticsInputs>(field: K, value: LogisticsInputs[K]) => void;
  t: Translator;
}

/**
 * Renders 56px -/+ weight stepper controls, kg conversion, grade filter pill, and logistics panel.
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
    inputs.quantity < WEIGHT_BOUNDS.min ||
    inputs.quantity > WEIGHT_BOUNDS.max;
  const kgValue = Number.isFinite(inputs.quantity)
    ? Math.round(inputs.quantity * WEIGHT_BOUNDS.kgPerQuintal)
    : 0;

  function stepQuantity(delta: number) {
    const base = Number.isFinite(inputs.quantity) ? inputs.quantity : WEIGHT_BOUNDS.min;
    const next = Math.min(WEIGHT_BOUNDS.max, Math.max(WEIGHT_BOUNDS.min, Math.round(base + delta)));
    onChange('quantity', next);
  }

  return (
    <section
      aria-labelledby="weight-stepper-heading"
      className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
    >
      <div className="space-y-2">
        <h2 id="weight-stepper-heading" className="text-xl font-bold text-ink">
          {t('stepWeightLabel')}
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            aria-label={t('decreaseQtyLabel')}
            disabled={inputs.quantity <= WEIGHT_BOUNDS.min}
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
              min={WEIGHT_BOUNDS.min}
              max={WEIGHT_BOUNDS.max}
              step={1}
              value={Number.isNaN(inputs.quantity) ? '' : inputs.quantity}
              onChange={(e) =>
                onChange('quantity', e.target.value === '' ? Number.NaN : Number(e.target.value))
              }
              aria-invalid={isOutOfBounds}
              className="min-h-[48px] w-24 bg-transparent text-center text-[28px] font-bold text-ink focus:outline-none"
            />
            <span className="text-base font-bold text-ink-muted">{t('quintalsUnit')}</span>
          </div>
          <button
            type="button"
            aria-label={t('increaseQtyLabel')}
            disabled={inputs.quantity >= WEIGHT_BOUNDS.max}
            onClick={() => stepQuantity(1)}
            className="flex min-h-[56px] min-w-[56px] items-center justify-center rounded-2xl border-2 border-brand bg-brand text-surface hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <PlusIcon />
          </button>
          <span className="rounded-xl bg-bg px-3 py-2 text-base font-semibold text-ink-muted">
            = {kgValue} {t('kgUnit')}
          </span>
          <GradePillPopover
            grade={inputs.grade}
            grades={grades}
            onSelectGrade={(g) => onChange('grade', g)}
            t={t}
          />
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

      <LogisticsPanel inputs={inputs} onChange={onChange} t={t} />
    </section>
  );
}
