'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { ApiError } from '@/lib/api';
import type { Flash } from '@/lib/flash';

export function Alert({ flash, onClose }: { flash: Flash; onClose?: () => void }) {
  const styles = flash.kind === 'success' ? 'bg-green-50 text-green-800 ring-green-200' : 'bg-red-50 text-red-700 ring-red-200';
  return (
    <div role={flash.kind === 'error' ? 'alert' : 'status'} className={`flex items-start justify-between gap-4 rounded-md px-4 py-3 text-sm ring-1 ${styles}`}>
      <span>{flash.message}</span>
      {onClose && (
        <button type="button" onClick={onClose} className="font-medium opacity-70 hover:opacity-100" aria-label="Cerrar aviso">
          ×
        </button>
      )}
    </div>
  );
}

/** Texto de un error para el usuario; en un 500 incluye el `requestId` para soporte (HU-02 CA10). */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.status >= 500 && error.requestId ? `${error.message} (requestId: ${error.requestId})` : error.message;
  }
  return 'Ocurrió un error inesperado.';
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Diálogo modal nativo (`<dialog>`): Esc cancela y el foco queda dentro (HU-02 CA8). */
export function ConfirmDialog({ open, title, children, confirmLabel, busy, onConfirm, onCancel }: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      className="m-auto w-full max-w-md rounded-xl p-0 shadow-xl backdrop:bg-slate-900/40"
    >
      <div className="space-y-4 p-6">
        <h2 className="text-lg font-semibold">{title}</h2>
        <div className="text-sm text-slate-600">{children}</div>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onCancel} disabled={busy} className="rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100">
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
          >
            {busy ? 'Eliminando…' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
