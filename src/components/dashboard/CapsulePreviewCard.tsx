import React from 'react';
import { Calendar, Feather, Lock, Sparkles } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

export interface CapsulePreviewCardProps {
  name: string;
  description: string;
  previewDateLabel: string;
  previewTimeLabel: string | null;
  imagePreviews: string[];
}

export const CapsulePreviewCard: React.FC<CapsulePreviewCardProps> = ({
  name,
  description,
  previewDateLabel,
  previewTimeLabel,
  imagePreviews,
}) => {
  const { t } = useLanguage();

  return (
    <aside className="border-t border-[#E8DFD3] bg-gradient-to-br from-[#F6F0E7] via-[#FAF6F0] to-[#E8D7C2]/50 p-4 sm:p-6 lg:min-h-0 lg:overflow-y-auto lg:border-l lg:border-t-0">
      <div className="mx-auto max-w-xl">
        <div className="mb-4">
          <div className="flex items-center gap-2 text-[#7967AA]">
            <Feather className="h-4 w-4" />
            <h3 className="font-serif text-base font-semibold text-[#292747]">
              {t('create.previewTitle')}
            </h3>
          </div>
          <p className="mt-1 text-[11px] text-[#64617E]">
            {t('create.previewDescription')}
          </p>
        </div>

        <article className="relative overflow-hidden rounded-[26px] border border-[#D8CDBC] bg-[#FFFCF6] px-5 py-6 shadow-[0_16px_40px_rgba(74,61,46,0.12)] sm:px-7 sm:py-8">
          <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[#DCD0E9]/25 blur-2xl" />
          <div className="relative">
            <div className="flex items-start justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CDBC] bg-[#FAF6F0] px-2.5 py-1 text-[10px] font-medium text-[#64617E]">
                <Lock className="h-3 w-3 text-[#7967AA]" />
                {t('create.previewStatus')}
              </span>
              <Sparkles className="h-5 w-5 shrink-0 text-[#B59A72]" />
            </div>

            <div className="my-6 border-y border-dashed border-[#D8CDBC] py-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7967AA]">
                {t('create.previewDateLabel')}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4E4B66]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#7967AA]" />
                  {previewDateLabel}
                </span>
                {previewTimeLabel && (
                  <span className="font-mono text-[11px] text-[#64617E]">
                    {previewTimeLabel}
                  </span>
                )}
              </div>
            </div>

            <div className="min-h-44">
              <p className="font-serif text-xs italic text-[#8A806F]">
                {t('create.previewTitle')}
              </p>
              <h4 className="mt-2 break-words font-serif text-2xl font-medium leading-tight text-[#292747] sm:text-3xl">
                {name.trim() || t('create.previewTitlePlaceholder')}
              </h4>
              <p
                className={`mt-4 whitespace-pre-wrap break-words font-serif text-sm leading-7 ${
                  description.trim()
                    ? 'text-[#4E4B66]'
                    : 'italic text-[#969080]'
                }`}
              >
                {description.trim() || t('create.previewMessagePlaceholder')}
              </p>
              {imagePreviews.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {imagePreviews.map((src, index) => (
                    <img
                      key={src}
                      src={src}
                      alt={t('image.preview', { number: index + 1 })}
                      className="aspect-square w-full rounded-xl border border-[#E8DFD3] object-cover"
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="mt-7 flex items-center justify-end border-t border-[#E8DFD3] pt-4">
              <Feather className="h-5 w-5 rotate-12 text-[#7967AA]/70" />
            </div>
          </div>
        </article>
      </div>
    </aside>
  );
};
