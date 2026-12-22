'use client';

import type React from 'react';
import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, OctagonAlert, X } from 'lucide-react';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { envaseIcon } from '@/lib/envase-icon';
import type { EstadoSnapshot, PalletMotor } from '@/lib/organizacion-api';
import { OrganizarCell, type ZonaMapa } from './OrganizarCell';
import { esBarrilEuro, formatoFecha, type EstadoBadgeInfo } from './organizarHelpers';

export type { EstadoBadgeInfo };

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

const ZONE_TITLE_CLASS = 'text-[10px] font-semibold mb-1.5 uppercase tracking-wider leading-4 h-4 truncate whitespace-nowrap';

function RowLabels({ labels, rowHeight = 'var(--camara-cell-height)' }: { labels: string[]; rowHeight?: string }) {
  return (
    <div
      className="grid gap-1.5 sm:gap-2 pt-5 shrink-0 w-3"
      style={{ gridTemplateRows: `repeat(${labels.length}, ${rowHeight})` }}
    >
      {labels.map(label => (
        <div key={label} className="flex items-center justify-center text-gray-500 text-xs font-medium">
          {label}
        </div>
      ))}
    </div>
  );
}

function ColLabels({ cols, gridClass }: { cols: number[]; gridClass: string }) {
  return (
    <div className={`grid ${gridClass} mb-1 gap-1 h-4 leading-4 shrink-0`}>
      {cols.map(n => (
        <div key={n} className="text-center text-gray-500 text-xs font-medium leading-4">
          {n}
        </div>
      ))}
    </div>
  );
}

function PuertaCamara() {
  return (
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
  );
}

function DetallePalletBar({ detalle, onCerrar }: { detalle: DetalleSeleccionado; onCerrar: () => void }) {
  return (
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
            Ubicación: <strong>{detalle.celda} · Nivel {detalle.nivel}</strong> · Envasado: <strong>{formatoFecha(detalle.pallet.envasado)}</strong> · Cantidad: <strong>{detalle.pallet.cantidad}</strong> · Pallet #{detalle.pallet.id}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onCerrar}
        className="min-h-11 px-3.5 py-2 rounded-lg bg-[#262626] hover:bg-[#333] text-gray-200 text-xs font-semibold flex items-center gap-1.5"
      >
        <X size={14} />
        Cerrar
      </button>
    </div>
  );
}

function OrganizarZonesGrid({ renderCelda }: { renderCelda: (codigo: string, tipo: ZonaMapa) => React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-3 items-stretch [--camara-zone-row:var(--camara-cell-height)] @[520px]:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_minmax(0,2fr)] @[520px]:gap-2 @[860px]:gap-4 @[520px]:[--camara-zone-row:minmax(0,1fr)]">
      <div className="min-w-0 flex flex-col gap-3">
        <div className="min-h-0 rounded-xl border-2 border-dashed border-white/30 bg-green-500/[0.03] p-2 sm:p-3 flex flex-col">
          <p className={`text-green-400/80 ${ZONE_TITLE_CLASS}`}>Zona Latas</p>
          <div className="flex gap-1.5 sm:gap-2 flex-1 min-h-0">
            <RowLabels labels={['A', 'B', 'C']} />
            <div className="flex-1 min-w-0 flex flex-col">
              <ColLabels cols={[1, 2, 3]} gridClass="grid-cols-3" />
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2" style={{ gridTemplateRows: 'repeat(3, var(--camara-cell-height))' }}>
                {(['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2', 'C3'] as const).map(c => renderCelda(c, 'latas'))}
              </div>
            </div>
          </div>
        </div>

        <div className="min-h-0 rounded-xl border-2 border-dashed border-white/30 bg-amber-500/[0.03] p-2 sm:p-3 flex flex-col">
          <p className={`text-amber-400/80 ${ZONE_TITLE_CLASS}`}>Zona Extra inferior</p>
          <div className="flex gap-1.5 sm:gap-2 items-stretch">
            <RowLabels labels={['D']} />
            <div className="flex-1 min-w-0 flex flex-col">
              <ColLabels cols={[1, 2, 3]} gridClass="grid-cols-3" />
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2" style={{ gridTemplateRows: 'var(--camara-cell-height)' }}>
                {(['D1', 'D2', 'D3'] as const).map(c => renderCelda(c, 'inferior'))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative min-w-0">
        <div className="min-w-0 min-h-0 rounded-xl border-2 border-dashed border-white/30 bg-amber-500/[0.03] p-2 sm:p-3 flex flex-col @[520px]:absolute @[520px]:inset-0">
          <p className={`text-amber-400/80 ${ZONE_TITLE_CLASS}`} title="Zona Extra central">Zona Extra</p>
          <div className="text-center text-gray-500 text-xs font-medium h-4 leading-4 mb-1 shrink-0">4</div>
          <div className="grid flex-1 min-h-0 gap-1.5 sm:gap-2" style={{ gridTemplateRows: 'repeat(4, var(--camara-zone-row))' }}>
            {(['A4', 'B4', 'C4', 'D4'] as const).map(c => renderCelda(c, 'central'))}
          </div>
        </div>
      </div>

      <div className="relative min-w-0">
        <div className="min-w-0 min-h-0 rounded-xl border-2 border-dashed border-white/30 bg-blue-500/[0.03] p-2 sm:p-3 flex flex-col @[520px]:absolute @[520px]:inset-0">
          <p className={`text-blue-400/80 ${ZONE_TITLE_CLASS}`}>Zona Barriles</p>
          <div className="flex gap-1.5 sm:gap-2 flex-1 min-h-0">
            <RowLabels labels={['A', 'B', 'C']} rowHeight="var(--camara-zone-row)" />
            <div className="flex-1 min-w-0 min-h-0 flex flex-col">
              <ColLabels cols={[5, 6]} gridClass="grid-cols-2" />
              <div className="grid flex-1 min-h-0 grid-cols-2 gap-1.5 sm:gap-2" style={{ gridTemplateRows: 'repeat(3, var(--camara-zone-row))' }}>
                {(['A5', 'A6', 'B5', 'B6', 'C5', 'C6'] as const).map(c => renderCelda(c, 'barriles'))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function OrganizarMapLegend({ estilosPresentes, rgb }: { estilosPresentes: string[]; rgb: (estilo: string) => { bg: string; border: string } }) {
  return (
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
  );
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

  const renderCelda = (codigo: string, tipo: ZonaMapa) => (
    <OrganizarCell
      key={codigo}
      codigo={codigo}
      tipo={tipo}
      torre={estado.torres[codigo] ?? []}
      esOrigen={origenDestacado === codigo}
      esDestino={destinoDestacado === codigo}
      nivelDestino={nivelDestinoDestacado}
      palletMovidoId={palletMovidoId}
      selectedPalletId={detalle?.pallet.id ?? null}
      color={color}
      rgb={rgb}
      onSelect={toggleDetalle}
    />
  );

  return (
    <div
      className="@container bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-3.5 sm:p-5"
      style={{ '--camara-cell-height': 'clamp(96px, 14cqw, 180px)' } as React.CSSProperties}
    >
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

      <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-gray-400 mb-2.5 px-1">
        <span>▲ Fila A · Fondo de la cámara</span>
        <span>N1 = nivel inferior (piso)</span>
      </div>

      <OrganizarZonesGrid renderCelda={renderCelda} />
      <PuertaCamara />
      {detalle && <DetallePalletBar detalle={detalle} onCerrar={() => setDetalle(null)} />}
      <OrganizarMapLegend estilosPresentes={estilosPresentes} rgb={rgb} />
    </div>
  );
}
