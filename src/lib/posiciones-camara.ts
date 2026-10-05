import type { Posicion } from './types';
import { BARRILES_COL_MIN, EXTRA_ZONE_LABEL, MULTI_USO_ROW, ROW_LABELS } from './constants';

/** Coordenadas visibles del mapa; las columnas de barriles empiezan en 1. */
export function posicionVisibleCamara({ row, col }: Posicion) {
  const extra = row === MULTI_USO_ROW && col < BARRILES_COL_MIN;
  const barriles = col >= BARRILES_COL_MIN;
  return {
    zona: extra ? 'Extra' : barriles ? 'Barriles' : 'Latas',
    fila: extra ? EXTRA_ZONE_LABEL : ROW_LABELS[row],
    columna: barriles ? col - BARRILES_COL_MIN + 1 : col + 1,
  };
}

export function describirPosicionCamara(posicion: Posicion): string {
  const { zona, fila, columna } = posicionVisibleCamara(posicion);
  return `${zona} · ${fila}${columna} · Nivel ${posicion.nivel ?? 1}`;
}

/** Dónde está el pallet: en el patio, en su posición de la cámara o ya fuera de la planta. */
export function describirUbicacion(pallet: { estado: string; posicion: Posicion }): string {
  if (pallet.estado === 'Patio') return 'Patio · esperando ubicación';
  if (pallet.estado === 'En Cámara') return describirPosicionCamara(pallet.posicion);
  return 'Fuera de Cámara';
}

/** Lista de ingresos: el API conserva el código físico de la posición. */
export function describirCodigoPosicionCamara(codigo: string): string {
  const match = /^([A-D])([1-6])$/.exec(codigo);
  if (!match) return codigo;
  const { zona, fila, columna } = posicionVisibleCamara({ row: ROW_LABELS.indexOf(match[1]), col: Number(match[2]) - 1 });
  return `${zona} · ${fila}${columna}`;
}
