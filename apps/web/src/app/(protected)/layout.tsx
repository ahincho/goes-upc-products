'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useSession } from '@/components/session-provider';
import { readSession } from '@/lib/session';

/** Pantallas autenticadas: sin sesión vuelven al login (HU-03 CA6). */
export default function ProtectedLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (user === null) router.replace('/login');
  }, [user, router]);

  // El botón «Atrás» puede restaurar la página desde la caché del navegador sin volver a montarla.
  useEffect(() => {
    const recheck = () => {
      if (!readSession()) router.replace('/login');
    };
    window.addEventListener('pageshow', recheck);
    return () => window.removeEventListener('pageshow', recheck);
  }, [router]);

  if (!user) return <p className="p-8 text-slate-500">Cargando…</p>;

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Link href="/products" className="font-semibold">
            Catálogo de Productos UPC
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-slate-600">
              {user.username} · <span className="font-medium">{user.role === 'admin' ? 'Administrador' : 'Manager'}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                logout();
                router.replace('/login');
              }}
              className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-100"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-6">{children}</main>
    </div>
  );
}
