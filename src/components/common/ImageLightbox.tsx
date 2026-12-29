import React, { useState, useEffect, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

export interface LightboxImageItem {
  id: number;
  img_url: string;
}

interface ImageLightboxProps {
  images: LightboxImageItem[];
  initialIndex: number;
  onClose: () => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  images,
  initialIndex,
  onClose,
}) => {
  const { t } = useLanguage();
  const [currentIndex, setCurrentIndex] = useState(() =>
    Math.min(Math.max(0, initialIndex), Math.max(0, images.length - 1))
  );

  const hasMultiple = images.length > 1;

  const handlePrev = useCallback(() => {
    if (!hasMultiple) return;
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  }, [hasMultiple, images.length]);

  const handleNext = useCallback(() => {
    if (!hasMultiple) return;
    setCurrentIndex((prev) => (prev + 1) % images.length);
  }, [hasMultiple, images.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, handlePrev, handleNext]);

  const currentImage = images[currentIndex];
  if (!currentImage) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center p-4 bg-black/85 backdrop-blur-xs"
      onClick={onClose}
    >
      {/* Top Bar: Counter & Close (X) Button */}
      <div
        className="w-full max-w-4xl flex items-center justify-between mb-3 px-1"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-xs font-medium text-white/80">
          {hasMultiple ? `${currentIndex + 1} / ${images.length}` : ''}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('lightbox.close')}
          title={t('lightbox.closeTitle')}
          className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Image + Left/Right Controls */}
      <div
        className="relative flex items-center justify-center w-full max-w-4xl flex-1 min-h-0"
        onClick={(e) => e.stopPropagation()}
      >
        {hasMultiple && (
          <button
            type="button"
            onClick={handlePrev}
            aria-label={t('lightbox.previous')}
            title={t('lightbox.previousTitle')}
            className="absolute left-2 sm:left-4 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 transition-all cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <img
          src={currentImage.img_url}
          alt={t('image.preview', { number: currentIndex + 1 })}
          className="max-w-full max-h-[75vh] object-contain rounded-2xl shadow-2xl select-none"
        />

        {hasMultiple && (
          <button
            type="button"
            onClick={handleNext}
            aria-label={t('lightbox.next')}
            title={t('lightbox.nextTitle')}
            className="absolute right-2 sm:right-4 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 transition-all cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Bottom Thumbnail Strip for > 1 image */}
      {hasMultiple && (
        <div
          className="mt-3 flex items-center gap-2 overflow-x-auto max-w-full px-2 py-1"
          onClick={(e) => e.stopPropagation()}
        >
          {images.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`shrink-0 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                idx === currentIndex
                  ? 'border-white scale-105 opacity-100'
                  : 'border-transparent opacity-55 hover:opacity-90'
              }`}
            >
              <img
                src={img.img_url}
                alt={t('image.thumbnail', { number: idx + 1 })}
                className="w-14 h-14 object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
