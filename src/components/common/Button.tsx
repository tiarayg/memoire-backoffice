import React from 'react';
import { clsx } from 'clsx';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#5E7A63] hover:bg-[#4E6752] text-white shadow-xs active:scale-98',
  secondary:
    'border border-[#E8DFD3] bg-[#FAF6F0] hover:bg-[#E8DFD3]/60 text-[#64617E]',
  outline:
    'border border-[#DCD0E9] bg-white hover:bg-[#DCD0E9]/30 text-[#64617E]',
  danger: 'bg-red-600 hover:bg-red-700 text-white shadow-xs',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 text-xs',
  md: 'px-5 py-2.5 text-xs',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  icon,
  className,
  children,
  type = 'button',
  ...rest
}) => {
  return (
    <button
      type={type}
      className={clsx(
        'rounded-xl font-medium inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
};
