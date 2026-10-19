import { FIFOStatus, Pallet } from './types';
import { calcularVencimiento } from './vencimiento';

export const calcularEstadoFIFO = (pallet: Pallet, ahora = new Date()): FIFOStatus | null =>
  calcularVencimiento(pallet.fechaEnvasado, pallet.fechaVencimiento, ahora)?.fifo ?? null;

export const fifoLabel = (status: FIFOStatus | null): string =>
  status ? ({ critico: 'CRÍTICO', preventivo: 'PREVENTIVO', activo: 'ÓPTIMO' })[status] : 'Sin vencimiento';
