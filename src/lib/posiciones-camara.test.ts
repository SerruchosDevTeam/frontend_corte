import assert from 'node:assert/strict';
import { describirPosicionCamara, posicionVisibleCamara, describirCodigoPosicionCamara } from './posiciones-camara';

// Todas las vistas usan las coordenadas oficiales A1–D6 (HU-06 CA-01 y HU-05/15).
assert.equal(describirPosicionCamara({ row: 0, col: 4, nivel: 2 }), 'Barriles · A5 · Nivel 2');
assert.equal(describirPosicionCamara({ row: 2, col: 3 }), 'Extra central · C4 · Nivel 1');
assert.equal(describirPosicionCamara({ row: 0, col: 5, nivel: 4 }), 'Barriles · A6 · Nivel 4');
assert.equal(describirPosicionCamara({ row: 1, col: 2 }), 'Latas · B3 · Nivel 1');
assert.equal(describirPosicionCamara({ row: 1, col: 3 }), 'Extra central · B4 · Nivel 1');
assert.equal(describirPosicionCamara({ row: 3, col: 3, nivel: 2 }), 'Extra central · D4 · Nivel 2');
assert.equal(describirPosicionCamara({ row: 3, col: 1 }), 'Extra inferior · D2 · Nivel 1');
assert.equal(describirPosicionCamara({ row: 3, col: 2, nivel: 2 }), 'Extra inferior · D3 · Nivel 2');
assert.deepEqual(posicionVisibleCamara({ row: 0, col: 4 }), { zona: 'Barriles', fila: 'A', columna: 5 });

assert.equal(describirCodigoPosicionCamara('B6'), 'Barriles · B6');
assert.equal(describirCodigoPosicionCamara('B5'), 'Barriles · B5');
assert.equal(describirCodigoPosicionCamara('B4'), 'Extra central · B4');
assert.equal(describirCodigoPosicionCamara('D4'), 'Extra central · D4');
assert.equal(describirCodigoPosicionCamara('P-END'), 'P-END');

console.log('posiciones-camara OK');
