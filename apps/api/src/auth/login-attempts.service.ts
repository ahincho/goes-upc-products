import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

/** Intentos fallidos que admite una cuenta antes de bloquearla (SEG-10). */
export const MAX_FAILED_LOGINS = 5;
/** Ventana en la que se cuentan los fallos, desde el primero; es también lo que dura el bloqueo. */
export const FAILED_LOGIN_WINDOW_MS = 15 * 60_000;
/** Tope de cuentas seguidas a la vez, para que nombres de usuario inventados no agoten la memoria. */
const MAX_TRACKED_ACCOUNTS = 10_000;

interface FailureWindow {
  count: number;
  endsAt: number;
}

/** 429 del login cuando la cuenta acumuló demasiados fallos. */
export class TooManyLoginAttemptsException extends HttpException {
  constructor(retryAfterMs: number) {
    const minutes = Math.max(1, Math.ceil(retryAfterMs / 60_000));
    super(
      `Demasiados intentos fallidos para este usuario. Espera ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'} antes de reintentar.`,
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

/**
 * Límite de intentos fallidos por cuenta (SEG-10), que complementa el límite por IP del login: un
 * atacante con muchas IP no puede probar contraseñas de una cuenta sin tope.
 *
 * - Cuenta solo los fallos: un usuario que entra seguido nunca se bloquea, y un login correcto
 *   reinicia su cuenta.
 * - Se aplica a cualquier nombre de usuario, exista o no, así que el 429 no revela qué cuentas
 *   existen (SEC-10).
 * - El bloqueo es temporal: nadie puede dejar fuera a un usuario de forma permanente.
 * - Vive en la memoria del proceso, como el límite por IP. Con varias réplicas, cada una cuenta lo
 *   suyo; para eso habría que guardar los fallos en la base.
 */
@Injectable()
export class LoginAttemptsService {
  private readonly failures = new Map<string, FailureWindow>();

  /** Milisegundos que le quedan al bloqueo de la cuenta, o 0 si puede intentar. */
  retryAfterMs(username: string): number {
    const window = this.current(accountKey(username));
    if (!window || window.count < MAX_FAILED_LOGINS) return 0;
    return window.endsAt - Date.now();
  }

  recordFailure(username: string): void {
    const key = accountKey(username);
    const window = this.current(key);
    if (window) {
      window.count += 1;
      return;
    }
    this.makeRoom();
    this.failures.set(key, { count: 1, endsAt: Date.now() + FAILED_LOGIN_WINDOW_MS });
  }

  recordSuccess(username: string): void {
    this.failures.delete(accountKey(username));
  }

  /** La ventana vigente de la cuenta; una vencida se descarta. */
  private current(key: string): FailureWindow | undefined {
    const window = this.failures.get(key);
    if (window && window.endsAt <= Date.now()) {
      this.failures.delete(key);
      return undefined;
    }
    return window;
  }

  /** Descarta las ventanas vencidas y, si no alcanza, las más antiguas. */
  private makeRoom(): void {
    if (this.failures.size < MAX_TRACKED_ACCOUNTS) return;
    const now = Date.now();
    for (const [key, window] of this.failures) {
      if (window.endsAt <= now) this.failures.delete(key);
    }
    for (const key of this.failures.keys()) {
      if (this.failures.size < MAX_TRACKED_ACCOUNTS) break;
      this.failures.delete(key);
    }
  }
}

/** La misma cuenta escrita con otras mayúsculas o espacios cuenta como una sola. */
function accountKey(username: string): string {
  return username.trim().toLowerCase();
}
