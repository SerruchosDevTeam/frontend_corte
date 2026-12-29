'use client';

import type React from 'react';
import { Check } from 'lucide-react';
import { FIFOStatus, Pallet } from '@/lib/types';
import { palletIcon, palletIconAlt } from '@/lib/envase-icon';
import { posicionVisibleCamara } from '@/lib/posiciones-camara';
import { PalletFIFOIndicator } from './PalletFIFOIndicator';
import {
  CellCoord,
  ColorPalette,
  DragContext,
  ZONA_STYLES,
  Zona,
  buildDisplayStack,
  calcularNivelDrop,
  esDestinoGhost,
  getBloqueadaLabel,
  getEmptyCellBorderClass,
  getOccupiedCellClassName,
  getPalletOpacityClass,
  getSinglePalletImageSize,
  getZona,
  isPosicionBloqueada,
  peorEstadoStack,
  startPalletDrag,
  tieneEspacioParaPallet,
} from './camaraGridHelpers';

export interface CamaraCellPalette {
  color: (estilo: string) => string;
  rgb: (estilo: string) => ColorPalette;
}

export interface CamaraCellSearch {
  loteResaltado: string;
  lotesResaltados: string[];
  busquedaRevision: number;
}

export interface CamaraCellHandlers {
  onPalletClick: (pallet: Pallet) => void;
  onEmptyCellClick?: (row: number, col: number) => void;
  onPalletDragStart?: (pallet: Pallet) => void;
  onPalletTouchStart?: (e: React.TouchEvent, pallet: Pallet, palette: ColorPalette) => void;
  onCellDragOver?: (row: number, col: number, nivel: number) => void;
  onCellDragLeave?: () => void;
  onCellDrop?: (row: number, col: number, nivel: number) => void;
}

export interface CamaraCellDisplayOptions {
  showFIFOIndicator: boolean;
  alertasGrandes: boolean;
  suggestedPosition?: CellCoord | null;
  selectedPallet?: Pallet | null;
  selectedPalletIds: string[];
  resaltarDisponibles: boolean;
}

export interface CamaraCellProps {
  coord: CellCoord;
  stack: Pallet[];
  estados: Map<string, FIFOStatus | null>;
  drag: DragContext;
  palette: CamaraCellPalette;
  search: CamaraCellSearch;
  options: CamaraCellDisplayOptions;
  handlers: CamaraCellHandlers;
}

type DropEventHandlers = Pick<React.HTMLAttributes<HTMLElement>, 'onDragOver' | 'onDragLeave' | 'onDrop'>;

const buildDropHandlers = (
  coord: CellCoord,
  stack: Pallet[],
  drag: DragContext,
  handlers: CamaraCellHandlers,
): DropEventHandlers => {
  const { onCellDrop, onCellDragOver, onCellDragLeave } = handlers;
  if (!drag.modoReorganizar || !onCellDrop) return {};

  return {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      onCellDragOver?.(coord.row, coord.col, calcularNivelDrop(e, stack, coord, drag.draggingPallet));
    },
    onDragLeave: () => onCellDragLeave?.(),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      onCellDrop(coord.row, coord.col, calcularNivelDrop(e, stack, coord, drag.draggingPallet));
      onCellDragLeave?.();
    },
  };
};

function BlockedCell({
  coord,
  modoReorganizar,
  hasSelected,
  onClick,
  onDrop,
}: {
  coord: CellCoord;
  modoReorganizar?: boolean;
  hasSelected?: boolean;
  onClick?: (row: number, col: number) => void;
  onDrop?: (row: number, col: number, nivel: number) => void;
}) {
  const label = getBloqueadaLabel(coord);
  const interactive = Boolean(modoReorganizar && hasSelected && onClick);
  const dropProps = modoReorganizar && onDrop
    ? {
        onDragOver: (e: React.DragEvent) => e.preventDefault(),
        onDrop: (e: React.DragEvent) => {
          e.preventDefault();
          onDrop(coord.row, coord.col, 1);
        },
      }
    : {};

  if (interactive) {
    return (
      <button
        type="button"
        onClick={() => onClick?.(coord.row, coord.col)}
        className="w-full h-full min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center bg-[#0a0a0a] border border-[#1a1a1a] cursor-not-allowed"
        {...dropProps}
      >
        <span className="text-[9px] text-gray-700 font-medium text-center leading-tight px-1">{label}</span>
      </button>
    );
  }
  return (
    <div
      className="w-full h-full min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center bg-[#0a0a0a] border border-[#1a1a1a]"
      {...dropProps}
    >
      <span className="text-[9px] text-gray-700 font-medium text-center leading-tight px-1">{label}</span>
    </div>
  );
}

interface EmptyCellContentProps {
  coord: CellCoord;
  zona: Zona;
  isSuggested: boolean;
  esGhostTarget: boolean;
  modoReorganizar: boolean;
  draggingPallet: Pallet | null;
}

function EmptyCellContent({
  coord,
  zona,
  isSuggested,
  esGhostTarget,
  modoReorganizar,
  draggingPallet,
}: EmptyCellContentProps) {
  if (esGhostTarget && draggingPallet) {
    return (
      <img
        draggable={false}
        src={palletIcon(draggingPallet)}
        alt=""
        className="w-full h-full object-contain p-[18%] opacity-40"
      />
    );
  }
  if (isSuggested) {
    return <span className="text-amber-400 text-[9px] font-bold">AQUÍ</span>;
  }

  const { fila, columna } = posicionVisibleCamara(coord);
  const labelColor = modoReorganizar ? 'text-amber-500/70' : 'text-gray-700';

  return (
    <div className="w-full h-full min-w-0 min-h-0 flex flex-col items-center justify-center gap-1 p-1.5 select-none pointer-events-none">
      <span className={`text-[10px] leading-none shrink-0 ${labelColor}`}>{fila}{columna}</span>
      {zona === 'barriles' && (
        <img draggable={false} src="/barril-euro.svg" alt="" className="w-7 h-9 max-w-[55%] max-h-[55%] object-contain shrink-0 opacity-10" />
      )}
      {zona === 'latas' && (
        <img draggable={false} src="/lata.svg" alt="" className="w-6 h-9 max-w-[50%] max-h-[55%] object-contain shrink-0 opacity-10" />
      )}
    </div>
  );
}

interface EmptyCellProps {
  coord: CellCoord;
  zona: Zona;
  isSuggested: boolean;
  esGhostTarget: boolean;
  celdaIncompatible: boolean;
  drag: DragContext;
  dropHandlers: DropEventHandlers;
  onEmptyCellClick?: (row: number, col: number) => void;
}

const canClickEmptyCell = (props: EmptyCellProps): boolean => {
  if (props.celdaIncompatible) return false;
  return Boolean(props.drag.modoReorganizar && props.onEmptyCellClick);
};

function EmptyCell(props: EmptyCellProps) {
  const { coord, zona, isSuggested, esGhostTarget, celdaIncompatible, drag, dropHandlers, onEmptyCellClick } = props;
  const borderClass = getEmptyCellBorderClass({
    isSuggested,
    esGhostTarget,
    celdaIncompatible,
    modoReorganizar: drag.modoReorganizar,
  });
  const cellClass = `w-full h-full min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center transition-all ${ZONA_STYLES[zona].cellBg} ${borderClass}`;
  const content = (
    <EmptyCellContent
      coord={coord}
      zona={zona}
      isSuggested={isSuggested}
      esGhostTarget={esGhostTarget}
      modoReorganizar={drag.modoReorganizar}
      draggingPallet={drag.draggingPallet}
    />
  );

  if (canClickEmptyCell(props)) {
    return (
      <button
        type="button"
        data-camara-row={coord.row}
        data-camara-col={coord.col}
        onClick={() => onEmptyCellClick?.(coord.row, coord.col)}
        className={cellClass}
        {...dropHandlers}
      >
        {content}
      </button>
    );
  }

  return (
    <div data-camara-row={coord.row} data-camara-col={coord.col} className={cellClass} {...dropHandlers}>
      {content}
    </div>
  );
}

function GhostStackLevel({ pallet }: { pallet: Pallet }) {
  const imgSize = pallet.envase === 'Lata' ? 'h-[60%] w-auto' : 'h-[75%] w-auto';
  return (
    <div className="relative w-full h-full min-h-0 min-w-0 rounded-[4px] border-2 border-dashed border-amber-400 bg-amber-500/10 opacity-70 flex items-center justify-center overflow-hidden">
      <span className="absolute top-0.5 left-0.5 z-10 px-1 rounded-sm text-[10px] font-bold leading-tight bg-amber-400 text-black">
        N{pallet.posicion.nivel}
      </span>
      <img draggable={false} src={palletIcon(pallet)} alt="" className={`object-contain ${imgSize} opacity-50`} />
    </div>
  );
}

interface PalletStackLevelProps {
  pallet: Pallet;
  nivelFallback: number;
  compacto: boolean;
  estadoNivel: FIFOStatus | null;
  drag: DragContext;
  palette: CamaraCellPalette;
  search: CamaraCellSearch;
  options: CamaraCellDisplayOptions;
  handlers: CamaraCellHandlers;
  onSelect: (pallet: Pallet) => void;
}

interface LevelVisualFlags {
  coincideLote: boolean;
  marcadoMulti: boolean;
  nivelSeleccionado: boolean;
  styleRgb: ColorPalette;
}

interface StackAriaInput {
  pallet: Pallet;
  nivel: number;
  coincide: boolean;
  marcadoMulti: boolean;
}

const getStackLevelHighlightClass = (flags: LevelVisualFlags): string => {
  if (flags.coincideLote) return 'z-10 lote-pulso';
  if (flags.marcadoMulti) return 'z-10 ring-2 ring-amber-400 ring-offset-1 ring-offset-[#1a1a1a]';
  if (flags.nivelSeleccionado) return 'ring-2 ring-white ring-offset-1 ring-offset-[#1a1a1a]';
  return '';
};

const getStackLevelStyle = (flags: LevelVisualFlags): React.CSSProperties => ({
  backgroundColor: flags.nivelSeleccionado ? '#000000' : flags.styleRgb.bg,
  borderColor: flags.marcadoMulti ? '#f59e0b' : flags.styleRgb.border,
  ...(flags.coincideLote && { outline: '3px solid #22d3ee', outlineOffset: '2px', boxShadow: '0 0 14px #22d3ee66' }),
});

const esBarrilEuro = (pallet: Pallet): boolean =>
  (pallet.envaseNombre ?? '').toLowerCase().includes('euro');

const getStackImgSize = (pallet: Pallet, compacto: boolean): string => {
  if (compacto) {
    if (pallet.envase === 'Lata') return 'h-[78%] max-h-7 w-auto';
    if (esBarrilEuro(pallet)) {
      return 'h-[88%] max-h-9 w-auto scale-[1.32] drop-shadow-[0_0_0.85px_rgba(255,255,255,0.75)]';
    }
    return 'h-[86%] max-h-8 w-auto drop-shadow-[0_0_0.7px_rgba(255,255,255,0.55)]';
  }
  if (pallet.envase === 'Lata') return 'w-[44%] h-[44%]';
  if (esBarrilEuro(pallet)) {
    return 'w-[66%] h-[66%] scale-[1.3] drop-shadow-[0_0_0.85px_rgba(255,255,255,0.75)]';
  }
  return 'w-[60%] h-[60%] drop-shadow-[0_0_0.7px_rgba(255,255,255,0.55)]';
};

const buildStackAriaLabel = ({ pallet, nivel, coincide, marcadoMulti }: StackAriaInput): string => {
  const parts = [`Pallet ${pallet.id}, lote ${pallet.lote}, ${pallet.estilo}, nivel ${nivel}`];
  if (coincide) parts.push('coincide con la búsqueda');
  if (marcadoMulti) parts.push('seleccionado');
  return parts.join(', ');
};

interface CheckBadgeProps {
  visible: boolean;
  marcadoMulti: boolean;
  compact?: boolean;
}

function SelectionCheckBadge({ visible, marcadoMulti, compact = false }: CheckBadgeProps) {
  if (!visible) return null;
  const tone = marcadoMulti ? 'bg-amber-400 text-black' : 'bg-cyan-200 text-cyan-950';
  const pos = compact ? 'bottom-0.5 right-0.5 p-0.5' : 'bottom-1 right-1 z-10 p-1';
  return (
    <span aria-hidden="true" className={`absolute rounded-full ${pos} ${tone}`}>
      <Check size={compact ? 12 : 14} strokeWidth={3} />
    </span>
  );
}

const getTouchDragClass = (drag: DragContext): string =>
  (drag.modoReorganizar ? 'touch-none select-none' : '');

const getLoteTextColor = (coincide: boolean): string =>
  (coincide ? 'text-white' : 'text-gray-400');

const getStackLayoutClass = (compacto: boolean): string =>
  (compacto ? 'flex-row pl-6 pr-1 gap-1.5' : 'flex-col');

function PalletStackLevel({
  pallet,
  nivelFallback,
  compacto,
  estadoNivel,
  drag,
  palette,
  search,
  options,
  handlers,
  onSelect,
}: PalletStackLevelProps) {
  const nivel = pallet.posicion.nivel ?? nivelFallback;
  const marcadoMulti = options.selectedPalletIds.includes(pallet.id);
  const nivelSeleccionado = options.selectedPallet?.id === pallet.id || marcadoMulti;
  const coincideLote = search.lotesResaltados.includes(pallet.lote);
  const styleRgb = palette.rgb(pallet.estilo);
  const visualFlags: LevelVisualFlags = { coincideLote, marcadoMulti, nivelSeleccionado, styleRgb };
  const opacityClass = getPalletOpacityClass({
    isDragging: drag.draggingPallet?.id === pallet.id,
    hasSearch: Boolean(search.loteResaltado),
    matchesSearch: coincideLote,
  });
  const highlightClass = getStackLevelHighlightClass(visualFlags);
  const loteTextColor = getLoteTextColor(coincideLote);
  const touchDragClass = getTouchDragClass(drag);
  const layoutClass = getStackLayoutClass(compacto);

  return (
    <button
      type="button"
      aria-label={buildStackAriaLabel({ pallet, nivel, coincide: coincideLote, marcadoMulti })}
      data-lote-coincidente={coincideLote || undefined}
      style={getStackLevelStyle(visualFlags)}
      onClick={() => onSelect(pallet)}
      draggable={drag.modoReorganizar}
      onDragStart={(e) => startPalletDrag(e, pallet, styleRgb, handlers.onPalletDragStart)}
      onDragEnd={() => handlers.onCellDragLeave?.()}
      onTouchStart={(e) => handlers.onPalletTouchStart?.(e, pallet, styleRgb)}
      className={`relative w-full h-full min-h-0 min-w-0 overflow-hidden rounded-[4px] border flex items-center justify-center transition-all hover:scale-[1.02] hover:z-10 active:scale-95 ${layoutClass} ${touchDragClass} ${highlightClass} ${opacityClass}`}
    >
      <SelectionCheckBadge visible={coincideLote || marcadoMulti} marcadoMulti={marcadoMulti} compact />
      <span
        style={{ backgroundColor: palette.color(pallet.estilo) }}
        className="absolute top-0.5 left-0.5 z-10 px-1 rounded-sm text-[10px] font-bold leading-tight text-black"
      >
        N{nivel}
      </span>
      <img draggable={false} src={palletIcon(pallet)} alt={palletIconAlt(pallet)} className={`object-contain shrink-0 min-h-0 ${getStackImgSize(pallet, compacto)}`} />
      <span className={`${compacto ? 'text-[10.5px]' : 'text-[10px]'} ${loteTextColor} font-semibold leading-none truncate max-w-full px-0.5`}>
        {pallet.lote}
      </span>
      {options.showFIFOIndicator && <PalletFIFOIndicator estado={estadoNivel} />}
    </button>
  );
}

interface StackedCellProps {
  coord: CellCoord;
  displayStack: Pallet[];
  esGhostTarget: boolean;
  cellClassName: string;
  estados: Map<string, FIFOStatus | null>;
  drag: DragContext;
  palette: CamaraCellPalette;
  search: CamaraCellSearch;
  options: CamaraCellDisplayOptions;
  handlers: CamaraCellHandlers;
  dropHandlers: DropEventHandlers;
  onSelectPallet: (pallet: Pallet) => void;
}

function StackedCell({
  coord,
  displayStack,
  esGhostTarget,
  cellClassName,
  estados,
  drag,
  palette,
  search,
  options,
  handlers,
  dropHandlers,
  onSelectPallet,
}: StackedCellProps) {
  const zona = getZona(coord);
  const compacto = displayStack.length >= 3 || (displayStack.length === 2 && zona !== 'barriles');
  const nivelesDesc = displayStack.map((pallet, index) => ({ pallet, nivelFallback: index + 1 })).reverse();

  return (
    <div
      data-camara-row={coord.row}
      data-camara-col={coord.col}
      className={`${cellClassName} overflow-hidden bg-[#1a1a1a]`}
      style={{ borderColor: '#ffffff' }}
      {...dropHandlers}
    >
      <div
        className="relative z-[1] w-full h-full min-w-0 min-h-0 overflow-hidden grid gap-[3px]"
        style={{ gridTemplateRows: `repeat(${displayStack.length}, minmax(0, 1fr))` }}
      >
        {nivelesDesc.map(({ pallet, nivelFallback }) => {
          const isGhostItem = esGhostTarget && pallet.id === drag.draggingPallet?.id;
          if (isGhostItem) {
            return <GhostStackLevel key={`ghost-${pallet.id}`} pallet={pallet} />;
          }
          const coincideLote = search.lotesResaltados.includes(pallet.lote);
          const itemKey = coincideLote ? `${pallet.id}-${search.busquedaRevision}` : pallet.id;
          return (
            <PalletStackLevel
              key={itemKey}
              pallet={pallet}
              nivelFallback={nivelFallback}
              compacto={compacto}
              estadoNivel={estados.get(pallet.id) ?? null}
              drag={drag}
              palette={palette}
              search={search}
              options={options}
              handlers={handlers}
              onSelect={onSelectPallet}
            />
          );
        })}
      </div>
    </div>
  );
}

interface SinglePalletCellProps {
  coord: CellCoord;
  pallet: Pallet;
  estado: FIFOStatus;
  isSelected: boolean;
  cellClassName: string;
  drag: DragContext;
  palette: CamaraCellPalette;
  search: CamaraCellSearch;
  options: CamaraCellDisplayOptions;
  handlers: CamaraCellHandlers;
  dropHandlers: DropEventHandlers;
  onSelectPallet: (pallet: Pallet) => void;
}

interface SingleCellStyleInput {
  isSelected: boolean;
  marcadoMulti: boolean;
  topeCoincide: boolean;
  styleRgb: ColorPalette;
}

const getSingleCellStyle = ({ isSelected, marcadoMulti, topeCoincide, styleRgb }: SingleCellStyleInput): React.CSSProperties => ({
  backgroundColor: isSelected ? '#000000' : styleRgb.bg,
  borderColor: marcadoMulti ? '#f59e0b' : '#ffffff',
  boxShadow: `inset 0 0 0 2px ${styleRgb.border}${topeCoincide ? ', 0 0 18px #22d3ee66' : ''}`,
  ...(topeCoincide && { outline: '3px solid #22d3ee', outlineOffset: '3px' }),
});

const buildSingleAriaLabel = ({ pallet, coincide, marcadoMulti }: { pallet: Pallet; coincide: boolean; marcadoMulti: boolean }): string => {
  const parts = [`Pallet ${pallet.id}, lote ${pallet.lote}, ${pallet.estilo}`];
  if (coincide) parts.push('coincide con la búsqueda');
  if (marcadoMulti) parts.push('seleccionado');
  return parts.join(', ');
};

function SinglePalletCell({
  coord,
  pallet,
  estado,
  isSelected,
  cellClassName,
  drag,
  palette,
  search,
  options,
  handlers,
  dropHandlers,
  onSelectPallet,
}: SinglePalletCellProps) {
  const topeCoincide = search.lotesResaltados.includes(pallet.lote);
  const marcadoMulti = options.selectedPalletIds.includes(pallet.id);
  const styleRgb = palette.rgb(pallet.estilo);
  const opacityClass = getPalletOpacityClass({
    isDragging: drag.draggingPallet?.id === pallet.id,
    hasSearch: Boolean(search.loteResaltado),
    matchesSearch: topeCoincide,
  });
  const imgSize = getSinglePalletImageSize({ envase: pallet.envase, alertasGrandes: options.alertasGrandes });
  const touchDragClass = getTouchDragClass(drag);
  const loteTextColor = getLoteTextColor(topeCoincide);

  return (
    <button
      type="button"
      data-camara-row={coord.row}
      data-camara-col={coord.col}
      aria-label={buildSingleAriaLabel({ pallet, coincide: topeCoincide, marcadoMulti })}
      data-lote-coincidente={topeCoincide || undefined}
      style={getSingleCellStyle({ isSelected, marcadoMulti, topeCoincide, styleRgb })}
      onClick={() => onSelectPallet(pallet)}
      draggable={drag.modoReorganizar}
      onDragStart={(e) => startPalletDrag(e, pallet, styleRgb, handlers.onPalletDragStart)}
      onDragEnd={() => handlers.onCellDragLeave?.()}
      onTouchStart={(e) => handlers.onPalletTouchStart?.(e, pallet, styleRgb)}
      className={`${cellClassName} ${touchDragClass} ${topeCoincide ? 'z-10 lote-pulso' : ''} ${opacityClass}`}
      {...dropHandlers}
    >
      {options.showFIFOIndicator && <PalletFIFOIndicator estado={estado} grande={options.alertasGrandes} />}
      <SelectionCheckBadge visible={topeCoincide || marcadoMulti} marcadoMulti={marcadoMulti} />
      <div className="relative z-[1] w-full h-full min-w-0 min-h-0 overflow-hidden flex flex-col items-center justify-center gap-0.5">
        <img
          draggable={false}
          src={palletIcon(pallet)}
          alt={palletIconAlt(pallet)}
          className={`object-contain shrink-0 min-h-0 max-w-[96px] max-h-[112px] ${imgSize}`}
        />
        <span className={`text-[10px] ${loteTextColor} font-semibold leading-none truncate max-w-full px-0.5`}>
          {pallet.lote}
        </span>
      </div>
    </button>
  );
}

const isSuggestedCell = (coord: CellCoord, suggested?: CellCoord | null): boolean =>
  suggested?.row === coord.row && suggested?.col === coord.col;

const isStackSelected = (stack: Pallet[], selectedPallet?: Pallet | null): boolean =>
  Boolean(selectedPallet && stack.some(p => p.id === selectedPallet.id));

const shouldRedirectToEmptyClick = ({ drag, options, handlers, isSelected }: {
  drag: DragContext;
  options: CamaraCellDisplayOptions;
  handlers: CamaraCellHandlers;
  isSelected: boolean;
}): boolean => {
  if (!drag.modoReorganizar || !options.selectedPallet || isSelected) return false;
  return Boolean(handlers.onEmptyCellClick);
};

interface OccupiedCellProps extends CamaraCellProps {
  esGhostTarget: boolean;
  hayEspacio: boolean;
  celdaIncompatible: boolean;
  dropHandlers: DropEventHandlers;
}

function OccupiedCell({
  coord,
  stack,
  estados,
  drag,
  palette,
  search,
  options,
  handlers,
  esGhostTarget,
  hayEspacio,
  celdaIncompatible,
  dropHandlers,
}: OccupiedCellProps) {
  const displayStack = buildDisplayStack(stack, coord, drag, esGhostTarget);
  const palletTope = displayStack[displayStack.length - 1];
  const estaApilado = displayStack.length > 1;
  const isSingleMulti = !estaApilado && options.selectedPalletIds.includes(palletTope.id);
  const isSelected = isStackSelected(stack, options.selectedPallet) || isSingleMulti;
  const cellClassName = getOccupiedCellClassName({
    estaApilado,
    isSelected,
    canPlaceHere: drag.modoReorganizar && hayEspacio,
    celdaIncompatible,
  });

  const handleSelectPallet = (pallet: Pallet) => {
    if (shouldRedirectToEmptyClick({ drag, options, handlers, isSelected })) {
      handlers.onEmptyCellClick?.(coord.row, coord.col);
      return;
    }
    handlers.onPalletClick(pallet);
  };

  if (estaApilado) {
    return (
      <StackedCell
        coord={coord}
        displayStack={displayStack}
        esGhostTarget={esGhostTarget}
        cellClassName={cellClassName}
        estados={estados}
        drag={drag}
        palette={palette}
        search={search}
        options={options}
        handlers={handlers}
        dropHandlers={dropHandlers}
        onSelectPallet={handleSelectPallet}
      />
    );
  }

  return (
    <SinglePalletCell
      coord={coord}
      pallet={palletTope}
      estado={peorEstadoStack(stack, estados)}
      isSelected={isSelected}
      cellClassName={cellClassName}
      drag={drag}
      palette={palette}
      search={search}
      options={options}
      handlers={handlers}
      dropHandlers={dropHandlers}
      onSelectPallet={handleSelectPallet}
    />
  );
}

const isCellIncompatible = (options: CamaraCellDisplayOptions, drag: DragContext, hayEspacio: boolean): boolean => {
  if (!options.resaltarDisponibles || !drag.modoReorganizar) return false;
  return Boolean(options.selectedPallet) && !hayEspacio;
};

export function CamaraCell(props: CamaraCellProps) {
  const { coord, stack, drag, options, handlers } = props;
  if (isPosicionBloqueada(coord)) {
    return (
      <BlockedCell
        coord={coord}
        modoReorganizar={drag.modoReorganizar}
        hasSelected={Boolean(options.selectedPallet)}
        onClick={handlers.onEmptyCellClick}
        onDrop={handlers.onCellDrop}
      />
    );
  }

  const zona = getZona(coord);
  const isSuggested = isSuggestedCell(coord, options.suggestedPosition);
  const esGhostTarget = esDestinoGhost(stack, coord, drag);
  const hayEspacio = tieneEspacioParaPallet(stack, coord, {
    modoReorganizar: drag.modoReorganizar,
    selectedPallet: options.selectedPallet,
  });
  const celdaIncompatible = isCellIncompatible(options, drag, hayEspacio);
  const dropHandlers = buildDropHandlers(coord, stack, drag, handlers);

  if (stack.length === 0) {
    return (
      <EmptyCell
        coord={coord}
        zona={zona}
        isSuggested={isSuggested}
        esGhostTarget={esGhostTarget}
        celdaIncompatible={celdaIncompatible}
        drag={drag}
        dropHandlers={dropHandlers}
        onEmptyCellClick={handlers.onEmptyCellClick}
      />
    );
  }

  return (
    <OccupiedCell
      {...props}
      esGhostTarget={esGhostTarget}
      hayEspacio={hayEspacio}
      celdaIncompatible={celdaIncompatible}
      dropHandlers={dropHandlers}
    />
  );
}
