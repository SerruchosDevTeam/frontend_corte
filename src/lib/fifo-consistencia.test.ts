import assert from 'node:assert/strict';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PalletDetailPanel } from '../components/pallets/PalletDetailPanel';
import { EstadoVencimiento } from '../components/pallets/EstadoVencimiento';
import { PalletFIFOIndicator } from '../components/camara/PalletFIFOIndicator';
import { AlertasList } from '../components/alertas/AlertasList';
import { DespacharVarios } from '../components/pallets/DespacharVarios';
import { calcularEstadoFIFO } from './fifo';
import { calcularVencimiento } from './vencimiento';
import type { Pallet } from './types';

// JSX de los componentes bajo el mismo runtime que las pruebas existentes.
Object.assign(globalThis, { React });
const hoy = new Date('2026-10-19T15:00:00Z');
const pallet: Pallet = {
  id: '983', lote: '26-983', estilo: 'Kombucha', envase: 'Lata',
  fechaEnvasado: '2026-10-05T00:00:00.000Z', fechaVencimiento: '2026-11-19T00:00:00.000Z',
  posicion: { row: 1, col: 2, nivel: 1 }, estado: 'En Cámara', cantidad: 48,
};

test('US21-CP-01: el lote de las capturas coincide en Alertas, Cámara y Detalle', () => {
  const realDate = globalThis.Date;
  globalThis.Date = new Proxy(realDate, {
    construct: (target, args) => Reflect.construct(target, args.length ? args : [hoy.getTime()]),
  });
  try {
    const alerta = calcularVencimiento(pallet.fechaEnvasado, pallet.fechaVencimiento)!;
    assert.equal(alerta.fifo, 'activo');
    assert.equal(alerta.diasRestantes, 31);
    assert.equal(alerta.vidaUtilDias, 45);
    assert.equal(calcularEstadoFIFO(pallet), alerta.fifo);
    assert.equal(renderToStaticMarkup(React.createElement(PalletFIFOIndicator, { estado: calcularEstadoFIFO(pallet) })), '');

    const detail = renderToStaticMarkup(React.createElement(PalletDetailPanel, {
      pallet, onClose() {}, onUpdate: async () => {}, onDespacho() {},
    }));
    assert.match(detail, /ÓPTIMO/);
    assert.match(detail, /ID Pallet<\/p><p[^>]*>#983<\/p>/);
    assert.match(detail, /ID Lote<\/p><p[^>]*>26-983<\/p>/);
    assert.match(detail, /31 días restantes/);
    assert.match(detail, /Vida útil 45 días/);
    assert.match(detail, /width:31\.111/);
    assert.match(detail, /lunes, 5 de octubre de 2026/);
    assert.doesNotMatch(detail, /CRÍTICO|72h|21:00/);

    const dashboard = renderToStaticMarkup(React.createElement(AlertasList, { pallets: [pallet], onPalletClick() {} }));
    assert.doesNotMatch(dashboard, /26-983|CRÍTICO/);
    const dispatch = renderToStaticMarkup(React.createElement(DespacharVarios, {
      selected: [pallet], pallets: [pallet], onCancel() {}, onConfirm: async () => {},
    }));
    assert.match(dispatch, /ÓPTIMO/);
    assert.match(dispatch, /31 días/);
  } finally { globalThis.Date = realDate; }
});

test('la tarjeta compartida muestra los tres estados de vencimiento', () => {
  const realDate = globalThis.Date;
  globalThis.Date = new Proxy(realDate, { construct: (target, args) => Reflect.construct(target, args.length ? args : [hoy.getTime()]) });
  try {
    for (const [days, label] of [[7, 'CRÍTICO'], [14, 'PREVENTIVO'], [15, 'ÓPTIMO']] as const) {
      const vencimiento = new Date(Date.UTC(2026, 9, 19 + days)).toISOString();
      const html = renderToStaticMarkup(React.createElement(EstadoVencimiento, { fechaEnvasado: '2026-08-01', vencimiento }));
      assert.match(html, new RegExp(label));
      assert.match(html, new RegExp(`${days} días restantes`));
    }
  } finally { globalThis.Date = realDate; }
});

test('US21-CP-01: Cámara comparte los límites inclusivos y no inventa categorías sin vencimiento', () => {
  for (const dias of [-1, 0, 6, 7, 8, 13, 14, 15, 31]) {
    const item = { ...pallet, fechaEnvasado: '2026-08-01', fechaVencimiento: new Date(Date.UTC(2026, 9, 19 + dias)).toISOString() };
    const estado = calcularEstadoFIFO(item, hoy);
    assert.equal(estado, calcularVencimiento(item.fechaEnvasado, item.fechaVencimiento, hoy)!.fifo);
    const indicator = renderToStaticMarkup(React.createElement(PalletFIFOIndicator, { estado }));
    if (dias <= 7) assert.match(indicator, /FIFO crítico/);
    else if (dias <= 14) assert.match(indicator, /FIFO preventivo/);
    else assert.equal(indicator, '');
  }
  assert.equal(calcularEstadoFIFO({ ...pallet, fechaVencimiento: undefined }, hoy), null);
});
