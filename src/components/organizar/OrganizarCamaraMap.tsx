'use client';

import type React from 'react';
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

type ZonaMapa = 'latas' | 'inferior' | 'central' | 'barriles';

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

interface DetalleSeleccionado {
  pallet: PalletMotor;
  celda: string;
  nivel: number;
}

function formatoFechaCompleta(iso: string) {
  if (!iso || iso.length < 10) return iso;
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
}

const esBarrilEuro = (envaseNombre: string) => envaseNombre.toLowerCase().includes('euro');

const iconClassSingle = (p: PalletMotor): string => {
  if (p.envase === 'LATA') return 'w-[56%] h-[56%] max-w-[88px] max-h-[104px]';
  if (esBarrilEuro(p.envaseNombre)) {
    return 'w-[78%] h-[78%] max-w-[116px] max-h-[128px] scale-[1.28] drop-shadow-[0_0_0.85px_rgba(255,255,255,0.6)]';
  }
  return 'w-[68%] h-[68%] max-w-[104px] max-h-[118px] drop-shadow-[0_0_0.75px_rgba(255,255,255,0.5)]';
};

const iconClassStackTall = (p: PalletMotor): string => {
  if (p.envase === 'LATA') return 'w-[46%] h-[46%]';
  if (esBarrilEuro(p.envaseNombre)) {
    return 'w-[68%] h-[68%] scale-[1.3] drop-shadow-[0_0_0.85px_rgba(255,255,255,0.65)]';
  }
  return 'w-[60%] h-[60%] drop-shadow-[0_0_0.75px_rgba(255,255,255,0.5)]';
};

const iconClassStackCompact = (p: PalletMotor): string => {
  if (p.envase === 'LATA') return 'h-7 w-5 @[760px]:h-8 @[760px]:w-6';
  if (esBarrilEuro(p.envaseNombre)) {
    return 'h-8 w-6 @[760px]:h-9 @[760px]:w-7 scale-[1.35] drop-shadow-[0_0_0.85px_rgba(255,255,255,0.7)]';
  }
  return 'h-8 w-6 @[760px]:h-9 @[760px]:w-7 drop-shadow-[0_0_0.75px_rgba(255,255,255,0.55)]';
};

function RowLabels({ labels }: { labels: string[] }) {
  return (
    <div className="flex flex-col gap-2 pt-5">
      {labels.map(label => (
        <div key={label} className="flex items-center justify-center text-gray-500 text-xs font-medium flex-1">
          {label}
        </div>
      ))}
    </div>
  );
}

function ColLabels({ cols, gridClass }: { cols: number[]; gridClass: string }) {
  return (
    <div className={`grid ${gridClass} mb-1 gap-1`}>
      {cols.map(n => (
        <div key={n} className="text-center text-gray-500 text-xs font-medium">
          {n}
        </div>
      ))}
    </div>
  );
}

function StepBadgeOverlay({
  esOrigen,
  esDestino,
  nivelDestino,
}: {
  esOrigen: boolean;
  esDestino: boolean;
  nivelDestino?: number | null;
}) {
  if (esDestino) {
    return (
      <span className="pointer-events-none absolute top-1 right-1 z-20 px-1.5 py-0.5 rounded bg-amber-400 text-black text-[9px] font-extrabold uppercase tracking-wide shadow leading-none">
        {nivelDestino ? `AQUÍ N${nivelDestino}` : 'AQUÍ'}
      </span>
    );
  }
  if (esOrigen) {
    return (
      <span className="pointer-events-none absolute top-1 right-1 z-20 px-1.5 py-0.5 rounded bg-red-500 text-white text-[9px] font-extrabold uppercase tracking-wide shadow leading-none">
        SALE
      </span>
    );
  }
  return null;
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
  const { color, rgb, estilos } = useColoresCerveza();
  const [detalle, setDetalle] = useState<DetalleSeleccionado | null>(null);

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

  const badgeConfig =
    estadoBadge.tono === 'ok'
      ? { cls: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/60', Icon: CheckCircle2 }
      : estadoBadge.tono === 'warn'
        ? { cls: 'bg-amber-500/15 text-amber-200 border-amber-400/60', Icon: Clock }
        : { cls: 'bg-red-500/15 text-red-200 border-red-400/60', Icon: OctagonAlert };
  const BadgeIcon = badgeConfig.Icon;

  const toggleDetalle = (pallet: PalletMotor, celda: string, nivel: number) => {
    setDetalle(prev => (prev?.pallet.id === pallet.id ? null : { pallet, celda, nivel }));
  };

  const renderCelda = (codigo: string, tipo: ZonaMapa) => {
    const max = MAX_NIVELES[codigo] ?? 1;

    if (codigo === 'D1') {
      return (
        <div
          key={codigo}
          aria-label="Posición D1 bloqueada: Estante de Lúpulos"
          className="min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center bg-[#0a0a0a] border border-[#1a1a1a] select-none"
        >
          <span className="text-[9px] text-gray-600 font-medium text-center leading-tight px-1">
            Estante de Lúpulos
          </span>
        </div>
      );
    }

    const torre = estado.torres[codigo] ?? [];
    const esOrigen = origenDestacado === codigo;
    const esDestino = destinoDestacado === codigo;

    const zonaBg =
      tipo === 'barriles'
        ? 'bg-blue-500/[0.03]'
        : tipo === 'latas'
          ? 'bg-green-500/[0.03]'
          : 'bg-amber-500/[0.03]';

    // Celda vacía — igual a CamaraCell.tsx (coordenada sutil + ícono marca de agua)
    if (torre.length === 0) {
      const emptyBorder = esDestino
        ? 'bg-amber-500/20 border-2 border-amber-400 animate-pulse'
        : esOrigen
          ? 'bg-red-500/10 border-2 border-dashed border-red-400'
          : `${zonaBg} border-2 border-white/25`;

      return (
        <div
          key={codigo}
          aria-label={`Posición ${codigo}, vacía, máximo ${max} niveles${esOrigen ? ', origen del paso' : ''}${esDestino ? ', destino del paso' : ''}`}
          className={`relative min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center transition-all ${emptyBorder}`}
        >
          {esOrigen && !esDestino && <StepBadgeOverlay esOrigen esDestino={false} />}
          {esDestino ? (
            <div className="flex flex-col items-center justify-center text-center px-1">
              <span className="text-amber-300 text-[10px] font-extrabold tracking-wide uppercase">
                {nivelDestinoDestacado ? `AQUÍ N${nivelDestinoDestacado}` : 'AQUÍ'}
              </span>
              <span className="text-[10px] text-amber-200/80 font-medium mt-0.5">{codigo}</span>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-0.5">
              <span className="text-[10px] text-gray-600 font-medium">{codigo}</span>
              {tipo === 'barriles' && (
                <img
                  draggable={false}
                  src="/barril-euro.svg"
                  alt=""
                  className="w-10 h-12 object-contain opacity-15 scale-[1.2]"
                />
              )}
              {tipo === 'latas' && (
                <img draggable={false} src="/lata.svg" alt="" className="w-8 h-11 object-contain opacity-15" />
              )}
              {codigo === 'D2' && <span className="text-[9px] text-gray-600 leading-none">Especiales</span>}
              {codigo === 'D3' && <span className="text-[9px] text-gray-600 leading-none">Auxiliar</span>}
            </div>
          )}
        </div>
      );
    }

    // Celda con un solo pallet — ocupa el 100% de la celda como en CamaraCell.tsx
    if (torre.length === 1) {
      const p = torre[0];
      const c = rgb(p.estilo);
      const movido = palletMovidoId === p.id;
      const seleccionado = detalle?.pallet.id === p.id;
      const borderColor = esDestino ? '#fbbf24' : esOrigen ? '#f87171' : '#ffffff';

      return (
        <button
          key={codigo}
          type="button"
          onClick={() => toggleDetalle(p, codigo, 1)}
          aria-label={`Posición ${codigo}, nivel 1, ${p.estilo} ${p.envaseNombre}, lote ${p.lote}${esOrigen ? ', origen del paso' : ''}${esDestino ? ', destino del paso' : ''}`}
          style={{
            backgroundColor: seleccionado ? '#000000' : c.bg,
            borderColor,
            boxShadow: `inset 0 0 0 2px ${c.border}${esDestino ? ', 0 0 14px rgba(251,191,36,0.32)' : ''}`,
          }}
          className={`relative min-w-0 min-h-0 overflow-hidden rounded-lg border-2 ${esOrigen && !esDestino ? 'border-dashed' : ''} p-1.5 flex flex-col items-center justify-center transition-all hover:scale-[1.03] hover:z-10 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 ${
            seleccionado
              ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-[#1a1a1a] z-10'
              : movido
                ? 'ring-2 ring-white ring-offset-1 ring-offset-[#1a1a1a] z-10'
                : ''
          }`}
        >
          <StepBadgeOverlay esOrigen={esOrigen} esDestino={esDestino} nivelDestino={nivelDestinoDestacado} />
          <div className="relative z-[1] w-full h-full min-w-0 min-h-0 flex flex-col items-center justify-center gap-0.5">
            <img
              draggable={false}
              src={envaseIcon(p.envaseNombre, 'svg')}
              alt={p.envaseNombre}
              className={`object-contain shrink-0 min-h-0 ${iconClassSingle(p)}`}
            />
            <span className="text-[10px] sm:text-[11px] text-gray-200 font-semibold leading-none truncate max-w-full px-0.5 mt-0.5">
              {p.lote}
            </span>
          </div>
        </button>
      );
    }

    // Celda apilada (2 a 4 niveles) — sin barra superior de coordenada; toda la altura va a los niveles
    const compacto4 = torre.length >= 4;
    const outerBorderStyle: React.CSSProperties = {
      borderColor: esDestino ? '#fbbf24' : esOrigen ? '#f87171' : '#ffffff',
      ...(esDestino && { boxShadow: '0 0 14px rgba(251,191,36,0.3)' }),
    };

    return (
      <div
        key={codigo}
        aria-label={`Posición ${codigo}, ${torre.length} de ${max} niveles${esOrigen ? ', origen del paso' : ''}${esDestino ? ', destino del paso' : ''}`}
        style={outerBorderStyle}
        className={`relative min-w-0 min-h-0 rounded-lg border-2 ${esOrigen && !esDestino ? 'border-dashed' : ''} p-[3px] bg-[#1a1a1a] flex flex-col items-center justify-center transition-all`}
      >
        <StepBadgeOverlay esOrigen={esOrigen} esDestino={esDestino} nivelDestino={nivelDestinoDestacado} />
        <div className="relative z-[1] w-full h-full min-w-0 min-h-0 flex flex-col-reverse gap-[3px]">
          {torre.map((p, idx) => {
            const nivel = idx + 1;
            const c = rgb(p.estilo);
            const movido = palletMovidoId === p.id;
            const seleccionado = detalle?.pallet.id === p.id;

            return (
              <button
                key={p.id}
                type="button"
                onClick={() => toggleDetalle(p, codigo, nivel)}
                aria-label={`Posición ${codigo}, nivel ${nivel}, ${p.estilo} ${p.envaseNombre}, lote ${p.lote}`}
                style={{
                  backgroundColor: seleccionado ? '#000000' : c.bg,
                  borderColor: c.border,
                }}
                className={`relative flex-1 min-h-0 min-w-0 overflow-hidden rounded-[4px] border transition-all hover:scale-[1.03] hover:z-10 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  compacto4
                    ? 'flex items-center justify-center pl-5 pr-1 gap-1'
                    : 'flex flex-col items-center justify-center'
                } ${
                  seleccionado
                    ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-[#1a1a1a] z-10'
                    : movido
                      ? 'ring-2 ring-white ring-offset-1 ring-offset-[#1a1a1a] z-10'
                      : ''
                }`}
              >
                <span
                  style={{ backgroundColor: color(p.estilo) }}
                  className="absolute top-0.5 left-0.5 z-10 px-1 rounded-sm text-[9px] font-bold leading-tight text-black"
                >
                  N{nivel}
                </span>
                <img
                  draggable={false}
                  src={envaseIcon(p.envaseNombre, 'svg')}
                  alt={p.envaseNombre}
                  className={`object-contain shrink-0 min-h-0 ${compacto4 ? iconClassStackCompact(p) : iconClassStackTall(p)}`}
                />
                <span
                  className={`${
                    compacto4 ? 'text-[10px] font-bold text-gray-100' : 'text-[9px] font-semibold text-gray-200'
                  } leading-none truncate max-w-full px-0.5`}
                >
                  {p.lote}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      className="@container bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 sm:p-5"
      style={{ '--camara-cell-height': 'clamp(124px, 17cqw, 194px)' } as React.CSSProperties}
    >
      {/* Cabecera del mapa */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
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

      {/* Referencia espacial */}
      <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-gray-400 mb-2.5 px-1">
        <span>▲ Fila A · Fondo de la cámara</span>
        <span>N1 = nivel inferior (piso)</span>
      </div>

      {/* Grilla 3 zonas idéntica a CamaraGrid.tsx: etiquetas externas sin ocupar espacio interior ni recortar columnas */}
      <div className="grid grid-cols-1 gap-3 items-stretch [--camara-zone-row:var(--camara-cell-height)] @[520px]:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_minmax(0,2fr)] @[520px]:gap-2.5 @[860px]:gap-4 @[520px]:[--camara-zone-row:minmax(0,1fr)]">
        {/* Izquierda: Zona Latas (A1-C3) + Zona Extra Inferior (D1-D3) */}
        <div className="min-w-0 flex flex-col gap-3">
          <div className="min-h-0 rounded-xl border-2 border-dashed border-white/30 bg-green-500/[0.03] p-2.5 sm:p-3 flex flex-col">
            <p className="text-green-400/80 text-[10px] font-semibold mb-1.5 uppercase tracking-wider">
              Zona Latas
            </p>
            <div className="flex gap-1.5 sm:gap-2 flex-1 min-h-0">
              <RowLabels labels={['A', 'B', 'C']} />
              <div className="flex-1 min-w-0 flex flex-col">
                <ColLabels cols={[1, 2, 3]} gridClass="grid-cols-3" />
                <div className="grid grid-cols-3 gap-2" style={{ gridTemplateRows: 'repeat(3, var(--camara-cell-height))' }}>
                  {(['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2', 'C3'] as const).map(c => renderCelda(c, 'latas'))}
                </div>
              </div>
            </div>
          </div>

          <div className="min-h-0 rounded-xl border-2 border-dashed border-white/30 bg-amber-500/[0.03] p-2.5 sm:p-3 flex flex-col">
            <p className="text-amber-400/80 text-[10px] font-semibold mb-1.5 uppercase tracking-wider">
              Zona Extra inferior
            </p>
            <div className="flex gap-1.5 sm:gap-2 items-stretch">
              <div className="flex items-center justify-center text-gray-500 text-xs font-medium pt-5">D</div>
              <div className="flex-1 min-w-0 flex flex-col">
                <ColLabels cols={[1, 2, 3]} gridClass="grid-cols-3" />
                <div className="grid grid-cols-3 gap-2" style={{ gridTemplateRows: 'var(--camara-cell-height)' }}>
                  {(['D1', 'D2', 'D3'] as const).map(c => renderCelda(c, 'inferior'))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Centro: Zona Extra Central (Col. 4: A4-D4) */}
        <div className="min-w-0 min-h-0 rounded-xl border-2 border-dashed border-white/30 bg-amber-500/[0.03] p-2.5 sm:p-3 flex flex-col @[520px]:[contain:size]">
          <p className="text-amber-400/80 text-[10px] font-semibold mb-1.5 uppercase tracking-wider truncate">
            Zona Extra central
          </p>
          <div className="text-center text-gray-500 text-xs font-medium mb-1">4</div>
          <div className="grid flex-1 min-h-0 gap-2" style={{ gridTemplateRows: 'repeat(4, var(--camara-zone-row))' }}>
            {(['A4', 'B4', 'C4', 'D4'] as const).map(c => renderCelda(c, 'central'))}
          </div>
        </div>

        {/* Derecha: Zona Barriles (A5-C6) */}
        <div className="min-w-0 min-h-0 rounded-xl border-2 border-dashed border-white/30 bg-blue-500/[0.03] p-2.5 sm:p-3 flex flex-col @[520px]:[contain:size]">
          <p className="text-blue-400/80 text-[10px] font-semibold mb-1.5 uppercase tracking-wider">
            Zona Barriles
          </p>
          <div className="flex gap-1.5 sm:gap-2 flex-1 min-h-0">
            <RowLabels labels={['A', 'B', 'C']} />
            <div className="flex-1 min-w-0 min-h-0 flex flex-col">
              <ColLabels cols={[5, 6]} gridClass="grid-cols-2" />
              <div className="grid flex-1 min-h-0 grid-cols-2 gap-2" style={{ gridTemplateRows: 'repeat(3, var(--camara-zone-row))' }}>
                {(['A5', 'A6', 'B5', 'B6', 'C5', 'C6'] as const).map(c => renderCelda(c, 'barriles'))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Puerta física */}
      <div className="flex justify-center mt-3" role="img" aria-label="Puerta de acceso de la cámara bajo columnas 3 y 4">
        <div className="flex flex-col items-center gap-1">
          <svg viewBox="0 0 240 44" className="w-44 h-auto text-gray-300" fill="none" stroke="currentColor" strokeWidth="2">
            <title>Puerta de la cámara de frío</title>
            <path d="M4 4h16v36h100M236 4h-16v36H120" />
            <path d="M20 40V6M220 40V6" strokeWidth="3" />
            <path d="M20 6Q120 6 120 40M220 6Q120 6 120 40" strokeDasharray="4 4" opacity="0.65" />
          </svg>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">
            ▼ Puerta · Fila D (columnas 3 y 4)
          </span>
        </div>
      </div>

      {/* Panel de detalle bajo demanda */}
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
              className={`w-10 h-10 object-contain flex-shrink-0 ${esBarrilEuro(detalle.pallet.envaseNombre) ? 'scale-[1.25]' : ''}`}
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

      {/* Leyenda */}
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
