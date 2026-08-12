import { MAX_NIVELES } from './constants';
import type { Pallet } from './types';

// Regla de apilado de la cámara:
// - Máximo MAX_NIVELES pallets por torre.
// - La Lata nunca va sobre otra Lata (no se apilan dos o más pallets de latas),
//   y la Lata siempre va en el tope: no soporta carga encima (ni otra Lata ni
//   un Barril que la aplasta). → como máximo una Lata por torre, y es la superior.
// - Un pallet de Lata sí puede ir encima de uno o más pallets de Barril.
export const puedeApilar = (
  stack: Pallet[],
  nuevo: Pick<Pallet, 'envase'>
): boolean => {
  if (stack.length >= MAX_NIVELES) return false;
  return !stack.some(p => p.envase === 'Lata');
};
