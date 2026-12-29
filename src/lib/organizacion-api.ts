import { requestData } from './api';

export type EnvaseMotor = 'LATA' | 'EURO' | 'SLIM' | 'PETAINER';

export interface PalletMotor {
  id: number;
  lote: string;
  estilo: string;
  envase: EnvaseMotor;
  envaseNombre: string;
  cantidad: number;
  envasado: string; // YYYY-MM-DD
  horasFuera: number;
  horasMaxFuera?: number;
}

export interface AlertaOrganizacion {
  tipo: 'desorden' | 'emergencia_latas' | 'latas_patio' | 'horas_fuera' | 'capacidad' | 'especial' | 'dato_mal_puesto';
  severidad: 'critica' | 'advertencia' | 'info';
  mensaje: string;
  palletId?: number;
  posicion?: string;
}

export interface PasoOrganizacion {
  numero: number;
  pallet: PalletMotor;
  origen: string; // 'PATIO' | 'A1'..'D4'
  nivelOrigen: number | null;
  destino: string; // 'PATIO' | 'A1'..'D4'
  nivelDestino: number | null;
  temporal: boolean;
  esEmergencia: boolean;
  nota?: string;
}

export interface EstadoSnapshot {
  torres: Record<string, PalletMotor[]>;
  patio: PalletMotor[];
}

export interface PlanOrganizacionResponse {
  organizacionId: string;
  firmaEstado: string;
  generadoEn: string;
  ordenadaInicial: boolean;
  ordenadaFinal: boolean;
  traslados: number;
  ahorroVsPatio: number | null;
  basePatio: number | null;
  ahorroVsVaciar: number;
  baseVaciar: number;
  duracionMs: number;
  palletsSalen: number;
  capacidadTotal: number;
  modo: 'reglas' | 'sin_cambios';
  alertasOrdenInicial: string[];
  alertasOrdenFinal: string[];
  avisos: AlertaOrganizacion[];
  palletsAfuera: PalletMotor[];
  pasos: PasoOrganizacion[];
  estadoInicial: EstadoSnapshot;
  estadoFinal: EstadoSnapshot;
}

export interface EjecutarPasoPayload {
  organizacionId: string;
  pasoNumero: number;
  totalPasos: number;
  palletId: number;
  origen: string;
  destino: string;
  nivelDestino?: number | null;
  firmaEstado: string;
  manual?: boolean;
  destinoSugerido?: string;
  excepcionFifo?: boolean;
  lotesBloqueados?: string[];
}

export interface EjecutarPasoResponse {
  guardado: true;
  organizacionId: string;
  pasoNumero: number;
  firmaEstado: string;
  movimiento: {
    palletId: number;
    origen: string;
    nivelOrigen: number | null;
    destino: string;
    nivelDestino: number | null;
  };
}

export interface DeshacerPasoPayload {
  organizacionId: string;
  pasoNumero: number;
  totalPasos: number;
  palletId: number;
  origenOriginal: string;
  nivelOrigenOriginal?: number | null;
  destinoActual: string;
  nivelDestinoActual?: number | null;
  firmaEstado: string;
}

export interface DeshacerPasoResponse {
  deshecho: true;
  organizacionId: string;
  pasoNumero: number;
  firmaEstado: string;
  movimiento: {
    palletId: number;
    desde: string;
    nivelDesde: number | null;
    hacia: string;
    nivelHacia: number | null;
  };
}

export const organizacionApi = {
  obtenerPlan: () => requestData<PlanOrganizacionResponse>('/organizacion/plan'),
  ejecutarPaso: (payload: EjecutarPasoPayload) =>
    requestData<EjecutarPasoResponse>('/organizacion/ejecutar-paso', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deshacerPaso: (payload: DeshacerPasoPayload) =>
    requestData<DeshacerPasoResponse>('/organizacion/deshacer-paso', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

function clonarSnapshot(snap: EstadoSnapshot): EstadoSnapshot {
  const torres: Record<string, PalletMotor[]> = {};
  for (const [k, v] of Object.entries(snap.torres)) {
    torres[k] = [...v];
  }
  return { torres, patio: [...snap.patio] };
}

/** Construye la secuencia de estados [0..N] para el simulador paso a paso y el modo guiado. */
export function construirEstadosIntermedios(
  inicial: EstadoSnapshot,
  pasos: PasoOrganizacion[],
): EstadoSnapshot[] {
  const estados: EstadoSnapshot[] = [clonarSnapshot(inicial)];
  let actual = clonarSnapshot(inicial);
  for (const paso of pasos) {
    actual = clonarSnapshot(actual);
    if (paso.origen === 'PATIO') {
      const idx = actual.patio.findIndex(p => p.id === paso.pallet.id);
      if (idx !== -1) actual.patio.splice(idx, 1);
    } else {
      const torre = actual.torres[paso.origen] ?? [];
      const idx = torre.findIndex(p => p.id === paso.pallet.id);
      if (idx !== -1) torre.splice(idx, 1);
      if (torre.length === 0) delete actual.torres[paso.origen];
      else actual.torres[paso.origen] = torre;
    }

    if (paso.destino === 'PATIO') {
      actual.patio.push(paso.pallet);
    } else {
      const torre = actual.torres[paso.destino] ?? [];
      torre.push(paso.pallet);
      actual.torres[paso.destino] = torre;
    }
    estados.push(actual);
  }
  return estados;
}
