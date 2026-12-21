import { requestData } from './api';
import { esPosicionValida, puedeApilar } from './apilado';
import type { Pallet, TipoEnvase } from './types';

export type UbicacionTraspaso = 'PATIO' | 'CAMARA_FRIO_1' | 'BODEGA_2';

export interface PosicionCamaraInput {
  row: number;
  col: number;
  nivel: number;
}

export interface ArmadoLoteItem {
  idLote: number;
  lote: string;
  cerveza: string;
  cantidadCajas: number;
}

export interface PalletArmadoPreview {
  idLote: number;
  lote: string;
  cerveza: string;
  cantidadCajas: number;
}

export interface PatioACamaraResponse {
  traspasados: number;
  pallets: { idPallet: number; lote: string; posicion: string }[];
}

export interface CamaraAPatioResponse {
  traspasados: number;
  palletIds: number[];
}

export interface HaciaBodega2Response {
  desarmados: number;
  totalCajasSumadas: number;
  resumenPorLote: { idLote: number; lote: string; cerveza: string; cajasSumadas: number; stockNuevo: number }[];
}

export interface DesdeBodega2Response {
  destino: 'PATIO' | 'CAMARA_FRIO_1';
  maxCajasPorPallet: number;
  totalPallets: number;
  totalCajas: number;
  palletsCreados: { idPallet: number; idLote: number; lote: string; cerveza: string; cantidadCajas: number; ubicacion: string }[];
}

export function normalizarEnvasePallet(nombreEnvase: string): TipoEnvase {
  const n = nombreEnvase.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (n.includes('lata')) return 'Lata';
  if (n.includes('petainer')) return 'Petainer';
  return 'Barril';
}

// Espejo de backend (HU-18 CA-07/CA-08): arma pallets completos de maxCajasPorPallet
// más el sobrante, sin mezclar lotes distintos.
export function planificarArmadoCajas(items: ArmadoLoteItem[], maxCajasPorPallet: number): PalletArmadoPreview[] {
  const max = Number.isInteger(maxCajasPorPallet) && maxCajasPorPallet > 0 ? maxCajasPorPallet : 72;
  const plan: PalletArmadoPreview[] = [];
  for (const item of items) {
    if (!Number.isInteger(item.cantidadCajas) || item.cantidadCajas <= 0) continue;
    let restante = item.cantidadCajas;
    while (restante > 0) {
      const cantidadCajas = Math.min(restante, max);
      plan.push({
        idLote: item.idLote,
        lote: item.lote,
        cerveza: item.cerveza,
        cantidadCajas,
      });
      restante -= cantidadCajas;
    }
  }
  return plan;
}

export function puedeUbicarEnCelda(
  stack: Pallet[],
  envase: TipoEnvase,
  row: number,
  col: number,
): boolean {
  if (!esPosicionValida(row, col, envase)) return false;
  if (!puedeApilar(stack, { envase }, row, col)) return false;
  // DPO-012 / HU-06 CA-05: nada puede apilarse encima de un Petainer.
  if (stack.some(p => p.envase === 'Petainer')) return false;
  return true;
}

const ORDEN_CELDAS_LATAS: [number, number][] = [
  [0, 0], [0, 1], [0, 2],
  [1, 0], [1, 1], [1, 2],
  [2, 0], [2, 1], [2, 2],
  [3, 1], // D2
  [3, 2], // D3 auxiliar
  [0, 3], [1, 3], [2, 3], [3, 3], // Columna 4 extra
];

const ORDEN_CELDAS_BARRILES: [number, number][] = [
  [0, 4], [0, 5],
  [1, 4], [1, 5],
  [2, 4], [2, 5],
  [0, 3], [1, 3], [2, 3], [3, 3], // Columna 4 extra
  [3, 2], // D3 auxiliar
];

export function sugerirCeldaLibreCamara(
  palletsEnCamara: Pallet[],
  envase: TipoEnvase,
): PosicionCamaraInput | null {
  const activas = palletsEnCamara.filter(p => p.estado === 'En Cámara');
  const orden = envase === 'Lata' ? ORDEN_CELDAS_LATAS : ORDEN_CELDAS_BARRILES;
  for (const [row, col] of orden) {
    const stack = activas.filter(p => p.posicion.row === row && p.posicion.col === col);
    if (puedeUbicarEnCelda(stack, envase, row, col)) {
      return { row, col, nivel: stack.length + 1 };
    }
  }
  return null;
}

export const traspasosApi = {
  patioACamara: (items: { idPallet: number; posicion: PosicionCamaraInput }[]) =>
    requestData<PatioACamaraResponse>('/traspasos/patio-a-camara', {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),
  camaraAPatio: (palletIds: number[]) =>
    requestData<CamaraAPatioResponse>('/traspasos/camara-a-patio', {
      method: 'POST',
      body: JSON.stringify({ palletIds }),
    }),
  haciaBodega2: (origen: 'PATIO' | 'CAMARA_FRIO_1', palletIds: number[]) =>
    requestData<HaciaBodega2Response>('/traspasos/hacia-bodega-2', {
      method: 'POST',
      body: JSON.stringify({ origen, palletIds }),
    }),
  desdeBodega2: (payload: {
    destino: 'PATIO' | 'CAMARA_FRIO_1';
    items: { idLote: number; cantidadCajas: number }[];
    posiciones?: PosicionCamaraInput[];
  }) =>
    requestData<DesdeBodega2Response>('/traspasos/desde-bodega-2', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
