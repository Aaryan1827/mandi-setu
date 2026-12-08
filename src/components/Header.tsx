import type { Translator } from '../i18n';
import type { VillageHub } from '../lib/marketCatalog';
import type { Language } from '../lib/types';
import { LogoMark, MapPinIcon, VolumeIcon } from './Icons';

interface HeaderProps {
  language: Language;
  village: VillageHub;
  speechSupported: boolean;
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

/**
 * Brand-green header with bilingual title, village location chip, language toggle, and speech button.
 */
export function Header({
  language,
  village,
  speechSupported,
  onLanguageChange,
  onVillageChange,
  onSpeakOverview,
  t,
}: HeaderProps) {
  return (
    <header className="bg-brand text-surface shadow-sm">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface/15 text-surface">
              <LogoMark className="h-7 w-7" />
            </span>
            <div>
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('appName')}</h1>
              <p className="text-base text-surface/90">{t('appTagline')}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label={t('languageLabel')}
              className="inline-flex rounded-2xl border border-surface/30 bg-surface/10 p-1"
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
                      active
                        ? 'bg-surface text-brand shadow-xs'
                        : 'text-surface hover:bg-surface/15'
                    }`}
                  >
                    {t(opt.labelKey)}
                  </button>
                );
              })}
            </div>

            {speechSupported && (
              <button
                type="button"
                onClick={onSpeakOverview}
                className="inline-flex min-h-[56px] min-w-[56px] items-center gap-2 rounded-2xl border border-surface/40 bg-surface/15 px-4 text-base font-bold text-surface hover:bg-surface/25"
              >
                <VolumeIcon />
                <span>{t('listenHeaderBtn')}</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
              const val = e.target.value;
              onVillageChange(val === 'pune' ? 'pune' : val === 'satara' ? 'satara' : 'niphad');
            }}
            className="min-h-[48px] rounded-xl border border-surface/40 bg-surface px-3 py-1.5 text-base font-semibold text-ink"
          >
            <option value="niphad">{t('villageNiphad')}</option>
            <option value="pune">{t('villagePune')}</option>
            <option value="satara">{t('villageSatara')}</option>
          </select>
        </div>
      </div>
    </header>
  );
}
