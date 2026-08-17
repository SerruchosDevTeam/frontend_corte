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

/** Cámara: grid 5×5 posiciones, con hasta MAX_NIVELES pallets apilados por posición. */
export const GRID_ROWS = 4;
export const GRID_COLS = 6;
export const CAMARA_CAPACIDAD = GRID_ROWS * GRID_COLS * MAX_NIVELES;
export const ROW_LABELS = ['A', 'B', 'C', 'D'];

// ─── Zonas por tipo de envase ────────────────────────────────────────────────
/** Lata solo en columnas 1-3 (índices 0-2). */
export const LATAS_COL_MIN = 0;
export const LATAS_COL_MAX = 2;
/** Barril solo en columnas 4-6 (índices 3-5). */
export const BARRILES_COL_MIN = 3;
export const BARRILES_COL_MAX = 5;

/** Posiciones完全 bloqueadas (no se puede ubicar nada). */
export const POSICIONES_BLOQUEADAS: Posicion[] = [
  { row: 3, col: 0 }, // D1
];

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
