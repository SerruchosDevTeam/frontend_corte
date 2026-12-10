import assert from 'node:assert/strict';
import { test } from 'node:test';
import { envaseEsAlto, envaseIcon } from './envase-icon';

test('cada envase usa su propio ícono', () => {
  assert.equal(envaseIcon('Petainer'), '/petainer.webp');
  assert.equal(envaseIcon('Caja Latas'), '/lata.webp');
  assert.equal(envaseIcon('Lata'), '/lata.webp');
  assert.equal(envaseIcon('Barril Slim'), '/barril.webp');
  assert.equal(envaseIcon('Petainer', 'svg'), '/petainer.svg');
  assert.equal(envaseIcon('Caja Latas', 'svg'), '/lata.svg');
});

test('lata y Petainer son íconos altos; el barril no', () => {
  assert.ok(envaseEsAlto('Petainer') && envaseEsAlto('Caja Latas'));
  assert.ok(!envaseEsAlto('Barril Euro'));
});
