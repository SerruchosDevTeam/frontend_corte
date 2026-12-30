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

export function formatearDiasRestantes(diasRestantes: number): string {
  const dias = Math.round(diasRestantes);
  if (dias < 0) {
    const abs = Math.abs(dias);
    return `Vencido hace ${abs} ${abs === 1 ? 'día' : 'días'}`;
  }
  if (dias === 0) return 'Vence hoy';
  if (dias === 1) return '1 día restante';
  return `${dias} días restantes`;
}

export function calcularFueraDeFrio(
  fechaIngresoIso: string,
  envase: string,
  horasMaxEstilo?: number,
  ahora = new Date(),
) {
  const inicioMs = Date.parse(fechaIngresoIso);
  if (!Number.isFinite(inicioMs)) return null;
  const esLata = envase.toLowerCase().includes('lata');
  const limiteHoras = esLata ? 12 : (horasMaxEstilo && horasMaxEstilo > 0 ? horasMaxEstilo : 24);
  const horasTranscurridas = Math.max(0, (ahora.getTime() - inicioMs) / 3_600_000);
  const horasRestantes = limiteHoras - horasTranscurridas;
  const porcentajeConsumido = Math.max(0, Math.min(100, (horasTranscurridas / limiteHoras) * 100));
  const fifo: FIFOStatus =
    horasRestantes <= 2 ? 'critico' : (horasRestantes <= 6 || porcentajeConsumido >= 60) ? 'preventivo' : 'activo';
  return {
    fifo,
    limiteHoras,
    horasTranscurridas: Math.round(horasTranscurridas * 10) / 10,
    horasRestantes: Math.round(horasRestantes * 10) / 10,
    porcentajeConsumido,
  };
}
