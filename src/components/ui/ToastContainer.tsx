import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useStudioStore } from '@/store/useStudioStore';
import { Modal } from './Modal';
import { cn } from '@/lib/utils';

export function ToastContainer() {
  const toasts = useStudioStore((s) => s.toasts);
  const dismissToast = useStudioStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] no-print"
    >
      {toasts.map((t) => {
        const Icon =
          t.variant === 'success'
            ? CheckCircle2
            : t.variant === 'error'
              ? XCircle
              : t.variant === 'warning'
                ? AlertTriangle
                : Info;
        return (
          <div
            key={t.id}
            className={cn(
              'flex items-start gap-3 rounded-xl border p-3.5 shadow-elevated bg-white dark:bg-[#2b151e]',
              t.variant === 'success' && 'border-emerald-200 dark:border-emerald-800',
              t.variant === 'error' && 'border-red-200 dark:border-red-800',
              t.variant === 'warning' && 'border-amber-200 dark:border-amber-800',
              t.variant === 'info' && 'border-coral-200 dark:border-coral-800'
            )}
          >
            <Icon
              className={cn(
                'h-4 w-4 shrink-0 mt-0.5',
                t.variant === 'success' && 'text-emerald-600',
                t.variant === 'error' && 'text-red-600',
                t.variant === 'warning' && 'text-amber-600',
                t.variant === 'info' && 'text-coral-500'
              )}
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-burgundy-950 dark:text-cream-50">
                {t.title}
              </p>
              {t.description && (
                <p className="text-xs text-burgundy-700/80 dark:text-cream-300/80 mt-0.5">
                  {t.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="text-burgundy-400 hover:text-burgundy-800 dark:hover:text-cream-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  danger = false,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={danger ? 'btn-danger' : 'btn-primary'}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-burgundy-800 dark:text-cream-200 leading-relaxed">
        {description}
      </p>
    </Modal>
  );
}
