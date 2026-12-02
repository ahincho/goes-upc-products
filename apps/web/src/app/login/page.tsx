'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore, type FormEvent } from 'react';
import { useSession } from '@/components/session-provider';
import { button } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { logoutNotice } from '@/lib/session';

const subscribeToNothing = () => () => undefined;

export default function LoginPage() {
  const { user, login } = useSession();
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Con sesión vigente no tiene sentido mostrar el login.
  useEffect(() => {
    if (user) router.replace('/products');
  }, [user, router]);

  // Motivo por el que se cerró la sesión (token vencido o inválido): el cliente HTTP deja un código en
  // la URL y aquí se traduce a un texto fijo. Un valor desconocido no muestra nada.
  const search = useSyncExternalStore(subscribeToNothing, () => window.location.search, () => '');
  const notice = logoutNotice(new URLSearchParams(search).get('motivo'));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError('Ingresa tu usuario y tu contraseña.');
      return;
    }
    setSubmitting(true);
    try {
      await login(username.trim(), password);
      router.replace('/products');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <form onSubmit={handleSubmit} noValidate className="w-full max-w-sm space-y-5 rounded-xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Catálogo de Productos UPC</h1>
          <p className="mt-1 text-sm text-slate-500">Inicia sesión para continuar</p>
        </div>

        {notice && (
          <p role="status" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-amber-200">
            {notice}
          </p>
        )}

        <label className="block text-sm">
          <span className="font-medium">Usuario</span>
          <input
            type="email"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="admin@prueba.local"
          />
        </label>

        <label className="block text-sm">
          <span className="font-medium">Contraseña</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </label>

        {error && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className={`${button.primary} w-full`}
        >
          {submitting ? 'Ingresando…' : 'Iniciar sesión'}
        </button>
      </form>
    </main>
  );
}
