'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, OctagonAlert, X } from 'lucide-react';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { envaseIcon } from '@/lib/envase-icon';
import type { EstadoSnapshot, PalletMotor } from '@/lib/organizacion-api';

const MAX_NIVELES: Record<string, number> = {
  A1: 1, A2: 1, A3: 1, B1: 1, B2: 1, B3: 1, C1: 1, C2: 1, C3: 1,
  D1: 0, D2: 1, D3: 2,
  A4: 4, B4: 3, C4: 2, D4: 2,
  A5: 4, A6: 4, B5: 4, B6: 4, C5: 4, C6: 4,
};

export interface EstadoBadgeInfo {
  texto: string;
  tono: 'ok' | 'warn' | 'bad';
}

interface OrganizarCamaraMapProps {
  estado: EstadoSnapshot;
  origenDestacado?: string | null;
  destinoDestacado?: string | null;
  nivelDestinoDestacado?: number | null;
  palletMovidoId?: number | null;
  capacidadTotal?: number;
  estadoBadge: EstadoBadgeInfo;
}

function formatoFechaCorta(iso: string) {
  if (!iso || iso.length < 10) return iso;
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

function formatoFechaCompleta(iso: string) {
  if (!iso || iso.length < 10) return iso;
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
}

export function OrganizarCamaraMap({
  estado,
  origenDestacado,
  destinoDestacado,
  nivelDestinoDestacado,
  palletMovidoId,
  capacidadTotal = 47,
  estadoBadge,
}: OrganizarCamaraMapProps) {
  const { rgb, estilos } = useColoresCerveza();
  // H8 (Minimalismo): metadata extendida vive en el panel de detalle al tocar un pallet, no saturando la celda.
  const [detalle, setDetalle] = useState<{ pallet: PalletMotor; celda: string; nivel: number } | null>(null);

  // H3 (Control): Esc cierra el panel de detalle rápido.
  useEffect(() => {
    if (!detalle) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDetalle(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detalle]);

  const totalEnCamara = Object.values(estado.torres).reduce((acc, t) => acc + t.length, 0);
  const posicionesOcupadas = Object.values(estado.torres).filter(t => t.length > 0).length;

  const estilosPresentes = Array.from(
    new Set([
      ...estilos,
      ...Object.values(estado.torres).flat().map(p => p.estilo),
      ...estado.patio.map(p => p.estilo),
    ]),
  );

  // H1 (Visibilidad): estado desacoplado del color con texto en MAYÚSCULAS + ícono distintivo + alto contraste.
  const badgeConfig =
    estadoBadge.tono === 'ok'
      ? {
          cls: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/60',
          Icon: CheckCircle2,
        }
      : estadoBadge.tono === 'warn'
        ? {
            cls: 'bg-amber-500/15 text-amber-200 border-amber-400/60',
            Icon: Clock,
          }
        : {
            cls: 'bg-red-500/15 text-red-200 border-red-400/60',
            Icon: OctagonAlert,
          };
  const BadgeIcon = badgeConfig.Icon;

  const renderCelda = (codigo: string, tipo: 'latas' | 'inferior' | 'central' | 'barriles') => {
    const max = MAX_NIVELES[codigo] ?? 1;
    if (codigo === 'D1') {
      return (
        <div
          key={codigo}
          aria-label="Posición D1 bloqueada: Estante de lúpulo"
          className="rounded-lg bg-[#0a0a0a] border border-[#262626] flex flex-col items-center justify-center p-2 min-h-[84px] text-center select-none"
        >
          <span className="text-[11px] font-bold text-gray-500">{codigo}</span>
          <span className="text-[11px] text-gray-500 leading-tight mt-0.5">Estante lúpulo</span>
        </div>
      );
    }

    const torre = estado.torres[codigo] ?? [];
    const esOrigen = origenDestacado === codigo;
    const esDestino = destinoDestacado === codigo;

    const ringClass = esDestino
      ? 'ring-2 ring-amber-400 border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.3)] bg-amber-500/[0.06]'
      : esOrigen
        ? 'ring-2 ring-red-400 border-red-400 border-dashed bg-red-500/[0.06]'
        : 'border-white/65 bg-[#141414]';

    const minH = tipo === 'barriles' || tipo === 'central' ? 'min-h-[120px]' : 'min-h-[88px]';

    return (
      <div
        key={codigo}
        aria-label={`Posición ${codigo}, ${torre.length} de ${max} niveles${esOrigen ? ', origen del paso' : ''}${esDestino ? ', destino del paso' : ''}`}
        className={`relative rounded-lg border-2 ${ringClass} ${minH} p-1.5 flex flex-col justify-between transition-all`}
      >
        {/* Cabecera mínima de celda (H4 coordenadas oficiales A1-D6 + H1 estado origen/destino) */}
        <div className="flex items-center justify-between gap-1 mb-1">
          <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-black/85 text-gray-200 leading-none">
            {codigo}{max > 1 ? ` · ${torre.length}/${max}` : ''}
          </span>
          {esDestino && (
            <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-400 text-black uppercase tracking-wide">
              {nivelDestinoDestacado ? `AQUÍ N${nivelDestinoDestacado}` : 'AQUÍ'}
            </span>
          )}
          {esOrigen && !esDestino && (
            <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-red-500 text-white uppercase tracking-wide">
              SALE
            </span>
          )}
        </div>

        {/* Contenido limpio de celda (H8: solo color + ícono + lote para legibilidad a 2 °C) */}
        {torre.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-1">
            {esDestino ? (
              <span className="text-xs font-extrabold text-amber-300 tracking-wide">
                {nivelDestinoDestacado ? `COLOCAR N${nivelDestinoDestacado}` : 'COLOCAR AQUÍ'}
              </span>
            ) : (
              <span className="text-[11px] text-gray-500">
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
                className={`flex-1 w-full rounded-md border-2 p-1.5 flex flex-col items-center justify-center text-center transition-transform hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 ${movido ? 'ring-2 ring-white' : ''}`}
              >
                <img
                  src={envaseIcon(p.envaseNombre, 'svg')}
                  alt={p.envaseNombre}
                  className="w-7 h-7 object-contain opacity-95"
                />
                <span className="text-[11px] font-bold text-white leading-tight truncate max-w-full mt-0.5">
                  {p.lote}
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
                  className={`w-full min-h-[24px] rounded border px-1.5 py-0.5 flex items-center gap-1.5 text-left transition-transform hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 ${movido ? 'ring-2 ring-white' : ''}`}
                >
                  <span
                    style={{ backgroundColor: c.border }}
                    className="text-[10px] font-extrabold text-black px-1 rounded leading-tight flex-shrink-0"
                  >
                    N{idx + 1}
                  </span>
                  <img
                    src={envaseIcon(p.envaseNombre, 'svg')}
                    alt={p.envaseNombre}
                    className="w-3.5 h-3.5 object-contain flex-shrink-0"
                  />
                  <span className="text-[11px] font-bold text-white truncate flex-1">{p.lote}</span>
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
      {/* Cabecera del mapa: H1 estado ≥16px/bold desacoplado del color */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-white font-semibold text-base">Mapa de Cámara de Frío</h3>
          <p className="text-gray-300 text-xs sm:text-sm mt-0.5">
            <strong className="text-white">{totalEnCamara}/{capacidadTotal}</strong> lugares ocupados · {posicionesOcupadas} posiciones · Toca un pallet para ver su detalle
          </p>
        </div>
        <span
          role="status"
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold uppercase tracking-wide border ${badgeConfig.cls}`}
        >
          <BadgeIcon size={16} aria-hidden="true" />
          {estadoBadge.texto}
        </span>
      </div>

      {/* Referencia espacial mundo real (H2: Fondo arriba, Puerta abajo) */}
      <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-gray-400 mb-2 px-1">
        <span>▲ Fila A · Fondo de la cámara</span>
        <span>N1 = nivel inferior (piso)</span>
      </div>

      {/* Grilla 3 : 1 : 2 fiel a CamaraGrid y a la cámara física */}
      <div className="overflow-x-auto pb-1">
        <div className="grid grid-cols-[minmax(250px,3fr)_minmax(100px,1fr)_minmax(190px,2fr)] gap-3 min-w-[600px]">
          {/* Izquierda: Zona Latas (A1-C3) + Extra Inferior (D1-D3) */}
          <div className="flex flex-col gap-3">
            <div className="rounded-xl border-2 border-dashed border-white/30 bg-green-500/[0.03] p-2.5 flex-1 flex flex-col">
              <p className="text-emerald-300/90 text-[11px] font-bold uppercase tracking-wider mb-2">
                Zona Latas · A1–C3 (Nivel 1)
              </p>
              <div className="grid grid-cols-3 gap-2 flex-1">
                {(['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2', 'C3'] as const).map(c => renderCelda(c, 'latas'))}
              </div>
            </div>

            <div className="rounded-xl border-2 border-dashed border-white/30 bg-amber-500/[0.03] p-2.5">
              <p className="text-amber-300/90 text-[11px] font-bold uppercase tracking-wider mb-2">
                Zona Extra Inferior · D1–D3
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(['D1', 'D2', 'D3'] as const).map(c => renderCelda(c, 'inferior'))}
              </div>
            </div>
          </div>

          {/* Centro: Pasillo Central Col. 4 (A4-D4) */}
          <div className="rounded-xl border-2 border-dashed border-white/30 bg-amber-500/[0.03] p-2.5 flex flex-col">
            <p className="text-amber-300/90 text-[11px] font-bold uppercase tracking-wider mb-2">
              Pasillo Col. 4
            </p>
            <div className="grid grid-rows-4 gap-2 flex-1">
              {(['A4', 'B4', 'C4', 'D4'] as const).map(c => renderCelda(c, 'central'))}
            </div>
          </div>

          {/* Derecha: Zona Barriles (A5-C6) */}
          <div className="rounded-xl border-2 border-dashed border-white/30 bg-blue-500/[0.03] p-2.5 flex flex-col">
            <p className="text-blue-300/90 text-[11px] font-bold uppercase tracking-wider mb-2">
              Zona Barriles · A5–C6 (Hasta N4)
            </p>
            <div className="grid grid-cols-2 grid-rows-3 gap-2 flex-1">
              {(['A5', 'A6', 'B5', 'B6', 'C5', 'C6'] as const).map(c => renderCelda(c, 'barriles'))}
            </div>
          </div>
        </div>
      </div>

      {/* Puerta física (H2) */}
      <div className="flex justify-center mt-2" role="img" aria-label="Puerta de acceso de la cámara bajo columnas 3 y 4">
        <div className="flex flex-col items-center">
          <svg viewBox="0 0 240 36" className="w-44 h-auto text-gray-300" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 2h16v30h100M236 2h-16v30H120" />
            <path d="M20 32V4M220 32V4" strokeWidth="2.5" />
            <path d="M20 4Q120 4 120 32M220 4Q120 4 120 32" strokeDasharray="4 4" opacity="0.65" />
          </svg>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 -mt-1">
            ▼ Puerta · Fila D (columnas 3 y 4)
          </span>
        </div>
      </div>

      {/* Panel de detalle bajo demanda al tocar un pallet (H8 minimalismo + H6 reconocimiento) */}
      {detalle && (
        <div
          role="region"
          aria-label="Detalle del pallet seleccionado"
          className="mt-4 p-4 rounded-xl bg-[#111111] border border-amber-500/40 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <img
              src={envaseIcon(detalle.pallet.envaseNombre, 'svg')}
              alt={detalle.pallet.envaseNombre}
              className="w-9 h-9 object-contain flex-shrink-0"
            />
            <div>
              <p className="text-white font-bold text-sm">
                {detalle.pallet.estilo} · {detalle.pallet.envaseNombre} · Lote {detalle.pallet.lote}
              </p>
              <p className="text-gray-300 text-xs mt-0.5">
                Ubicación: <strong>{detalle.celda} · Nivel {detalle.nivel}</strong> · Envasado: <strong>{formatoFechaCompleta(detalle.pallet.envasado)}</strong> · Cantidad: <strong>{detalle.pallet.cantidad}</strong> · Pallet #{detalle.pallet.id}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDetalle(null)}
            className="min-h-11 px-3.5 py-2 rounded-lg bg-[#262626] hover:bg-[#333] text-gray-200 text-xs font-semibold flex items-center gap-1.5"
          >
            <X size={14} />
            Cerrar
          </button>
        </div>
      )}

      {/* Leyenda clara (H6 reconocimiento sin memorizar colores) */}
      <div className="mt-4 pt-3 border-t border-[#2a2a2a] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-300">
        {estilosPresentes.map(estilo => {
          const c = rgb(estilo);
          return (
            <span key={estilo} className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-sm border-2" style={{ backgroundColor: c.bg, borderColor: c.border }} />
              {estilo}
            </span>
          );
        })}
        <span className="inline-flex items-center gap-1.5 sm:ml-auto font-medium text-red-300">
          <span className="w-3.5 h-3.5 rounded-sm border-2 border-dashed border-red-400" />
          SALE (Origen)
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium text-amber-300">
          <span className="w-3.5 h-3.5 rounded-sm border-2 border-amber-400" />
          AQUÍ (Destino)
        </span>
      </div>
    </div>
  );
}
