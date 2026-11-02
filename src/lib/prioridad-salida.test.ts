import assert from 'node:assert/strict';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { compararPrioridadSalida, precedeSalida } from './prioridad-salida';
import { AlertasList } from '../components/alertas/AlertasList';
import { DespacharVarios } from '../components/pallets/DespacharVarios';
import type { Pallet } from './types';

Object.assign(globalThis, { React });
const a: Pallet = { id: '10', lote: 'QA-A', estilo: 'Lager', envase: 'Lata', cantidad: 10, estado: 'En Cámara', posicion: { row: 0, col: 0 }, fechaEnvasado: '2026-01-01', fechaIngreso: '2026-01-02', fechaVencimiento: '2026-01-10' };
const b: Pallet = { ...a, id: '2', lote: 'QA-B', fechaIngreso: '2026-01-03' };
const c: Pallet = { ...a, id: '1', lote: 'QA-C', fechaVencimiento: '2026-01-11' };

test('US21-CP-02: vence primero, ingresa primero y desempata por ID numérico', () => {
  const input = [b, c, a];
  assert.deepEqual([...input].sort(compararPrioridadSalida).map(p => p.lote), ['QA-A', 'QA-B', 'QA-C']);
  assert.deepEqual(input, [b, c, a]);
  assert.deepEqual([{ ...a, id: '10' }, { ...a, id: '2' }].sort(compararPrioridadSalida).map(p => p.id), ['2', '10']);
  assert.equal(compararPrioridadSalida(a, a), 0);
  assert.equal(compararPrioridadSalida({ ...a, fechaIngreso: undefined }, a), 1);
  assert.equal(compararPrioridadSalida({ ...a, fechaVencimiento: 'inválida' }, a), 1);
});

test('US21-CP-02: lista del panel conserva el orden y excluye fechas inválidas y pallets fuera de cámara', () => {
  const html = renderToStaticMarkup(React.createElement(AlertasList, {
    pallets: [b, c, a, { ...a, lote: 'QA-INVALIDO', fechaVencimiento: undefined }, { ...a, lote: 'QA-FUERA', estado: 'En Camión' }], onPalletClick() {},
  }));
  assert.ok(html.indexOf('QA-A') < html.indexOf('QA-B'));
  assert.ok(html.indexOf('QA-B') < html.indexOf('QA-C'));
  assert.doesNotMatch(html, /QA-INVALIDO|QA-FUERA/);
});

test('despacho: la advertencia sigue el vencimiento y el ingreso, aunque el envasado tenga otro orden', () => {
  const prioritario = { ...a, fechaEnvasado: '2026-01-05' };
  assert.equal(precedeSalida(prioritario, c), true);
  assert.equal(precedeSalida(prioritario, b), true);
  assert.equal(precedeSalida(c, prioritario), false);
  assert.equal(precedeSalida({ ...prioritario, estado: 'En Camión' }, c), false);
  assert.equal(precedeSalida({ ...prioritario, estilo: 'IPA' }, c), false);
  const render = (selected: Pallet[]) => renderToStaticMarkup(React.createElement(DespacharVarios, {
    selected, pallets: [prioritario, c], onCancel() {}, onConfirm: async () => {},
  }));
  assert.match(render([c]), /mayor prioridad de salida sin seleccionar/);
  assert.doesNotMatch(render([prioritario, c]), /mayor prioridad de salida sin seleccionar/);
});
