import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lotesCoincidentes } from './busqueda-lote';

const lotes = ['QA-S2-08-A', 'QA-S2-08-B', '26-245', '26-2450', '26-245'];

test('HU08-CP-03: un código parcial encuentra todos los lotes que lo contienen', () => {
  assert.deepEqual(lotesCoincidentes(lotes, 'QA-S2-08'), ['QA-S2-08-A', 'QA-S2-08-B']);
});

test('HU08-CP-03: no distingue mayúsculas e ignora espacios', () => {
  assert.deepEqual(lotesCoincidentes(lotes, '  qa-s2-08-a '), ['QA-S2-08-A']);
});

test('HU08-CP-03: el código completo solo coincide consigo mismo', () => {
  assert.deepEqual(lotesCoincidentes(lotes, '26-245'), ['26-245']);
});

test('HU08-CP-03: sin texto o sin coincidencias no devuelve lotes', () => {
  assert.deepEqual(lotesCoincidentes(lotes, '   '), []);
  assert.deepEqual(lotesCoincidentes(lotes, 'zzz'), []);
});
