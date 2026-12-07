'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--cv-scrim)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cv-confirm-title"
    >
      <div className="cv-panel rounded-2xl max-w-md w-full p-5">
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: destructive ? 'var(--cv-danger-soft)' : 'var(--cv-emerald-soft)' }}
          >
            <AlertTriangle
              className="w-5 h-5"
              style={{ color: destructive ? 'var(--cv-danger)' : 'var(--cv-emerald)' }}
            />
          </div>
          <div className="flex-1">
            <h2 id="cv-confirm-title" className="text-base font-semibold text-[var(--cv-ink)]">
              {title}
            </h2>
            <p className="text-sm text-[var(--cv-ink-muted)] mt-1">{description}</p>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="cv-btn-secondary px-4 py-2 rounded-lg text-sm min-h-[44px] cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-sm font-semibold text-white min-h-[44px] cursor-pointer transition-colors ${
              destructive ? 'bg-red-600 hover:bg-red-700' : 'cv-btn-primary'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
