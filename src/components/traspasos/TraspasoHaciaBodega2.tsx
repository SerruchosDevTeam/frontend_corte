'use client';

import { useMemo, useState } from 'react';
import { Check, Info, LayoutGrid, List, Loader2, PackageOpen, Search, X } from 'lucide-react';
import type { InventoryRow } from '@/lib/account-inventory-api';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { envaseIcon } from '@/lib/envase-icon';
import { describirPosicionCamara } from '@/lib/posiciones-camara';
import { normalizarEnvasePallet } from '@/lib/traspasos-api';
import type { Pallet } from '@/lib/types';
import { CamaraGrid } from '@/components/camara/CamaraGrid';

interface TraspasoHaciaBodega2Props {
  origen: 'PATIO' | 'CAMARA_FRIO_1';
  patioRows: InventoryRow[];
  camaraPallets: Pallet[];
  loading: boolean;
  selectedIds: number[];
  onToggleId: (id: number) => void;
  onSetSelectedIds: (ids: number[]) => void;
  onAviso: (msg: string) => void;
}

// HU-18 CA-01 y CA-06: desarmar pallets de cajas de latas desde Patio o Cámara hacia Bodega 2.
export function TraspasoHaciaBodega2({
  origen,
  patioRows,
  camaraPallets,
  loading,
  selectedIds,
  onToggleId,
  onSetSelectedIds,
  onAviso,
}: TraspasoHaciaBodega2Props) {
  const { badge } = useColoresCerveza();
  const [search, setSearch] = useState('');
  const [vistaCamara, setVistaCamara] = useState<'mapa' | 'lista'>('mapa');

  const patioLatas = useMemo(
    () => patioRows.filter(row => normalizarEnvasePallet(row.envase) === 'Lata'),
    [patioRows],
  );
  const patioOmitidos = patioRows.length - patioLatas.length;

  const camaraLatas = useMemo(
    () => camaraPallets.filter(p => p.envase === 'Lata'),
    [camaraPallets],
  );
  const camaraOmitidos = camaraPallets.length - camaraLatas.length;

  const patioFiltrado = patioLatas.filter(row =>
    [row.lote, row.cerveza, row.envase, String(row.id)].some(t =>
      t.toLowerCase().includes(search.trim().toLowerCase()),
    ),
  );

  const camaraListaFiltrada = camaraLatas.filter(p =>
    [p.lote, p.estilo, p.envaseNombre ?? p.envase, p.id, describirPosicionCamara(p.posicion)].some(t =>
      t.toLowerCase().includes(search.trim().toLowerCase()),
    ),
  );

  // Resumen agrupado por lote de cajas que se sumarán a Bodega 2
  const resumenPorLote = useMemo(() => {
    const mapa = new Map<string, { lote: string; cerveza: string; pallets: number; cajas: number }>();
    for (const id of selectedIds) {
      if (origen === 'PATIO') {
        const row = patioLatas.find(r => r.id === id);
        if (!row) continue;
        const prev = mapa.get(row.lote);
        mapa.set(row.lote, {
          lote: row.lote,
          cerveza: row.cerveza,
          pallets: (prev?.pallets ?? 0) + 1,
          cajas: (prev?.cajas ?? 0) + row.cantidad,
        });
      } else {
        const p = camaraLatas.find(item => Number(item.id) === id);
        if (!p) continue;
        const prev = mapa.get(p.lote);
        mapa.set(p.lote, {
          lote: p.lote,
          cerveza: p.estilo,
          pallets: (prev?.pallets ?? 0) + 1,
          cajas: (prev?.cajas ?? 0) + p.cantidad,
        });
      }
    }
    return Array.from(mapa.values());
  }, [selectedIds, origen, patioLatas, camaraLatas]);

  const totalCajas = resumenPorLote.reduce((acc, r) => acc + r.cajas, 0);

  const handleMapaClick = (pallet: Pallet) => {
    if (pallet.envase !== 'Lata') {
      onAviso(`Bodega 2 almacena solo cajas de latas. El pallet #${pallet.id} es de ${pallet.envaseNombre ?? pallet.envase}.`);
      return;
    }
    onAviso('');
    onToggleId(Number(pallet.id));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
        <Info size={16} className="text-amber-400 flex-shrink-0 mt-0.5" />
        <p>
          <strong>Desarmado hacia Bodega 2:</strong> Bodega 2 almacena solo <strong>cajas de latas</strong>. Al confirmar, cada pallet seleccionado dejará de existir como pallet y sus cajas se sumarán a su lote en Bodega 2.
          {origen === 'PATIO' && patioOmitidos > 0 && ` (${patioOmitidos} pallet${patioOmitidos === 1 ? '' : 's'} de barriles/Petainer omitidos).`}
          {origen === 'CAMARA_FRIO_1' && camaraOmitidos > 0 && ` Solo los pallets de latas son seleccionables.`}
        </p>
      </div>

      {/* Buscador y controles */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-3.5 text-gray-500" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={
              origen === 'CAMARA_FRIO_1' && vistaCamara === 'mapa'
                ? 'Resaltar lote de latas en el mapa…'
                : 'Buscar lote, estilo o #pallet de latas…'
            }
            className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl pl-10 pr-3 py-3 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
        </div>

        {origen === 'PATIO' && patioFiltrado.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const ids = patioFiltrado.map(r => r.id);
              const yaTodos = ids.every(id => selectedIds.includes(id));
              onSetSelectedIds(
                yaTodos
                  ? selectedIds.filter(id => !ids.includes(id))
                  : Array.from(new Set([...selectedIds, ...ids])),
              );
            }}
            className="px-4 py-2.5 min-h-11 rounded-xl text-xs font-semibold border border-[#363636] text-amber-300 hover:bg-amber-500/10"
          >
            {patioFiltrado.every(r => selectedIds.includes(r.id)) ? 'Quitar visibles' : 'Elegir todos'}
          </button>
        )}

        {origen === 'CAMARA_FRIO_1' && (
          <div className="flex bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-1 gap-1 self-start">
            <button
              type="button"
              onClick={() => setVistaCamara('mapa')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                vistaCamara === 'mapa' ? 'bg-amber-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <LayoutGrid size={14} /> Mapa 2D
            </button>
            <button
              type="button"
              onClick={() => setVistaCamara('lista')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                vistaCamara === 'lista' ? 'bg-amber-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <List size={14} /> Lista ({camaraLatas.length})
            </button>
          </div>
        )}
      </div>

      {/* Chips de seleccionados cuando viene de Cámara */}
      {origen === 'CAMARA_FRIO_1' && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3.5 py-2.5">
          <span className="text-xs font-semibold text-amber-300">
            Seleccionados ({selectedIds.length}):
          </span>
          {selectedIds.map(id => {
            const p = camaraLatas.find(item => Number(item.id) === id);
            if (!p) return null;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onToggleId(id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1a1a1a] border border-amber-500/40 text-xs text-white hover:bg-red-500/20"
              >
                #{p.id} · {p.lote} ({p.cantidad} cajas)
                <X size={12} className="text-gray-400" />
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onSetSelectedIds([])}
            className="ml-auto text-xs text-gray-400 hover:text-white underline"
          >
            Limpiar
          </button>
        </div>
      )}

      {/* Contenido de selección */}
      {loading ? (
        <p className="py-10 flex justify-center gap-2 text-gray-400 text-sm">
          <Loader2 className="animate-spin" size={18} /> Cargando pallets de latas disponibles…
        </p>
      ) : origen === 'PATIO' ? (
        patioFiltrado.length === 0 ? (
          <p className="py-12 text-center text-gray-500 text-sm">
            No hay pallets de cajas de latas disponibles en Patio.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {patioFiltrado.map(row => {
              const selected = selectedIds.includes(row.id);
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => onToggleId(row.id)}
                  className={`flex items-center gap-3 p-4 rounded-xl border text-left transition-all min-h-[76px] ${
                    selected
                      ? 'bg-amber-500/15 border-amber-500 shadow-[0_0_0_1px_rgba(245,158,11,0.4)]'
                      : 'bg-[#0f0f0f] border-[#2a2a2a] hover:border-[#444]'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center flex-shrink-0 ${
                      selected ? 'bg-amber-600 border-amber-500 text-white' : 'border-[#444] bg-[#1a1a1a]'
                    }`}
                  >
                    {selected && <Check size={14} />}
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={envaseIcon(row.envase)} alt="" className="w-7 h-7 object-contain flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-white font-semibold text-sm">#{row.id} · {row.lote}</span>
                      <span style={badge(row.cerveza)} className="px-2 py-0.5 rounded border text-[11px] font-medium">
                        {row.cerveza}
                      </span>
                    </div>
                    <p className="text-gray-400 text-xs mt-1">
                      {row.envase} · <strong className="text-gray-200">{row.cantidad} cajas</strong>
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )
      ) : vistaCamara === 'mapa' ? (
        camaraLatas.length === 0 ? (
          <p className="py-12 text-center text-gray-500 text-sm">
            No hay pallets de cajas de latas en la Cámara de frío.
          </p>
        ) : (
          <CamaraGrid
            pallets={camaraPallets}
            selectedPalletIds={selectedIds.map(String)}
            loteResaltado={search}
            onPalletClick={handleMapaClick}
            showLabels
            showZoneNames
            compacto
          />
        )
      ) : camaraListaFiltrada.length === 0 ? (
        <p className="py-12 text-center text-gray-500 text-sm">
          No hay pallets de cajas de latas en Cámara que coincidan con la búsqueda.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {camaraListaFiltrada.map(p => {
            const idNum = Number(p.id);
            const selected = selectedIds.includes(idNum);
            const envaseLabel = p.envaseNombre ?? p.envase;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onToggleId(idNum)}
                className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border text-left min-h-[72px] ${
                  selected
                    ? 'bg-amber-500/15 border-amber-500'
                    : 'bg-[#0f0f0f] border-[#2a2a2a] hover:border-[#444]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center flex-shrink-0 ${
                      selected ? 'bg-amber-600 border-amber-500 text-white' : 'border-[#444] bg-[#1a1a1a]'
                    }`}
                  >
                    {selected && <Check size={14} />}
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={envaseIcon(envaseLabel)} alt="" className="w-6 h-6 object-contain flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-white font-semibold text-sm truncate">#{p.id} · {p.lote}</p>
                    <p className="text-gray-400 text-xs truncate">
                      {p.estilo} · <strong className="text-gray-200">{p.cantidad} cajas</strong>
                    </p>
                  </div>
                </div>
                <span className="px-2 py-1 rounded bg-[#1a1a1a] border border-[#2f2f2f] text-xs font-mono text-gray-300 whitespace-nowrap">
                  {describirPosicionCamara(p.posicion)}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Resumen previo al desarmado */}
      {resumenPorLote.length > 0 && (
        <div className="rounded-xl bg-[#0f0f0f] border border-emerald-500/35 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <PackageOpen size={15} /> Resumen de desarmado a Bodega 2
            </span>
            <span className="text-xs font-bold text-white">
              {selectedIds.length} pallet{selectedIds.length === 1 ? '' : 's'} → +{totalCajas} cajas
            </span>
          </div>
          <div className="space-y-1.5">
            {resumenPorLote.map(item => (
              <div key={item.lote} className="flex items-center justify-between text-xs text-gray-300">
                <span>
                  Lote <strong className="text-white">{item.lote}</strong> ({item.cerveza}) · {item.pallets} pallet{item.pallets === 1 ? '' : 's'}
                </span>
                <span className="text-emerald-300 font-semibold">+{item.cajas} cajas</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
