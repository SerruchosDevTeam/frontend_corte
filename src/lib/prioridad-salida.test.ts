import assert from 'node:assert/strict';
import { lotesBloqueadosPorMovimiento } from './prioridad-salida';
import { calcularFueraDeFrio, formatearDiasRestantes } from './vencimiento';
import type { Pallet } from './types';

function makePallet(partial: Partial<Pallet> & { id: string; lote: string }): Pallet {
  return {
    estilo: 'Lager',
    envase: 'Barril',
    cantidad: 16,
    fechaIngreso: '2026-12-01',
    fechaEnvasado: '2026-12-01',
    fechaVencimiento: '2027-03-01',
    estado: 'En Cámara',
    posicion: { row: 0, col: 4, nivel: 1 },
    ...partial,
  };
}

// HU-13 CA-01 / CA-02: apilar sobre un pallet que vence antes (mismo u otro estilo) dispara aviso.
const viejo = makePallet({ id: '1', lote: '26-001', estilo: 'Lager', fechaVencimiento: '2026-12-30', posicion: { row: 0, col: 4, nivel: 1 } });
const otroEstiloMasUrgente = makePallet({ id: '2', lote: '26-002', estilo: 'IPA', fechaVencimiento: '2026-12-28', posicion: { row: 0, col: 4, nivel: 2 } });
const nuevo = makePallet({ id: '3', lote: '26-050', estilo: 'Stout', fechaVencimiento: '2027-02-15', posicion: { row: 0, col: 5, nivel: 1 } });

const bloqueados = lotesBloqueadosPorMovimiento([viejo, otroEstiloMasUrgente, nuevo], nuevo, { row: 0, col: 4, nivel: 3 });
assert.deepEqual(bloqueados.map(p => p.id), ['2', '1']);

// HU-13 CA-06: no avisa cuando el pallet que va arriba vence antes que los de abajo.
const muyUrgente = makePallet({ id: '4', lote: '26-000', estilo: 'IPA', fechaVencimiento: '2026-12-25', posicion: { row: 1, col: 4, nivel: 1 } });
assert.deepEqual(lotesBloqueadosPorMovimiento([viejo, otroEstiloMasUrgente, muyUrgente], muyUrgente, { row: 0, col: 4, nivel: 3 }), []);

// HU-13 CA-08: en nivel 1 nunca bloquea nada debajo.
assert.deepEqual(lotesBloqueadosPorMovimiento([viejo], nuevo, { row: 0, col: 0, nivel: 1 }), []);

// HU-14: etiquetas claras de vencimiento y cálculo fuera de frío (Patio).
assert.equal(formatearDiasRestantes(-3), 'Vencido hace 3 días');
assert.equal(formatearDiasRestantes(-1), 'Vencido hace 1 día');
assert.equal(formatearDiasRestantes(0), 'Vence hoy');
assert.equal(formatearDiasRestantes(1), '1 día restante');
assert.equal(formatearDiasRestantes(12), '12 días restantes');

const ahora = new Date('2026-12-29T18:00:00Z');
const lataCritica = calcularFueraDeFrio('2026-12-29T07:00:00Z', 'Caja Latas', 72, ahora)!;
assert.equal(lataCritica.limiteHoras, 12);
assert.equal(lataCritica.fifo, 'critico');

const barrilOptimo = calcularFueraDeFrio('2026-12-29T16:00:00Z', 'Barril Euro', 72, ahora)!;
assert.equal(barrilOptimo.limiteHoras, 72);
assert.equal(barrilOptimo.fifo, 'activo');

console.log('prioridad-salida.test.ts: OK');
