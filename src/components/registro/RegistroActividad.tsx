'use client';

import { useState } from 'react';
import { PackagePlus, Truck, Move, CalendarOff } from 'lucide-react';
import { useRequireRole } from '@/hooks/useRequireRole';

type Tipo = 'Ingreso' | 'Despacho' | 'Movimiento';
type Filter = 'todos' | Tipo;

interface MovimientoDia {
  id: number;
  tipo: Tipo;
  hora: string; // HH:mm
  lote: string;
  estilo: string;
  cantidad: number;
  usuario: string;
}

const hoy = new Date().toISOString().slice(0, 10);

// ponytail: mock data solo para UI, reemplazar con datos reales cuando exista backend
const MOCK: MovimientoDia[] = [
  { id: 1, tipo: 'Ingreso',    hora: '07:15', lote: '26-036', estilo: 'IPA',           cantidad: 48, usuario: 'C. Rojas' },
  { id: 2, tipo: 'Ingreso',    hora: '08:02', lote: '26-037', estilo: 'Stout',         cantidad: 36, usuario: 'C. Rojas' },
  { id: 3, tipo: 'Despacho',   hora: '09:30', lote: '26-033', estilo: 'Lager',         cantidad: 60, usuario: 'M. Soto' },
  { id: 4, tipo: 'Movimiento', hora: '10:12', lote: '26-030', estilo: 'Pale Ale',      cantidad: 24, usuario: 'J. Pérez' },
  { id: 5, tipo: 'Ingreso',    hora: '11:05', lote: '26-038', estilo: 'Weizen',        cantidad: 42, usuario: 'C. Rojas' },
  { id: 6, tipo: 'Despacho',   hora: '13:40', lote: '26-032', estilo: 'IPA',           cantidad: 30, usuario: 'M. Soto' },
  { id: 7, tipo: 'Movimiento', hora: '15:20', lote: '26-036', estilo: 'IPA',           cantidad: 12, usuario: 'J. Pérez' },
  { id: 8, tipo: 'Despacho',   hora: '16:55', lote: '26-029', estilo: 'Porter',        cantidad: 54, usuario: 'M. Soto' },
  { id: 9, tipo: 'Ingreso',    hora: '17:30', lote: '26-039', estilo: 'Amber Ale',     cantidad: 40, usuario: 'C. Rojas' },
];

const tipoConfig: Record<Tipo, { icon: typeof PackagePlus; badge: string; text: string; dot: string }> = {
  Ingreso:    { icon: PackagePlus, badge: 'bg-emerald-500/15 border-emerald-500/30', text: 'text-emerald-400', dot: 'bg-emerald-500' },
  Despacho:   { icon: Truck,       badge: 'bg-blue-500/15 border-blue-500/30',       text: 'text-blue-400',    dot: 'bg-blue-500' },
  Movimiento: { icon: Move,        badge: 'bg-amber-500/15 border-amber-500/30',     text: 'text-amber-400',   dot: 'bg-amber-500' },
};

const TABS: { id: Filter; label: string }[] = [
  { id: 'todos',      label: 'Todos' },
  { id: 'Ingreso',    label: 'Ingresos' },
  { id: 'Despacho',   label: 'Despachos' },
  { id: 'Movimiento', label: 'Movimientos' },
];

export function RegistroActividad() {
  const { isAllowed } = useRequireRole(['JEFE_PLANTA']);
  const [fecha, setFecha] = useState(hoy);
  const [filter, setFilter] = useState<Filter>('todos');

  if (!isAllowed) return null;

  // ponytail: mock solo tiene datos de "hoy"; otra fecha muestra el empty state
  const delDia = fecha === hoy ? MOCK : [];
  const filtered = filter === 'todos' ? delDia : delDia.filter(m => m.tipo === filter);

  const count = (t: Tipo) => delDia.filter(m => m.tipo === t).length;

  const fechaLabel = new Date(fecha + 'T12:00:00').toLocaleDateString('es-ES', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-4 sm:px-8 pt-5 sm:pt-8 pb-4 border-b border-[#2a2a2a] flex-shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h2 className="text-white text-xl sm:text-2xl font-semibold mb-1 uppercase tracking-wider" style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}>
              Ingreso y Despacho — {fechaLabel}
            </h2>
            <p className="text-gray-400 text-sm">Movimientos del día en cámara de frío</p>
          </div>
          <input
            type="date"
            value={fecha}
            onChange={e => setFecha(e.target.value)}
            className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-gray-200 [color-scheme:dark] focus:outline-none focus:border-amber-600 w-fit"
          />
        </div>

        {/* Resumen del día */}
        <div className="grid grid-cols-3 gap-3">
          {(['Ingreso', 'Despacho', 'Movimiento'] as Tipo[]).map(t => {
            const cfg = tipoConfig[t];
            const Icon = cfg.icon;
            return (
              <div key={t} className={`border rounded-xl p-3 sm:p-4 flex items-center gap-3 ${cfg.badge}`}>
                <Icon size={18} className={`${cfg.text} shrink-0`} />
                <div className="min-w-0">
                  <p className="text-white text-lg sm:text-xl font-bold leading-none">{count(t)}</p>
                  <p className="text-gray-400 text-xs mt-1 truncate">{t}s</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabs */}
      <div className="px-4 sm:px-8 py-3 border-b border-[#2a2a2a] flex-shrink-0 overflow-x-auto">
        <div className="flex gap-1 bg-[#0f0f0f] p-1 rounded-xl w-fit">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                filter === t.id ? 'bg-[#2a2a2a] text-white' : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Timeline */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
        {filtered.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12">
            <CalendarOff size={40} className="text-gray-600 mb-3" />
            <p className="text-gray-400 font-medium">Sin movimientos registrados hoy</p>
            <p className="text-gray-600 text-sm mt-1">Los ingresos y despachos del día aparecerán aquí</p>
          </div>
        ) : (
          <div className="relative max-w-2xl">
            {/* Línea vertical */}
            <div className="absolute left-[19px] top-2 bottom-2 w-px bg-[#2a2a2a]" />
            <div className="space-y-5">
              {filtered.map(m => {
                const cfg = tipoConfig[m.tipo];
                const Icon = cfg.icon;
                return (
                  <div key={m.id} className="relative flex gap-4">
                    {/* Nodo */}
                    <div className={`relative z-10 w-10 h-10 rounded-full bg-[#121212] border border-[#2a2a2a] flex items-center justify-center shrink-0`}>
                      <Icon size={16} className={cfg.text} />
                    </div>
                    {/* Card */}
                    <div className="flex-1 min-w-0 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-3.5 hover:border-[#3a3a3a] transition-colors">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="text-gray-500 text-xs font-mono tabular-nums">{m.hora}</span>
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${cfg.badge} ${cfg.text}`}>
                          {m.tipo.toUpperCase()}
                        </span>
                        <span className="ml-auto text-gray-500 text-xs">{m.usuario}</span>
                      </div>
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-white font-semibold text-sm">{m.lote}</span>
                        <span className="text-gray-400 text-xs">{m.estilo}</span>
                        <span className="text-gray-500 text-xs">· {m.cantidad} cajas</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
