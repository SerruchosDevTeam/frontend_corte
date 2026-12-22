import type React from 'react';
import { FIFOStatus, Pallet } from '@/lib/types';
import {
  EXTRA_COL,
  EXTRA_INFERIOR_COL_MAX,
  EXTRA_INFERIOR_ROW,
  EXTRA_ROW_MAX,
  LATAS_COL_MAX,
  LATAS_COL_MIN,
  LATAS_ROW_MAX,
  POSICIONES_BLOQUEADAS,
  POSICION_LABELS,
  ROW_LABELS,
  maxNivelesPara,
} from '@/lib/constants';
import { esPetainer, esPosicionValida, puedeApilar } from '@/lib/apilado';
import { palletIcon } from '@/lib/envase-icon';
import { posicionVisibleCamara } from '@/lib/posiciones-camara';

export type Zona = 'barriles' | 'latas' | 'multiuso';

export interface CellCoord {
  row: number;
  col: number;
}

export interface DragPreviewDestino extends CellCoord {
  nivel: number;
}

export interface ColorPalette {
  bg: string;
  border: string;
}

export interface DragContext {
  modoReorganizar: boolean;
  draggingPallet: Pallet | null;
  dragPreviewDestino: DragPreviewDestino | null;
}

export interface ReorganizarSelection {
  modoReorganizar: boolean;
  selectedPallet?: Pallet | null;
}

export interface EmptyCellVisual {
  isSuggested: boolean;
  esGhostTarget: boolean;
  celdaIncompatible: boolean;
  modoReorganizar: boolean;
}

export interface OccupiedCellVisual {
  estaApilado: boolean;
  isSelected: boolean;
  canPlaceHere: boolean;
  celdaIncompatible: boolean;
}

export interface PalletOpacityState {
  isDragging: boolean;
  hasSearch: boolean;
  matchesSearch: boolean;
}

export interface SingleImageConfig {
  envase: Pallet['envase'];
  alertasGrandes: boolean;
}

export const ZONA_STYLES: Record<Zona, { cellBg: string; border: string; label: string }> = {
  barriles: { cellBg: 'bg-blue-500/[0.03]', border: 'border-white/30 border-dashed', label: 'Zona Barriles' },
  latas: { cellBg: 'bg-green-500/[0.03]', border: 'border-white/30 border-dashed', label: 'Zona Latas' },
  multiuso: { cellBg: 'bg-amber-500/[0.03]', border: 'border-white/30 border-dashed', label: 'Zona Extra' },
};

const isExtraCentral = (coord: CellCoord): boolean =>
  coord.col === EXTRA_COL && coord.row <= EXTRA_ROW_MAX;

const isExtraInferior = (coord: CellCoord): boolean =>
  coord.row === EXTRA_INFERIOR_ROW && coord.col <= EXTRA_INFERIOR_COL_MAX;

const isZonaLatas = (coord: CellCoord): boolean => {
  if (coord.row > LATAS_ROW_MAX) return false;
  return coord.col >= LATAS_COL_MIN && coord.col <= LATAS_COL_MAX;
};

export const getZona = (coord: CellCoord): Zona => {
  if (isExtraCentral(coord)) return 'multiuso';
  if (isExtraInferior(coord)) return 'multiuso';
  if (isZonaLatas(coord)) return 'latas';
  return 'barriles';
};

export const isPosicionBloqueada = (coord: CellCoord): boolean =>
  POSICIONES_BLOQUEADAS.some(p => p.row === coord.row && p.col === coord.col);

export const getBloqueadaLabel = (coord: CellCoord): string =>
  POSICION_LABELS[`${coord.row}-${coord.col}`] ?? `${ROW_LABELS[coord.row]}${coord.col + 1}`;

export const buildStacksMap = (enCamara: Pallet[]): Map<string, Pallet[]> => {
  const cells = new Map<string, Pallet[]>();
  for (const pallet of enCamara) {
    const key = `${pallet.posicion.row}:${pallet.posicion.col}`;
    const stack = cells.get(key) ?? [];
    stack.push(pallet);
    cells.set(key, stack);
  }
  for (const stack of cells.values()) {
    stack.sort((a, b) => (a.posicion.nivel ?? 1) - (b.posicion.nivel ?? 1));
  }
  return cells;
};

const combinarEstadoFIFO = (actual: FIFOStatus, siguiente?: FIFOStatus | null): FIFOStatus => {
  if (actual === 'critico' || siguiente === 'critico') return 'critico';
  if (actual === 'preventivo' || siguiente === 'preventivo') return 'preventivo';
  return 'activo';
};

export const peorEstadoStack = (stack: Pallet[], estados: Map<string, FIFOStatus | null>): FIFOStatus =>
  stack.reduce<FIFOStatus>((peor, p) => combinarEstadoFIFO(peor, estados.get(p.id)), 'activo');

export const tieneEspacioParaPallet = (
  stack: Pallet[],
  coord: CellCoord,
  selection: ReorganizarSelection,
): boolean => {
  if (stack.length >= maxNivelesPara(coord.row, coord.col)) return false;
  if (!selection.modoReorganizar || !selection.selectedPallet) return true;
  if (stack.some(p => p.envase === 'Petainer')) return false;
  if (!esPosicionValida(coord.row, coord.col, selection.selectedPallet.envase)) return false;
  return puedeApilar(stack, selection.selectedPallet, coord.row, coord.col);
};

const matchesPreviewCoord = (coord: CellCoord, preview: DragPreviewDestino): boolean =>
  preview.row === coord.row && preview.col === coord.col;

export const esDestinoGhost = (
  stack: Pallet[],
  coord: CellCoord,
  drag: DragContext,
): boolean => {
  if (!drag.modoReorganizar) return false;
  if (!drag.draggingPallet || !drag.dragPreviewDestino) return false;
  if (!matchesPreviewCoord(coord, drag.dragPreviewDestino)) return false;
  if (stack.some(p => p.id === drag.draggingPallet!.id)) return false;
  if (!esPosicionValida(coord.row, coord.col, drag.draggingPallet.envase)) return false;
  return puedeApilar(stack, drag.draggingPallet, coord.row, coord.col);
};

export const buildDisplayStack = (
  stack: Pallet[],
  coord: CellCoord,
  drag: DragContext,
  esGhostTarget: boolean,
): Pallet[] => {
  if (!esGhostTarget) return stack;
  const { draggingPallet, dragPreviewDestino } = drag;
  if (!draggingPallet || !dragPreviewDestino) return stack;
  const ghostNivel = Math.min(dragPreviewDestino.nivel, stack.length + 1);
  const ghostPallet: Pallet = {
    ...draggingPallet,
    posicion: { ...draggingPallet.posicion, row: coord.row, col: coord.col, nivel: ghostNivel },
  };
  return [...stack, ghostPallet].sort((a, b) => (a.posicion.nivel ?? 1) - (b.posicion.nivel ?? 1));
};

const esEnvaseDeNivelUnico = (pallet: Pallet | null): boolean => {
  if (!pallet) return false;
  return pallet.envase === 'Lata' || esPetainer(pallet);
};

export interface NivelPorYInput {
  clientY: number;
  rect: DOMRect;
  stack: Pallet[];
  coord: CellCoord;
  draggingPallet: Pallet | null;
}

export const calcularNivelPorY = ({ clientY, rect, stack, coord, draggingPallet }: NivelPorYInput): number => {
  const nivelMax = Math.min(stack.length + 1, maxNivelesPara(coord.row, coord.col));
  if (esEnvaseDeNivelUnico(draggingPallet)) return nivelMax;
  const frac = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
  const zonaNivel = Math.min(Math.floor(frac * nivelMax), nivelMax - 1);
  return nivelMax - zonaNivel;
};

export const calcularNivelDrop = (
  e: React.DragEvent,
  stack: Pallet[],
  coord: CellCoord,
  draggingPallet: Pallet | null,
): number => calcularNivelPorY({
  clientY: e.clientY,
  rect: e.currentTarget.getBoundingClientRect(),
  stack,
  coord,
  draggingPallet,
});

export const createDragImage = (pallet: Pallet, c: ColorPalette): HTMLElement => {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:64px;height:72px;border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,0.5);';
  el.style.background = c.bg;
  el.style.border = `2px solid ${c.border}`;

  const label = document.createElement('span');
  const posicion = posicionVisibleCamara(pallet.posicion);
  label.textContent = `${posicion.fila}${posicion.columna} · N${pallet.posicion.nivel ?? 1}`;
  label.style.cssText = `position:absolute;top:2px;left:3px;font-size:8px;font-weight:700;color:${c.border};z-index:2;`;
  el.appendChild(label);

  const img = document.createElement('img');
  img.src = palletIcon(pallet);
  img.style.cssText = 'width:44px;height:44px;object-fit:contain;opacity:0.95;margin-top:4px;';
  el.appendChild(img);

  document.body.appendChild(el);
  return el;
};

export const startPalletDrag = (
  e: React.DragEvent,
  pallet: Pallet,
  palette: ColorPalette,
  onPalletDragStart?: (pallet: Pallet) => void,
): void => {
  e.dataTransfer.setData('text/plain', pallet.id);
  e.dataTransfer.effectAllowed = 'move';
  onPalletDragStart?.(pallet);
  const ghost = createDragImage(pallet, palette);
  e.dataTransfer.setDragImage(ghost, 32, 36);
  requestAnimationFrame(() => ghost.remove());
};

export const getEmptyCellBorderClass = (visual: EmptyCellVisual): string => {
  if (visual.isSuggested) return 'bg-amber-500/20 border-2 border-amber-400 animate-pulse';
  if (visual.esGhostTarget) return 'bg-amber-500/20 border-2 border-amber-400';
  if (visual.celdaIncompatible) return 'border border-[#242424] opacity-25 cursor-not-allowed';
  if (visual.modoReorganizar) return 'border border-dashed border-amber-500/50 hover:bg-amber-500/15 cursor-pointer';
  return 'border-2 border-white';
};

export const getOccupiedCellClassName = (visual: OccupiedCellVisual): string => {
  const padding = visual.estaApilado ? 'p-[3px]' : 'p-1.5';
  const selectedRing = !visual.estaApilado && visual.isSelected
    ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-[#1a1a1a] scale-[1.03]'
    : '';
  const reorganizeOutline = visual.canPlaceHere ? 'outline outline-1 outline-offset-1 outline-amber-500/50' : '';
  const incompatibleClass = visual.celdaIncompatible ? 'opacity-30' : '';
  return `relative w-full h-full min-w-0 min-h-0 border-2 rounded-lg ${padding} flex flex-col items-center justify-center transition-all hover:scale-105 active:scale-95 ${selectedRing} ${reorganizeOutline} ${incompatibleClass}`;
};

export const getSinglePalletImageSize = (config: SingleImageConfig): string => {
  const isLata = config.envase === 'Lata';
  if (config.alertasGrandes) return isLata ? 'w-[55%] h-[55%]' : 'w-[65%] h-[65%]';
  return isLata ? 'w-[45%] h-[45%]' : 'w-[55%] h-[55%]';
};

export const getPalletOpacityClass = (state: PalletOpacityState): string => {
  if (state.isDragging) return 'opacity-40';
  if (state.hasSearch && !state.matchesSearch) return 'opacity-35';
  return '';
};

export const scrollToLoteMatches = (gridEl: HTMLDivElement | null): void => {
  const coincidencias = Array.from(gridEl?.querySelectorAll<HTMLElement>('[data-lote-coincidente="true"]') ?? []);
  const contenedor = gridEl?.closest('main');
  if (!coincidencias.length || !contenedor) return;

  const rects = coincidencias.map(el => el.getBoundingClientRect());
  const top = Math.min(...rects.map(r => r.top));
  const bottom = Math.max(...rects.map(r => r.bottom));
  const vista = contenedor.getBoundingClientRect();
  const primera = rects[0];
  const cabeCompleto = bottom - top <= contenedor.clientHeight - 48;
  const centro = cabeCompleto ? (top + bottom) / 2 : (primera.top + primera.bottom) / 2;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  contenedor.scrollBy({
    top: centro - vista.top - contenedor.clientHeight / 2,
    behavior: reducedMotion ? 'instant' : 'smooth',
  });
};
