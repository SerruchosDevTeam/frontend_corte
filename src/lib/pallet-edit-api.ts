import { API_BASE, conectar } from './api';

export interface PalletEditData {
  id: number; lote: string; revision: string; idCerveza: number; idEnvase: number;
  cantidad: number; fechaEnvasado: string; fechaIngreso: string; fechaVencimiento: string;
  estado: string; bodega: string; tipoBodega: string; posicion: string;
}
export interface EditOptions {
  pallet: PalletEditData;
  lote: { cantidadPallets: number; edicionMasivaDisponible: boolean; revision: string };
  cervezas: { idCerveza: number; nombreCerveza: string; activo: boolean; vidaUtil: number; horasMaxFueraACamara: number }[];
  envases: { idEnvase: number; nombreEnvase: string; activo: boolean; cantidadMaxima: number }[];
  notas: { idNota: number; idPallet: number; contenido: string; fecha: string }[];
}
export type EditInput = Pick<PalletEditData, 'revision' | 'idCerveza' | 'idEnvase' | 'cantidad' | 'fechaEnvasado'> & {
  revisionLote: string; alcance: 'pallet' | 'lote'; nota: string;
  notas: { idNota: number; idPallet: number; contenidoOriginal: string; contenido: string }[];
};
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem('corte_token');
  if (!token) throw new Error('Inicia sesión para editar pallets.');
  const response = await conectar(`${API_BASE}/pallets${path}`, {
    ...init, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  });
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error(typeof result.error === 'string' ? result.error : 'No se pudo completar la edición.');
  return result.data;
}
export const palletEditApi = {
  permissions: () => request<{
    editar: boolean;
    traspasar?: boolean;
    ingresar?: boolean;
    despachar?: boolean;
    reorganizar: boolean;
    historial: boolean;
  }>('/permisos'),
  get: (id: number) => request<EditOptions>(`/${id}/edicion`),
  save: (id: number, data: EditInput) => request<{ guardado: boolean; ids: number[] }>(`/${id}/datos`, { method: 'PUT', body: JSON.stringify(data) }),
};
