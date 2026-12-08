import { useState } from 'react';
import type { Translator } from '../i18n';
import type { SupportedCrop } from '../lib/voice';
import { CheckIcon } from './Icons';

interface CropSelectorProps {
  selectedCrop: SupportedCrop;
  onSelectCrop: (crop: SupportedCrop) => void;
  t: Translator;
}

const CROP_OPTIONS: ReadonlyArray<{
  id: SupportedCrop;
  labelKey: 'cropOnionBi' | 'cropTomatoBi' | 'cropSoybeanBi';
  imageSrc: string;
  emoji: string;
}> = [
  { id: 'Onion', labelKey: 'cropOnionBi', imageSrc: '/crops/onion.webp', emoji: '🧅' },
  { id: 'Tomato', labelKey: 'cropTomatoBi', imageSrc: '/crops/tomato.webp', emoji: '🍅' },
  { id: 'Soybean', labelKey: 'cropSoybeanBi', imageSrc: '/crops/soybean.webp', emoji: '🫘' },
];

/**
 * Step 1: Horizontal scroll-snap crop cards with local WebP images, emoji fallback, and non-color-only selection.
 */
export function CropSelector({ selectedCrop, onSelectCrop, t }: CropSelectorProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <section aria-labelledby="select-crop-heading" className="space-y-3">
      <h2 id="select-crop-heading" className="text-xl font-bold text-ink">
        {t('stepSelectCrop')}
      </h2>

      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-3 md:overflow-visible">
        {CROP_OPTIONS.map((crop) => {
          const isSelected = selectedCrop === crop.id;
          const imgFailed = failedImages[crop.id] === true;
          const label = t(crop.labelKey);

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
              {imgFailed ? (
                <span
                  aria-hidden="true"
                  className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-bg text-4xl"
                >
                  {crop.emoji}
                </span>
              ) : (
                <img
                  src={crop.imageSrc}
                  alt={label}
                  width={80}
                  height={80}
                  loading="eager"
                  onError={() => setFailedImages((prev) => ({ ...prev, [crop.id]: true }))}
                  className="h-20 w-20 shrink-0 rounded-xl object-cover"
                />
              )}

              <div className="flex flex-1 flex-col gap-1.5">
                <span className="text-lg font-bold text-ink">{label}</span>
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
