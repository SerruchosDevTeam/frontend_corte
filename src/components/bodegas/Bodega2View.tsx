'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Search, Loader2, RefreshCw, Package, Warehouse } from 'lucide-react';
import { BODEGA2_STOCK_KEY, bodega2Stock } from '@/lib/account-inventory-api';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { calcularVencimiento } from '@/lib/vencimiento';
import { fifoLabel } from '@/lib/fifo';
import { envaseIcon } from '@/lib/envase-icon';
import { BotonTraspasos } from '@/components/traspasos/BotonTraspasos';

const fifoColores = {
  critico: 'bg-red-500/20 text-red-400 border-red-500/30',
  preventivo: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  activo: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
};

const fecha = (value?: string) => (value ? new Date(value).toLocaleDateString('es-CL', { timeZone: 'UTC' }) : '—');

export function Bodega2View() {
  const { badge } = useColoresCerveza();
  const { data, error, isLoading, isValidating, mutate } = useSWR(BODEGA2_STOCK_KEY, bodega2Stock, {
    refreshInterval: 30000,
  });
  const [search, setSearch] = useState('');
  const [cerveza, setCerveza] = useState('');
  const [sort, setSort] = useState<'vencimiento' | 'lote' | 'cantidad'>('vencimiento');

  const rows = data?.rows ?? [];
  const nombreEnvase = data?.envaseLatas?.nombreEnvase ?? 'Caja Latas';
  const estilos = Array.from(new Set(rows.map(row => row.cerveza))).sort((a, b) => a.localeCompare(b));
  const totalCajas = rows.reduce((sum, row) => sum + row.cantidadCajas, 0);

  const filtered = rows
    .filter(
      row =>
        (!cerveza || row.cerveza === cerveza) &&
        [row.lote, row.cerveza].some(text => text.toLowerCase().includes(search.trim().toLowerCase())),
    )
    .sort((a, b) =>
      sort === 'cantidad'
        ? b.cantidadCajas - a.cantidadCajas
        : sort === 'lote'
          ? a.lote.localeCompare(b.lote)
          : a.vencimiento.localeCompare(b.vencimiento),
    );

  const headers = ['Lote', 'Cerveza', 'Envase', 'Cajas disponibles', 'Envasado', 'Vencimiento'];

  return (
    <div className="h-full flex flex-col">
      <div className="px-4 sm:px-8 pt-5 sm:pt-8 pb-4 border-b border-[#2a2a2a]">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-amber-600/20 border border-amber-500/40 flex items-center justify-center flex-shrink-0">
                <Warehouse size={20} className="text-amber-400" aria-hidden="true" />
              </div>
              <h1
                className="text-white text-xl sm:text-2xl font-semibold uppercase tracking-wider"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                Bodega 2
              </h1>
            </div>
            <p className="text-gray-400 text-sm mt-1">
              Cajas de latas disponibles por lote (almacenamiento sin pallets)
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <BotonTraspasos origenInicial="BODEGA_2" />
            <button
              type="button"
              onClick={() => void mutate()}
              disabled={isValidating}
              aria-label="Actualizar inventario de Bodega 2"
              className="p-3 rounded-xl border border-[#2a2a2a] text-gray-400 hover:text-white disabled:opacity-40"
            >
              <RefreshCw size={18} className={isValidating ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
          {[
            ['Lotes con stock', rows.length],
            ['Cajas disponibles', totalCajas],
            ['Estilos disponibles', estilos.length],
          ].map(([label, value]) => (
            <div key={String(label)} className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-4">
              <p className="text-gray-500 text-xs mb-1">{label}</p>
              <p className="text-white text-2xl font-bold">{isLoading || error ? '—' : value}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-4 text-gray-500" />
            <input
              aria-label="Buscar en Bodega 2"
              placeholder="Buscar lote o estilo de cerveza…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl pl-9 pr-3 py-3 text-white text-sm focus:border-amber-500 focus:outline-none"
            />
          </div>
          <select
            aria-label="Filtrar por estilo de cerveza"
            value={cerveza}
            onChange={e => setCerveza(e.target.value)}
            className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-3 py-3 text-white text-sm"
          >
            <option value="">Todos los estilos</option>
            {estilos.map(style => (
              <option key={style} value={style}>
                {style}
              </option>
            ))}
          </select>
          <select
            aria-label="Ordenar Bodega 2"
            value={sort}
            onChange={e => setSort(e.target.value as 'vencimiento' | 'lote' | 'cantidad')}
            className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-3 py-3 text-white text-sm"
          >
            <option value="vencimiento">Por vencimiento (FEFO)</option>
            <option value="lote">Por lote</option>
            <option value="cantidad">Por cantidad de cajas</option>
          </select>
        </div>
      </div>

      {error && (
        <p role="alert" className="p-5 text-red-400 text-sm">
          {error.message} Usa actualizar para reintentar.
        </p>
      )}

      {isLoading ? (
        <p className="p-8 flex justify-center gap-2 text-gray-400">
          <Loader2 className="animate-spin" />
          Cargando inventario de Bodega 2…
        </p>
      ) : (
        !error && (
          <div className="flex-1 overflow-auto">
            <table className="w-full min-w-[760px] text-sm text-center">
              <thead className="sticky top-0 bg-[#141414] border-b border-[#2a2a2a] z-10">
                <tr>
                  {headers.map(label => (
                    <th
                      key={label}
                      scope="col"
                      className="px-4 py-3 text-xs text-gray-500 font-medium uppercase tracking-wider whitespace-nowrap first:pl-8 last:pr-8 text-center"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e1e1e]">
                {filtered.map(row => {
                  const vencimiento = calcularVencimiento(row.fechaEnvasado, row.vencimiento);
                  return (
                    <tr key={row.idStock} className="hover:bg-[#1e1e1e] transition-colors text-gray-300">
                      <td className="px-4 py-3.5 pl-8 text-white font-semibold whitespace-nowrap">{row.lote}</td>
                      <td className="px-4 py-3.5">
                        <span
                          style={badge(row.cerveza)}
                          className="inline-block px-2.5 py-1 rounded-lg border text-xs font-medium"
                        >
                          {row.cerveza}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex justify-center items-center gap-1.5 whitespace-nowrap">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={envaseIcon(nombreEnvase)} alt="" className="w-5 h-5 object-contain" />
                          {nombreEnvase}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-white font-semibold whitespace-nowrap">
                        {row.cantidadCajas} {row.cantidadCajas === 1 ? 'caja' : 'cajas'}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">{fecha(row.fechaEnvasado)}</td>
                      <td className="px-4 py-3.5 pr-8 whitespace-nowrap">
                        {vencimiento ? (
                          <div className="inline-flex flex-col items-center gap-1">
                            <span className={`px-2 py-0.5 rounded border text-xs font-medium ${fifoColores[vencimiento.fifo]}`}>
                              {fifoLabel(vencimiento.fifo)} · {Math.max(0, vencimiento.diasRestantes)} días
                            </span>
                            <span className="text-xs text-gray-500">{fecha(row.vencimiento)}</span>
                          </div>
                        ) : (
                          fecha(row.vencimiento)
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {!filtered.length && (
              <div className="text-center py-16 text-gray-500 px-4">
                <Package size={36} className="mx-auto mb-3" />
                <p>
                  {!data?.configured
                    ? 'Bodega 2 todavía no está configurada en la base de datos.'
                    : rows.length
                      ? 'Sin resultados para estos filtros.'
                      : 'No hay cajas de latas disponibles en Bodega 2.'}
                </p>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}
