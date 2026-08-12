import type { ConfigFIFO } from './types';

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
export const GRID_ROWS = 5;
export const GRID_COLS = 5;
export const CAMARA_CAPACIDAD = GRID_ROWS * GRID_COLS * MAX_NIVELES;
export const ROW_LABELS = ['A', 'B', 'C', 'D', 'E'];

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
