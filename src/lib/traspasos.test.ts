import assert from 'node:assert/strict';
import type { Pallet } from './types';
import {
  normalizarEnvasePallet,
  planificarArmadoCajas,
  puedeUbicarEnCelda,
  sugerirCeldaLibreCamara,
} from './traspasos-api';

const pallet = (id: string, envase: 'Barril' | 'Lata' | 'Petainer', row: number, col: number, nivel = 1): Pallet => ({
  id,
  lote: `L-${id}`,
  estilo: 'Lager',
  fechaEnvasado: '2026-12-01T00:00:00.000Z',
  posicion: { row, col, nivel },
  estado: 'En Cámara',
  cantidad: 36,
  envase,
});

// HU-18 CA-07 / CA-08: armado automático de 105 cajas → 72 + 33 y sin mezclar lotes
assert.deepEqual(
  planificarArmadoCajas(
    [
      { idLote: 16, lote: '26-016', cerveza: 'IPA', cantidadCajas: 105 },
      { idLote: 20, lote: '26-020', cerveza: 'Lager', cantidadCajas: 48 },
    ],
    72,
  ),
  [
    { idLote: 16, lote: '26-016', cerveza: 'IPA', cantidadCajas: 72 },
    { idLote: 16, lote: '26-016', cerveza: 'IPA', cantidadCajas: 33 },
    { idLote: 20, lote: '26-020', cerveza: 'Lager', cantidadCajas: 48 },
  ],
);

// Normalización de nombres de envase
assert.equal(normalizarEnvasePallet('Caja Latas'), 'Lata');
assert.equal(normalizarEnvasePallet('Petainer'), 'Petainer');
assert.equal(normalizarEnvasePallet('Barril Euro'), 'Barril');
assert.equal(normalizarEnvasePallet('Barril Slim'), 'Barril');

// Regla de Petainer: no se puede apilar nada encima de un Petainer
assert.equal(puedeUbicarEnCelda([pallet('p1', 'Petainer', 0, 4, 1)], 'Barril', 0, 4), false);
assert.equal(puedeUbicarEnCelda([pallet('b1', 'Barril', 0, 4, 1)], 'Petainer', 0, 4), true);

// Sugerencia de celda libre para Latas: salta A1 si está ocupada y sugiere A2
assert.deepEqual(sugerirCeldaLibreCamara([pallet('l1', 'Lata', 0, 0, 1)], 'Lata'), { row: 0, col: 1, nivel: 1 });

// Sugerencia para Barril: apila en A5 nivel 2 si A5 tiene 1 barril
assert.deepEqual(sugerirCeldaLibreCamara([pallet('b1', 'Barril', 0, 4, 1)], 'Barril'), { row: 0, col: 4, nivel: 2 });

// Sugerencia para Barril: salta A5 si el tope es un Petainer
assert.deepEqual(sugerirCeldaLibreCamara([pallet('p1', 'Petainer', 0, 4, 1)], 'Barril'), { row: 0, col: 5, nivel: 1 });

console.log('traspasos OK');
