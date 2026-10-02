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
