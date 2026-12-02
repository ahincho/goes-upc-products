'use client';

import Link from 'next/link';
import { useEffect, useRef, type ReactNode, type SVGProps } from 'react';
import { ApiError } from '@/lib/api';
import type { Flash } from '@/lib/flash';

const buttonBase =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60';
const regular = `${buttonBase} px-4 py-2`;
const secondaryColors = 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50';

/** Estilos de botón compartidos: una sola definición para toda la app. */
export const button = {
  primary: `${regular} bg-blue-600 text-white shadow-sm hover:bg-blue-700`,
  secondary: `${regular} ${secondaryColors}`,
  /** Variante compacta para el encabezado. */
  secondarySmall: `${buttonBase} px-3 py-1.5 ${secondaryColors}`,
  danger: `${regular} bg-red-600 text-white shadow-sm hover:bg-red-700`,
  dangerOutline: `${regular} border border-red-300 bg-white text-red-700 hover:bg-red-50`,
} as const;

/** Enlaces y acciones de texto dentro de tablas y listas. */
export const textAction = {
  default: 'rounded-sm py-1 font-medium text-blue-700 hover:underline',
  danger: 'rounded-sm py-1 font-medium text-red-700 hover:underline',
} as const;

type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const IconClose = (props: IconProps) => (
  <Icon {...props}>
    <path d="M5 5l10 10M15 5L5 15" />
  </Icon>
);

export const IconArrowLeft = (props: IconProps) => (
  <Icon {...props}>
    <path d="M16 10H4M9 5l-5 5 5 5" />
  </Icon>
);

export const IconPlus = (props: IconProps) => (
  <Icon {...props}>
    <path d="M10 4v12M4 10h12" />
  </Icon>
);

export const IconSearch = (props: IconProps) => (
  <Icon {...props}>
    <circle cx="9" cy="9" r="5.5" />
    <path d="M13 13l3.5 3.5" />
  </Icon>
);

export function BackLink({ href = '/products', children = 'Volver a productos' }: { href?: string; children?: ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:underline">
      <IconArrowLeft />
      {children}
    </Link>
  );
}

export function Alert({ flash, onClose }: { flash: Flash; onClose?: () => void }) {
  const styles = flash.kind === 'success' ? 'bg-green-50 text-green-800 ring-green-200' : 'bg-red-50 text-red-700 ring-red-200';
  return (
    <div role={flash.kind === 'error' ? 'alert' : 'status'} className={`flex items-start justify-between gap-4 rounded-md px-4 py-3 text-sm ring-1 ${styles}`}>
      <span>{flash.message}</span>
      {onClose && (
        <button type="button" onClick={onClose} className="-m-1 rounded p-1 opacity-70 hover:opacity-100" aria-label="Cerrar aviso">
          <IconClose />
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
      aria-labelledby="confirm-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl p-0 shadow-xl backdrop:bg-slate-900/40"
    >
      <div className="space-y-4 p-6">
        <h2 id="confirm-dialog-title" className="text-lg font-semibold">
          {title}
        </h2>
        <div className="text-sm text-slate-600">{children}</div>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onCancel} disabled={busy} className={button.secondary}>
            Cancelar
          </button>
          <button type="button" onClick={onConfirm} disabled={busy} className={button.danger}>
            {busy ? 'Eliminando…' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
