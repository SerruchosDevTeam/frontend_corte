import type { FIFOStatus } from './types';

const DIA_MS = 86400000;
const formatoDia = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit',
});

// Las fechas de lote y vencimiento son DATE, sin hora. El día actual corresponde a Chile.
export function calcularVencimiento(fechaEnvasado: string, fechaVencimiento: string | undefined, ahora = new Date()) {
  if (!fechaVencimiento) return null;
  const envasado = Date.parse(fechaEnvasado.slice(0, 10));
  const vencimiento = Date.parse(fechaVencimiento.slice(0, 10));
  const hoy = Date.parse(formatoDia.format(ahora));
  const vidaUtilDias = (vencimiento - envasado) / DIA_MS;
  if (!Number.isFinite(vidaUtilDias) || vidaUtilDias <= 0) return null;

  const diasRestantes = (vencimiento - hoy) / DIA_MS;
  // Mismos límites de vencimiento que la Lista de ingresos: 7 y 14 días, inclusivos.
  const fifo: FIFOStatus = diasRestantes <= 7 ? 'critico' : diasRestantes <= 14 ? 'preventivo' : 'activo';
  const porcentajeConsumido = Math.max(0, Math.min(100, (hoy - envasado) / (vencimiento - envasado) * 100));
  return { fifo, diasRestantes, vidaUtilDias, porcentajeConsumido };
}
