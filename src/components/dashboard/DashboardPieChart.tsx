'use client';

import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { Pallet, EstiloCerveza } from '@/lib/types';

// Colores por estilo de cerveza (consistentes con CamaraGrid/fifo).
const ESTILO_COLORS: Record<EstiloCerveza, string> = {
  Lager: '#3b82f6',
  IPA: '#22c55e',
  'Ámbar': '#f59e0b',
  Stout: '#a855f7',
};

const RUTA_ESTILOS: EstiloCerveza[] = ['Lager', 'IPA', 'Ámbar', 'Stout'];

export function DashboardPieChart({ pallets }: { pallets: Pallet[] }) {
  const enCamara = pallets.filter(p => p.estado === 'En Cámara');
  const total = enCamara.length;

  const data = RUTA_ESTILOS.map((estilo) => {
    const count = enCamara.filter(p => p.estilo === estilo).length;
    return {
      name: estilo,
      value: count,
      color: ESTILO_COLORS[estilo],
    };
  }).filter(d => d.value > 0);

  if (data.length === 0) {
    return (
      <p className="text-sm text-gray-300 text-center py-8">Sin pallets en cámara para mostrar.</p>
    );
  }

  return (
    <div className="flex flex-col items-center">
      <ResponsiveContainer width="100%" height={170}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={45}
            outerRadius={70}
            paddingAngle={2}
            stroke="#1a1a1a"
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>

      {/* Leyenda con nombre, porcentaje y color */}
      <div className="mt-4 space-y-2 w-full">
        {data.map((entry) => {
          const pct = Math.round((entry.value / total) * 100);
          return (
            <div key={entry.name} className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-white">{entry.name}</span>
              </div>
              <span className="font-semibold text-white">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
