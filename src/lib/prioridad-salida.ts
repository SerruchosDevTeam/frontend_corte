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
