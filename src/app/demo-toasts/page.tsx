'use client';

import { notify } from '@/lib/notifications';

// US-R14 — Demo del sistema de notificaciones (src/lib/notifications.ts).
// Página de prueba manual: cada botón dispara un tipo de toast del dominio.
const demos = [
  { label: 'Ingreso registrado', onClick: () => notify.ingreso('L-2406-017'), style: 'bg-emerald-600 hover:bg-emerald-700' },
  { label: 'Despacho registrado', onClick: () => notify.despacho('I-2406-012', 'Camión Norte'), style: 'bg-amber-600 hover:bg-amber-700' },
  { label: 'Ubicación actualizada', onClick: () => notify.movimiento('A-2406-010', 'C3'), style: 'bg-blue-600 hover:bg-blue-700' },
  { label: 'Nota registrada', onClick: () => notify.nota('S-2406-003'), style: 'bg-purple-600 hover:bg-purple-700' },
  { label: 'Advertencia', onClick: () => notify.advertencia('Despacho fuera de orden FIFO', 'Hay lotes más antiguos del mismo estilo'), style: 'bg-orange-600 hover:bg-orange-700' },
  { label: 'Error', onClick: () => notify.error('No se pudo registrar el despacho'), style: 'bg-red-600 hover:bg-red-700' },
];

export default function DemoToastsPage() {
  return (
    <div className="p-4 sm:p-8 max-w-2xl">
      <h2 className="text-white text-xl sm:text-2xl font-semibold mb-1">Demo de Notificaciones</h2>
      <p className="text-gray-400 text-sm mb-6">
        Toasts del dominio definidos en <code className="text-amber-400">src/lib/notifications.ts</code> (wrapper sobre sonner).
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {demos.map(d => (
          <button
            key={d.label}
            onClick={d.onClick}
            className={`py-3.5 px-4 rounded-xl text-white font-semibold text-sm transition-colors ${d.style}`}
          >
            {d.label}
          </button>
        ))}
      </div>
    </div>
  );
}
