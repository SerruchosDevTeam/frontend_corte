import type { ConfigFIFO, Posicion } from './types';

// ─── Reglas de negocio FIFO ──────────────────────────────────────────────────

/** Horas máximas fuera de cámara desde el envasado, por estilo. */
export const FIFO_LIMITES_HORAS: Record<string, number> = {
  Lager: 24,
  IPA: 24,
  'Ámbar': 72,
  Stout: 72,
};

/** Alerta crítica: menos de 6h restantes. */
export const ALERTA_CRITICA_HORAS = 6;

/** Alerta preventiva: menos de 12h restantes. */
export const ALERTA_PREVENTIVA_HORAS = 12;

/** Máximo de pallets apilables en una misma posición. */
export const MAX_NIVELES = 4;

/** Cámara: zona de latas y zona extra original, columna extra central y 2 de barriles. */
export const GRID_ROWS = 4;
export const GRID_COLS = 6;
export const CAMARA_CAPACIDAD = 49;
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

/** La única columna de la zona extra se identifica como columna 1. */
export const EXTRA_ZONE_LABEL = '1';

/** Posiciones bloqueadas: D1 (estante de lúpulos), D5 y D6 (no existen). */
export const POSICIONES_BLOQUEADAS: Posicion[] = [
  { row: 3, col: 0 }, // D1 — Estante de Lúpulos
  { row: 3, col: 4 }, // D5
  { row: 3, col: 5 }, // D6
];

/** Máximo de barriles apilables en posiciones específicas (override de MAX_NIVELES). */
export const MAX_NIVELES_POSICION: { pos: Posicion; max: number }[] = [
  { pos: { row: 1, col: 3 }, max: 3 }, // Extra A2
  { pos: { row: 2, col: 3 }, max: 2 }, // Extra A3
  { pos: { row: 3, col: 2 }, max: 2 }, // Extra inferior D3
];

/** D2 admite solo latas, como antes de agregar la columna extra central. */
export const POSICION_SOLO_LATAS: Posicion[] = [{ row: 3, col: 1 }];

/** Etiquetas especiales para posiciones bloqueadas. */
export const POSICION_LABELS: Record<string, string> = {
  '3-0': 'Estante de Lupulos',
};

/** Devuelve el máximo de niveles para una posición dada. */
export const maxNivelesPara = (row: number, col: number): number =>
  MAX_NIVELES_POSICION.find(p => p.pos.row === row && p.pos.col === col)?.max ?? MAX_NIVELES;

/** Temperatura de cámara: rango normal 1.0–4.0°C, alerta sobre 5.0°C. */
export const TEMP_MIN = 1.0;
export const TEMP_MAX = 4.0;
export const TEMP_ALERTA = 5.0;

/** Usuario operario actual (hasta que exista autenticación en el backend). */
export const USUARIO_ACTUAL = 'Yanet C.';

/** Configuración por defecto del sistema (espejo de la vista Configuración). */
export const DEFAULT_CONFIG: ConfigFIFO = {
  temperatura: { min: TEMP_MIN, max: TEMP_MAX, alerta: TEMP_ALERTA },
  limitesPorEstilo: FIFO_LIMITES_HORAS,
  alertas: { critico: ALERTA_CRITICA_HORAS, preventivo: ALERTA_PREVENTIVA_HORAS },
};
