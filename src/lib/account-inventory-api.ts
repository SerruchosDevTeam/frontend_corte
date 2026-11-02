import { API_BASE } from './api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem('corte_token');
  if (!token) throw new Error('Inicie sesión para consultar sus datos.');
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` } });
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error(typeof result.error === 'string' ? result.error : 'No se pudo completar la operación.');
  return result.data;
}
export interface Profile {
  idUsuario: number; rut: string | null; nombre: string; apellidoPaterno: string;
  apellidoMaterno: string | null; correo: string; telefono: string | null;
  estado: boolean; tipoUsuario: { nombreTipo: string };
}
export interface ProfileUpdate { correo: string; telefono: string; currentPassword?: string; password?: string }
export interface InventoryRow {
  id: number; lote: string; cerveza: string; envase: string; envaseActivo: boolean;
  cantidad: number; estado: string; bodega: string; posicion: string;
  fechaIngreso: string; fechaEnvasado: string; vencimiento: string;
}
export interface PatioPalletDetail {
  id: number; lote: string; cerveza: string; envase: string; cantidad: number;
  estado: string; bodega: string; posicion: string;
  fechaIngreso: string; fechaEnvasado: string; vencimiento: string;
  notas: { id: number; contenido: string; fecha: string; autor: string }[];
}
export interface PatioIngresoInput {
  codigoLote: string; idCerveza: number; envase: 'Lata' | 'Barril';
  cantidad: number; numeroPallets: number; fechaEnvasado: string;
  notaCalidad: string;
}
export type InventoryWarehouseType = 'CAMARA_FRIO_1' | 'PATIO' | 'CAMARA_FRIO_2';
export interface InventoryWarehouse { idBodega: number; nombre: string; tipo: InventoryWarehouseType }
export interface CompleteInventoryRow extends InventoryRow {
  idBodega: number;
  tipoBodega: InventoryWarehouseType;
  fechaEnvasado: string;
}
export interface CompleteInventory { warehouses: InventoryWarehouse[]; rows: CompleteInventoryRow[] }
export const INVENTORY_KEY = '/warehouses/inventory';

export async function completeInventory(): Promise<CompleteInventory> {
  try {
    const data = await request<CompleteInventory>(INVENTORY_KEY);
    if (!Array.isArray(data?.rows) || !Array.isArray(data?.warehouses)) {
      throw new Error('El servidor devolvió un inventario incompleto. Intenta actualizar nuevamente.');
    }
    return data;
  } catch (error) {
    if (error instanceof TypeError) throw new Error('No se pudo conectar con el servidor. Revisa tu conexión e intenta actualizar.');
    if (error instanceof SyntaxError) throw new Error('El servidor devolvió una respuesta inválida. Intenta actualizar nuevamente.');
    throw error;
  }
}
export const profileApi = {
  get: () => request<Profile>('/profile'),
  update: (data: ProfileUpdate) => request<Profile>('/profile', { method: 'PUT', body: JSON.stringify(data) }),
};
export const locationInventory = (location: 'patio' | 'bodega-2') => request<{ configured: boolean; rows: InventoryRow[] }>(`/warehouses/locations/${location}/inventory`);
export const warehousePalletDetail = (location: 'patio' | 'bodega-2', id: number) => request<PatioPalletDetail>(`/warehouses/locations/${location}/pallets/${id}`);
export const createPatioIngreso = (data: PatioIngresoInput) => request<{ rows: InventoryRow[] }>('/warehouses/locations/patio/ingresos', {
  method: 'POST', body: JSON.stringify(data),
});
