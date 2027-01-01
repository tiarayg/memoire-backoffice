import React, { useRef } from 'react';
import { Image as ImageIcon, X } from 'lucide-react';

export interface ImagePreviewGridProps {
  previews: string[];
  onRemoveImage: (index: number) => void;
  removeLabel: string;
  previewAlt: (index: number) => string;
  className?: string;
}

export const ImagePreviewGrid: React.FC<ImagePreviewGridProps> = ({
  previews,
  onRemoveImage,
  removeLabel,
  previewAlt,
  className = 'mt-2 flex flex-wrap gap-2',
}) => {
  if (previews.length === 0) return null;

  return (
    <div className={className}>
      {previews.map((src, index) => (
        <div key={src} className="relative">
          <img
            src={src}
            alt={previewAlt(index)}
            className="h-16 w-16 rounded-xl border border-[#E8DFD3] object-cover"
          />
          <button
            type="button"
            onClick={() => onRemoveImage(index)}
            title={removeLabel}
            aria-label={removeLabel}
            className="absolute -right-1.5 -top-1.5 rounded-full bg-black/70 p-1 text-white transition-colors hover:bg-black cursor-pointer"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ))}
    </div>
  );
};

export interface ImageUploadFieldProps {
  buttonLabel: React.ReactNode;
  hint?: React.ReactNode;
  existingLabel?: React.ReactNode;
  previews: string[];
  onFilesSelected: (files: File[]) => void;
  onRemoveImage: (index: number) => void;
  removeLabel: string;
  previewAlt: (index: number) => string;
  disabled?: boolean;
  accept?: string;
}

export const ImageUploadField: React.FC<ImageUploadFieldProps> = ({
  buttonLabel,
  hint,
  existingLabel,
  previews,
  onFilesSelected,
  onRemoveImage,
  removeLabel,
  previewAlt,
  disabled = false,
  accept = 'image/*',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.currentTarget.files;
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList);
    e.currentTarget.value = '';
    onFilesSelected(incoming);
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple
        className="hidden"
        onChange={handleChange}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E8DFD3] bg-white text-xs text-[#64617E] hover:text-[#292747] cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
      >
        <ImageIcon className="w-4 h-4 text-[#7967AA]" />
        {buttonLabel}
      </button>
      {hint && (
        <p className="mt-1.5 text-[10px] leading-relaxed text-[#64617E]">
          {hint}
        </p>
      )}
      {existingLabel && (
        <p className="mt-2 text-[10px] text-[#64617E]">{existingLabel}</p>
      )}
      <ImagePreviewGrid
        previews={previews}
        onRemoveImage={onRemoveImage}
        removeLabel={removeLabel}
        previewAlt={previewAlt}
      />
    </div>
  );
};
