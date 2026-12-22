import type { PalletMotor, PlanOrganizacionResponse } from '@/lib/organizacion-api';

export type ModoVista = 'resumen' | 'guiado' | 'completado';

export interface EstadoBadgeInfo {
  texto: string;
  tono: 'ok' | 'warn' | 'bad';
}

export interface ResumenAlertas {
  criticas: number;
  preventivas: number;
  informativas: number;
  desorden: number;
  total: number;
}

export const MAX_NIVELES_CAMARA: Record<string, number> = {
  A1: 1, A2: 1, A3: 1, B1: 1, B2: 1, B3: 1, C1: 1, C2: 1, C3: 1,
  D1: 0, D2: 1, D3: 2,
  A4: 4, B4: 3, C4: 2, D4: 2,
  A5: 4, A6: 4, B5: 4, B6: 4, C5: 4, C6: 4,
};

export function describirUbicacion(codigo: string, nivel: number | null): string {
  if (codigo === 'PATIO') return 'Patio';
  return nivel ? `${codigo} · Nivel ${nivel}` : codigo;
}

export function formatoFecha(iso: string): string {
  if (!iso || iso.length < 10) return iso;
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
}

export function formatoHoraLocal(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const esBarrilEuro = (envaseNombre: string): boolean =>
  envaseNombre.toLowerCase().includes('euro');

export const iconClassSingle = (p: PalletMotor): string => {
  if (p.envase === 'LATA') return 'w-[56%] h-[56%] max-w-[88px] max-h-[104px]';
  if (esBarrilEuro(p.envaseNombre)) {
    return 'w-[78%] h-[78%] max-w-[116px] max-h-[128px] scale-[1.28] drop-shadow-[0_0_0.85px_rgba(255,255,255,0.6)]';
  }
  return 'w-[68%] h-[68%] max-w-[104px] max-h-[118px] drop-shadow-[0_0_0.75px_rgba(255,255,255,0.5)]';
};

export const iconClassStackTall = (p: PalletMotor): string => {
  if (p.envase === 'LATA') return 'w-[46%] h-[46%]';
  if (esBarrilEuro(p.envaseNombre)) {
    return 'w-[68%] h-[68%] scale-[1.3] drop-shadow-[0_0_0.85px_rgba(255,255,255,0.65)]';
  }
  return 'w-[60%] h-[60%] drop-shadow-[0_0_0.75px_rgba(255,255,255,0.5)]';
};

export const iconClassStackCompact = (p: PalletMotor): string => {
  if (p.envase === 'LATA') return 'h-[74%] max-h-7 w-auto';
  if (esBarrilEuro(p.envaseNombre)) {
    return 'h-[80%] max-h-8 w-auto scale-[1.2] drop-shadow-[0_0_0.85px_rgba(255,255,255,0.7)]';
  }
  return 'h-[78%] max-h-8 w-auto drop-shadow-[0_0_0.75px_rgba(255,255,255,0.55)]';
};

function estadoBadgeInicial(plan: PlanOrganizacionResponse): EstadoBadgeInfo {
  if (plan.ordenadaInicial) return { texto: 'ORDENADA · HAY INGRESOS EN PATIO', tono: 'warn' };
  return { texto: `DESORDENADA · ${plan.alertasOrdenInicial.length} ALERTAS`, tono: 'bad' };
}

function estadoBadgeFinal(plan: PlanOrganizacionResponse): EstadoBadgeInfo {
  if (plan.ordenadaFinal) return { texto: 'RESULTADO FINAL: ORDENADA', tono: 'ok' };
  return { texto: 'RESULTADO FINAL CON OBSERVACIONES', tono: 'warn' };
}

export function calcularEstadoBadge(
  plan: PlanOrganizacionResponse | null,
  modo: ModoVista,
  indiceGuiado: number,
  simPaso: number,
): EstadoBadgeInfo {
  if (!plan) return { texto: 'CALCULANDO…', tono: 'warn' };
  if (modo === 'completado') return { texto: 'CÁMARA ORDENADA', tono: 'ok' };
  if (modo === 'guiado') return { texto: `MODO GUIADO · PASO ${indiceGuiado + 1} DE ${plan.pasos.length}`, tono: 'warn' };
  if (plan.pasos.length === 0) return { texto: 'CÁMARA ORDENADA', tono: 'ok' };
  if (simPaso === 0) return estadoBadgeInicial(plan);
  if (simPaso >= plan.pasos.length) return estadoBadgeFinal(plan);
  return { texto: `SIMULANDO · PASO ${simPaso} DE ${plan.pasos.length}`, tono: 'warn' };
}

export function resumirAlertas(plan: PlanOrganizacionResponse | null, modo: ModoVista): ResumenAlertas {
  const avisos = plan?.avisos ?? [];
  const criticas = avisos.filter(a => a.severidad === 'critica').length;
  const preventivas = avisos.filter(a => a.severidad === 'advertencia').length;
  const informativas = avisos.filter(a => a.severidad === 'info').length;
  const desorden = modo === 'resumen' ? (plan?.alertasOrdenInicial.length ?? 0) : 0;
  return { criticas, preventivas, informativas, desorden, total: avisos.length + desorden };
}
