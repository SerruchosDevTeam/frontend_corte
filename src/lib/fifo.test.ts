import assert from 'node:assert/strict';
import { calcularEstadoFIFO, diasParaVencer, evaluarReglas, lotesMasAntiguosQue, ordenSalida, palletsFueraDeOrden, textoDiasParaVencer, vidaConsumidaPct } from './fifo';
import type { AlertaConfig } from './config-api';
import type { Pallet } from './types';

const hoy = '2026-10-05';
const pallet = (id: string, estilo: string, envasado: string, vence: string, estado: Pallet['estado'] = 'En Cámara'): Pallet => ({
  id, lote: `26-${id.padStart(3, '0')}`, estilo, envase: 'Barril', cantidad: 10, estado, posicion: { row: 0, col: 3, nivel: 1 },
  fechaEnvasado: `${envasado}T00:00:00.000Z`, fechaVencimiento: `${vence}T00:00:00.000Z`,
});

// US-21: la criticidad sale de los días para vencer (envasado + vida útil) y de los umbrales.
const umbrales = { vencimientoCriticoDias: 7, vencimientoPreventivoDias: 14 };
assert.equal(diasParaVencer(pallet('1', 'Lager', '2026-07-14', '2026-10-12'), hoy), 7);
assert.equal(calcularEstadoFIFO(pallet('1', 'Lager', '2026-07-14', '2026-10-12'), umbrales, hoy), 'critico');
assert.equal(calcularEstadoFIFO(pallet('2', 'Lager', '2026-07-14', '2026-10-13'), umbrales, hoy), 'preventivo');
assert.equal(calcularEstadoFIFO(pallet('3', 'Lager', '2026-07-14', '2026-10-20'), umbrales, hoy), 'activo');
// Un pallet recién envasado de vida útil larga no es crítico (antes contaba 24 h desde el envasado).
assert.equal(calcularEstadoFIFO(pallet('4', 'IPA', '2026-10-04', '2026-12-03'), umbrales, hoy), 'activo');
// US-15: al cambiar el umbral cambia la clasificación sin tocar el código.
assert.equal(calcularEstadoFIFO(pallet('3', 'Lager', '2026-07-14', '2026-10-20'), { vencimientoCriticoDias: 20, vencimientoPreventivoDias: 30 }, hoy), 'critico');
assert.equal(textoDiasParaVencer(-1), 'Vencido hace 1 día');
assert.equal(textoDiasParaVencer(0), 'Vence hoy');
assert.equal(textoDiasParaVencer(12), '12 días');
assert.equal(Math.round(vidaConsumidaPct(pallet('5', 'Lager', '2026-09-05', '2026-11-04'), hoy)), 50);

// Orden de salida: FEFO compara vencimientos y FIFO fechas de envasado.
const nuevoQueVenceAntes = pallet('6', 'Stout', '2026-10-01', '2026-10-10');
const viejoQueVenceDespues = pallet('7', 'Stout', '2026-09-01', '2026-12-30');
const todos = [nuevoQueVenceAntes, viejoQueVenceDespues, pallet('8', 'Lager', '2026-01-01', '2026-03-01')];
assert.deepEqual(lotesMasAntiguosQue([viejoQueVenceDespues], todos, 'FEFO').map(p => p.id), ['6']);
assert.deepEqual(lotesMasAntiguosQue([viejoQueVenceDespues], todos, 'FIFO').map(p => p.id), []);
assert.deepEqual(lotesMasAntiguosQue([nuevoQueVenceAntes], todos, 'FIFO').map(p => p.id), ['7']);
assert.deepEqual(palletsFueraDeOrden([viejoQueVenceDespues], [nuevoQueVenceAntes], 'FEFO').map(p => p.id), ['7']);

const regla = (tipo: AlertaConfig['tipo'], valor: number | null, extra: Partial<AlertaConfig> = {}): AlertaConfig =>
  ({ clave: `CONFIG_ALERTA_${tipo}`, nombre: tipo, tipo, valor, orden: 'FEFO', activo: true, ...extra });
assert.equal(ordenSalida([]), 'FEFO');
assert.equal(ordenSalida([regla('ORDEN', null, { orden: 'FIFO' })]), 'FIFO');
assert.equal(ordenSalida([regla('ORDEN', null, { orden: 'FIFO', activo: false })]), 'FEFO');

// Reglas de Tipos de alertas: avisan sobre los pallets en cámara.
const avisos = evaluarReglas([regla('STOCK_MINIMO', 5), regla('STOCK_MAXIMO', 2), regla('VENCIMIENTO', 10), regla('STOCK_MINIMO', 1, { activo: false })], [...todos, pallet('9', 'IPA', '2026-01-01', '2026-01-02', 'En Camión')], hoy);
assert.deepEqual(avisos.map(a => a.nombre), ['STOCK_MINIMO', 'STOCK_MAXIMO', 'VENCIMIENTO']);
assert.match(avisos[0].mensaje, /Hay 3 pallets en cámara; el mínimo es 5/);
assert.deepEqual(avisos[2].pallets!.map(p => p.id), ['6', '8']);
assert.deepEqual(evaluarReglas([regla('STOCK_MINIMO', 3)], todos, hoy), []);

console.log('fifo.test.ts OK');
