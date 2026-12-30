'use client';

import { useColoresCerveza } from '@/hooks/useColoresCerveza';

import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { Pallet } from '@/lib/types';


export function DashboardPieChart({ pallets }: { pallets: Pallet[] }) {
  const { color } = useColoresCerveza();
  const enCamara = pallets.filter(p => p.estado === 'En Cámara');
  const total = enCamara.length;

  const data = Array.from(new Set(enCamara.map(p => p.estilo))).map((estilo) => {
    const count = enCamara.filter(p => p.estilo === estilo).length;
    return {
      name: estilo,
      value: count,
      color: color(estilo),
    };
  }).filter(d => d.value > 0);

  if (data.length === 0) {
    return (
      <p className="text-xs text-gray-300 py-3">Sin pallets en cámara para mostrar.</p>
    );
  }

  return (
    <div className="flex items-center gap-3 sm:gap-4">
      <div className="w-[88px] h-[88px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={24}
              outerRadius={40}
              paddingAngle={2}
              stroke="#1a1a1a"
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Leyenda compacta al costado del gráfico para aprovechar el espacio horizontal */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1 flex-1 min-w-0">
        {data.map((entry) => {
          const pct = Math.round((entry.value / total) * 100);
          return (
            <div key={entry.name} className="flex items-center justify-between gap-2 text-xs min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-white truncate">{entry.name}</span>
              </div>
              <span className="font-semibold text-white shrink-0">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
