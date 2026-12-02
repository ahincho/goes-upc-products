'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useSession } from '@/components/session-provider';
import { button } from '@/components/ui';

/** Pantallas autenticadas: sin sesión vuelven al login (HU-03 CA6). */
export default function ProtectedLayout({ children }: { children: ReactNode }) {
  const { user, logout, refresh } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (user === null) router.replace('/login');
  }, [user, router]);

  // El botón «Atrás» puede restaurar la página desde la caché del navegador sin volver a montarla.
  // Se vuelve a preguntar a la API: si la sesión ya se cerró, user pasa a null y el efecto de arriba redirige.
  useEffect(() => {
    const recheck = (event: PageTransitionEvent) => {
      if (event.persisted) void refresh();
    };
    window.addEventListener('pageshow', recheck);
    return () => window.removeEventListener('pageshow', recheck);
  }, [refresh]);

  if (!user) return <p className="p-8 text-slate-500">Cargando…</p>;

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/products" className="truncate font-semibold">
            <span className="sm:hidden">Catálogo UPC</span>
            <span className="hidden sm:inline">Catálogo de Productos UPC</span>
          </Link>
          <div className="flex shrink-0 items-center gap-3 text-sm">
            <span className="hidden text-slate-600 md:inline">{user.username}</span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
              {user.role === 'admin' ? 'Administrador' : 'Manager'}
            </span>
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.replace('/login');
              }}
              className={button.secondarySmall}
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
