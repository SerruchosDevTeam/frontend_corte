import { normalizarCerveza } from '@/lib/colores-cerveza';
import type { Cerveza, Envase } from '@/lib/config-api';

export const PALLETS_MAX = 999;

const CANTIDADES_INICIALES: Record<string, number> = {
  lager: 48,
  ipa: 36,
  ambar: 40,
  stout: 32,
};

export interface PatioValidationState {
  tipoIngreso: 'uno' | 'varios' | null;
  cervezaSeleccionada?: Cerveza;
  envase: Envase | null;
  loteValido: boolean;
  fechaValida: boolean;
  cantidad: number | '';
  cantidadMax: number;
  pallets: number | '';
  nota: string;
}

export interface LoteInputUpdate {
  raw: string;
  prefijo: string;
}

export interface BackdropClickCheck {
  startedOnBackdrop: boolean;
  endedOnBackdrop: boolean;
  isCurrentTarget: boolean;
  submitting: boolean;
}

export const esEnvaseLata = (envase: Envase): boolean =>
  envase.nombreEnvase.toLowerCase().includes('lata');

// Extraer la parte del año evita literales como el apóstrofo de «’26» en algunas versiones de Intl.
export const anioLoteChile = (): string =>
  new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: 'America/Santiago' })
    .formatToParts(new Date())
    .find(part => part.type === 'year')!.value
    .slice(-2);

export const getHoyChile = (): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date());

export const generarLotePatio = (): string =>
  `${anioLoteChile()}-${String(Math.floor(Math.random() * 999) + 1).padStart(3, '0')}`;

export const getCantidadInicialPatio = (cerveza: Cerveza): number =>
  CANTIDADES_INICIALES[normalizarCerveza(cerveza.nombreCerveza)] ?? 48;

export const getSufijoLote = (lote: string, prefijo: string): string =>
  (lote.startsWith(prefijo) ? lote.slice(3) : '');

export const isLoteSufijoValido = (sufijo: string): boolean =>
  /^[0-9]{3}$/.test(sufijo) && Number(sufijo) >= 1;

export const isFechaEnvasadoValida = (fecha: string, hoy: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(fecha) && fecha <= hoy;

export const sanitizeLoteInput = ({ raw, prefijo }: LoteInputUpdate): string | null => {
  if (/^[0-9]{2}-/.test(raw) && !raw.startsWith(prefijo)) return null;
  const sufijo = raw.startsWith(prefijo) ? raw.slice(3) : raw;
  return `${prefijo}${sufijo.replace(/\D/g, '').slice(0, 3)}`;
};

const isCantidadEnRango = (state: PatioValidationState): boolean => {
  if (state.cantidad === '' || !Number.isInteger(state.cantidad)) return false;
  return state.cantidad >= 1 && state.cantidad <= state.cantidadMax;
};

const isPalletsCountValido = (state: PatioValidationState): boolean => {
  if (state.tipoIngreso === 'uno') return true;
  if (state.pallets === '' || !Number.isInteger(state.pallets)) return false;
  return state.pallets >= 2 && state.pallets <= PALLETS_MAX;
};

const hasCoreSelections = (state: PatioValidationState): boolean =>
  Boolean(state.tipoIngreso && state.cervezaSeleccionada && state.envase);

export const isPatioIngresoValido = (state: PatioValidationState): boolean => {
  if (!hasCoreSelections(state)) return false;
  if (!state.fechaValida || !state.loteValido) return false;
  if (state.nota.trim().length > 1000) return false;
  return isCantidadEnRango(state) && isPalletsCountValido(state);
};

export const shouldCloseOnBackdrop = (check: BackdropClickCheck): boolean => {
  if (check.submitting || !check.isCurrentTarget) return false;
  return check.startedOnBackdrop && check.endedOnBackdrop;
};

export const formatPatioSavedMessage = (rows: unknown[]): string => {
  const suffix = rows.length === 1 ? '' : 's';
  return `${rows.length} pallet${suffix} registrado${suffix} en Patio.`;
};
