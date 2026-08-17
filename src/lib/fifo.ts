import { EstiloCerveza, FIFOStatus, Pallet } from './types';
import { ALERTA_CRITICA_HORAS, ALERTA_PREVENTIVA_HORAS, FIFO_LIMITES_HORAS } from './constants';

export const calcularHorasRestantes = (fechaEnvasado: string, estilo: string): number => {
  const horasTranscurridas = (Date.now() - new Date(fechaEnvasado).getTime()) / 3600000;
  return Math.max(0, (FIFO_LIMITES_HORAS[estilo] ?? 72) - horasTranscurridas);
};

export const calcularEstadoFIFO = (pallet: Pallet): FIFOStatus => {
  const horas = calcularHorasRestantes(pallet.fechaEnvasado, pallet.estilo);
  if (horas < ALERTA_CRITICA_HORAS) return 'critico';
  if (horas < ALERTA_PREVENTIVA_HORAS) return 'preventivo';
  return 'activo';
};

export const fifoLabel = (status: FIFOStatus): string =>
  ({ critico: 'CRÍTICO', preventivo: 'PREVENTIVO', activo: 'ÓPTIMO' })[status];

// Clases de borde/fondo por estilo. Tipado con EstiloCerveza para que TS exija
// siempre los cuatro estilos y un estilo ajeno a la cerveza jamás use otro color.
export const estiloColors: Record<EstiloCerveza, string> = {
  Lager: 'border-blue-400 bg-blue-500/10',
  IPA: 'border-green-400 bg-green-500/10',
  'Ámbar': 'border-amber-400 bg-amber-500/10',
  Stout: 'border-purple-400 bg-purple-500/10',
};
