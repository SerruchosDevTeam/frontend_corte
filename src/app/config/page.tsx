'use client';

import { Settings } from 'lucide-react';
import { useRequireRole } from '@/hooks/useRequireRole';

// Vista estática — parámetros del sistema en solo lectura.
// Cuando el backend Express esté disponible, se puede hidratar desde GET /api/config.
export default function ConfigPage() {
  const { isAllowed } = useRequireRole(['JEFE_PLANTA']);
  if (!isAllowed) return null;

  return (
    <div className="p-4 sm:p-8 max-w-2xl">
      <div className="mb-6">
        <h2 className="text-white text-xl sm:text-2xl font-semibold mb-1 uppercase tracking-wider" style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}>Configuración</h2>
        <p className="text-gray-400 text-sm">Parámetros del sistema FIFO y la cámara de frío</p>
      </div>
      <div className="space-y-4">
        {[
          { section: 'Temperatura de Cámara', items: [{ label: 'Temperatura mínima', value: '1.0°C' }, { label: 'Temperatura máxima', value: '4.0°C' }, { label: 'Alerta si supera', value: '5.0°C' }] },
          { section: 'Límites FIFO por Estilo', items: [{ label: 'Lager — máx. fuera de cámara', value: '24 horas' }, { label: 'IPA — máx. fuera de cámara', value: '24 horas' }, { label: 'Ámbar — máx. fuera de cámara', value: '72 horas' }, { label: 'Stout — máx. fuera de cámara', value: '72 horas' }] },
          { section: 'Alertas', items: [{ label: 'Umbral alerta crítica', value: '< 6h restantes' }, { label: 'Umbral alerta preventiva', value: '< 12h restantes' }] },
        ].map(({ section, items }) => (
          <div key={section} className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#2a2a2a] flex items-center gap-2">
              <Settings size={14} className="text-amber-400" />
              <h3 className="text-white font-medium text-sm">{section}</h3>
            </div>
            <div className="divide-y divide-[#2a2a2a]">
              {items.map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between px-4 py-3.5 gap-3">
                  <span className="text-gray-400 text-sm">{label}</span>
                  <span className="text-amber-400 font-medium text-sm bg-amber-500/10 px-3 py-1 rounded-lg shrink-0">{value}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
