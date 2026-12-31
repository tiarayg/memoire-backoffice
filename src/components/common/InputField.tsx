import React from 'react';
import { clsx } from 'clsx';

export interface InputFieldProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: React.ReactNode;
  icon?: React.ReactNode;
  rightElement?: React.ReactNode;
  hint?: React.ReactNode;
  wrapperClassName?: string;
}

export const InputField: React.FC<InputFieldProps> = ({
  label,
  icon,
  rightElement,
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
      <div className="relative">
        {icon && (
          <span className="text-[#64617E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none flex items-center">
            {icon}
          </span>
        )}
        <input
          id={id}
          required={required}
          className={clsx(
            'w-full py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA] transition-colors',
            icon ? 'pl-10' : 'pl-3.5',
            rightElement ? 'pr-10' : 'pr-3.5',
            className
          )}
          {...rest}
        />
        {rightElement && (
          <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center">
            {rightElement}
          </div>
        )}
      </div>
      {hint && <span className="text-[10px] text-[#64617E]">{hint}</span>}
    </div>
  );
};
