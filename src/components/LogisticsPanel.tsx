/**
 * Expandable transport, handling, commission, truck capacity, and farmer notes inputs.
 */
import { INPUT_LIMITS, WEIGHT_BOUNDS } from '../config/constants.js';
import type { Translator } from '../i18n/index.js';
import { TruckIcon } from './Icons.js';

export interface LogisticsInputs {
  quantity: number;
  grade: string;
  transportCostPerTrip: number;
  handlingPerUnit: number;
  commissionPercent: number;
  truckCapacity: number;
  farmerNotes: string;
}

interface LogisticsPanelProps {
  inputs: LogisticsInputs;
  onChange: <K extends keyof LogisticsInputs>(field: K, value: LogisticsInputs[K]) => void;
  t: Translator;
}

const LOGISTICS_STEPS = {
  transport: 100,
  handling: 5,
  commission: 0.5,
  maxCommissionUi: 20,
  truckCap: 5,
  maxTruckCapUi: 500,
  maxTransportUi: 100_000,
  maxHandlingUi: 5000,
} as const;

/**
 * Collapsible form section for editing transport, handling, commission, and AI notes.
 */
export function LogisticsPanel({ inputs, onChange, t }: LogisticsPanelProps) {
  return (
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
            max={LOGISTICS_STEPS.maxTransportUi}
            step={LOGISTICS_STEPS.transport}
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
            max={LOGISTICS_STEPS.maxHandlingUi}
            step={LOGISTICS_STEPS.handling}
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
            max={LOGISTICS_STEPS.maxCommissionUi}
            step={LOGISTICS_STEPS.commission}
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
            min={WEIGHT_BOUNDS.min}
            max={LOGISTICS_STEPS.maxTruckCapUi}
            step={LOGISTICS_STEPS.truckCap}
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
          maxLength={INPUT_LIMITS.farmerNotesMaxLength}
          placeholder={t('farmerNotesPlaceholder')}
          value={inputs.farmerNotes}
          onChange={(e) => onChange('farmerNotes', e.target.value)}
          className="min-h-[56px] w-full rounded-xl border border-border bg-surface px-3 text-base text-ink"
        />
      </div>
    </details>
  );
}
