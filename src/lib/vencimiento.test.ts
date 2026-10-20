import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calcularVencimiento } from './vencimiento';

const hoy = new Date('2026-10-19T15:00:00Z');
const envasado = '2026-08-01T00:00:00.000Z';

test('US21-CP-01: límites de vencimiento antes, en y después de 7 y 14 días', () => {
  for (const [dias, esperado] of [[-1, 'critico'], [0, 'critico'], [6, 'critico'], [7, 'critico'], [8, 'preventivo'], [13, 'preventivo'], [14, 'preventivo'], [15, 'activo']] as const) {
    const vencimiento = new Date(Date.UTC(2026, 9, 19 + dias)).toISOString();
    const result = calcularVencimiento(envasado, vencimiento, hoy)!;
    assert.equal(result.diasRestantes, dias);
    assert.equal(result.fifo, esperado);
  }
});

test('US21-CP-01: barra basada en la vida útil guardada, sin límites de horas por estilo', () => {
  const result = calcularVencimiento('2026-08-01', '2026-11-09', new Date('2026-10-20T15:00:00Z'))!;
  assert.equal(result.vidaUtilDias, 100);
  assert.equal(result.diasRestantes, 20);
  assert.equal(result.porcentajeConsumido, 80);
  assert.equal(result.fifo, 'activo');
  assert.equal(calcularVencimiento('2026-08-01', '2026-11-09', new Date('2026-11-10T15:00:00Z'))!.porcentajeConsumido, 100);
  assert.equal(calcularVencimiento('2026-08-01', '2026-11-09', new Date('2026-07-31T15:00:00Z'))!.porcentajeConsumido, 0);
});

test('US21-CP-01: usa el día de Chile, incluso en cambios de horario', () => {
  assert.equal(calcularVencimiento(envasado, '2026-10-26', new Date('2026-10-20T02:59:59Z'))!.diasRestantes, 7);
  assert.equal(calcularVencimiento(envasado, '2026-10-26', new Date('2026-10-20T03:00:00Z'))!.diasRestantes, 6);
  assert.equal(calcularVencimiento('2026-01-01', '2026-07-26', new Date('2026-07-20T03:59:59Z'))!.diasRestantes, 7);
});

test('US21-CP-01: fechas incompletas o inválidas no producen categorías falsas', () => {
  assert.equal(calcularVencimiento(envasado, undefined, hoy), null);
  assert.equal(calcularVencimiento(envasado, 'invalida', hoy), null);
  assert.equal(calcularVencimiento('invalida', '2026-11-09', hoy), null);
  assert.equal(calcularVencimiento(envasado, envasado, hoy), null);
});
