import type { Metadata } from 'next';
import { SessionProvider } from '@/components/session-provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Catálogo de Productos UPC',
  description: 'Administración del catálogo de productos por código UPC',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
