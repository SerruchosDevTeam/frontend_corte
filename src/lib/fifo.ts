import { FIFOStatus, Pallet } from './types';
import type { AlertaConfig, Parametros } from './config-api';
import { hoyLocal } from './ingreso';

// ─── Alerta Vencimiento (RN-008) ─────────────────────────────────────────────
// Cada pallet en cámara vence en envasado + vida útil de su estilo (RN-010). La fecha se
// guarda al registrar, y los umbrales en días vienen de Configuración (DPO-010).

export type UmbralesVencimiento = Pick<Parametros, 'vencimientoCriticoDias' | 'vencimientoPreventivoDias'>;
export type UmbralesFueraDeFrio = Pick<Parametros, 'fueraDeFrioCriticoHoras' | 'fueraDeFrioPreventivoHoras'>;

/** Días de calendario que faltan para vencer, desde hoy (negativo si ya venció). */
export const diasParaVencer = (pallet: Pick<Pallet, 'fechaVencimiento'>, hoy = hoyLocal()): number => {
  if (!pallet.fechaVencimiento) return Infinity;
  const [y, m, d] = hoy.split('-').map(Number);
  return Math.round((new Date(pallet.fechaVencimiento.slice(0, 10)).getTime() - Date.UTC(y, m - 1, d)) / 86400000);
};

export const calcularEstadoFIFO = (pallet: Pick<Pallet, 'fechaVencimiento'>, umbrales: UmbralesVencimiento, hoy?: string): FIFOStatus => {
  const dias = diasParaVencer(pallet, hoy);
  if (dias <= umbrales.vencimientoCriticoDias) return 'critico';
  if (dias <= umbrales.vencimientoPreventivoDias) return 'preventivo';
  return 'activo';
};

/** Porcentaje de la vida útil ya consumida (0–100), entre el envasado y el vencimiento. */
export const vidaConsumidaPct = (pallet: Pick<Pallet, 'fechaEnvasado' | 'fechaVencimiento'>, hoy?: string): number => {
  if (!pallet.fechaVencimiento) return 0;
  const total = Math.round((new Date(pallet.fechaVencimiento.slice(0, 10)).getTime() - new Date(pallet.fechaEnvasado.slice(0, 10)).getTime()) / 86400000);
  if (total <= 0) return 100;
  return Math.min(100, Math.max(0, ((total - diasParaVencer(pallet, hoy)) / total) * 100));
};

// ─── Alerta Fuera de frío (RN-007, RN-008) ───────────────────────────────────
// Un pallet del patio tiene un plazo por estilo para entrar a la cámara, que corre desde su
// llegada. Los umbrales en horas vienen de Configuración.

/** Horas que le quedan en el patio (negativo si ya superó el plazo). */
export const horasRestantesFueraDeFrio = (pallet: Pick<Pallet, 'ingresoPatio' | 'horasMaxFueraDeFrio'>, ahora = Date.now()): number => {
  if (!pallet.ingresoPatio || pallet.horasMaxFueraDeFrio === undefined) return Infinity;
  return pallet.horasMaxFueraDeFrio - (ahora - new Date(pallet.ingresoPatio).getTime()) / 3600000;
};

export const calcularEstadoFueraDeFrio = (pallet: Pick<Pallet, 'ingresoPatio' | 'horasMaxFueraDeFrio'>, umbrales: UmbralesFueraDeFrio, ahora?: number): FIFOStatus => {
  const horas = horasRestantesFueraDeFrio(pallet, ahora);
  if (horas < umbrales.fueraDeFrioCriticoHoras) return 'critico';
  if (horas < umbrales.fueraDeFrioPreventivoHoras) return 'preventivo';
  return 'activo';
};

/** "5 h restantes", "45 min restantes" o "Plazo superado hace 3 h". */
export const textoHorasFueraDeFrio = (horas: number): string => {
  if (!Number.isFinite(horas)) return 'Sin plazo';
  if (horas < 0) return `Plazo superado hace ${Math.max(1, Math.round(-horas))} h`;
  if (horas < 1) return `${Math.max(1, Math.round(horas * 60))} min restantes`;
  return `${Math.floor(horas)} h restantes`;
};

/** Porcentaje del plazo fuera de frío ya consumido (0–100). */
export const plazoConsumidoPct = (pallet: Pick<Pallet, 'ingresoPatio' | 'horasMaxFueraDeFrio'>, ahora?: number): number => {
  if (!pallet.horasMaxFueraDeFrio) return 0;
  return Math.min(100, Math.max(0, ((pallet.horasMaxFueraDeFrio - horasRestantesFueraDeFrio(pallet, ahora)) / pallet.horasMaxFueraDeFrio) * 100));
};

// ─── Alerta según dónde está el pallet (DPO-002) ─────────────────────────────

export type TipoAlerta = 'fuera-de-frio' | 'vencimiento';

/** En el patio rige Fuera de frío; en la cámara (y después), Vencimiento. */
export const tipoAlerta = (pallet: Pick<Pallet, 'estado'>): TipoAlerta => pallet.estado === 'Patio' ? 'fuera-de-frio' : 'vencimiento';

export const calcularEstadoAlerta = (pallet: Pallet, parametros: UmbralesVencimiento & UmbralesFueraDeFrio): FIFOStatus =>
  tipoAlerta(pallet) === 'fuera-de-frio' ? calcularEstadoFueraDeFrio(pallet, parametros) : calcularEstadoFIFO(pallet, parametros);

/** Valor de la alerta en texto: horas en el patio o días para vencer. */
export const textoAlerta = (pallet: Pallet): string =>
  tipoAlerta(pallet) === 'fuera-de-frio' ? textoHorasFueraDeFrio(horasRestantesFueraDeFrio(pallet)) : textoDiasParaVencer(diasParaVencer(pallet));

/** Urgencia comparable entre ambas alertas, en horas (menor = más urgente). */
export const urgenciaHoras = (pallet: Pallet): number =>
  tipoAlerta(pallet) === 'fuera-de-frio' ? horasRestantesFueraDeFrio(pallet) : diasParaVencer(pallet) * 24;

export const fifoLabel = (status: FIFOStatus): string =>
  ({ critico: 'CRÍTICO', preventivo: 'PREVENTIVO', activo: 'ÓPTIMO' })[status];

/** Texto corto del tiempo al vencimiento: "12 días", "Vence hoy", "Vencido hace 3 días". */
export const textoDiasParaVencer = (dias: number): string => {
  if (!Number.isFinite(dias)) return 'Sin fecha';
  if (dias < 0) return `Vencido hace ${-dias} día${dias === -1 ? '' : 's'}`;
  if (dias === 0) return 'Vence hoy';
  return `${dias} día${dias === 1 ? '' : 's'}`;
};

// ─── Orden de salida (RN-009) ────────────────────────────────────────────────

export type OrdenSalida = AlertaConfig['orden'];

/** La regla ORDEN activa elige FEFO (primero en vencer) o FIFO (primero envasado). FEFO por defecto. */
export const ordenSalida = (reglas: AlertaConfig[]): OrdenSalida =>
  reglas.find(r => r.activo && r.tipo === 'ORDEN')?.orden ?? 'FEFO';

const claveOrden = (p: Pallet, orden: OrdenSalida) =>
  new Date(orden === 'FEFO' && p.fechaVencimiento ? p.fechaVencimiento : p.fechaEnvasado).getTime();

/**
 * US-R11 — Pallets en cámara del mismo estilo que deberían salir antes que alguno de
 * `despachados` según el orden configurado, y que no van en el despacho.
 */
export function lotesMasAntiguosQue(despachados: Pallet[], pallets: Pallet[], orden: OrdenSalida = 'FEFO'): Pallet[] {
  return pallets
    .filter(p =>
      p.estado === 'En Cámara' &&
      !despachados.some(d => d.id === p.id) &&
      despachados.some(d => d.estilo === p.estilo && claveOrden(p, orden) < claveOrden(d, orden))
    )
    .sort((a, b) => claveOrden(a, orden) - claveOrden(b, orden));
}

/** Pallets del despacho que tienen en cámara otro del mismo estilo que debería salir antes. */
export const palletsFueraDeOrden = (despachados: Pallet[], masAntiguos: Pallet[], orden: OrdenSalida = 'FEFO'): Pallet[] =>
  despachados.filter(d => masAntiguos.some(p => p.estilo === d.estilo && claveOrden(p, orden) < claveOrden(d, orden)));

// ─── Reglas de Configuración → Tipos de alertas ─────────────────────────────

export interface AvisoRegla { clave: string; nombre: string; mensaje: string; pallets?: Pallet[] }

/** Evalúa las reglas activas de stock y vencimiento sobre los pallets en cámara. */
export function evaluarReglas(reglas: AlertaConfig[], pallets: Pallet[], hoy?: string): AvisoRegla[] {
  const enCamara = pallets.filter(p => p.estado === 'En Cámara');
  const n = enCamara.length;
  return reglas.filter(r => r.activo && r.valor !== null).flatMap((regla): AvisoRegla[] => {
    const valor = regla.valor!;
    if (regla.tipo === 'STOCK_MINIMO' && n < valor) {
      return [{ clave: regla.clave, nombre: regla.nombre, mensaje: `Hay ${n} pallets en cámara; el mínimo es ${valor}.` }];
    }
    if (regla.tipo === 'STOCK_MAXIMO' && n > valor) {
      return [{ clave: regla.clave, nombre: regla.nombre, mensaje: `Hay ${n} pallets en cámara; el máximo es ${valor}.` }];
    }
    if (regla.tipo === 'VENCIMIENTO') {
      const proximos = enCamara.filter(p => diasParaVencer(p, hoy) <= valor);
      if (proximos.length) {
        return [{ clave: regla.clave, nombre: regla.nombre, pallets: proximos,
          mensaje: `${proximos.length} pallet${proximos.length === 1 ? '' : 's'} vence${proximos.length === 1 ? '' : 'n'} en ${valor} días o menos.` }];
      }
    }
    return [];
  });
}
