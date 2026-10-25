import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CompleteInventoryRow } from './account-inventory-api';
import { DEFAULT_INVENTORY_FILTERS as defaults, filterInventory, hasInventoryFilters, inventoryContainerType, validateInventoryFilters } from './inventory-filters';

const today = new Date('2026-10-24T15:00:00Z');
const rows: CompleteInventoryRow[] = [
  { id: 1, lote: 'L-1', cerveza: 'Ámbar', envase: 'Caja Latas', envaseActivo: true, cantidad: 10, estado: 'EN_CAMARA', idBodega: 2, tipoBodega: 'CAMARA_FRIO_1', bodega: 'Cámara principal', posicion: 'A1 · Nivel 1', fechaEnvasado: '2026-10-01', fechaIngreso: '2026-10-02', vencimiento: '2026-10-30' },
  { id: 12, lote: 'L-12', cerveza: 'Ámbar', envase: 'Barril Euro 30L', envaseActivo: false, cantidad: 20, estado: 'PATIO', idBodega: 7, tipoBodega: 'PATIO', bodega: 'Patio', posicion: 'P1 · Nivel 1', fechaEnvasado: '2026-09-01', fechaIngreso: '2026-10-03', vencimiento: '2026-11-01' },
  { id: 3, lote: 'L-3', cerveza: 'IPA', envase: 'Barril Slim', envaseActivo: true, cantidad: 30, estado: 'EN_CAMARA', idBodega: 19, tipoBodega: 'CAMARA_FRIO_2', bodega: 'Bodega 2', posicion: 'B2 · Nivel 1', fechaEnvasado: '2026-08-01', fechaIngreso: '2026-10-04', vencimiento: '2026-12-01' },
];

test('combina bodega, cerveza, envase, rango, estado y prioridad sobre el mismo pallet', () => {
  const result = filterInventory(rows, { ...defaults, warehouse: '7', style: 'Ámbar', envase: 'Barriles', quantityFrom: '20', quantityTo: '20', state: 'PATIO', fifo: 'preventivo' }, today);
  assert.deepEqual(result.map(row => row.id), [12]);
  assert.deepEqual(filterInventory(rows, { ...defaults, warehouse: '7', envase: 'Latas' }, today), []);
  assert.deepEqual(filterInventory(rows, { ...defaults, palletId: '1' }, today).map(row => row.id), [1]);
  assert.equal(inventoryContainerType('Barril Euro 30L'), 'Barriles');
  assert.equal(inventoryContainerType('Petainer'), 'Petainer');
});

test('cada campo de fecha usa límites inclusivos, sin desplazar el día en Chile', () => {
  for (const [dateField, day, id] of [['fechaEnvasado', '2026-09-01', 12], ['fechaIngreso', '2026-10-04', 3], ['vencimiento', '2026-10-30', 1]] as const) {
    assert.deepEqual(filterInventory(rows, { ...defaults, dateField, dateFrom: day, dateTo: day }, today).map(row => row.id), [id]);
  }
  assert.deepEqual(filterInventory(rows, { ...defaults, dateField: 'fechaIngreso', dateFrom: '2026-10-03' }, today).map(row => row.id), [12, 3]);
});

test('rechaza rangos invertidos, decimales, negativos, identificadores inválidos y fechas imposibles', () => {
  for (const values of [
    { quantityFrom: '30', quantityTo: '10' }, { quantityFrom: '-1' }, { quantityTo: '1.5' },
    { palletId: '0' }, { palletId: '1e2' }, { dateFrom: '2026-02-30' },
    { dateFrom: '2026-11-01', dateTo: '2026-10-01' },
  ]) {
    assert.ok(Object.keys(validateInventoryFilters({ ...defaults, ...values })).length);
    assert.deepEqual(filterInventory(rows, { ...defaults, ...values }, today), []);
  }
  assert.deepEqual(validateInventoryFilters({ ...defaults, quantityFrom: '0', quantityTo: '0' }), {});
});

test('búsqueda ignora tildes y espacios; ordenar y limpiar no alteran la lista original', () => {
  const before = structuredClone(rows);
  assert.deepEqual(filterInventory(rows, { ...defaults, search: '  ambar  ' }, today).map(row => row.id), [1, 12]);
  assert.deepEqual(filterInventory(rows, { ...defaults, search: 'Bodega 2' }, today).map(row => row.id), [3]);
  assert.deepEqual(filterInventory(rows, { ...defaults, sortBy: 'cantidad' }, today).map(row => row.id), [3, 12, 1]);
  assert.deepEqual(filterInventory(rows, { ...defaults, sortBy: 'fecha', dateField: 'fechaEnvasado' }, today).map(row => row.id), [3, 12, 1]);
  assert.equal(hasInventoryFilters(defaults), false);
  assert.equal(hasInventoryFilters({ ...defaults, quantityFrom: '0' }), true);
  assert.equal(filterInventory(rows, { ...defaults }, today).length, 3);
  assert.deepEqual(rows, before);
});
