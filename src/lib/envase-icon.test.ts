import assert from 'node:assert/strict';
import { test } from 'node:test';
import { envaseEsAlto, envaseIcon, palletIcon, palletIconAlt } from './envase-icon';

test('cada envase usa su propio ícono', () => {
  assert.equal(envaseIcon('Petainer'), '/petainer.webp');
  assert.equal(envaseIcon('Caja Latas'), '/lata.webp');
  assert.equal(envaseIcon('Lata'), '/lata.webp');
  assert.equal(envaseIcon('Barril Slim'), '/barril-slim.webp');
  assert.equal(envaseIcon('Barril Euro'), '/barril-euro.webp');
  assert.equal(envaseIcon('Barril 30L'), '/barril.webp');
  assert.equal(envaseIcon('Petainer', 'svg'), '/petainer.svg');
  assert.equal(envaseIcon('Caja Latas', 'svg'), '/lata.svg');
});

test('lata y Petainer son íconos altos; el barril no', () => {
  assert.ok(envaseEsAlto('Petainer') && envaseEsAlto('Caja Latas'));
  assert.ok(envaseEsAlto('Barril Euro') && envaseEsAlto('Barril Slim'));
  assert.ok(!envaseEsAlto('Barril 30L'));
});

test('la Cámara usa el nombre real del envase y cae al grupo si no viene', () => {
  assert.equal(palletIcon({ envase: 'Barril', envaseNombre: 'Barril Euro' }), '/barril-euro.svg');
  assert.equal(palletIcon({ envase: 'Barril', envaseNombre: 'Barril Slim' }), '/barril-slim.svg');
  assert.equal(palletIcon({ envase: 'Lata', envaseNombre: 'Caja Latas' }), '/lata.svg');
  assert.equal(palletIcon({ envase: 'Petainer', envaseNombre: 'Petainer' }), '/petainer.svg');
  assert.equal(palletIcon({ envase: 'Barril' }), '/barril.svg');
  assert.equal(palletIconAlt({ envase: 'Lata' }), 'Lata de cerveza');
  assert.equal(palletIconAlt({ envase: 'Barril', envaseNombre: 'Barril Euro' }), 'Barril de cerveza');
});
