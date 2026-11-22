// Tipos TypeScript compartidos con el backend Express.
// Estos contratos deben coincidir con los modelos del API REST.

// Los estilos provienen del catálogo de cervezas, que puede crecer desde Configuración.
export type EstiloCerveza = string;

// Nota: el wireframe usa 'En Camión' para pallets despachados en tránsito.
// 'Despachado' queda reservado para el cierre del ciclo en el backend.
export type EstadoPallet = 'En Cámara' | 'En Camión' | 'Despachado' | 'Entregado' | 'Reservado';

export type TipoEnvase = 'Barril' | 'Lata';

export interface Posicion {
  row: number;
  col: number;
  /** Nivel de apilado 1..MAX_NIVELES (1 = base); sin él se asume nivel 1. */
  nivel?: number;
}

export interface Pallet {
  id: string;
  lote: string;
  estilo: EstiloCerveza;
  fechaEnvasado: string; // ISO 8601
  fechaIngreso?: string; // ISO 8601; fecha de ingreso del pallet para desempatar vencimientos.
  fechaVencimiento?: string; // ISO 8601; vencimiento guardado al registrar el pallet.
  posicion: Posicion;
  estado: EstadoPallet;
  cantidad: number;
  envase: TipoEnvase;
  notasCalidad?: string[];
}

export type CreatePalletDTO = Omit<Pallet, 'id'>;

export interface ActivityEntry {
  id: string;
  tipo: 'Ingreso' | 'Despacho' | 'Movimiento' | 'Nota';
  lote: string;
  estilo: string;
  fechaHora: string; // ISO 8601
  descripcion: string;
  usuario: string;
  cantidad?: number;
}

export interface PalletDelLote {
  id: string;
  estado: string;
  cantidad: number;
  posicion: string | null;
}

export interface TrazabilidadPallet {
  movimientos: ActivityEntry[];
  palletsLote: PalletDelLote[];
}

export interface ConfigFIFO {
  temperatura: { min: number; max: number; alerta: number };
  limitesPorEstilo: Record<string, number>; // horas máx fuera de cámara
  alertas: { critico: number; preventivo: number }; // horas restantes
}

export type FIFOStatus = 'critico' | 'preventivo' | 'activo';

export interface UpdatePalletDTO {
  posicion?: Posicion;
  nota?: string;
}
