import { useState } from 'react';
import type { Translator } from '../i18n';
import { COMMODITIES, type SupportedCrop } from '../lib/commodities';
import { CheckIcon } from './Icons';

interface CropSelectorProps {
  selectedCrop: SupportedCrop;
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
 * bilingual Marathi-first labels, and non-color-only selection.
 */
export function CropSelector({ selectedCrop, onSelectCrop, t }: CropSelectorProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <section aria-labelledby="select-crop-heading" className="space-y-3">
      <h2 id="select-crop-heading" className="text-xl font-bold text-ink">
        {t('stepSelectCrop')}
      </h2>

      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-3 lg:grid-cols-5 md:overflow-visible">
        {COMMODITIES.map((crop) => {
          const isSelected = selectedCrop === crop.id;
          const imgFailed = failedImages[crop.id] === true || crop.imagePath === null;
          const label = t(CROP_LABEL_KEY_MAP[crop.id]);

          return (
            <button
              key={crop.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectCrop(crop.id)}
              className={`flex min-h-[112px] min-w-[210px] snap-start items-center gap-3 rounded-2xl border-2 p-3 text-left shadow-sm transition md:min-w-0 ${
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

              <div className="flex flex-1 flex-col gap-1.5">
                <span className="text-base font-bold text-ink">{label}</span>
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
    </section>
  );
}
