import assert from 'node:assert/strict';
import { test } from 'node:test';
import { colorPredeterminado, fondoCerveza, normalizarCerveza } from './colores-cerveza';

test('paleta inicial conserva los colores actuales y normaliza los nombres', () => {
  for (const [name, color, background] of [
    ['Lager', '#60a5fa', '#1d2532'], ['IPA', '#4ade80', '#1b2b21'],
    ['Ámbar', '#fbbf24', '#302719'], ['Stout', '#c084fc', '#282032'],
  ]) {
    assert.equal(colorPredeterminado(name), color);
    assert.equal(colorPredeterminado(` ${name.toUpperCase()} `), color);
    assert.equal(fondoCerveza(color), background);
  }
  assert.equal(normalizarCerveza(' Ámbar '), 'ambar');
  assert.equal(colorPredeterminado('Ambar'), colorPredeterminado('Ámbar'));
});
test('otras cervezas tienen un color estable y los colores nuevos producen fondos opacos', () => {
  assert.match(colorPredeterminado('Kombucha'), /^#[0-9a-f]{6}$/);
  assert.equal(colorPredeterminado('Kombucha'), colorPredeterminado(' kombucha '));
  assert.match(fondoCerveza('#fb7185'), /^#[0-9a-f]{6}$/);
  assert.notEqual(fondoCerveza('#fb7185'), fondoCerveza('#22d3ee'));
});
