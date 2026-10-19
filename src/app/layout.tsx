import type { Metadata, Viewport } from 'next';
import { AppShell } from '@/components/layout/AppShell';
import { CHUNK_RECOVERY_SCRIPT } from '@/lib/chunk-recovery';
import '@/styles/index.css';

export const metadata: Metadata = {
  title: 'Cervecería Cuello Negro — Gestión FIFO',
  description:
    'Sistema de gestión de inventario FIFO para cámara de frío: dashboard en tiempo real, alertas, trazabilidad y control de calidad.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <script dangerouslySetInnerHTML={{ __html: CHUNK_RECOVERY_SCRIPT }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
