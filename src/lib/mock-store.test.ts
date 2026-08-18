import assert from 'node:assert/strict';
import { mockStore } from './mock-store';

// Torre de A5 (row 0, col 4): niveles 1, 2, 3 (barriles).
const stack = () => mockStore.listPallets().filter(p => p.posicion.row === 0 && p.posicion.col === 4);
const niveles = (list = stack()) => list.map(p => p.posicion.nivel ?? 1).sort((a, b) => a - b);

assert.equal(stack().length, 3);
assert.deepEqual(niveles(), [1, 2, 3]);

// Ingresar en nivel 1 desplaza hacia arriba: 1,2,3 → 2,3,4 y el nuevo queda en 1.
const nuevo = mockStore.createPallet({
  lote: 'TEST', estilo: 'Lager', envase: 'Barril',
  fechaEnvasado: new Date().toISOString(),
  posicion: { row: 0, col: 4, nivel: 1 },
  estado: 'En Cámara', cantidad: 48,
});
assert.deepEqual(niveles(), [1, 2, 3, 4]);

// Sacar ese pallet de nivel 1 → el resto baja (2→1, 3→2, 4→3).
mockStore.updatePallet(nuevo.id, { posicion: { row: 1, col: 4, nivel: 1 } });
assert.deepEqual(niveles(), [1, 2, 3]);
assert.deepEqual(stack().map(p => [p.id, p.posicion.nivel]).sort((a: (string | number | undefined)[], b: (string | number | undefined)[]) => ((a[1] as number) ?? 0) - ((b[1] as number) ?? 0)), [
  ['2', 1], ['2b', 2], ['2c', 3],
]);

console.log('mock-store OK');
