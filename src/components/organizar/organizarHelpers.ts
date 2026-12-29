import type { EstadoSnapshot, PalletMotor, PlanOrganizacionResponse } from '@/lib/organizacion-api';
import type { Pallet } from '@/lib/types';
import { compararPrioridadSalida } from '@/lib/prioridad-salida';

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
  if (p.envase === 'LATA') return 'h-[78%] max-h-7 w-auto';
  if (esBarrilEuro(p.envaseNombre)) {
    return 'h-[88%] max-h-9 w-auto scale-[1.32] drop-shadow-[0_0_0.85px_rgba(255,255,255,0.75)]';
  }
  return 'h-[86%] max-h-8 w-auto drop-shadow-[0_0_0.7px_rgba(255,255,255,0.55)]';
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

const ESTILOS_PRINCIPALES_NORM = new Set(['lager', 'ipa', 'ambar', 'ámbar', 'stout']);

export function esEstiloEspecial(estilo: string): boolean {
  return !ESTILOS_PRINCIPALES_NORM.has(estilo.trim().toLowerCase());
}

export interface ResultadoDestinoManual {
  valido: boolean;
  nivelDestino: number | null;
  motivo?: string;
}

/** Valida si un pallet puede ubicarse manualmente en `destino` respetando límites físicos y de apilado. */
export function validarDestinoManual(
  pallet: PalletMotor,
  origen: string,
  destino: string,
  estado: EstadoSnapshot,
): ResultadoDestinoManual {
  if (destino === origen) {
    return { valido: false, nivelDestino: null, motivo: 'El pallet ya se encuentra en esta posición.' };
  }
  if (destino === 'PATIO') {
    return { valido: true, nivelDestino: null };
  }
  const max = MAX_NIVELES_CAMARA[destino] ?? 0;
  if (destino === 'D1' || max <= 0) {
    return { valido: false, nivelDestino: null, motivo: 'Posición bloqueada.' };
  }

  const torre = (estado.torres[destino] ?? []).filter(p => p.id !== pallet.id);
  if (torre.length >= max) {
    return { valido: false, nivelDestino: null, motivo: `Posición llena (${torre.length}/${max}).` };
  }
  if (pallet.envase === 'LATA' && !esEstiloEspecial(pallet.estilo) && torre.length > 0) {
    return { valido: false, nivelDestino: null, motivo: 'Las latas solo pueden ubicarse en nivel 1.' };
  }
  if (torre.length > 0) {
    const tope = torre[torre.length - 1];
    if (tope.envase === 'LATA' || tope.envase === 'PETAINER') {
      return { valido: false, nivelDestino: null, motivo: `No se puede apilar sobre ${tope.envaseNombre}.` };
    }
  }
  return { valido: true, nivelDestino: torre.length + 1 };
}

/** Mapa de celdas válidas → nivel destino para mostrar opciones disponibles en el mapa 2D. */
export function calcularDestinosManualesValidos(
  pallet: PalletMotor,
  origen: string,
  estado: EstadoSnapshot,
): Map<string, number> {
  const validos = new Map<string, number>();
  for (const codigo of Object.keys(MAX_NIVELES_CAMARA)) {
    const res = validarDestinoManual(pallet, origen, codigo, estado);
    if (res.valido && res.nivelDestino !== null) {
      validos.set(codigo, res.nivelDestino);
    }
  }
  return validos;
}

function palletMotorAUi(pm: PalletMotor, palletsPorId: Map<number, Pallet>, celda?: string, nivel?: number): Pallet {
  const existente = palletsPorId.get(pm.id);
  const pos = celda && /^[A-D][1-6]$/.test(celda)
    ? { row: celda.charCodeAt(0) - 65, col: Number(celda.slice(1)) - 1, nivel: nivel ?? 1 }
    : existente?.posicion ?? { row: 0, col: 0, nivel: 1 };

  if (existente) {
    return { ...existente, estado: celda ? 'En Cámara' : existente.estado, posicion: pos };
  }
  const envaseUi: Pallet['envase'] =
    pm.envase === 'LATA' ? 'Lata' : pm.envase === 'PETAINER' ? 'Petainer' : 'Barril';
  return {
    id: String(pm.id),
    lote: pm.lote,
    estilo: pm.estilo,
    envase: envaseUi,
    envaseNombre: pm.envaseNombre,
    cantidad: pm.cantidad,
    estado: 'En Cámara',
    fechaEnvasado: pm.envasado,
    fechaIngreso: pm.envasado,
    fechaVencimiento: pm.envasado,
    posicion: pos,
  };
}

/**
 * HU-13 en /organizar: detecta si colocar `palletMovido` sobre una torre existente en `destino`
 * bloquearía debajo pallets con mayor prioridad de salida (FEFO/FIFO).
 */
export function detectarBloqueoFifoEnTorre(
  palletMovido: PalletMotor,
  destino: string,
  estado: EstadoSnapshot,
  palletsApp: Pallet[],
): { palletUi: Pallet; bloqueadosUi: Pallet[] } | null {
  if (destino === 'PATIO') return null;
  const torre = (estado.torres[destino] ?? []).filter(p => p.id !== palletMovido.id);
  if (torre.length === 0) return null;

  const porId = new Map<number, Pallet>();
  for (const p of palletsApp) {
    const numId = Number(p.id);
    if (Number.isFinite(numId)) porId.set(numId, p);
  }

  const movidoUi = palletMotorAUi(palletMovido, porId);
  const bloqueadosUi = torre
    .map((p, idx) => palletMotorAUi(p, porId, destino, idx + 1))
    .filter(pUi => compararPrioridadSalida(pUi, movidoUi) < 0)
    .sort(compararPrioridadSalida);

  if (bloqueadosUi.length === 0) return null;
  return { palletUi: movidoUi, bloqueadosUi };
}
