import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: ReactNode;
  footer?: ReactNode;
}

const SIZE_CLASSES = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  size = 'lg',
  children,
  footer,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-burgundy-950/50 backdrop-blur-[2px] no-print"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'w-full bg-white dark:bg-[#221017] rounded-2xl shadow-elevated border border-cream-200 dark:border-[#44222f] flex flex-col max-h-[90vh] overflow-hidden',
          SIZE_CLASSES[size]
        )}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-cream-200 dark:border-[#44222f] bg-cream-50/70 dark:bg-[#2b151e]">
          <div>
            <h2 className="font-display text-lg font-semibold text-burgundy-950 dark:text-cream-50">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-burgundy-700/75 dark:text-cream-300/75 mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-burgundy-700 dark:text-cream-300 hover:bg-cream-200 dark:hover:bg-[#3a1d28] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-5 py-4 overflow-y-auto flex-1">{children}</div>
        {footer && (
          <div className="px-5 py-3 border-t border-cream-200 dark:border-[#44222f] bg-cream-50/70 dark:bg-[#2b151e] flex items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function Drawer({ open, onClose, title, subtitle, children, footer }: DrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-burgundy-950/45 backdrop-blur-[1px] no-print"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-white dark:bg-[#221017] h-full shadow-elevated border-l border-cream-200 dark:border-[#44222f] flex flex-col">
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-cream-200 dark:border-[#44222f] bg-cream-50/80 dark:bg-[#2b151e]">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-burgundy-950 dark:text-cream-50 truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-burgundy-700/75 dark:text-cream-300/75 mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail drawer"
            className="rounded-lg p-1.5 text-burgundy-700 dark:text-cream-300 hover:bg-cream-200 dark:hover:bg-[#3a1d28] transition-colors shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="px-5 py-3 border-t border-cream-200 dark:border-[#44222f] bg-cream-50/70 dark:bg-[#2b151e] flex items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
