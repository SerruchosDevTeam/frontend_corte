'use client';

import { AlertTriangle, Clock, CheckCircle, MapPin, Truck, ListChecks } from 'lucide-react';
import { api } from '@/lib/api';
import { useSWRConfig } from 'swr';
import { PALLETS_KEY } from '@/hooks/usePallets';
import { ACTIVIDAD_KEY } from '@/hooks/useActividad';
import { toast } from 'sonner';
import { DespacharVarios } from '@/components/pallets/DespacharVarios';
import { Pallet } from '@/lib/types';
import { useState } from 'react';
import { FIFOStatus } from '@/lib/types';
import { calcularVencimiento } from '@/lib/vencimiento';
import { compararPrioridadSalida } from '@/lib/prioridad-salida';
import { describirPosicionCamara } from '@/lib/posiciones-camara';
import { useApp } from '@/components/layout/AppProvider';

type FilterTab = 'todos' | FIFOStatus;

export function AlertasView() {
  const { pallets, verEnCamara, despacharPallet, selectPallet } = useApp();
  const [filter, setFilter] = useState<FilterTab>('todos');

  const { mutate } = useSWRConfig();
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmation, setConfirmation] = useState<Pallet[] | null>(null);
  const cancelSelection = () => { setSelecting(false); setSelectedIds([]); setConfirmation(null); };
  const selected = pallets.filter(p => p.estado === 'En Cámara' && selectedIds.includes(p.id));
  const confirmDispatch = async (destino: string) => {
    if (!confirmation) return;
    const ids = confirmation.map(p => p.id);
    await api.pallets.despacharVarios(ids, destino);
    await mutate(PALLETS_KEY, (current: Pallet[] | undefined) => current?.filter(p => !ids.includes(p.id)), { revalidate: false });
    cancelSelection();
    toast.success(`${ids.length} pallets despachados`, { description: destino, duration: 3000 });
    void mutate(key => key === PALLETS_KEY || key === ACTIVIDAD_KEY || key === '/pallets/lista').catch(() => undefined);
  };
  const palletsActivos = pallets.filter(p => p.estado === 'En Cámara');
  const enriched = palletsActivos
    .flatMap(p => {
      const vencimiento = calcularVencimiento(p.fechaEnvasado, p.fechaVencimiento);
      return vencimiento ? [{ ...p, ...vencimiento }] : [];
    })
    .sort(compararPrioridadSalida);

  const criticos    = enriched.filter(p => p.fifo === 'critico');
  const preventivos = enriched.filter(p => p.fifo === 'preventivo');
  const optimos     = enriched.filter(p => p.fifo === 'activo');

  const filtered = filter === 'todos' ? enriched
    : filter === 'critico' ? criticos
    : filter === 'preventivo' ? preventivos
    : optimos;

  const tabs: { id: FilterTab; label: string; count: number; color: string }[] = [
    { id: 'todos',       label: 'Todos',      count: enriched.length,    color: 'text-gray-300' },
    { id: 'critico',     label: 'Crítico',    count: criticos.length,    color: 'text-red-400' },
    { id: 'preventivo',  label: 'Preventivo', count: preventivos.length, color: 'text-amber-400' },
    { id: 'activo',      label: 'Óptimo',     count: optimos.length,     color: 'text-emerald-400' },
  ];

  const renderCard = (p: (typeof enriched)[0]) => {
    const config = {
      critico:    { bg: 'bg-[#1a1a1a]',    border: 'border-[#2a2a2a]',    text: 'text-red-400',    badge: 'bg-red-500 text-white',    Icon: AlertTriangle },
      preventivo: { bg: 'bg-[#1a1a1a]',    border: 'border-[#2a2a2a]',    text: 'text-amber-400',  badge: 'bg-amber-500 text-black',  Icon: Clock },
      activo:     { bg: 'bg-[#1a1a1a]',    border: 'border-[#2a2a2a]',    text: 'text-emerald-400', badge: 'bg-emerald-600 text-white', Icon: CheckCircle },
    }[p.fifo];

    const progressColor = p.fifo === 'critico' ? 'bg-red-500' : p.fifo === 'preventivo' ? 'bg-amber-500' : 'bg-emerald-500';

    return (
      <div key={p.id} onClick={() => { if (!selecting) selectPallet(p); }} className={`${config.bg} border ${config.border} rounded-xl p-4 ${selecting ? '' : 'cursor-pointer'}`}>
        {/* Fila top: lote + badge */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            {selecting && <input type="checkbox" aria-label={`Seleccionar pallet ${p.id}, lote ${p.lote}`} checked={selectedIds.includes(p.id)} onChange={e => setSelectedIds(ids => e.target.checked ? [...ids, p.id] : ids.filter(id => id !== p.id))} className="w-5 h-5 accent-amber-600 shrink-0" />}
            <config.Icon size={15} className={`${config.text} shrink-0`} />
            <button type="button" onClick={() => selectPallet(p)} disabled={selecting} className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0 text-left disabled:cursor-default" aria-label={`Ver detalles del pallet ${p.lote}, ${p.estilo}, ${p.envase}`}>
              <span className="text-white font-semibold">{p.lote}</span>
              <span className="text-gray-400 text-sm">· {p.estilo} · {p.envase}</span>
            </button>
          </div>
          <span className={`px-2 py-0.5 rounded text-xs font-bold shrink-0 ${config.badge}`}>
            {p.fifo === 'critico' ? 'CRÍTICO' : p.fifo === 'preventivo' ? 'PREVENTIVO' : 'ÓPTIMO'}
          </span>
        </div>

        {/* Timer bar */}
        <div className="mb-3">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Tiempo consumido</span>
            <span className={`font-semibold ${config.text}`}>{Math.round(p.porcentajeConsumido)}% · {Math.max(0, p.diasRestantes)} días restantes / {p.vidaUtilDias} días</span>
          </div>
          <div className="w-full bg-black/30 rounded-full h-2">
            <div className={`h-2 rounded-full ${progressColor}`} style={{ width: `${p.porcentajeConsumido}%` }} />
          </div>
        </div>

        {/* Info row */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-400 mb-3">
          <div className="flex items-center gap-1">
            <MapPin size={11} />
            <span>{describirPosicionCamara(p.posicion)}</span>
          </div>
          <span>Envasado: <span className="text-gray-300">{new Date(p.fechaEnvasado).toLocaleDateString('es-CL', { timeZone: 'UTC' })}</span></span>
          <span>Vencimiento: <span className="text-gray-300">{new Date(p.fechaVencimiento!).toLocaleDateString('es-CL', { timeZone: 'UTC' })}</span></span>
          <span className={`px-1.5 py-0.5 rounded text-[10px] ${
            p.estado === 'En Cámara' ? 'bg-blue-500/20 text-blue-400' :
            p.estado === 'En Camión' ? 'bg-amber-500/20 text-amber-400' : 'bg-gray-500/20 text-gray-400'
          }`}>{p.estado}</span>
        </div>

        {/* Acciones */}
        {!selecting && <div className="flex gap-2">
          <button
            onClick={(e) => { e.stopPropagation(); verEnCamara(p); }}
            className="flex-1 py-2.5 text-xs text-gray-300 border border-[#3a3a3a] rounded-lg hover:bg-[#252525] hover:text-white transition-colors"
          >
            Ver en Cámara
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); despacharPallet(p); }}
            className={`flex-1 py-2.5 text-xs rounded-lg font-semibold transition-colors flex items-center justify-center gap-1.5 ${
              p.fifo === 'critico'
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'border border-[#3a3a3a] text-gray-400 hover:border-amber-600/50 hover:text-amber-400'
            }`}
          >
            <Truck size={12} />
            Despachar
          </button>
        </div>}
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-4 sm:px-8 pt-5 sm:pt-8 pb-4 border-b border-[#2a2a2a] flex-shrink-0">
        <div className="flex flex-col gap-3 mb-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-white text-xl sm:text-2xl font-semibold mb-1 uppercase tracking-wider" style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}>Alertas FIFO</h2>
            <p className="text-gray-400 text-sm">Prioridad de salida por vencimiento y fecha de ingreso</p>
          </div>
          {!selecting && <button onClick={() => setSelecting(true)} disabled={!palletsActivos.length} className="flex items-center justify-center gap-2 px-4 py-2.5 text-white rounded-xl font-semibold text-sm transition-colors btn-golden disabled:opacity-40"><ListChecks size={18} />Seleccionar</button>}
        </div>

        {/* Summary pills — wrappable */}
        <div className="flex flex-wrap gap-2 mb-4">
          {criticos.length > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/15 border border-red-500/30 rounded-lg">
              <AlertTriangle size={13} className="text-red-400" />
              <span className="text-red-400 font-semibold text-sm">{criticos.length} críticos</span>
            </div>
          )}
          {preventivos.length > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/15 border border-amber-500/30 rounded-lg">
              <Clock size={13} className="text-amber-400" />
              <span className="text-amber-400 font-semibold text-sm">{preventivos.length} preventivos</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/15 border border-emerald-500/30 rounded-lg">
            <CheckCircle size={13} className="text-emerald-400" />
            <span className="text-emerald-400 font-semibold text-sm">{optimos.length} óptimos</span>
          </div>
        </div>

        {/* Filter tabs — scroll horizontal en móvil */}
        <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
          <div className="flex gap-1 bg-[#0f0f0f] p-1 rounded-xl w-fit min-w-full sm:min-w-0">
            {tabs.map(t => (
              <button
                key={t.id}
                onClick={() => setFilter(t.id)}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  filter === t.id ? 'bg-[#2a2a2a] text-white' : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                {t.label}
                <span className={`text-xs ${t.color}`}>{t.count}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4">
        {enriched.length < palletsActivos.length && (
          <p role="alert" className="mb-4 text-sm text-amber-400">No se pudo calcular el vencimiento de algunos pallets. Actualiza la página y comprueba sus fechas.</p>
        )}
        {filter === 'todos' ? (
          <div className="space-y-5">
            {criticos.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-px flex-1 bg-red-500/30" />
                  <span className="text-red-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                    <AlertTriangle size={11} /> Crítico
                  </span>
                  <div className="h-px flex-1 bg-red-500/30" />
                </div>
                <div className="space-y-3">{criticos.map(renderCard)}</div>
              </div>
            )}
            {preventivos.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-px flex-1 bg-amber-500/30" />
                  <span className="text-amber-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                    <Clock size={11} /> Preventivo
                  </span>
                  <div className="h-px flex-1 bg-amber-500/30" />
                </div>
                <div className="space-y-3">{preventivos.map(renderCard)}</div>
              </div>
            )}
            {optimos.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-px flex-1 bg-emerald-500/20" />
                  <span className="text-emerald-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                    <CheckCircle size={11} /> Óptimo
                  </span>
                  <div className="h-px flex-1 bg-emerald-500/20" />
                </div>
                <div className="space-y-3">{optimos.map(renderCard)}</div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">{filtered.map(renderCard)}</div>
        )}
        {filtered.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <CheckCircle size={36} className="mx-auto mb-3 text-gray-600" />
            <p className="text-sm">No hay pallets en este estado</p>
          </div>
        )}
      </div>
      {selecting && <div className="shrink-0 p-4 border-t border-[#2a2a2a] bg-[#1a1a1a] flex items-center justify-center gap-3"><button onClick={cancelSelection} className="px-6 py-3 rounded-xl text-gray-300 border border-[#3a3a3a] hover:bg-[#252525]">Cancelar</button><button disabled={!selected.length} onClick={() => setConfirmation(selected)} className="px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-40">Despachar {selected.length}</button></div>}
      {confirmation && <DespacharVarios selected={confirmation} pallets={pallets} onCancel={cancelSelection} onConfirm={confirmDispatch} />}
    </div>
  );
}
