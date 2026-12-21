'use client';

import { useState } from 'react';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { envaseIcon } from '@/lib/envase-icon';
import type { EstadoSnapshot, PalletMotor } from '@/lib/organizacion-api';

const MAX_NIVELES: Record<string, number> = {
  A1: 1, A2: 1, A3: 1, B1: 1, B2: 1, B3: 1, C1: 1, C2: 1, C3: 1,
  D1: 0, D2: 1, D3: 2,
  A4: 4, B4: 3, C4: 2, D4: 2,
  A5: 4, A6: 4, B5: 4, B6: 4, C5: 4, C6: 4,
};

interface OrganizarCamaraMapProps {
  estado: EstadoSnapshot;
  origenDestacado?: string | null;
  destinoDestacado?: string | null;
  palletMovidoId?: number | null;
  capacidadTotal?: number;
  estadoBadge: { texto: string; tono: 'ok' | 'warn' | 'bad' };
}

function formatoFechaCorta(iso: string) {
  if (!iso || iso.length < 10) return iso;
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

export function OrganizarCamaraMap({
  estado,
  origenDestacado,
  destinoDestacado,
  palletMovidoId,
  capacidadTotal = 47,
  estadoBadge,
}: OrganizarCamaraMapProps) {
  const { rgb, estilos } = useColoresCerveza();
  const [detalle, setDetalle] = useState<{ pallet: PalletMotor; celda: string; nivel: number } | null>(null);

  const totalEnCamara = Object.values(estado.torres).reduce((acc, t) => acc + t.length, 0);
  const posicionesOcupadas = Object.values(estado.torres).filter(t => t.length > 0).length;

  const estilosPresentes = Array.from(
    new Set([
      ...estilos,
      ...Object.values(estado.torres).flat().map(p => p.estilo),
      ...estado.patio.map(p => p.estilo),
    ]),
  );

  const badgeClass =
    estadoBadge.tono === 'ok'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
      : estadoBadge.tono === 'warn'
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
        : 'bg-red-500/15 text-red-300 border-red-500/40';

  const renderCelda = (codigo: string, tipo: 'latas' | 'inferior' | 'central' | 'barriles') => {
    const max = MAX_NIVELES[codigo] ?? 1;
    if (codigo === 'D1') {
      return (
        <div
          key={codigo}
          className="rounded-lg bg-[#0a0a0a] border border-[#222222] flex flex-col items-center justify-center p-1.5 min-h-[84px] text-center select-none"
        >
          <span className="text-[10px] font-semibold text-gray-600">{codigo}</span>
          <span className="text-[10px] text-gray-500 leading-tight mt-0.5">Estante lúpulo</span>
        </div>
      );
    }

    const torre = estado.torres[codigo] ?? [];
    const esOrigen = origenDestacado === codigo;
    const esDestino = destinoDestacado === codigo;

    const ringClass = esDestino
      ? 'ring-2 ring-amber-400 border-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.28)]'
      : esOrigen
        ? 'ring-2 ring-red-400/90 border-red-400 border-dashed'
        : 'border-white/75';

    const minH = tipo === 'barriles' || tipo === 'central' ? 'min-h-[118px]' : 'min-h-[86px]';

    return (
      <div
        key={codigo}
        className={`relative rounded-lg border-2 ${ringClass} ${minH} p-1.5 flex flex-col justify-between transition-all bg-[#141414]`}
      >
        <div className="flex items-center justify-between gap-1 mb-1">
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/80 text-gray-300 leading-none">
            {codigo}{max > 1 ? ` · ${torre.length}/${max}` : ''}
          </span>
          {esDestino && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500 text-black uppercase tracking-wide animate-pulse">
              Aquí
            </span>
          )}
          {esOrigen && !esDestino && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-500/90 text-white uppercase tracking-wide">
              Sale
            </span>
          )}
        </div>

        {torre.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-1">
            {esDestino ? (
              <span className="text-xs font-bold text-amber-300">AQUÍ</span>
            ) : (
              <span className="text-[10px] text-gray-600">
                {codigo === 'D2' ? 'Especiales' : codigo === 'D3' ? 'Auxiliar' : 'Vacía'}
              </span>
            )}
          </div>
        ) : torre.length === 1 ? (
          (() => {
            const p = torre[0];
            const c = rgb(p.estilo);
            const movido = palletMovidoId === p.id;
            return (
              <button
                type="button"
                onClick={() => setDetalle({ pallet: p, celda: codigo, nivel: 1 })}
                style={{ backgroundColor: c.bg, borderColor: c.border }}
                className={`flex-1 w-full rounded-md border-2 p-1 flex flex-col items-center justify-center text-center transition-transform hover:scale-[1.02] ${movido ? 'ring-2 ring-white' : ''}`}
              >
                <img
                  src={envaseIcon(p.envaseNombre, 'svg')}
                  alt={p.envaseNombre}
                  className="w-7 h-7 object-contain opacity-95"
                />
                <span className="text-[10px] font-bold text-white leading-tight truncate max-w-full mt-0.5">
                  {p.lote}
                </span>
                <span className="text-[9px] text-gray-300 leading-tight truncate max-w-full">
                  {formatoFechaCorta(p.envasado)} · {p.envase === 'LATA' ? 'Lata' : p.envase === 'PETAINER' ? 'Pet.' : p.envase === 'SLIM' ? 'Slim' : 'Euro'}
                </span>
              </button>
            );
          })()
        ) : (
          <div className="flex-1 flex flex-col-reverse gap-1">
            {torre.map((p, idx) => {
              const c = rgb(p.estilo);
              const movido = palletMovidoId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setDetalle({ pallet: p, celda: codigo, nivel: idx + 1 })}
                  style={{ backgroundColor: c.bg, borderColor: c.border }}
                  className={`w-full rounded border px-1 py-0.5 flex items-center gap-1 text-left transition-transform hover:brightness-110 ${movido ? 'ring-1 ring-white' : ''}`}
                >
                  <span
                    style={{ backgroundColor: c.border }}
                    className="text-[9px] font-bold text-black px-1 rounded leading-tight flex-shrink-0"
                  >
                    N{idx + 1}
                  </span>
                  <img
                    src={envaseIcon(p.envaseNombre, 'svg')}
                    alt={p.envaseNombre}
                    className="w-3.5 h-3.5 object-contain flex-shrink-0"
                  />
                  <span className="text-[10px] font-semibold text-white truncate flex-1">{p.lote}</span>
                  <span className="text-[9px] text-gray-300 flex-shrink-0 hidden sm:inline">{formatoFechaCorta(p.envasado)}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 sm:p-5">
      {/* Cabecera del mapa */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-white font-semibold text-base">Distribución de Cámara de Frío</h3>
          <p className="text-gray-400 text-xs">
            {totalEnCamara}/{capacidadTotal} pallets · {posicionesOcupadas} posiciones ocupadas · N1 es el nivel inferior
          </p>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${badgeClass}`}>
          {estadoBadge.texto}
        </span>
      </div>

      {/* Grilla 3 : 1 : 2 fiel a CamaraGrid y camara_pygame.py */}
      <div className="overflow-x-auto pb-1">
        <div className="grid grid-cols-[minmax(250px,3fr)_minmax(96px,1fr)_minmax(190px,2fr)] gap-3 min-w-[590px]">
          {/* Columna izquierda: Zona Latas (A1-C3) + Zona Extra Inferior (D1-D3) */}
          <div className="flex flex-col gap-3">
            <div className="rounded-xl border-2 border-dashed border-white/30 bg-green-500/[0.03] p-2.5 flex-1 flex flex-col">
              <p className="text-emerald-400/80 text-[10px] font-semibold uppercase tracking-wider mb-2">
                Zona Latas (A1–C3)
              </p>
              <div className="grid grid-cols-3 gap-2 flex-1">
                {(['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2', 'C3'] as const).map(c => renderCelda(c, 'latas'))}
              </div>
            </div>

            <div className="rounded-xl border-2 border-dashed border-white/30 bg-amber-500/[0.03] p-2.5">
              <p className="text-amber-400/80 text-[10px] font-semibold uppercase tracking-wider mb-2">
                Zona Extra Inferior (D1–D3)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(['D1', 'D2', 'D3'] as const).map(c => renderCelda(c, 'inferior'))}
              </div>
            </div>
          </div>

          {/* Columna central: Zona Extra Central (A4-D4) */}
          <div className="rounded-xl border-2 border-dashed border-white/30 bg-amber-500/[0.03] p-2.5 flex flex-col">
            <p className="text-amber-400/80 text-[10px] font-semibold uppercase tracking-wider mb-2">
              Centro (Col. 4)
            </p>
            <div className="grid grid-rows-4 gap-2 flex-1">
              {(['A4', 'B4', 'C4', 'D4'] as const).map(c => renderCelda(c, 'central'))}
            </div>
          </div>

          {/* Columna derecha: Zona Barriles (A5-C6) */}
          <div className="rounded-xl border-2 border-dashed border-white/30 bg-blue-500/[0.03] p-2.5 flex flex-col">
            <p className="text-blue-400/80 text-[10px] font-semibold uppercase tracking-wider mb-2">
              Zona Barriles (A5–C6)
            </p>
            <div className="grid grid-cols-2 grid-rows-3 gap-2 flex-1">
              {(['A5', 'A6', 'B5', 'B6', 'C5', 'C6'] as const).map(c => renderCelda(c, 'barriles'))}
            </div>
          </div>
        </div>
      </div>

      {/* Puerta */}
      <div className="flex justify-center mt-2" role="img" aria-label="Puerta de la cámara de frío">
        <div className="flex flex-col items-center">
          <svg viewBox="0 0 240 36" className="w-44 h-auto text-gray-400" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 2h16v30h100M236 2h-16v30H120" />
            <path d="M20 32V4M220 32V4" strokeWidth="2.5" />
            <path d="M20 4Q120 4 120 32M220 4Q120 4 120 32" strokeDasharray="4 4" opacity="0.6" />
          </svg>
          <span className="text-[10px] uppercase tracking-widest text-gray-500 -mt-1">Puerta (bajo col. 3 y 4)</span>
        </div>
      </div>

      {/* Detalle rápido al tocar un pallet */}
      {detalle && (
        <div className="mt-3 p-3 rounded-lg bg-[#111111] border border-[#2f2f2f] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5">
            <img src={envaseIcon(detalle.pallet.envaseNombre, 'svg')} alt={detalle.pallet.envaseNombre} className="w-6 h-6 object-contain" />
            <div>
              <p className="text-white font-semibold">
                {detalle.pallet.estilo} · {detalle.pallet.envaseNombre} · Lote {detalle.pallet.lote}
              </p>
              <p className="text-gray-400">
                Posición {detalle.celda} · Nivel {detalle.nivel} · Envasado {detalle.pallet.envasado.split('-').reverse().join('/')} · {detalle.pallet.cantidad} u. · Pallet #{detalle.pallet.id}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDetalle(null)}
            className="px-2.5 py-1 rounded bg-[#262626] hover:bg-[#333] text-gray-300"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Leyenda */}
      <div className="mt-4 pt-3 border-t border-[#2a2a2a] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-400">
        {estilosPresentes.map(estilo => {
          const c = rgb(estilo);
          return (
            <span key={estilo} className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm border-2" style={{ backgroundColor: c.bg, borderColor: c.border }} />
              {estilo}
            </span>
          );
        })}
        <span className="inline-flex items-center gap-1.5 ml-auto">
          <span className="w-3 h-3 rounded-sm border-2 border-dashed border-red-400" />
          Origen
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm border-2 border-amber-400" />
          Destino
        </span>
      </div>
    </div>
  );
}
