import assert from 'node:assert/strict';
import type { Pallet } from './types';
import { puedeApilar, insertarEnCelda, compactarCelda, aplicarMovimiento, esPosicionValida, movimientosNetos } from './apilado';

const p = (id: string, envase: 'Barril' | 'Lata', nivel: number) => ({
  id, envase, nivel,
  posicion: { row: 0, col: 0, nivel },
  lote: id, estilo: 'Lager', fechaEnvasado: '', estado: 'En Cámara', cantidad: 1,
} as const);

const torreBarriles = [1, 2, 3].map(n => p(`b${n}`, 'Barril', n));

// Lata nunca se apila (ni sobre barriles ni sobre nada)
assert.equal(puedeApilar(torreBarriles, { envase: 'Lata' }), false);
// Lata sobre Lata → prohibido
assert.equal(puedeApilar([p('l1', 'Lata', 1)], { envase: 'Lata' }), false);
// Barril encima de una Lata → prohibido (la Lata va siempre en nivel 1)
assert.equal(puedeApilar([p('l1', 'Lata', 1)], { envase: 'Barril' }), false);
// Torre llena (MAX_NIVELES = 4) → prohibido
assert.equal(puedeApilar([1, 2, 3, 4].map(n => p(`b${n}`, 'Barril', n)), { envase: 'Barril' }), false);
// D4 (row=3, col=3) admite máximo 2 niveles (HU-05/06 CA-04)
assert.equal(puedeApilar([p('b1', 'Barril', 1)], { envase: 'Barril' }, 3, 3), true);
assert.equal(puedeApilar([p('b1', 'Barril', 1), p('b2', 'Barril', 2)], { envase: 'Barril' }, 3, 3), false);
// Barril sobre barriles → permitido
assert.equal(puedeApilar(torreBarriles, { envase: 'Barril' }), true);
// Petainer sobre barriles → permitido (va al tope)
assert.equal(puedeApilar(torreBarriles, { envase: 'Petainer' }), true);
// Nada encima de un Petainer → prohibido (DPO-012)
const petainerN1 = { ...p('pt1', 'Barril', 1), envase: 'Petainer' as const };
assert.equal(puedeApilar([petainerN1], { envase: 'Barril' }), false);
assert.equal(puedeApilar([petainerN1], { envase: 'Petainer' }), false);
assert.equal(puedeApilar([petainerN1], { envase: 'Lata' }), false);

// ── esPosicionValida ──
// Lata en zona latas (col 0-2) → válido
assert.equal(esPosicionValida(0, 0, 'Lata'), true);
assert.equal(esPosicionValida(0, 2, 'Lata'), true);
// La zona extra (col 3) acepta latas y barriles.
assert.equal(esPosicionValida(0, 3, 'Lata'), true);
assert.equal(esPosicionValida(3, 3, 'Lata'), true);
assert.equal(esPosicionValida(0, 3, 'Barril'), true);
assert.equal(esPosicionValida(3, 3, 'Barril'), true);
// Lata en zona barriles (col 4-5) → inválido
assert.equal(esPosicionValida(0, 4, 'Lata'), false);
assert.equal(esPosicionValida(0, 5, 'Lata'), false);
// Barril en zona barriles (col 4-5) → válido
assert.equal(esPosicionValida(0, 4, 'Barril'), true);
assert.equal(esPosicionValida(0, 5, 'Barril'), true);
// Barril en zona latas (col 0-2) → inválido
assert.equal(esPosicionValida(0, 0, 'Barril'), false);
assert.equal(esPosicionValida(0, 2, 'Barril'), false);
// D1 bloqueado (row=3, col=0) → inválido para ambos
assert.equal(esPosicionValida(3, 0, 'Lata'), false);
assert.equal(esPosicionValida(3, 0, 'Barril'), false);
// Zona Extra original bajo latas: D2 solo latas; D3 admite ambos envases.
assert.equal(esPosicionValida(3, 1, 'Lata'), true);
assert.equal(esPosicionValida(3, 1, 'Barril'), false);
assert.equal(esPosicionValida(3, 2, 'Lata'), true);
assert.equal(esPosicionValida(3, 2, 'Barril'), true);

// Insertar en nivel 1 de torre ocupada → los demás suben
const insertado = insertarEnCelda(torreBarriles, 0, 0, 1);
insertado.push(p('nuevo', 'Barril', 1));
assert.deepEqual(insertado.map(x => x.posicion.nivel ?? 1).sort((a, b) => a - b), [1, 2, 3, 4]);

// Sacar el pallet de nivel 1 → el resto baja (n2→1, n3→2)
const movido = aplicarMovimiento(torreBarriles, 'b1', { row: 1, col: 1, nivel: 1 });
const queda = movido.filter(x => x.posicion.row === 0 && x.posicion.col === 0);
assert.deepEqual(queda.map(x => [x.id, x.posicion.nivel]).sort((a: (string | number | undefined)[], b: (string | number | undefined)[]) => ((a[1] as number) ?? 0) - ((b[1] as number) ?? 0)), [['b2', 1], ['b3', 2]]);
assert.deepEqual(movido.find(x => x.id === 'b1')!.posicion, { row: 1, col: 1, nivel: 1 });

// Compactar una celda con huecos y niveles duplicados → renumeración 1..n
const sucia = [p('a', 'Barril', 1), p('b', 'Barril', 1), p('c', 'Barril', 3)];
const compacta = compactarCelda(sucia, 0, 0);
assert.deepEqual(compacta.map(x => [x.id, x.posicion.nivel]).sort((a: (string | number | undefined)[], b: (string | number | undefined)[]) => ((a[1] as number) ?? 0) - ((b[1] as number) ?? 0)), [['a', 1], ['b', 2], ['c', 3]]);

console.log('apilado OK');

// HU12-CP-03: varios pasos sobre un pallet cuentan como un solo resultado.
const inicial = torreBarriles as unknown as Pallet[];
const pasos = [{ row: 1, col: 4, nivel: 1 }, { row: 2, col: 4, nivel: 1 }, { row: 2, col: 5, nivel: 1 }];
const finalTorre = pasos.reduce<Pallet[]>((items, destino) => aplicarMovimiento(items, 'b1', destino), inicial);
assert.deepEqual(movimientosNetos(inicial, finalTorre).map(p => p.id), ['b1', 'b2', 'b3']);
const deVuelta = aplicarMovimiento(aplicarMovimiento(inicial, 'b3', pasos[0]), 'b3', { row: 0, col: 0, nivel: 3 });
assert.deepEqual(movimientosNetos(inicial, deVuelta), []);
