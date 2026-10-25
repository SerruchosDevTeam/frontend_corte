'use client';

import { useColoresCerveza } from '@/hooks/useColoresCerveza';

import { useState } from 'react';
import { Search, MapPin, Truck, Eye, Filter, SlidersHorizontal, ChevronDown, X } from 'lucide-react';
import { fifoLabel } from '@/lib/fifo';
import { calcularVencimiento } from '@/lib/vencimiento';
import { describirPosicionCamara } from '@/lib/posiciones-camara';
import { FIFOStatus } from '@/lib/types';
import { useApp } from '@/components/layout/AppProvider';

type FilterEstilo = 'todos' | 'Lager' | 'IPA' | 'Ámbar' | 'Stout';
type FilterEstado = 'todos' | 'En Cámara' | 'En Camión' | 'Reservado' | 'Entregado';

export function InventarioTable() {
  const { badge } = useColoresCerveza();
  const { pallets, verEnCamara, despacharPallet } = useApp();
  const [search, setSearch] = useState('');
  const [filterEstilo, setFilterEstilo] = useState<FilterEstilo>('todos');
  const [filterEstado, setFilterEstado] = useState<FilterEstado>('todos');
  const [sortBy, setSortBy] = useState<'fifo' | 'fecha' | 'lote'>('fifo');

  // US-R2 — filtros avanzados colapsables.
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [filterFifo, setFilterFifo] = useState<'todos' | FIFOStatus>('todos');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  const advancedActive = filterFifo !== 'todos' || fechaDesde !== '' || fechaHasta !== '';
  const limpiarAvanzados = () => { setFilterFifo('todos'); setFechaDesde(''); setFechaHasta(''); };

  const enriched = pallets.map(p => {
    const vencimiento = calcularVencimiento(p.fechaEnvasado, p.fechaVencimiento);
    return { ...p, fifo: vencimiento?.fifo ?? null, dias: vencimiento?.diasRestantes ?? null };
  });

  const filtered = enriched
    .filter(p => {
      const matchSearch = search === '' || p.lote.toLowerCase().includes(search.toLowerCase());
      const matchEstilo = filterEstilo === 'todos' || p.estilo === filterEstilo;
      const matchEstado = filterEstado === 'todos' || p.estado === filterEstado;
      const matchFifo = filterFifo === 'todos' || p.fifo === filterFifo;
      const time = new Date(p.fechaEnvasado).getTime();
      const matchDesde = fechaDesde === '' || time >= new Date(fechaDesde).getTime();
      const matchHasta = fechaHasta === '' || time <= new Date(fechaHasta).getTime() + 86400000 - 1;
      return matchSearch && matchEstilo && matchEstado && matchFifo && matchDesde && matchHasta;
    })
    .sort((a, b) => {
      if (sortBy === 'fifo') return (a.dias ?? Infinity) - (b.dias ?? Infinity);
      if (sortBy === 'fecha') return new Date(a.fechaEnvasado).getTime() - new Date(b.fechaEnvasado).getTime();
      return a.lote.localeCompare(b.lote);
    });

  const summary = {
    total: pallets.length,
    enCamara: pallets.filter(p => p.estado === 'En Cámara').length,
    enTransito: pallets.filter(p => p.estado === 'En Camión').length,
    reservados: pallets.filter(p => p.estado === 'Reservado').length,
    totalCajas: pallets.reduce((acc, p) => acc + p.cantidad, 0),
  };


  const fifoBadge = (fifo: FIFOStatus | null, dias: number | null) => {
    if (fifo === null || dias === null) return <span className="text-xs text-gray-400">Sin vencimiento</span>;
    const cfg = {
      critico:    'bg-red-500/20 text-red-400 border-red-500/30',
      preventivo: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
      activo:     'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    }[fifo];
    return (
      <span className={`px-2 py-0.5 rounded border text-xs font-medium ${cfg}`}>
        {fifoLabel(fifo)} · {Math.max(0, dias)} días
      </span>
    );
  };

  const estadoBadge = (estado: string) => {
    const cfg = {
      'En Cámara': 'bg-blue-500/20 text-blue-400',
      'En Camión': 'bg-amber-500/20 text-amber-400',
      'Reservado': 'bg-purple-500/20 text-purple-400',
      'Entregado': 'bg-gray-500/20 text-gray-400',
    }[estado] ?? 'bg-gray-500/20 text-gray-400';
    return <span className={`px-2 py-0.5 rounded text-xs ${cfg}`}>{estado}</span>;
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-4 sm:px-8 pt-5 sm:pt-8 pb-4 border-b border-[#2a2a2a] flex-shrink-0">
        <div className="flex flex-col gap-3 mb-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-white text-xl sm:text-2xl font-semibold mb-1 uppercase tracking-wider" style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}>Inventario</h2>
            <p className="text-gray-400 text-sm">Visibilidad en tiempo real de todos los pallets</p>
          </div>
        </div>

        {/* Summary cards — 2 cols móvil */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-5">
          {[
            { label: 'Total Pallets', value: summary.total,      color: 'text-white' },
            { label: 'En Cámara',     value: summary.enCamara,   color: 'text-blue-400' },
            { label: 'En Tránsito',   value: summary.enTransito, color: 'text-amber-400' },
            { label: 'Reservados',    value: summary.reservados, color: 'text-purple-400' },
            { label: 'Total Cajas',   value: summary.totalCajas, color: 'text-gray-300' },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-3 sm:p-4">
              <p className="text-gray-500 text-xs mb-1 truncate">{label}</p>
              <p className={`text-xl sm:text-2xl font-bold ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* Filters — apilados en móvil */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <div className="relative flex-1 sm:max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por lote…"
              className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl pl-9 pr-3 py-3 text-white placeholder-gray-500 focus:border-amber-500 focus:outline-none text-sm"
            />
          </div>

          <div className="flex gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-3 py-2.5 flex-1 min-w-[130px]">
              <Filter size={13} className="text-gray-500 shrink-0" />
              <select
                value={filterEstilo}
                onChange={(e) => setFilterEstilo(e.target.value as FilterEstilo)}
                className="bg-transparent text-white text-sm focus:outline-none w-full"
              >
                <option value="todos">Todos</option>
                {['Lager', 'IPA', 'Ámbar', 'Stout'].map(e => <option key={e} value={e}>{e}</option>)}
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-3 py-2.5 flex-1 min-w-[130px]">
              <select
                value={filterEstado}
                onChange={(e) => setFilterEstado(e.target.value as FilterEstado)}
                className="bg-transparent text-white text-sm focus:outline-none w-full"
              >
                <option value="todos">Estado</option>
                {['En Cámara', 'En Camión', 'Reservado', 'Entregado'].map(e => <option key={e} value={e}>{e}</option>)}
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-3 py-2.5 flex-1 min-w-[130px]">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="bg-transparent text-white text-sm focus:outline-none w-full"
              >
                <option value="fifo">Por Vencimiento</option>
                <option value="fecha">Por Fecha</option>
                <option value="lote">Por Lote</option>
              </select>
            </div>
          </div>

          <span className="text-gray-500 text-sm shrink-0 sm:ml-auto">{filtered.length} pallets</span>
        </div>

        {/* US-R2 — toggle filtros avanzados */}
        <div className="mt-2">
          <button
            onClick={() => setShowAdvanced(v => !v)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm transition-colors ${
              showAdvanced || advancedActive
                ? 'text-amber-400 bg-amber-500/10 border border-amber-600/40'
                : 'text-gray-400 border border-[#2a2a2a] hover:text-white hover:bg-[#1a1a1a]'
            }`}
          >
            <SlidersHorizontal size={13} />
            Filtros avanzados
            {advancedActive && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
            <ChevronDown size={13} className={`transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
          </button>

          {showAdvanced && (
            <div className="mt-2 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-3 sm:p-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
              <div className="flex-1 min-w-[140px]">
                <label className="text-gray-500 text-xs mb-1 block">Vencimiento</label>
                <select
                  value={filterFifo}
                  onChange={(e) => setFilterFifo(e.target.value as 'todos' | FIFOStatus)}
                  className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl px-3 py-2.5 text-white text-sm focus:border-amber-500 focus:outline-none"
                >
                  <option value="todos">Todos</option>
                  <option value="critico">Crítico</option>
                  <option value="preventivo">Preventivo</option>
                  <option value="activo">Óptimo</option>
                </select>
              </div>
              <div className="flex-1 min-w-[140px]">
                <label className="text-gray-500 text-xs mb-1 block">Envasado desde</label>
                <input
                  type="date"
                  value={fechaDesde}
                  onChange={(e) => setFechaDesde(e.target.value)}
                  className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl px-3 py-2.5 text-white text-sm focus:border-amber-500 focus:outline-none [color-scheme:dark]"
                />
              </div>
              <div className="flex-1 min-w-[140px]">
                <label className="text-gray-500 text-xs mb-1 block">Envasado hasta</label>
                <input
                  type="date"
                  value={fechaHasta}
                  onChange={(e) => setFechaHasta(e.target.value)}
                  className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl px-3 py-2.5 text-white text-sm focus:border-amber-500 focus:outline-none [color-scheme:dark]"
                />
              </div>
              {advancedActive && (
                <button
                  onClick={limpiarAvanzados}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 text-gray-400 border border-[#2a2a2a] rounded-xl text-sm hover:text-white hover:bg-[#252525] transition-colors shrink-0"
                >
                  <X size={13} />
                  Limpiar
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Cards en móvil / Tabla en desktop */}
      <div className="flex-1 overflow-y-auto">

        {/* Vista en tarjetas para móvil (< sm) */}
        <div className="sm:hidden px-4 py-4 space-y-3">
          {filtered.map((p) => (
            <div key={p.id} className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <p className="text-white font-semibold">{p.lote}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span style={badge(p.estilo)} className={`px-2 py-0.5 rounded-lg border text-xs `}>{p.estilo}</span>
                    {estadoBadge(p.estado)}
                  </div>
                </div>
                {fifoBadge(p.fifo, p.dias)}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400 mb-3">
                <div className="flex items-center gap-1">
                  <MapPin size={11} />
                  {p.estado === 'En Cámara' ? describirPosicionCamara(p.posicion) : 'Fuera de Cámara'}
                </div>
                <span className="flex items-center gap-1">
                  <img src={p.envase === 'Lata' ? '/lata.webp' : '/barril.webp'} alt={p.envase} width={16} height={16} loading="lazy" decoding="async" className="w-4 h-4 object-contain" />
                  {p.envase}
                </span>
                <span>{new Date(p.fechaEnvasado).toLocaleDateString('es-ES')}</span>
                <span>{p.cantidad} cajas</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => verEnCamara(p)}
                  className="flex-1 py-2.5 text-xs text-gray-300 border border-[#3a3a3a] rounded-lg hover:bg-[#252525] transition-colors flex items-center justify-center gap-1.5"
                >
                  <Eye size={13} /> Ver en Cámara
                </button>
                <button
                  onClick={() => despacharPallet(p)}
                  className="flex-1 py-2.5 text-xs text-amber-400 border border-amber-600/30 rounded-lg hover:bg-amber-500/10 transition-colors flex items-center justify-center gap-1.5"
                >
                  <Truck size={13} /> Despachar
                </button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <Search size={36} className="mx-auto mb-3 text-gray-600" />
              <p className="text-sm">Sin resultados</p>
            </div>
          )}
        </div>

        {/* Tabla para desktop (≥ sm) */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full">
            <thead className="sticky top-0 bg-[#141414] border-b border-[#2a2a2a] z-10">
              <tr>
                {['Lote', 'Estilo', 'Envase', 'Posición', 'Envasado', 'Cajas', 'Vencimiento', 'Estado', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs text-gray-500 font-medium uppercase tracking-wider first:pl-8 last:pr-8">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e1e1e]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[#1e1e1e] transition-colors group">
                  <td className="px-4 py-3.5 pl-8"><span className="text-white font-semibold text-sm">{p.lote}</span></td>
                  <td className="px-4 py-3.5">
                    <span style={badge(p.estilo)} className={`px-2.5 py-1 rounded-lg border text-xs font-medium `}>{p.estilo}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5 text-gray-300 text-sm">
                      <img src={p.envase === 'Lata' ? '/lata.webp' : '/barril.webp'} alt={p.envase} width={20} height={20} loading="lazy" decoding="async" className="w-5 h-5 object-contain" />
                      {p.envase}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5 text-gray-300 text-sm">
                      <MapPin size={11} className="text-gray-500" />
                      {p.estado === 'En Cámara' ? describirPosicionCamara(p.posicion) : 'Fuera de Cámara'}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-gray-300 text-sm">
                    {new Date(p.fechaEnvasado).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' })}
                    <span className="text-gray-500 ml-1 text-xs">
                      {new Date(p.fechaEnvasado).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-gray-300 text-sm">{p.cantidad}</td>
                  <td className="px-4 py-3.5">{fifoBadge(p.fifo, p.dias)}</td>
                  <td className="px-4 py-3.5">{estadoBadge(p.estado)}</td>
                  <td className="px-4 py-3.5 pr-8">
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => verEnCamara(p)} className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-[#2a2a2a] transition-colors" title="Ver en Cámara">
                        <Eye size={15} />
                      </button>
                      <button onClick={() => despacharPallet(p)} className="p-1.5 rounded-lg text-gray-400 hover:text-amber-400 hover:bg-amber-500/10 transition-colors" title="Despachar">
                        <Truck size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-16 text-gray-500">
              <Search size={40} className="mx-auto mb-3 text-gray-600" />
              <p>Sin resultados</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
