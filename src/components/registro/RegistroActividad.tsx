'use client';

import { useState } from 'react';
import { PackagePlus, Truck, Move, Pencil, Trash2, CalendarOff, FileText } from 'lucide-react';
import { useRequireRole } from '@/hooks/useRequireRole';
import { useActividad } from '@/hooks/useActividad';

type Tipo = 'Ingreso' | 'Despacho' | 'Movimiento' | 'Edición' | 'Eliminación';
type Filter = 'todos' | Tipo;

const localDate = (value: Date) => `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;

const TIPOS: Tipo[] = ['Ingreso', 'Despacho', 'Movimiento', 'Edición', 'Eliminación'];

const tipoConfig: Record<Tipo, { icon: typeof PackagePlus; plural: string; badge: string; text: string; dot: string }> = {
  Ingreso:     { icon: PackagePlus, plural: 'Ingresos',      badge: 'bg-emerald-500/15 border-emerald-500/30', text: 'text-emerald-400', dot: 'bg-emerald-500' },
  Despacho:    { icon: Truck,       plural: 'Despachos',     badge: 'bg-blue-500/15 border-blue-500/30',       text: 'text-blue-400',    dot: 'bg-blue-500' },
  Movimiento:  { icon: Move,        plural: 'Movimientos',   badge: 'bg-amber-500/15 border-amber-500/30',     text: 'text-amber-400',   dot: 'bg-amber-500' },
  Edición:     { icon: Pencil,      plural: 'Ediciones',     badge: 'bg-violet-500/15 border-violet-500/30',   text: 'text-violet-400',  dot: 'bg-violet-500' },
  Eliminación: { icon: Trash2,      plural: 'Eliminaciones', badge: 'bg-red-500/15 border-red-500/30',         text: 'text-red-400',     dot: 'bg-red-500' },
};

const TABS: { id: Filter; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  ...TIPOS.map(tipo => ({ id: tipo, label: tipoConfig[tipo].plural })),
];

export function RegistroActividad() {
  const { isAllowed } = useRequireRole(['JEFE_PLANTA']);
  const [fecha, setFecha] = useState(() => localDate(new Date()));
  const { actividad, error, isLoading } = useActividad(isAllowed);
  const [filter, setFilter] = useState<Filter>('todos');

  if (!isAllowed) return null;

  const delDia = actividad.filter(m => localDate(new Date(m.fechaHora)) === fecha && m.tipo !== 'Nota').map(m => ({ ...m, tipo: m.tipo as Tipo, hora: new Date(m.fechaHora).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }) }));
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
            <div className="flex items-center gap-2.5 mb-1">
              <div className="w-9 h-9 rounded-lg bg-amber-600/20 border border-amber-500/40 flex items-center justify-center flex-shrink-0">
                <FileText size={20} className="text-amber-400" aria-hidden="true" />
              </div>
              <h2 className="text-white text-xl sm:text-2xl font-semibold uppercase tracking-wider" style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}>
                Registro de actividad — {fechaLabel}
              </h2>
            </div>
            <p className="text-gray-400 text-sm">Historial real · Últimos 100 registros, filtrados por fecha</p>
          </div>
          <input
            type="date"
            value={fecha}
            onChange={e => setFecha(e.target.value)}
            className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-gray-200 [color-scheme:dark] focus:outline-none focus:border-amber-600 w-fit"
          />
        </div>

        {/* Resumen del día */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
          {TIPOS.map(t => {
            const cfg = tipoConfig[t];
            const Icon = cfg.icon;
            return (
              <div key={t} className={`border rounded-xl p-3 sm:p-4 flex items-center gap-3 ${cfg.badge}`}>
                <Icon size={18} className={`${cfg.text} shrink-0`} />
                <div className="min-w-0">
                  <p className="text-white text-lg sm:text-xl font-bold leading-none">{count(t)}</p>
                  <p className="text-gray-400 text-xs mt-1 truncate">{cfg.plural}</p>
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
        {error ? <p role="alert" className="text-red-400">No se pudo cargar el historial de movimientos.</p> : isLoading ? <p className="text-gray-400">Cargando movimientos…</p> : filtered.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12">
            <CalendarOff size={40} className="text-gray-600 mb-3" />
            <p className="text-gray-400 font-medium">Sin movimientos para esta fecha en el historial reciente</p>
            <p className="text-gray-600 text-sm mt-1">Los ingresos, despachos, movimientos, ediciones y eliminaciones del día aparecerán aquí</p>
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
                        <span className="text-gray-500 text-xs">· {m.cantidad ?? 0} {m.unidad ?? 'cajas'}</span>
                      </div>
                      <p className="text-gray-400 text-xs mt-2">{m.descripcion}</p>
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
