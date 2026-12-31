import React from 'react';
import { clsx } from 'clsx';

export interface AlertProps {
  variant?: 'error' | 'success' | 'info';
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<NonNullable<AlertProps['variant']>, string> = {
  error: 'bg-red-50 border-red-200 text-red-600',
  success: 'bg-emerald-50 border-emerald-200 text-emerald-700',
  info: 'bg-[#DCD0E9]/20 border-[#DCD0E9] text-[#292747]',
};

export const Alert: React.FC<AlertProps> = ({
  variant = 'error',
  children,
  className,
}) => {
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={clsx(
        'p-2.5 rounded-xl border text-xs',
        variantClasses[variant],
        className
      )}
    >
      {children}
    </div>
  );
};
