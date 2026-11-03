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

/**
 * HU-13: lotes que quedarían BLOQUEADOS y romperían el orden de salida (FEFO)
 * si se mueve `palletMovido` a `destino`. Son lotes en la misma celda, en un
 * nivel inferior (tapados), que deberían salir ANTES por vencimiento/ingreso,
 * sin importar el estilo (la vida útil de cada estilo ya está en fechaVencimiento).
 */
export function lotesBloqueadosPorMovimiento(
  pallets: Pallet[],
  palletMovido: Pallet,
  destino: { row: number; col: number; nivel: number },
): Pallet[] {
  return pallets
    .filter(p =>
      p.id !== palletMovido.id &&
      p.estado === 'En Cámara' &&
      p.posicion.row === destino.row &&
      p.posicion.col === destino.col &&
      (p.posicion.nivel ?? 1) < destino.nivel &&
      compararPrioridadSalida(p, palletMovido) < 0,
    )
    .sort(compararPrioridadSalida);
}