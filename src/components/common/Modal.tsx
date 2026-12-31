import React from 'react';
import { clsx } from 'clsx';
import { X } from 'lucide-react';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  maxWidthClassName?: string;
  panelClassName?: string;
  headerClassName?: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  maxWidthClassName = 'max-w-md',
  panelClassName,
  headerClassName,
  children,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292747]/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className={clsx(
          'bg-[#FDFBF7] border border-[#E8DFD3] rounded-3xl w-full shadow-2xl overflow-hidden max-h-[90vh] flex flex-col',
          maxWidthClassName,
          panelClassName
        )}
      >
        {(title !== undefined || icon !== undefined) && (
          <div
            className={clsx(
              'shrink-0 px-6 py-4 border-b border-[#E8DFD3] flex items-center justify-between bg-[#FAF6F0]',
              headerClassName
            )}
          >
            <div className="flex items-center gap-2 min-w-0">
              {icon && <span className="text-xl shrink-0">{icon}</span>}
              <div className="min-w-0">
                {title && (
                  <h2 className="font-serif text-lg font-medium text-[#292747] truncate">
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p className="text-[11px] text-[#64617E] truncate">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-[#E8DFD3]/60 text-[#64617E] hover:text-[#292747] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
};
