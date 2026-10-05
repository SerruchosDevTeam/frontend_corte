import assert from 'node:assert/strict';
import { esFechaEnvasadoValida, esLoteValido, formatearFechaCalendario, hoyLocal, sugerirUbicacion } from './ingreso';
import type { Pallet } from './types';

assert.equal(esLoteValido('26-001'), true);
assert.equal(esLoteValido(' 26-001 '), true);
for (const lote of ['2026-1', 'hola', '26-01', '']) assert.equal(esLoteValido(lote), false);

assert.equal(hoyLocal(new Date(2026, 9, 4, 23, 59)), '2026-10-04');
assert.equal(esFechaEnvasadoValida('2026-10-04', '2026-10-04'), true);
assert.equal(esFechaEnvasadoValida('2026-10-05', '2026-10-04'), false);
assert.equal(esFechaEnvasadoValida('2026-02-30', '2026-10-04'), false);
assert.equal(esFechaEnvasadoValida('', '2026-10-04'), false);

// H-13: la medianoche UTC del envasado no debe verse como el día anterior en Chile.
process.env.TZ = 'America/Santiago';
assert.equal(formatearFechaCalendario('2026-10-04T00:00:00.000Z', { day: 'numeric' }), '4');

const pallet = (id: string, row: number, col: number, estado: Pallet['estado'] = 'En Cámara'): Pallet => ({
  id, lote: id, estilo: 'Lager', envase: 'Barril', fechaEnvasado: '2026-10-01', estado, cantidad: 1, posicion: { row, col, nivel: 1 },
} as Pallet);
// Sin pallets sugiere una torre válida para barriles; los pallets fuera de cámara no ocupan lugar.
const vacia = sugerirUbicacion('Lager', 'Barril', []);
assert.ok(vacia && vacia.col >= 3 && vacia.col <= 5);
assert.deepEqual(sugerirUbicacion('Lager', 'Barril', [pallet('x', vacia!.row, vacia!.col, 'En Camión')]), vacia);
assert.equal(Object.keys(vacia!).sort().join(), 'col,row');
console.log('ingreso.test.ts OK');
