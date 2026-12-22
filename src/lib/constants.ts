import type { Posicion } from './types';

/** Máximo de pallets apilables en una misma posición. */
export const MAX_NIVELES = 4;

/** Cámara: zona de latas y zona extra original, columna extra central y 2 de barriles. */
export const GRID_ROWS = 4;
export const GRID_COLS = 6;
export const CAMARA_CAPACIDAD = 47;
export const ROW_LABELS = ['A', 'B', 'C', 'D'];

// ─── Zonas por tipo de envase ────────────────────────────────────────────────
/** Latas: columnas 1-3 (índices 0-2), filas A-C. */
export const LATAS_COL_MIN = 0;
export const LATAS_COL_MAX = 2;
/** Latas en las filas A-C (índices 0-2). */
export const LATAS_ROW_MAX = 2;
/** Barriles: columnas 5-6 (índices 4-5), filas A-C. */
export const BARRILES_COL_MIN = 4;
export const BARRILES_COL_MAX = 5;
/** Zona extra mixta: columna 4 (índice 3), filas A-D (índices 0-3). */
export const EXTRA_COL = 3;
export const EXTRA_ROW_MIN = 0;
export const EXTRA_ROW_MAX = 3;

/** Zona Extra original bajo latas: fila D, posiciones D2 y D3 (D1 bloqueada). */
export const EXTRA_INFERIOR_ROW = 3;
export const EXTRA_INFERIOR_COL_MIN = 0;
export const EXTRA_INFERIOR_COL_MAX = 2;

/** La columna de la zona extra central corresponde a la columna oficial 4 (A4–D4). */
export const EXTRA_ZONE_LABEL = '4';

/** Posiciones bloqueadas: D1 (estante de lúpulos), D5 y D6 (no existen). */
export const POSICIONES_BLOQUEADAS: Posicion[] = [
  { row: 3, col: 0 }, // D1 — Estante de Lúpulos
  { row: 3, col: 4 }, // D5
  { row: 3, col: 5 }, // D6
];

/** Máximo de barriles apilables en posiciones específicas (override de MAX_NIVELES, HU-05/06 CA-04). */
export const MAX_NIVELES_POSICION: { pos: Posicion; max: number }[] = [
  { pos: { row: 1, col: 3 }, max: 3 }, // B4
  { pos: { row: 2, col: 3 }, max: 2 }, // C4
  { pos: { row: 3, col: 3 }, max: 2 }, // D4 (máx. 2 niveles)
  { pos: { row: 3, col: 2 }, max: 2 }, // D3 auxiliar
];

/** D2 admite solo latas, como antes de agregar la columna extra central. */
export const POSICION_SOLO_LATAS: Posicion[] = [{ row: 3, col: 1 }];

/** Etiquetas especiales para posiciones bloqueadas. */
export const POSICION_LABELS: Record<string, string> = {
  '3-0': 'Estante de Lúpulos',
};

/** Devuelve el máximo de niveles para una posición dada. */
export const maxNivelesPara = (row: number, col: number): number =>
  MAX_NIVELES_POSICION.find(p => p.pos.row === row && p.pos.col === col)?.max ?? MAX_NIVELES;
