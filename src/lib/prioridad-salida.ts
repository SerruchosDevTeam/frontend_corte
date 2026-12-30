import type { Pallet } from './types';

const fecha = (value?: string) => {
  const time = value ? Date.parse(value.slice(0, 10)) : NaN;
  return Number.isFinite(time) ? time : Infinity;
};

/** Primero en vencer; a igual vencimiento, primero en ingresar. */
export function compararPrioridadSalida(a: Pallet, b: Pallet): number {
  for (const campo of ['fechaVencimiento', 'fechaIngreso'] as const) {
    const x = fecha(a[campo]);
    const y = fecha(b[campo]);
    if (x !== y) return x < y ? -1 : 1;
  }
  return Number(a.id) - Number(b.id);
}

export const precedeSalida = (a: Pallet, b: Pallet) =>
  a.id !== b.id && a.estado === 'En Cámara' && a.estilo === b.estilo && compararPrioridadSalida(a, b) < 0;

/**
 * HU-13 (CA-01, CA-02, CA-06, CA-08): detecta los pallets en la celda destino
 * (en niveles inferiores) que deberían salir ANTES por vencimiento (FEFO) y
 * quedarían bloqueados debajo al ubicar `palletMovido` en `destino`.
 */
export function lotesBloqueadosPorMovimiento(
  pallets: Pallet[],
  palletMovido: Pallet,
  destino: { row: number; col: number; nivel: number },
): Pallet[] {
  if (destino.nivel <= 1) return [];
  return pallets
    .filter(
      p =>
        p.id !== palletMovido.id &&
        p.estado === 'En Cámara' &&
        p.posicion.row === destino.row &&
        p.posicion.col === destino.col &&
        (p.posicion.nivel ?? 1) < destino.nivel &&
        compararPrioridadSalida(p, palletMovido) < 0,
    )
    .sort(compararPrioridadSalida);
}
