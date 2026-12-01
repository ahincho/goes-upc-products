// Mensaje de una sola lectura que sobrevive a una navegación (confirmaciones y avisos).

export type FlashKind = 'success' | 'error';

export interface Flash {
  kind: FlashKind;
  message: string;
}

const KEY = 'catalogo-upc.flash';

export function setFlash(kind: FlashKind, message: string): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ kind, message }));
  } catch {
    // Sin sessionStorage el aviso simplemente no se muestra.
  }
}

export function takeFlash(): Flash | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    window.sessionStorage.removeItem(KEY);
    return raw ? (JSON.parse(raw) as Flash) : null;
  } catch {
    return null;
  }
}
