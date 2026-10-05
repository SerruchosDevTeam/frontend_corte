import assert from 'node:assert/strict';
import { calcularEstadoAlerta, calcularEstadoFIFO, calcularEstadoFueraDeFrio, diasParaVencer, horasRestantesFueraDeFrio, plazoConsumidoPct, textoHorasFueraDeFrio, tipoAlerta, evaluarReglas, lotesMasAntiguosQue, ordenSalida, palletsFueraDeOrden, textoDiasParaVencer, vidaConsumidaPct } from './fifo';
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

// Patio: alerta Fuera de frío por horas desde la llegada (RN-007, RN-008).
const ahora = Date.parse('2026-10-05T12:00:00Z');
const enPatio = (id: string, horasEnPatio: number, plazo: number): Pallet => ({
  ...pallet(id, 'Lager', '2026-10-04', '2027-01-02'), estado: 'Patio', posicion: { row: -1, col: -1, nivel: 0 },
  ingresoPatio: new Date(ahora - horasEnPatio * 3600000).toISOString(), horasMaxFueraDeFrio: plazo,
});
const frio = { fueraDeFrioCriticoHoras: 6, fueraDeFrioPreventivoHoras: 12 };
assert.equal(horasRestantesFueraDeFrio(enPatio('p1', 19, 24), ahora), 5);
assert.equal(calcularEstadoFueraDeFrio(enPatio('p1', 19, 24), frio, ahora), 'critico');
assert.equal(calcularEstadoFueraDeFrio(enPatio('p2', 62, 72), frio, ahora), 'preventivo');
assert.equal(calcularEstadoFueraDeFrio(enPatio('p3', 2, 24), frio, ahora), 'activo');
assert.equal(Math.round(plazoConsumidoPct(enPatio('p4', 12, 24), ahora)), 50);
assert.equal(textoHorasFueraDeFrio(5.4), '5 h restantes');
assert.equal(textoHorasFueraDeFrio(0.5), '30 min restantes');
assert.equal(textoHorasFueraDeFrio(-2.6), 'Plazo superado hace 3 h');
// Cada pallet usa la alerta de donde está: patio → Fuera de frío; cámara → Vencimiento.
assert.equal(tipoAlerta(enPatio('p1', 1, 24)), 'fuera-de-frio');
assert.equal(tipoAlerta(nuevoQueVenceAntes), 'vencimiento');
// Recién llegado al patio: óptimo aunque su vencimiento esté lejos o cerca no importa en el patio.
assert.equal(calcularEstadoAlerta(enPatio('p5', 0, 24), { ...umbrales, ...frio }), 'activo');

console.log('fifo.test.ts OK');
