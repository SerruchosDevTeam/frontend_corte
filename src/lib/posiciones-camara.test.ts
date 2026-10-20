import assert from 'node:assert/strict';
import { describirPosicionCamara, posicionVisibleCamara, describirCodigoPosicionCamara } from './posiciones-camara';

// Las alertas usan las coordenadas del mapa, no la columna interna de la BD.
assert.equal(describirPosicionCamara({ row: 0, col: 4, nivel: 2 }), 'Barriles · A1 · Nivel 2');
assert.equal(describirPosicionCamara({ row: 2, col: 3 }), 'Extra central · C1 · Nivel 1');
assert.equal(describirPosicionCamara({ row: 0, col: 5, nivel: 4 }), 'Barriles · A2 · Nivel 4');
assert.equal(describirPosicionCamara({ row: 1, col: 2 }), 'Latas · B3 · Nivel 1');
assert.equal(describirPosicionCamara({ row: 1, col: 3 }), 'Extra central · B1 · Nivel 1');
assert.equal(describirPosicionCamara({ row: 3, col: 3, nivel: 2 }), 'Extra central · D1 · Nivel 2');
assert.equal(describirPosicionCamara({ row: 3, col: 1 }), 'Extra inferior · A2 · Nivel 1');
assert.equal(describirPosicionCamara({ row: 3, col: 2, nivel: 2 }), 'Extra inferior · A3 · Nivel 2');
assert.deepEqual(posicionVisibleCamara({ row: 0, col: 4 }), { zona: 'Barriles', fila: 'A', columna: 1 });

assert.equal(describirCodigoPosicionCamara('B6'), 'Barriles · B2');
assert.equal(describirCodigoPosicionCamara('B5'), 'Barriles · B1');
assert.equal(describirCodigoPosicionCamara('B4'), 'Extra central · B1');
assert.equal(describirCodigoPosicionCamara('D4'), 'Extra central · D1');
assert.equal(describirCodigoPosicionCamara('P-END'), 'P-END');
