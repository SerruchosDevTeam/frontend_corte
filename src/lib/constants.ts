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

/** Cámara: grid 4×6 posiciones, con hasta MAX_NIVELES pallets apilados por posición. */
export const GRID_ROWS = 4;
export const GRID_COLS = 6;
export const CAMARA_CAPACIDAD = 45;
export const ROW_LABELS = ['A', 'B', 'C', 'D'];

// ─── Zonas por tipo de envase ────────────────────────────────────────────────
/** Lata solo en columnas 1-3 (índices 0-2). */
export const LATAS_COL_MIN = 0;
export const LATAS_COL_MAX = 2;
/** Lata solo en filas A-C (índices 0-2), excepto zona multi-uso (fila D). */
export const LATAS_ROW_MAX = 2;
/** Barril solo en columnas 4-6 (índices 3-5). */
export const BARRILES_COL_MIN = 3;
export const BARRILES_COL_MAX = 5;
/** Zona multi-uso: fila D (índice 3), columnas 1-3 (índices 0-2). */
export const MULTI_USO_ROW = 3;
export const MULTI_USO_COL_MIN = 0;
export const MULTI_USO_COL_MAX = 2;

/** Etiqueta de zona extra: empieza con 'A' (A2, A3). */
export const EXTRA_ZONE_LABEL = 'A';

/** Posiciones bloqueadas: D4, D5, D6 (no existen). */
export const POSICIONES_BLOQUEADAS: Posicion[] = [
  { row: 3, col: 0 }, // D1 — Estante de Lúpulos

  { row: 3, col: 3 }, // D4
  { row: 3, col: 4 }, // D5
  { row: 3, col: 5 }, // D6
];

/** Posiciones que solo admiten latas (D2). */
export const POSICION_SOLO_LATAS: Posicion[] = [
  { row: 3, col: 1 }, // D2
];

/** Máximo de pallets apilables por posición (override de MAX_NIVELES). */
export const MAX_NIVELES_POSICION: { pos: Posicion; max: number }[] = [
  { pos: { row: 1, col: 3 }, max: 3 }, // B1
  { pos: { row: 2, col: 3 }, max: 2 }, // C1
  { pos: { row: 3, col: 2 }, max: 2 }, // D3 (zona extra A3)
];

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
