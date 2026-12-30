'use client';

import type React from 'react';
import { useEffect, useMemo, useRef } from 'react';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { Pallet } from '@/lib/types';
import { calcularEstadoFIFO } from '@/lib/fifo';
import { lotesCoincidentes } from '@/lib/busqueda-lote';
import {
  CAMARA_CAPACIDAD,
  EXTRA_COL,
  EXTRA_INFERIOR_ROW,
  EXTRA_ZONE_LABEL,
} from '@/lib/constants';
import {
  CellCoord,
  DragPreviewDestino,
  ZONA_STYLES,
  buildStacksMap,
  scrollToLoteMatches,
} from './camaraGridHelpers';
import { CamaraCell } from './CamaraCell';
import { CamaraLegend } from './CamaraLegend';
import { useTouchPalletDrag } from './useTouchPalletDrag';

interface CamaraGridProps {
  pallets: Pallet[];
  loteResaltado?: string;
  busquedaRevision?: number;
  onPalletClick: (pallet: Pallet) => void;
  selectedPallet?: Pallet | null;
  /** Selección múltiple de pallets en el mapa (p. ej. asistente de traspasos). */
  selectedPalletIds?: string[];
  /** Muestra la grilla más compacta para encajar dentro de un modal/asistente. */
  compacto?: boolean;
  /** Atenúa celdas no compatibles cuando se elige destino para `selectedPallet`. */
  resaltarDisponibles?: boolean;
  showFIFOIndicator?: boolean;
  showLabels?: boolean;
  showZoneNames?: boolean;
  showEntrance?: boolean;
  suggestedPosition?: CellCoord | null;
  modoReorganizar?: boolean;
  onEmptyCellClick?: (row: number, col: number) => void;
  alertasGrandes?: boolean;
  draggingPallet?: Pallet | null;
  dragPreviewDestino?: DragPreviewDestino | null;
  onPalletDragStart?: (pallet: Pallet) => void;
  onCellDragOver?: (row: number, col: number, nivel: number) => void;
  onCellDragLeave?: () => void;
  onCellDrop?: (row: number, col: number, nivel: number) => void;
}

type CellRenderer = (row: number, col: number) => React.ReactNode;

const getZonaLayoutClass = (showZoneNames: boolean): string =>
  showZoneNames
    ? '@[540px]:grid-cols-[minmax(0,2.35fr)_minmax(0,1.2fr)_minmax(0,2.45fr)] @[540px]:gap-2.5 @[900px]:gap-4 @[540px]:[--camara-zone-row:minmax(0,1fr)]'
    : '@[600px]:grid-cols-[minmax(0,2.35fr)_minmax(0,1.2fr)_minmax(0,2.45fr)] @[600px]:gap-3 @[900px]:gap-4 @[600px]:[--camara-zone-row:minmax(0,1fr)]';

const getZonaHeightClass = (showZoneNames: boolean): string =>
  showZoneNames ? '@[540px]:absolute @[540px]:inset-0' : '@[600px]:absolute @[600px]:inset-0';

const ZONE_TITLE_CLASS = 'text-[10px] font-semibold mb-1 uppercase tracking-wider leading-4 h-4 truncate whitespace-nowrap';

function RowLabels({ labels, rowHeight = 'var(--camara-cell-height)' }: { labels: string[]; rowHeight?: string }) {
  return (
    <div
      className="grid gap-1.5 pt-4 shrink-0 w-3"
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
    <div className={`grid ${gridClass} mb-0.5 gap-1 h-3.5 leading-3 shrink-0`}>
      {cols.map(n => (
        <div key={n} className="text-center text-gray-500 text-[11px] font-medium leading-3">
          {n}
        </div>
      ))}
    </div>
  );
}

interface ZonePanelsProps {
  showLabels: boolean;
  showZoneNames: boolean;
  zonaHeight: string;
  renderCell: CellRenderer;
}

function ZonaLatasYExtraInferior({ showLabels, showZoneNames, renderCell }: Omit<ZonePanelsProps, 'zonaHeight'>) {
  return (
    <div className="min-w-0 flex flex-col gap-2">
      <div className={`min-h-0 rounded-xl border-2 p-2 flex flex-col ${ZONA_STYLES.latas.border} ${ZONA_STYLES.latas.cellBg}`}>
        {showZoneNames && <p className={`text-green-400/70 ${ZONE_TITLE_CLASS}`}>{ZONA_STYLES.latas.label}</p>}
        <div className="flex gap-1.5 flex-1 min-h-0">
          {showLabels && <RowLabels labels={['A', 'B', 'C']} />}
          <div className="flex-1 min-w-0 flex flex-col">
            {showLabels && <ColLabels cols={[1, 2, 3]} gridClass="grid-cols-3" />}
            <div className="grid grid-cols-3 gap-1.5" style={{ gridTemplateRows: 'repeat(3, var(--camara-cell-height))' }}>
              {[0, 1, 2].map(row => [0, 1, 2].map(col => renderCell(row, col)))}
            </div>
          </div>
        </div>
      </div>

      <div className={`min-h-0 rounded-xl border-2 p-2 flex flex-col ${ZONA_STYLES.multiuso.border} ${ZONA_STYLES.multiuso.cellBg}`}>
        {showZoneNames && <p className={`text-amber-400/70 ${ZONE_TITLE_CLASS}`}>Zona Extra inferior</p>}
        <div className="flex gap-1.5 items-stretch">
          {showLabels && <RowLabels labels={['D']} />}
          <div className="flex-1 min-w-0 flex flex-col">
            {showLabels && <ColLabels cols={[1, 2, 3]} gridClass="grid-cols-3" />}
            <div className="grid grid-cols-3 gap-1.5" style={{ gridTemplateRows: 'var(--camara-cell-height)' }}>
              {[0, 1, 2].map(col => renderCell(EXTRA_INFERIOR_ROW, col))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ZonaExtraCentral({ showLabels, showZoneNames, zonaHeight, renderCell }: ZonePanelsProps) {
  return (
    <div className="relative min-w-0">
      <div className={`min-w-0 min-h-0 rounded-xl border-2 p-2 flex flex-col ${zonaHeight} ${ZONA_STYLES.multiuso.border} ${ZONA_STYLES.multiuso.cellBg}`}>
        {showZoneNames && <p className={`text-amber-400/70 ${ZONE_TITLE_CLASS}`} title="Zona Extra central">Zona Extra</p>}
        {showLabels && <div className="text-center text-gray-500 text-[11px] font-medium h-3.5 leading-3 mb-0.5 shrink-0">{EXTRA_ZONE_LABEL}</div>}
        <div className="grid flex-1 min-h-0 gap-1.5" style={{ gridTemplateRows: 'repeat(4, var(--camara-zone-row))' }}>
          {[0, 1, 2, 3].map(row => renderCell(row, EXTRA_COL))}
        </div>
      </div>
    </div>
  );
}

function ZonaBarriles({ showLabels, showZoneNames, zonaHeight, renderCell }: ZonePanelsProps) {
  return (
    <div className="relative min-w-0">
      <div className={`min-w-0 min-h-0 rounded-xl border-2 p-2 flex flex-col ${zonaHeight} ${ZONA_STYLES.barriles.border} ${ZONA_STYLES.barriles.cellBg}`}>
        {showZoneNames && <p className={`text-blue-400/70 ${ZONE_TITLE_CLASS}`}>{ZONA_STYLES.barriles.label}</p>}
        <div className="flex gap-1.5 flex-1 min-h-0">
          {showLabels && <RowLabels labels={['A', 'B', 'C']} rowHeight="var(--camara-zone-row)" />}
          <div className="flex-1 min-w-0 min-h-0 flex flex-col">
            {showLabels && <ColLabels cols={[5, 6]} gridClass="grid-cols-2" />}
            <div className="grid flex-1 min-h-0 grid-cols-2 gap-1.5" style={{ gridTemplateRows: 'repeat(3, var(--camara-zone-row))' }}>
              {[0, 1, 2].map(row => [4, 5].map(col => renderCell(row, col)))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const getContainerCellHeight = (compacto: boolean): string =>
  (compacto ? 'clamp(76px, min(9.8cqw, 12.8vh), 114px)' : 'clamp(96px, min(12cqw, 16.5vh), 144px)');

export function CamaraGrid({
  pallets,
  loteResaltado = '',
  busquedaRevision = 0,
  onPalletClick,
  selectedPallet,
  selectedPalletIds = [],
  compacto = false,
  resaltarDisponibles = false,
  showFIFOIndicator = true,
  showLabels = false,
  showZoneNames = false,
  showEntrance = false,
  suggestedPosition,
  modoReorganizar = false,
  onEmptyCellClick,
  alertasGrandes = false,
  draggingPallet = null,
  dragPreviewDestino = null,
  onPalletDragStart,
  onCellDragOver,
  onCellDragLeave,
  onCellDrop,
}: CamaraGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loteResaltado) return;
    const frame = requestAnimationFrame(() => scrollToLoteMatches(gridRef.current));
    return () => cancelAnimationFrame(frame);
  }, [loteResaltado, busquedaRevision]);

  const { color, rgb, estilos } = useColoresCerveza();
  const enCamara = useMemo(() => pallets.filter(p => p.estado === 'En Cámara'), [pallets]);
  const stacks = useMemo(() => buildStacksMap(enCamara), [enCamara]);
  const estados = new Map(enCamara.map(p => [p.id, calcularEstadoFIFO(p)]));
  const lotesResaltados = lotesCoincidentes(pallets.map(p => p.lote), loteResaltado);

  const celdasOcupadas = new Set(enCamara.map(p => `${p.posicion.row}-${p.posicion.col}`)).size;
  const hayApilados = enCamara.length > celdasOcupadas;
  const zonaLayout = getZonaLayoutClass(showZoneNames);
  const zonaHeight = getZonaHeightClass(showZoneNames);

  const drag = { modoReorganizar, draggingPallet, dragPreviewDestino };
  const palette = { color, rgb };
  const search = { loteResaltado, lotesResaltados, busquedaRevision };
  const options = {
    showFIFOIndicator,
    alertasGrandes,
    suggestedPosition,
    selectedPallet,
    selectedPalletIds,
    resaltarDisponibles,
  };
  const onPalletTouchStart = useTouchPalletDrag({
    modoReorganizar,
    stacks,
    onPalletDragStart,
    onCellDragOver,
    onCellDragLeave,
    onCellDrop,
  });

  const handlers = {
    onPalletClick,
    onEmptyCellClick,
    onPalletDragStart,
    onPalletTouchStart,
    onCellDragOver,
    onCellDragLeave,
    onCellDrop,
  };

  const renderCell: CellRenderer = (row, col) => {
    const stack = stacks.get(`${row}:${col}`) ?? [];
    const singleMatch = stack.length === 1 && lotesResaltados.includes(stack[0].lote);
    const cellKey = singleMatch ? `cell-${row}-${col}-${busquedaRevision}` : `cell-${row}-${col}`;

    return (
      <CamaraCell
        key={cellKey}
        coord={{ row, col }}
        stack={stack}
        estados={estados}
        drag={drag}
        palette={palette}
        search={search}
        options={options}
        handlers={handlers}
      />
    );
  };

  return (
    <div
      ref={gridRef}
      className={`@container bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] ${compacto ? 'p-3' : 'p-3.5 sm:p-4'}`}
      style={{ '--camara-cell-height': getContainerCellHeight(compacto) } as React.CSSProperties}
    >
      <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-white font-semibold text-sm sm:text-base">Distribución de Cámara de Frío</h3>
        <p className="text-gray-400 text-xs sm:text-sm">
          Vista en tiempo real · {enCamara.length}/{CAMARA_CAPACIDAD} pallets
          {hayApilados && ` · ${celdasOcupadas} posiciones ocupadas`}
        </p>
      </div>

      {/* Latas + Extra inferior determinan la altura común, independiente del apilado. */}
      <div
        className={`grid grid-cols-1 gap-2.5 items-stretch [--camara-zone-row:var(--camara-cell-height)] ${zonaLayout}`}
      >
        <ZonaLatasYExtraInferior showLabels={showLabels} showZoneNames={showZoneNames} renderCell={renderCell} />
        <ZonaExtraCentral showLabels={showLabels} showZoneNames={showZoneNames} zonaHeight={zonaHeight} renderCell={renderCell} />
        <ZonaBarriles showLabels={showLabels} showZoneNames={showZoneNames} zonaHeight={zonaHeight} renderCell={renderCell} />
      </div>

      <CamaraLegend showEntrance={showEntrance} estilos={estilos} pallets={pallets} rgb={rgb} />
    </div>
  );
}
