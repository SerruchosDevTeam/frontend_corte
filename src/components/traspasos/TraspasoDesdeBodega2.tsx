'use client';

import { useMemo, useState } from 'react';
import { AlertCircle, Boxes, Loader2, Minus, Plus, Search } from 'lucide-react';
import type { Bodega2StockRow } from '@/lib/account-inventory-api';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { envaseIcon } from '@/lib/envase-icon';
import { planificarArmadoCajas, type PalletArmadoPreview } from '@/lib/traspasos-api';

interface TraspasoDesdeBodega2Props {
  rows: Bodega2StockRow[];
  maxCajasPorPallet: number;
  loading: boolean;
  cantidades: Record<number, string>;
  onChangeCantidad: (idLote: number, raw: string) => void;
}

export function validarCantidadesBodega2(
  rows: Bodega2StockRow[],
  cantidades: Record<number, string>,
) {
  const errores: Record<number, string> = {};
  const validos: { idLote: number; lote: string; cerveza: string; cantidadCajas: number }[] = [];

  for (const row of rows) {
    const raw = (cantidades[row.idLote] ?? '').trim();
    if (!raw || raw === '0') continue;
    if (!/^\d+$/.test(raw)) {
      errores[row.idLote] = 'Ingresa un número entero positivo de cajas.';
      continue;
    }
    const n = Number(raw);
    if (n <= 0) continue;
    if (n > row.cantidadCajas) {
      errores[row.idLote] = `Supera el stock disponible: pediste ${n} cajas y hay ${row.cantidadCajas} disponibles para el lote ${row.lote}.`;
      continue;
    }
    validos.push({
      idLote: row.idLote,
      lote: row.lote,
      cerveza: row.cerveza,
      cantidadCajas: n,
    });
  }

  return { errores, validos, hayErrores: Object.keys(errores).length > 0 };
}

// HU-18 CA-07 a CA-10: formulario por lote y cantidad con armado automático (máx. 72/pallet),
// sin mezclar lotes, vista previa antes de confirmar y bloqueo ante stock insuficiente.
export function TraspasoDesdeBodega2({
  rows,
  maxCajasPorPallet,
  loading,
  cantidades,
  onChangeCantidad,
}: TraspasoDesdeBodega2Props) {
  const { badge } = useColoresCerveza();
  const [search, setSearch] = useState('');

  const filtrados = rows.filter(row =>
    [row.lote, row.cerveza].some(t => t.toLowerCase().includes(search.trim().toLowerCase())),
  );

  const { errores, validos, hayErrores } = useMemo(
    () => validarCantidadesBodega2(rows, cantidades),
    [rows, cantidades],
  );

  const plan: PalletArmadoPreview[] = useMemo(
    () => planificarArmadoCajas(validos, maxCajasPorPallet),
    [validos, maxCajasPorPallet],
  );

  // Agrupar el plan por lote para la tarjeta de vista previa (CA-08 y CA-09)
  const previewPorLote = useMemo(() => {
    const grupos = new Map<number, { lote: string; cerveza: string; totalCajas: number; pallets: number[] }>();
    for (const p of plan) {
      const prev = grupos.get(p.idLote);
      if (prev) {
        prev.totalCajas += p.cantidadCajas;
        prev.pallets.push(p.cantidadCajas);
      } else {
        grupos.set(p.idLote, {
          lote: p.lote,
          cerveza: p.cerveza,
          totalCajas: p.cantidadCajas,
          pallets: [p.cantidadCajas],
        });
      }
    }
    return Array.from(grupos.values());
  }, [plan]);

  const totalCajas = validos.reduce((acc, v) => acc + v.cantidadCajas, 0);

  const ajustar = (idLote: number, delta: number, maxDisponible: number) => {
    const actual = Number.parseInt(cantidades[idLote] || '0', 10);
    const base = Number.isFinite(actual) && actual >= 0 ? actual : 0;
    const siguiente = Math.max(0, Math.min(maxDisponible, base + delta));
    onChangeCantidad(idLote, siguiente === 0 ? '' : String(siguiente));
  };

  const formatearDesglose = (pallets: number[]) => {
    const completos = pallets.filter(c => c === maxCajasPorPallet).length;
    const sobrante = pallets.find(c => c < maxCajasPorPallet);
    const partes: string[] = [];
    if (completos > 0) {
      partes.push(`${completos} pallet${completos === 1 ? '' : 's'} de ${maxCajasPorPallet} cajas`);
    }
    if (sobrante !== undefined) {
      partes.push(`1 pallet de ${sobrante} ${sobrante === 1 ? 'caja' : 'cajas'}`);
    }
    return partes.join(' + ');
  };

  return (
    <div className="space-y-4">
      {/* Vista previa obligatoria siempre visible arriba (CA-07, CA-08, CA-09) */}
      {previewPorLote.length > 0 && !hayErrores && (
        <div className="rounded-xl bg-[#0f0f0f] border border-emerald-500/45 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <Boxes size={16} /> Vista previa de pallets a generar
            </span>
            <span className="text-xs font-bold text-white">
              {plan.length} pallet{plan.length === 1 ? '' : 's'} · {totalCajas} cajas (máx. {maxCajasPorPallet}/pallet)
            </span>
          </div>
          <div className="space-y-1.5">
            {previewPorLote.map(grupo => (
              <div
                key={grupo.lote}
                className="flex flex-wrap items-center justify-between gap-2 bg-[#161616] border border-[#262626] rounded-lg px-3 py-2 text-xs"
              >
                <span className="text-gray-200">
                  Lote <strong className="text-white">{grupo.lote}</strong> ({grupo.cerveza}) · {grupo.totalCajas} cajas
                </span>
                <span className="text-emerald-300 font-semibold">
                  {grupo.pallets.length} pallet{grupo.pallets.length === 1 ? '' : 's'}: {formatearDesglose(grupo.pallets)}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-gray-400">
            Cada lote genera sus propios pallets (nunca se mezclan lotes en un mismo pallet).
          </p>
        </div>
      )}

      <div className="relative">
        <Search size={15} className="absolute left-3.5 top-3.5 text-gray-500" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Buscar lote o estilo en Bodega 2…"
          className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl pl-10 pr-3 py-3 text-sm text-white focus:border-amber-500 focus:outline-none"
        />
      </div>

      {loading ? (
        <p className="py-10 flex justify-center gap-2 text-gray-400 text-sm">
          <Loader2 className="animate-spin" size={18} /> Cargando cajas disponibles en Bodega 2…
        </p>
      ) : filtrados.length === 0 ? (
        <p className="py-12 text-center text-gray-500 text-sm">
          No hay cajas de latas disponibles en Bodega 2 para traspasar.
        </p>
      ) : (
        <div className="space-y-3">
          {filtrados.map(row => {
            const raw = cantidades[row.idLote] ?? '';
            const error = errores[row.idLote];
            const num = /^\d+$/.test(raw.trim()) ? Number(raw.trim()) : 0;
            const activo = num > 0 && !error;
            const palletsFila = activo
              ? planificarArmadoCajas(
                  [{ idLote: row.idLote, lote: row.lote, cerveza: row.cerveza, cantidadCajas: num }],
                  maxCajasPorPallet,
                ).map(p => p.cantidadCajas)
              : [];
            return (
              <div
                key={row.idLote}
                className={`rounded-xl border p-4 transition-colors space-y-3 ${
                  error
                    ? 'bg-red-500/10 border-red-500/60'
                    : activo
                      ? 'bg-amber-500/10 border-amber-500/50'
                      : 'bg-[#0f0f0f] border-[#2a2a2a]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={envaseIcon('Caja Latas')} alt="" className="w-6 h-6 object-contain flex-shrink-0" />
                    <span className="text-white font-semibold text-sm">Lote {row.lote}</span>
                    <span style={badge(row.cerveza)} className="px-2 py-0.5 rounded border text-xs font-medium">
                      {row.cerveza}
                    </span>
                    {palletsFila.length > 0 && (
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-semibold">
                        → {palletsFila.length} pallet{palletsFila.length === 1 ? '' : 's'} ({palletsFila.join(' + ')})
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-gray-300 bg-[#1a1a1a] border border-[#2f2f2f] px-2.5 py-1 rounded-lg">
                    Disponibles: <strong className="text-white">{row.cantidadCajas} cajas</strong>
                  </span>
                </div>

                {/* Controles táctiles grandes para elegir cantidad de cajas */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => ajustar(row.idLote, -10, row.cantidadCajas)}
                      aria-label={`Restar 10 cajas al lote ${row.lote}`}
                      className="min-w-11 min-h-11 px-2.5 rounded-xl bg-[#1a1a1a] border border-[#333] text-gray-200 hover:bg-[#252525] text-xs font-semibold"
                    >
                      −10
                    </button>
                    <button
                      type="button"
                      onClick={() => ajustar(row.idLote, -1, row.cantidadCajas)}
                      aria-label={`Restar 1 caja al lote ${row.lote}`}
                      className="w-11 h-11 rounded-xl bg-[#1a1a1a] border border-[#333] text-gray-200 hover:bg-[#252525] flex items-center justify-center"
                    >
                      <Minus size={16} />
                    </button>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={row.cantidadCajas}
                      value={raw}
                      onChange={e => onChangeCantidad(row.idLote, e.target.value)}
                      placeholder="0"
                      aria-label={`Cajas a sacar del lote ${row.lote}`}
                      className={`w-24 min-h-11 text-center rounded-xl bg-[#141414] border text-white font-bold text-base focus:outline-none ${
                        error ? 'border-red-500' : 'border-[#3a3a3a] focus:border-amber-500'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => ajustar(row.idLote, 1, row.cantidadCajas)}
                      aria-label={`Sumar 1 caja al lote ${row.lote}`}
                      className="w-11 h-11 rounded-xl bg-[#1a1a1a] border border-[#333] text-gray-200 hover:bg-[#252525] flex items-center justify-center"
                    >
                      <Plus size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => ajustar(row.idLote, 10, row.cantidadCajas)}
                      aria-label={`Sumar 10 cajas al lote ${row.lote}`}
                      className="min-w-11 min-h-11 px-2.5 rounded-xl bg-[#1a1a1a] border border-[#333] text-gray-200 hover:bg-[#252525] text-xs font-semibold"
                    >
                      +10
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 ml-auto flex-wrap">
                    {row.cantidadCajas >= maxCajasPorPallet && (
                      <button
                        type="button"
                        disabled={num >= row.cantidadCajas}
                        onClick={() => ajustar(row.idLote, maxCajasPorPallet, row.cantidadCajas)}
                        className="px-3 py-2 min-h-10 rounded-xl bg-[#1a1a1a] border border-[#333] text-xs text-gray-200 hover:border-amber-500 disabled:opacity-40"
                      >
                        +1 pallet (+{maxCajasPorPallet})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onChangeCantidad(row.idLote, String(row.cantidadCajas))}
                      className="px-3 py-2 min-h-10 rounded-xl bg-[#1a1a1a] border border-[#333] text-xs text-amber-300 hover:border-amber-500 font-semibold"
                    >
                      Todo ({row.cantidadCajas})
                    </button>
                    {raw && (
                      <button
                        type="button"
                        onClick={() => onChangeCantidad(row.idLote, '')}
                        className="px-2.5 py-2 min-h-10 rounded-xl text-xs text-gray-400 hover:text-white"
                      >
                        0
                      </button>
                    )}
                  </div>
                </div>

                {error && (
                  <p role="alert" className="flex items-center gap-2 text-red-400 text-xs font-medium">
                    <AlertCircle size={15} className="flex-shrink-0" />
                    {error}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
