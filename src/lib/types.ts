// Tipos TypeScript compartidos con el backend Express.
// Estos contratos deben coincidir con los modelos del API REST.

// Los estilos provienen del catálogo de cervezas, que puede crecer desde Configuración.
export type EstiloCerveza = string;

// Nota: el wireframe usa 'En Camión' para pallets despachados en tránsito.
// 'Despachado' queda reservado para el cierre del ciclo en el backend.
// Flujo: Patio (recién registrado) → En Cámara (ubicado) → En Camión (despachado) (DPO-005).
export type EstadoPallet = 'Patio' | 'En Cámara' | 'En Camión' | 'Despachado' | 'Entregado' | 'Reservado';

export type TipoEnvase = 'Barril' | 'Lata';

export interface Posicion {
  row: number;
  col: number;
  /** Nivel de apilado desde 1 (base); sin él se asume nivel 1. */
  nivel?: number;
}

export interface Pallet {
  id: string;
  lote: string;
  estilo: EstiloCerveza;
  fechaEnvasado: string; // ISO 8601
  /** Envasado + vida útil del estilo al registrar (RN-010); sin hora. */
  fechaVencimiento?: string;
  posicion: Posicion;
  estado: EstadoPallet;
  cantidad: number;
  envase: TipoEnvase;
  notasCalidad?: string[];
  /** Pallets del patio: hora exacta de llegada; desde ahí corre el plazo fuera de frío (RN-007). */
  ingresoPatio?: string;
  /** Plazo fuera de frío del estilo, en horas (Configuración → Tipos de cerveza). */
  horasMaxFueraDeFrio?: number;
  /** Superó su plazo fuera de frío antes de entrar a la cámara (RN-029). */
  excedioFueraDeFrio?: boolean;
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

export type FIFOStatus = 'critico' | 'preventivo' | 'activo';

export interface UpdatePalletDTO {
  posicion?: Posicion;
  nota?: string;
}
