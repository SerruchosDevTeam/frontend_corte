import assert from 'node:assert/strict';
import { puedeApilar } from './apilado';

const p = (id: string, envase: 'Barril' | 'Lata', nivel: number) => ({
  id, envase, nivel,
  posicion: { row: 0, col: 0, nivel },
  lote: id, estilo: 'Lager', fechaEnvasado: '', estado: 'En Cámara', cantidad: 1,
} as const);

const torreBarriles = [1, 2, 3].map(n => p(`b${n}`, 'Barril', n));

// Lata sobre barriles → permitido
assert.equal(puedeApilar(torreBarriles, { envase: 'Lata' }), true);
// Lata sobre Lata → prohibido
assert.equal(puedeApilar([p('l1', 'Lata', 1)], { envase: 'Lata' }), false);
// Barril encima de una Lata → prohibido (la Lata va siempre en el tope)
assert.equal(puedeApilar([p('l1', 'Lata', 1)], { envase: 'Barril' }), false);
// Torre llena (MAX_NIVELES = 4) → prohibido
assert.equal(puedeApilar([1, 2, 3, 4].map(n => p(`b${n}`, 'Barril', n)), { envase: 'Lata' }), false);
// Barril sobre barriles → permitido
assert.equal(puedeApilar(torreBarriles, { envase: 'Barril' }), true);

console.log('apilado OK');
