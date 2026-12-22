import type React from 'react';
import { useCallback, useEffect, useRef } from 'react';
import type { Pallet } from '@/lib/types';
import {
  CellCoord,
  ColorPalette,
  calcularNivelPorY,
  createDragImage,
} from './camaraGridHelpers';

export interface TouchDragTarget extends CellCoord {
  nivel: number;
}

export interface UseTouchPalletDragInput {
  modoReorganizar: boolean;
  stacks: Map<string, Pallet[]>;
  onPalletDragStart?: (pallet: Pallet) => void;
  onCellDragOver?: (row: number, col: number, nivel: number) => void;
  onCellDragLeave?: () => void;
  onCellDrop?: (row: number, col: number, nivel: number) => void;
}

const DRAG_THRESHOLD_PX = 8;

function createFloatingGhost(pallet: Pallet, palette: ColorPalette, x: number, y: number): HTMLElement {
  const ghost = createDragImage(pallet, palette);
  ghost.style.top = `${y - 36}px`;
  ghost.style.left = `${x - 32}px`;
  ghost.style.zIndex = '9999';
  ghost.style.pointerEvents = 'none';
  ghost.style.opacity = '0.92';
  return ghost;
}

function positionGhost(ghost: HTMLElement | null, x: number, y: number) {
  if (!ghost) return;
  ghost.style.left = `${x - 32}px`;
  ghost.style.top = `${y - 36}px`;
}

function findCellUnderPoint(x: number, y: number): { coord: CellCoord; rect: DOMRect } | null {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-camara-row][data-camara-col]');
  if (!el) return null;
  const row = Number(el.dataset.camaraRow);
  const col = Number(el.dataset.camaraCol);
  if (!Number.isInteger(row) || !Number.isInteger(col)) return null;
  return { coord: { row, col }, rect: el.getBoundingClientRect() };
}

function resolveTouchTarget(
  touch: Touch,
  pallet: Pallet,
  stacks: Map<string, Pallet[]>,
): TouchDragTarget | null {
  const hit = findCellUnderPoint(touch.clientX, touch.clientY);
  if (!hit) return null;
  const stack = stacks.get(`${hit.coord.row}:${hit.coord.col}`) ?? [];
  const nivel = calcularNivelPorY({
    clientY: touch.clientY,
    rect: hit.rect,
    stack,
    coord: hit.coord,
    draggingPallet: pallet,
  });
  return { ...hit.coord, nivel };
}

interface TouchSessionState {
  startX: number;
  startY: number;
  dragging: boolean;
  ghost: HTMLElement | null;
  lastTarget: TouchDragTarget | null;
}

function exceededDragThreshold(touch: Touch, state: TouchSessionState): boolean {
  const dx = touch.clientX - state.startX;
  const dy = touch.clientY - state.startY;
  return Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX;
}

export function useTouchPalletDrag(input: UseTouchPalletDragInput) {
  const inputRef = useRef(input);
  inputRef.current = input;
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => () => { cleanupRef.current?.(); }, []);

  return useCallback((e: React.TouchEvent, pallet: Pallet, palette: ColorPalette) => {
    const current = inputRef.current;
    if (!current.modoReorganizar || !current.onCellDrop) return;
    if (e.touches.length !== 1) return;

    cleanupRef.current?.();
    const initial = e.touches[0];
    const state: TouchSessionState = {
      startX: initial.clientX,
      startY: initial.clientY,
      dragging: false,
      ghost: null,
      lastTarget: null,
    };

    const cleanup = () => {
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onCancel);
      state.ghost?.remove();
      state.ghost = null;
      cleanupRef.current = null;
    };

    const onMove = (ev: TouchEvent) => {
      const touch = ev.touches[0];
      if (!touch) return;
      if (!state.dragging) {
        if (!exceededDragThreshold(touch, state)) return;
        state.dragging = true;
        inputRef.current.onPalletDragStart?.(pallet);
        state.ghost = createFloatingGhost(pallet, palette, touch.clientX, touch.clientY);
      }
      ev.preventDefault();
      positionGhost(state.ghost, touch.clientX, touch.clientY);
      const target = resolveTouchTarget(touch, pallet, inputRef.current.stacks);
      state.lastTarget = target;
      if (target) inputRef.current.onCellDragOver?.(target.row, target.col, target.nivel);
      else inputRef.current.onCellDragLeave?.();
    };

    const onEnd = (ev: TouchEvent) => {
      const wasDragging = state.dragging;
      const target = state.lastTarget;
      cleanup();
      if (!wasDragging) return;
      ev.preventDefault();
      if (target) inputRef.current.onCellDrop?.(target.row, target.col, target.nivel);
      inputRef.current.onCellDragLeave?.();
    };

    const onCancel = () => {
      cleanup();
      inputRef.current.onCellDragLeave?.();
    };

    cleanupRef.current = cleanup;
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd, { passive: false });
    window.addEventListener('touchcancel', onCancel);
  }, []);
}
