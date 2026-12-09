/**
 * Brand-green header with engraving sketch backdrop, logo, village hub selector,
 * Live Rates status chip, Marathi/Hindi/English toggle, and speech button.
 */
import { useState } from 'react';
import type { PriceSourceMode } from '../hooks/usePrices.js';
import type { Translator } from '../i18n/index.js';
import type { VillageHub } from '../lib/marketCatalog.js';
import type { Language } from '../types/index.js';
import { HeaderSketchBg } from './HeaderSketchBg.js';
import { LogoMark, MapPinIcon, VolumeIcon } from './Icons.js';

interface HeaderProps {
  language: Language;
  village: VillageHub;
  speechSupported: boolean;
  priceMode: PriceSourceMode;
  priceUpdatedDate: string;
  todayIsoDate: string;
  onLanguageChange: (lang: Language) => void;
  onVillageChange: (village: VillageHub) => void;
  onSpeakOverview: () => void;
  t: Translator;
}

const LANG_OPTIONS: ReadonlyArray<{
  code: Language;
  labelKey: 'languageMr' | 'languageHi' | 'languageEn';
}> = [
  { code: 'mr', labelKey: 'languageMr' },
  { code: 'hi', labelKey: 'languageHi' },
  { code: 'en', labelKey: 'languageEn' },
];

function getChipLabel(
  priceMode: PriceSourceMode,
  priceUpdatedDate: string,
  todayIsoDate: string,
  t: Translator,
): string {
  if (priceMode !== 'live') return t('sampleDataChip');
  if (priceUpdatedDate === todayIsoDate) return t('liveRatesTodayChip');
  return t('liveRatesDateChip').replace('{date}', priceUpdatedDate || '—');
}

function LanguageSwitch({
  language,
  onLanguageChange,
  t,
}: {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  t: Translator;
}) {
  return (
    <div
      role="group"
      aria-label={t('languageLabel')}
      className="inline-flex rounded-2xl border border-surface/30 bg-brand/70 p-1"
    >
      {LANG_OPTIONS.map((opt) => {
        const active = language === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            aria-pressed={active}
            onClick={() => onLanguageChange(opt.code)}
            className={`min-h-[48px] min-w-[52px] rounded-xl px-3 text-base font-bold transition ${
              active ? 'bg-surface text-brand shadow-xs' : 'text-surface hover:bg-surface/15'
            }`}
          >
            {t(opt.labelKey)}
          </button>
        );
      })}
    </div>
  );
}

/** Renders the main brand header with decorative sketch lines and status chip. */
export function Header(props: HeaderProps) {
  const {
    language,
    village,
    speechSupported,
    priceMode,
    priceUpdatedDate,
    todayIsoDate,
    onLanguageChange,
    onVillageChange,
    onSpeakOverview,
    t,
  } = props;
  const [logoFailed, setLogoFailed] = useState(false);

  const chipLabel = getChipLabel(priceMode, priceUpdatedDate, todayIsoDate, t);
  const chipClass =
    priceMode === 'live'
      ? 'border-surface/40 bg-surface text-brand'
      : 'border-pool bg-pool-bg text-pool-ink';
  const dotClass = priceMode === 'live' ? 'bg-cash motion-safe:animate-pulse' : 'bg-pool';

  return (
    <header className="relative overflow-hidden bg-header text-surface shadow-sm">
      <HeaderSketchBg />
      <div className="relative z-10 mx-auto flex max-w-5xl flex-col gap-3 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {logoFailed ? (
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface/15 text-surface">
                <LogoMark className="h-7 w-7" />
              </span>
            ) : (
              <img
                src="/logo.webp"
                alt=""
                aria-hidden="true"
                width={52}
                height={52}
                onError={() => setLogoFailed(true)}
                className="h-13 w-13 shrink-0 rounded-2xl object-cover shadow-xs"
              />
            )}
            <div>
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('appName')}</h1>
              <p className="text-base text-surface/95">{t('appTagline')}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <LanguageSwitch language={language} onLanguageChange={onLanguageChange} t={t} />
            {speechSupported && (
              <button
                type="button"
                onClick={onSpeakOverview}
                className="inline-flex min-h-[56px] min-w-[56px] items-center gap-2 rounded-2xl border border-surface/40 bg-brand/70 px-4 text-base font-bold text-surface hover:bg-surface/20"
              >
                <VolumeIcon />
                <span>{t('listenHeaderBtn')}</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <label
              htmlFor="village-select"
              className="inline-flex items-center gap-1.5 text-base font-semibold text-surface"
            >
              <MapPinIcon className="h-5 w-5" />
              <span>{t('villageChipPrefix')}:</span>
            </label>
            <select
              id="village-select"
              value={village}
              onChange={(e) => {
                const v = e.target.value;
                if (v === 'pune' || v === 'satara') onVillageChange(v);
                else onVillageChange('niphad');
              }}
              className="min-h-[48px] rounded-xl border border-surface/40 bg-surface px-3 py-1.5 text-base font-semibold text-ink"
            >
              <option value="niphad">{t('villageNiphad')}</option>
              <option value="pune">{t('villagePune')}</option>
              <option value="satara">{t('villageSatara')}</option>
            </select>
          </div>
          <span
            data-testid="rates-status-chip"
            className={`inline-flex min-h-[36px] items-center gap-2 rounded-full border px-3 py-1 text-base font-bold ${chipClass}`}
          >
            <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${dotClass}`} />
            <span>{chipLabel}</span>
          </span>
        </div>
      </div>
    </header>
  );
}
