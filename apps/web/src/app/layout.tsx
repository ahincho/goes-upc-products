import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SessionProvider } from '@/components/session-provider';
import { WebTelemetry } from '@/components/web-telemetry';
import './globals.css';

export const metadata: Metadata = {
  title: 'Catálogo de Productos UPC',
  description: 'Administración del catálogo de productos por código UPC',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        {/* Suspense: lee la ruta, que solo existe al ejecutarse, y no debe bloquear el prerender. */}
        <Suspense fallback={null}>
          <WebTelemetry />
        </Suspense>
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
