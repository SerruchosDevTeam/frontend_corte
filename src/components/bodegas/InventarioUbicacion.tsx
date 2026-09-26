'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Search, Loader2, RefreshCw } from 'lucide-react';
import { locationInventory } from '@/lib/account-inventory-api';

const estados: Record<string, string> = { PATIO: 'En patio', EN_CAMARA: 'En cámara', EN_CAMION: 'En camión', DESPACHADO: 'Despachado', ENTREGADO: 'Entregado', RESERVADO: 'Reservado' };
const fecha = (value: string) => new Date(value).toLocaleDateString('es-CL', { timeZone: 'UTC' });
export function InventarioUbicacion({ location, title }: { location: 'patio' | 'bodega-2'; title: string }) {
  const { data, error, isLoading, isValidating, mutate } = useSWR(['inventario-ubicacion', location], () => locationInventory(location), { refreshInterval: 30000 });
  const [search, setSearch] = useState('');
  const [envase, setEnvase] = useState('');
  const [sort, setSort] = useState('lote');
  const rows = data?.rows ?? [];
  const filtered = rows.filter(row => (!envase || row.envase === envase) && [row.lote, row.envase, row.cerveza, String(row.id)].some(text => text.toLowerCase().includes(search.trim().toLowerCase())))
    .sort((a, b) => sort === 'cantidad' ? b.cantidad - a.cantidad : sort === 'fecha' ? a.fechaIngreso.localeCompare(b.fechaIngreso) : a.lote.localeCompare(b.lote));
  return (
    <div className="h-full flex flex-col">
      <div className="px-4 sm:px-8 pt-5 sm:pt-8 pb-4 border-b border-[#2a2a2a]">
        <div className="flex items-start justify-between gap-3 mb-5"><div><h1 className="text-white text-xl sm:text-2xl font-semibold uppercase tracking-wider" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>{title}</h1><p className="text-gray-400 text-sm mt-1">Inventario y tipos de envase por ubicación</p></div><button onClick={() => void mutate()} disabled={isValidating} aria-label="Actualizar inventario" className="p-3 rounded-xl border border-[#2a2a2a] text-gray-400 hover:text-white disabled:opacity-40"><RefreshCw size={18} className={isValidating ? 'animate-spin' : ''} /></button></div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
          {[['Pallets', rows.length], ['Tipos de envase', new Set(rows.map(row => row.envase)).size], ['Cantidad en ubicación', rows.reduce((sum, row) => sum + row.cantidad, 0)]].map(([label, value]) => <div key={label} className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-4"><p className="text-gray-500 text-xs mb-1">{label}</p><p className="text-white text-2xl font-bold">{isLoading || error ? '—' : value}</p></div>)}
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1"><Search size={14} className="absolute left-3 top-4 text-gray-500" /><input aria-label="Buscar inventario" placeholder="Buscar lote, cerveza o envase…" value={search} onChange={e => setSearch(e.target.value)} className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl pl-9 pr-3 py-3 text-white text-sm focus:border-amber-500 focus:outline-none" /></div>
          <select aria-label="Filtrar por envase" value={envase} onChange={e => setEnvase(e.target.value)} className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-3 py-3 text-white text-sm"><option value="">Todos los envases</option>{Array.from(new Set(rows.map(row => row.envase))).sort().map(value => <option key={value}>{value}</option>)}</select>
          <select aria-label="Ordenar inventario" value={sort} onChange={e => setSort(e.target.value)} className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-3 py-3 text-white text-sm"><option value="lote">Por lote</option><option value="fecha">Por fecha</option><option value="cantidad">Por cantidad</option></select>
        </div>
      </div>
      {error && <p role="alert" className="p-5 text-red-400 text-sm">{error.message} Usa actualizar para reintentar.</p>}
      {isLoading ? <p className="p-8 flex justify-center gap-2 text-gray-400"><Loader2 className="animate-spin" />Cargando inventario…</p> : !error && (
        <div className="flex-1 overflow-auto">
          <table className="w-full text-sm"><thead className="sticky top-0 bg-[#141414] border-b border-[#2a2a2a]"><tr>{['Pallet', 'Lote', 'Cerveza', 'Envase', 'Cantidad', 'Ubicación', 'Estado', 'Ingreso', 'Vencimiento'].map(label => <th key={label} scope="col" className="px-4 py-3 text-left text-xs text-gray-500 font-medium uppercase whitespace-nowrap">{label}</th>)}</tr></thead>
            <tbody className="divide-y divide-[#1e1e1e]">{filtered.map(row => <tr key={row.id} className="hover:bg-[#1e1e1e] text-gray-300"><td className="px-4 py-3.5">#{row.id}</td><td className="px-4 py-3.5 text-white font-semibold">{row.lote}</td><td className="px-4 py-3.5">{row.cerveza}</td><td className="px-4 py-3.5"><span className="inline-block rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-300 px-2.5 py-1 text-xs">{row.envase}</span>{!row.envaseActivo && <span className="block text-xs text-gray-500 mt-1">Tipo inactivo</span>}</td><td className="px-4 py-3.5">{row.cantidad}</td><td className="px-4 py-3.5 whitespace-nowrap">{row.bodega}<span className="block text-xs text-gray-500">{row.posicion}</span></td><td className="px-4 py-3.5 whitespace-nowrap">{estados[row.estado] ?? row.estado}</td><td className="px-4 py-3.5">{fecha(row.fechaIngreso)}</td><td className="px-4 py-3.5">{fecha(row.vencimiento)}</td></tr>)}</tbody>
          </table>
          {!filtered.length && <div className="text-center py-16 text-gray-500"><Search size={36} className="mx-auto mb-3" /><p>{!data?.configured ? 'Esta ubicación todavía no está configurada en la base de datos.' : rows.length ? 'Sin resultados para estos filtros.' : 'No hay pallets registrados en esta ubicación.'}</p></div>}
        </div>
      )}
    </div>
  );
}
