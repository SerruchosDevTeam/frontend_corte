import { requestData as request } from './api';
export interface Profile {
  idUsuario: number; rut: string | null; nombre: string; apellidoPaterno: string;
  apellidoMaterno: string | null; correo: string; telefono: string | null;
  estado: boolean; tipoUsuario: { nombreTipo: string };
}
export interface ProfileUpdate { correo: string; telefono: string; currentPassword?: string; password?: string }
export interface InventoryRow {
  id: number; lote: string; cerveza: string; envase: string; envaseActivo: boolean;
  cantidad: number; estado: string; bodega: string; posicion: string; fechaIngreso: string; vencimiento: string;
}
export const profileApi = {
  get: () => request<Profile>('/profile'),
  update: (data: ProfileUpdate) => request<Profile>('/profile', { method: 'PUT', body: JSON.stringify(data) }),
};
export const locationInventory = (location: 'patio' | 'bodega-2') => request<{ configured: boolean; rows: InventoryRow[] }>(`/warehouses/locations/${location}/inventory`);
