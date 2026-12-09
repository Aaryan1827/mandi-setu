import { useEffect, useRef, useState } from 'react';
import type { Translator } from '../i18n';
import { COMMODITIES, type SupportedCrop } from '../lib/commodities';
import { formatInr } from '../lib/format';
import type { Language } from '../lib/types';
import { CheckIcon } from './Icons';

export interface CropPriceSummary {
  minPrice: number;
  maxPrice: number;
  date: string;
}

interface CropSelectorProps {
  selectedCrop: SupportedCrop;
  priceRanges: Partial<Record<SupportedCrop, CropPriceSummary>>;
  language: Language;
  onSelectCrop: (crop: SupportedCrop) => void;
  t: Translator;
}

const CROP_LABEL_KEY_MAP: Record<
  SupportedCrop,
  'cropOnionBi' | 'cropTomatoBi' | 'cropSoybeanBi' | 'cropMaizeBi' | 'cropCottonBi'
> = {
  Onion: 'cropOnionBi',
  Tomato: 'cropTomatoBi',
  Soybean: 'cropSoybeanBi',
  Maize: 'cropMaizeBi',
  Cotton: 'cropCottonBi',
};

/**
 * Step 1: Horizontal scroll-snap crop cards with local WebP images or accessible emoji fallback,
 * price range per crop from loaded data, and decorative scroll-snap dash indicators.
 */
export function CropSelector({
  selectedCrop,
  priceRanges,
  language,
  onSelectCrop,
  t,
}: CropSelectorProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const selectedIdx = Math.max(
    0,
    COMMODITIES.findIndex((c) => c.id === selectedCrop),
  );
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(selectedIdx);
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveSlideIndex(selectedIdx);
  }, [selectedIdx]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    let ticking = false;

    function handleScroll() {
      if (ticking || !el) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const maxScroll = el.scrollWidth - el.clientWidth;
        if (maxScroll > 0) {
          const ratio = el.scrollLeft / maxScroll;
          const idx = Math.min(
            COMMODITIES.length - 1,
            Math.max(0, Math.round(ratio * (COMMODITIES.length - 1))),
          );
          setActiveSlideIndex(idx);
        }
        ticking = false;
      });
    }

    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => el.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <section aria-labelledby="select-crop-heading" className="space-y-3">
      <h2 id="select-crop-heading" className="text-xl font-bold text-ink">
        {t('stepSelectCrop')}
      </h2>

      <div
        ref={scrollerRef}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-3 lg:grid-cols-5 md:overflow-visible"
      >
        {COMMODITIES.map((crop) => {
          const isSelected = selectedCrop === crop.id;
          const imgFailed = failedImages[crop.id] === true || crop.imagePath === null;
          const label = t(CROP_LABEL_KEY_MAP[crop.id]);
          const range = priceRanges[crop.id];
          const rangeText = range
            ? t('priceRangePerQtl')
                .replace('{min}', formatInr(range.minPrice, language))
                .replace('{max}', formatInr(range.maxPrice, language))
            : null;
          const rangeDateLabel = range
            ? t('priceRangeDateLabel').replace('{date}', range.date)
            : undefined;

          return (
            <button
              key={crop.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectCrop(crop.id)}
              className={`flex min-h-[112px] min-w-[225px] snap-start items-center gap-3 rounded-2xl border-2 p-3 text-left shadow-sm transition md:min-w-0 ${
                isSelected
                  ? 'border-brand bg-brand-tint ring-2 ring-brand/20'
                  : 'border-border bg-surface hover:border-brand/50'
              }`}
            >
              {imgFailed || !crop.imagePath ? (
                <span
                  role="img"
                  aria-label={label}
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-bg text-4xl"
                >
                  {crop.emoji}
                </span>
              ) : (
                <img
                  src={crop.imagePath}
                  alt={label}
                  width={64}
                  height={64}
                  loading="eager"
                  onError={() => setFailedImages((prev) => ({ ...prev, [crop.id]: true }))}
                  className="h-16 w-16 shrink-0 rounded-xl object-cover"
                />
              )}

              <div className="flex flex-1 flex-col gap-1">
                <span className="text-base font-bold text-ink">{label}</span>
                {rangeText && (
                  <span
                    title={rangeDateLabel}
                    aria-label={rangeDateLabel ? `${rangeText} (${rangeDateLabel})` : rangeText}
                    className="text-base font-semibold text-ink-muted"
                  >
                    {rangeText}
                  </span>
                )}
                {isSelected && (
                  <span className="inline-flex w-fit items-center gap-1 rounded-full bg-brand px-2.5 py-0.5 text-base font-bold text-surface">
                    <CheckIcon className="h-4 w-4" />
                    <span>{t('selectedBadge')}</span>
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Decorative scroll-snap dash indicators */}
      <div
        aria-hidden="true"
        data-testid="crop-carousel-indicators"
        className="flex items-center justify-center gap-1.5 md:hidden"
      >
        {COMMODITIES.map((crop, idx) => {
          const isActive = idx === activeSlideIndex;
          return (
            <span
              key={crop.id}
              className={`h-2 rounded-full transition-all ${
                isActive ? 'w-6 bg-brand' : 'w-2.5 bg-border'
              }`}
            />
          );
        })}
      </div>
    </section>
  );
}
