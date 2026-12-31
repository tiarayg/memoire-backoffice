import React from 'react';
import { clsx } from 'clsx';

export interface TextareaFieldProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  wrapperClassName?: string;
}

export const TextareaField: React.FC<TextareaFieldProps> = ({
  label,
  hint,
  required,
  id,
  className,
  wrapperClassName,
  ...rest
}) => {
  return (
    <div className={wrapperClassName}>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-medium text-[#292747] mb-1"
        >
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <textarea
        id={id}
        required={required}
        className={clsx(
          'w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E8DFD3] text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA] resize-none transition-colors',
          className
        )}
        {...rest}
      />
      {hint && <span className="text-[10px] text-[#64617E]">{hint}</span>}
    </div>
  );
};
