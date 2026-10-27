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
export const profileApi = {
  get: () => request<Profile>('/profile'),
  update: (data: ProfileUpdate) => request<Profile>('/profile', { method: 'PUT', body: JSON.stringify(data) }),
};
export const locationInventory = (location: 'patio' | 'bodega-2') => request<{ configured: boolean; rows: InventoryRow[] }>(`/warehouses/locations/${location}/inventory`);
export const warehousePalletDetail = (location: 'patio' | 'bodega-2', id: number) => request<PatioPalletDetail>(`/warehouses/locations/${location}/pallets/${id}`);
export const createPatioIngreso = (data: PatioIngresoInput) => request<{ rows: InventoryRow[] }>('/warehouses/locations/patio/ingresos', {
  method: 'POST', body: JSON.stringify(data),
});
