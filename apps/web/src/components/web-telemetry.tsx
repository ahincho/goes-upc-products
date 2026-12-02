'use client';

import { usePathname } from 'next/navigation';
import { useReportWebVitals } from 'next/web-vitals';
import { useEffect } from 'react';
import { report } from '@/lib/telemetry-client';
import { WEB_VITALS, type WebVitalName } from '@/lib/telemetry-events';

type Metric = Parameters<Parameters<typeof useReportWebVitals>[0]>[0];

// Referencia estable: si la función cambia entre renders, Next.js vuelve a reportar todo (ver la
// documentación de useReportWebVitals).
function reportWebVital(metric: Metric): void {
  if (!(WEB_VITALS as readonly string[]).includes(metric.name)) return;
  report({
    type: 'web-vital',
    name: metric.name as WebVitalName,
    value: metric.value,
    rating: metric.rating,
    page: window.location.pathname,
  });
}

/** Mide Web Vitals, páginas vistas y errores no capturados del navegador. No dibuja nada. */
export function WebTelemetry() {
  useReportWebVitals(reportWebVital);
  const pathname = usePathname();

  useEffect(() => {
    report({ type: 'page-view', page: pathname });
  }, [pathname]);

  useEffect(() => {
    const onError = () => report({ type: 'error', kind: 'error', page: window.location.pathname });
    const onRejection = () => report({ type: 'error', kind: 'unhandledrejection', page: window.location.pathname });
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  return null;
}
