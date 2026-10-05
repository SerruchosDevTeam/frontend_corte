import { Pallet, TipoEnvase } from './types';
import { GRID_COLS, GRID_ROWS } from './constants';
import { esPosicionValida, puedeApilar } from './apilado';

// ─── Reglas del registro de ingreso (US-04) ─────────────────────────────────
// El backend vuelve a validar todo; aquí solo se adelanta la respuesta al usuario.

/** Código de lote AA-NNN: año de producción y número de cocción (DPO-007). */
export const FORMATO_LOTE = /^\d{2}-\d{3}$/;

export const esLoteValido = (lote: string) => FORMATO_LOTE.test(lote.trim());

/** Fecha local de hoy como YYYY-MM-DD (valor del input date). */
export const hoyLocal = (ahora = new Date()): string =>
  `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`;

/** Fecha de envasado YYYY-MM-DD real y no futura. */
export const esFechaEnvasadoValida = (fecha: string, hoy = hoyLocal()) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha > hoy) return false;
  const [y, m, d] = fecha.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10) === fecha;
};

/**
 * Sugiere la celda para un pallet nuevo: prefiere torres vacías, vecinas del mismo
 * estilo, las filas del fondo y las columnas centrales. Solo cuenta pallets en cámara.
 */
export const sugerirUbicacion = (estilo: string, envase: TipoEnvase, pallets: Pallet[], maxNiveles?: number): { row: number; col: number } | null => {
  const enCamara = pallets.filter(p => p.estado === 'En Cámara');
  const candidates: Array<{ row: number; col: number; score: number }> = [];
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      if (!esPosicionValida(row, col, envase)) continue;
      const stack = enCamara.filter(p => p.posicion.row === row && p.posicion.col === col);
      if (!puedeApilar(stack, { envase }, row, col, maxNiveles)) continue;
      let score = 0;
      if (stack.length === 0) score += 20;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = row + dr, nc = col + dc;
        if (nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < GRID_COLS) {
          const neighbor = enCamara.find(p => p.posicion.row === nr && p.posicion.col === nc);
          if (neighbor?.estilo === estilo) score += 10;
        }
      }
      score += (GRID_ROWS - 1 - row) * 3;
      score += (2 - Math.abs(col - 2));
      candidates.push({ row, col, score });
    }
  }
  if (!candidates.length) return null;
  const { row, col } = candidates.sort((a, b) => b.score - a.score)[0];
  return { row, col };
};

/**
 * Formatea una fecha de calendario (envasado, vencimiento) que llega como medianoche UTC.
 * Se lee en UTC para no mostrar el día anterior en Chile (H-13).
 */
export const formatearFechaCalendario = (iso: string, opciones: Intl.DateTimeFormatOptions = {}) =>
  new Date(iso).toLocaleDateString('es-CL', { ...opciones, timeZone: 'UTC' });
