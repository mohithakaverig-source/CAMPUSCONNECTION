import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import type { ToastMessage } from '../types/campus';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const toneStyles = {
    success: 'bg-light-primary text-light-on-primary border-light-primary-container',
    info: 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant',
    warning: 'bg-warning-container text-on-warning-container border-warning/30',
  }[toast.tone];

  const Icon =
    toast.tone === 'success'
      ? CheckCircle2
      : toast.tone === 'warning'
        ? AlertTriangle
        : Info;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100%-2.5rem)]"
    >
      <div
        className={`border rounded-[16px] shadow-lg p-4 flex items-start gap-3 ${toneStyles}`}
      >
        <Icon className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="flex-1 min-w-0">
          <p className="font-label text-[14px] font-semibold">{toast.title}</p>
          {toast.description && (
            <p className="font-body text-[12px] opacity-85 mt-0.5">
              {toast.description}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="p-1 rounded-full hover:bg-black/10 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
