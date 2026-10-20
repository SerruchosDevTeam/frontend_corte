import type { Posicion } from './types';
import { BARRILES_COL_MIN, EXTRA_COL, ROW_LABELS } from './constants';

/** Coordenadas visibles del mapa; las columnas de barriles empiezan en 1. */
export function posicionVisibleCamara({ row, col }: Posicion) {
  const extraInferior = row === 3 && col <= 2;
  const extraCentral = col === EXTRA_COL;
  const barriles = col >= BARRILES_COL_MIN;
  return {
    zona: extraInferior ? 'Extra inferior' : extraCentral ? 'Extra central' : barriles ? 'Barriles' : 'Latas',
    fila: extraInferior ? 'A' : ROW_LABELS[row],
    columna: extraCentral ? 1 : extraInferior ? col + 1 : barriles ? col - BARRILES_COL_MIN + 1 : col + 1,
  };
}

export function describirPosicionCamara(posicion: Posicion): string {
  const { zona, fila, columna } = posicionVisibleCamara(posicion);
  return `${zona} · ${fila}${columna} · Nivel ${posicion.nivel ?? 1}`;
}

/** Lista de ingresos: el API conserva el código físico de la posición. */
export function describirCodigoPosicionCamara(codigo: string): string {
  const match = /^([A-D])([1-6])$/.exec(codigo);
  if (!match) return codigo;
  const { zona, fila, columna } = posicionVisibleCamara({ row: ROW_LABELS.indexOf(match[1]), col: Number(match[2]) - 1 });
  return `${zona} · ${fila}${columna}`;
}
