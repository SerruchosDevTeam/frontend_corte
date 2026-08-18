'use client';

import { useMemo, useState } from 'react';
import { Search, Eye, Pencil, Trash2, ChevronLeft, ChevronRight, PackageOpen } from 'lucide-react';
import { useRequireRole } from '@/hooks/useRequireRole';

type Fifo = 'Crítico' | 'Preventivo' | 'Óptimo';

interface Ingreso {
  id: number;
  lote: string;
  estilo: string;
  fechaIngreso: string; // ISO
  cajas: number;
  fifo: Fifo;
  posicion: string;
}

// ponytail: mock data solo para UI, reemplazar cuando exista backend
const MOCK: Ingreso[] = [
  { id: 1,  lote: 'L-2404', estilo: 'Ámbar',    fechaIngreso: '2026-08-05', cajas: 40, fifo: 'Óptimo',     posicion: 'A1' },
  { id: 2,  lote: 'L-2403', estilo: 'IPA',      fechaIngreso: '2026-08-04', cajas: 42, fifo: 'Preventivo', posicion: 'A2' },
  { id: 3,  lote: 'L-2402', estilo: 'Stout',    fechaIngreso: '2026-08-04', cajas: 36, fifo: 'Óptimo',     posicion: 'A3' },
  { id: 4,  lote: 'L-2401', estilo: 'IPA',      fechaIngreso: '2026-08-03', cajas: 48, fifo: 'Crítico',    posicion: 'B1' },
  { id: 5,  lote: 'L-2400', estilo: 'Lager',    fechaIngreso: '2026-08-03', cajas: 60, fifo: 'Preventivo', posicion: 'B2' },
  { id: 6,  lote: 'L-2399', estilo: 'Porter',   fechaIngreso: '2026-08-02', cajas: 54, fifo: 'Óptimo',     posicion: 'B3' },
  { id: 7,  lote: 'L-2398', estilo: 'Pale Ale', fechaIngreso: '2026-08-02', cajas: 24, fifo: 'Crítico',    posicion: 'C1' },
  { id: 8,  lote: 'L-2397', estilo: 'Weizen',   fechaIngreso: '2026-08-01', cajas: 30, fifo: 'Óptimo',     posicion: 'C2' },
  { id: 9,  lote: 'L-2396', estilo: 'IPA',      fechaIngreso: '2026-08-01', cajas: 30, fifo: 'Crítico',    posicion: 'C3' },
  { id: 10, lote: 'L-2395', estilo: 'Lager',    fechaIngreso: '2026-07-31', cajas: 60, fifo: 'Preventivo', posicion: 'D1' },
  { id: 11, lote: 'L-2394', estilo: 'Stout',    fechaIngreso: '2026-07-30', cajas: 44, fifo: 'Óptimo',     posicion: 'D2' },
  { id: 12, lote: 'L-2393', estilo: 'Ámbar',    fechaIngreso: '2026-07-29', cajas: 38, fifo: 'Óptimo',     posicion: 'D3' },
];

const ESTILO_COLORS: Record<string, string> = {
  Lager:      'bg-blue-500/15 border-blue-500/30 text-blue-400',
  IPA:        'bg-green-500/15 border-green-500/30 text-green-400',
  Stout:      'bg-purple-500/15 border-purple-500/30 text-purple-400',
  'Ámbar':    'bg-amber-500/15 border-amber-500/30 text-amber-400',
  Porter:     'bg-[#6b4f3a]/15 border-[#6b4f3a]/40 text-[#c89b7b]',
  'Pale Ale': 'bg-lime-500/15 border-lime-500/30 text-lime-400',
  Weizen:     'bg-sky-500/15 border-sky-500/30 text-sky-400',
};

const FIFO_CONFIG: Record<Fifo, string> = {
  'Crítico':    'bg-red-500/15 border-red-500/30 text-red-400',
  'Preventivo': 'bg-amber-500/15 border-amber-500/30 text-amber-400',
  'Óptimo':     'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
};

const FIFO_ORDER: Record<Fifo, number> = { 'Crítico': 0, 'Preventivo': 1, 'Óptimo': 2 };

type Sort = 'reciente' | 'antiguo' | 'estilo' | 'fifo';

const PAGE_SIZE = 6;

export function ListaIngresosView() {
  const { isAllowed } = useRequireRole(['JEFE_PLANTA']);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('reciente');
  const [page, setPage] = useState(0);

  if (!isAllowed) return null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = MOCK.filter(i =>
      !q || i.lote.toLowerCase().includes(q) || i.estilo.toLowerCase().includes(q) || i.posicion.toLowerCase().includes(q)
    );
    return [...list].sort((a, b) => {
      switch (sort) {
        case 'reciente': return b.fechaIngreso.localeCompare(a.fechaIngreso);
        case 'antiguo':  return a.fechaIngreso.localeCompare(b.fechaIngreso);
        case 'estilo':   return a.estilo.localeCompare(b.estilo);
        case 'fifo':     return FIFO_ORDER[a.fifo] - FIFO_ORDER[b.fifo];
      }
    });
  }, [query, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = filtered.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);

  const fmtFecha = (iso: string) =>
    new Date(iso + 'T12:00:00').toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-4 sm:px-8 pt-5 sm:pt-8 pb-4 border-b border-[#2a2a2a] flex-shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1 mb-4">
          <h2 className="text-white text-xl sm:text-2xl font-semibold uppercase tracking-wider" style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}>Lista de Ingresos</h2>
          <p className="text-gray-400 text-sm">
            <span className="text-amber-400 font-semibold">{MOCK.length}</span> pallets en cámara
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              value={query}
              onChange={e => { setQuery(e.target.value); setPage(0); }}
              placeholder="Buscar por lote, estilo o posición…"
              className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg pl-9 pr-3 py-2.5 text-sm text-gray-200 placeholder:text-gray-600 focus:outline-none focus:border-amber-600"
            />
          </div>
          <select
            value={sort}
            onChange={e => { setSort(e.target.value as Sort); setPage(0); }}
            className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2.5 text-sm text-gray-200 focus:outline-none focus:border-amber-600"
          >
            <option value="reciente">Más reciente</option>
            <option value="antiguo">Más antiguo</option>
            <option value="estilo">Por estilo</option>
            <option value="fifo">Por prioridad FIFO</option>
          </select>
        </div>
      </div>

      {/* Lista */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4">
        {visible.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12">
            <PackageOpen size={40} className="text-gray-600 mb-3" />
            <p className="text-gray-400 font-medium">Sin resultados</p>
            <p className="text-gray-600 text-sm mt-1">Prueba con otro término de búsqueda</p>
          </div>
        ) : (
          <div className="space-y-3 max-w-3xl">
            {visible.map(i => (
              <div key={i.id} className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 hover:border-[#3a3a3a] transition-colors">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${ESTILO_COLORS[i.estilo] ?? 'bg-gray-500/15 border-gray-500/30 text-gray-400'}`}>
                    {i.estilo}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${FIFO_CONFIG[i.fifo]}`}>
                    {i.fifo}
                  </span>
                  <span className="ml-auto text-gray-500 text-xs font-mono">Pos. {i.posicion}</span>
                </div>
                <div className="flex flex-wrap items-baseline gap-x-3 mb-3">
                  <span className="text-white font-semibold">{i.lote}</span>
                  <span className="text-gray-400 text-xs">Ingreso: {fmtFecha(i.fechaIngreso)}</span>
                  <span className="text-gray-500 text-xs">· {i.cajas} cajas</span>
                </div>
                <div className="flex gap-2 pt-3 border-t border-[#2a2a2a]">
                  <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white hover:bg-[#252525] transition-colors">
                    <Eye size={13} /> Ver detalle
                  </button>
                  <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white hover:bg-[#252525] transition-colors">
                    <Pencil size={13} /> Editar
                  </button>
                  <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-red-400/80 hover:text-red-400 hover:bg-red-500/10 transition-colors ml-auto">
                    <Trash2 size={13} /> Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Paginación */}
      <div className="px-4 sm:px-8 py-3 border-t border-[#2a2a2a] flex items-center justify-between flex-shrink-0">
        <p className="text-gray-500 text-xs">
          Página {current + 1} de {pages} · {filtered.length} ingresos
        </p>
        <div className="flex gap-2">
          <button
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={current === 0}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs border border-[#2a2a2a] text-gray-400 hover:bg-[#1a1a1a] hover:text-white transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            <ChevronLeft size={13} /> Anterior
          </button>
          <button
            onClick={() => setPage(p => Math.min(pages - 1, p + 1))}
            disabled={current >= pages - 1}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs border border-[#2a2a2a] text-gray-400 hover:bg-[#1a1a1a] hover:text-white transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            Siguiente <ChevronRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
