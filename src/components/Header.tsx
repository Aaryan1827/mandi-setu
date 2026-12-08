import type { TranslationKeys } from '../i18n';
import type { Language } from '../lib/types';

interface HeaderProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  t: Record<TranslationKeys, string>;
}

/**
 * Top application header with branding and accessible language switcher.
 */
export function Header({ language, onLanguageChange, t }: HeaderProps) {
  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-emerald-900">{t.appName}</h1>
          <p className="text-base text-stone-700">{t.appTagline}</p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="language-select" className="text-base font-medium text-stone-800">
            {t.languageLabel}:
          </label>
          <select
            id="language-select"
            value={language}
            onChange={(e) => {
              const val = e.target.value;
              onLanguageChange(val === 'hi' ? 'hi' : val === 'mr' ? 'mr' : 'en');
            }}
            className="min-h-11 rounded-lg border border-stone-400 bg-white px-3 py-2 text-base font-medium text-stone-900 hover:border-emerald-700"
          >
            <option value="en">{t.languageEn}</option>
            <option value="hi">{t.languageHi}</option>
            <option value="mr">{t.languageMr}</option>
          </select>
        </div>
      </div>
    </header>
  );
}
