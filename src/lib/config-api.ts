import { requestData } from './api';

export interface Envase { idEnvase: number; nombreEnvase: string; activo: boolean }
export interface Cerveza { idCerveza: number; nombreCerveza: string; vidaUtil: number; horasMaxFueraACamara: number; color: string; activo: boolean }
export interface AlertaConfig { clave: string; nombre: string; tipo: 'STOCK_MINIMO' | 'STOCK_MAXIMO' | 'VENCIMIENTO' | 'ORDEN'; valor: number | null; orden: 'FEFO' | 'FIFO'; activo: boolean }

export interface PermisoCargo { idPermiso: number; nombre: string }
export interface Cargo { idTipoUsuario: number; nombre: string; permisos: number[] }

const request = <T,>(path: string, init?: RequestInit) => requestData<T>(`/config/${path}`, init);

export const configApi = {
  permisos: () => request<{ permisos: PermisoCargo[]; cargos: Cargo[] }>('permisos'),
  cambiarPermiso: (idTipoUsuario: number, idPermiso: number, activo: boolean) => request(`permisos/${idTipoUsuario}/${idPermiso}`, { method: 'PUT', body: JSON.stringify({ activo }) }),
  estadoEnvase: (id: number, activo: boolean) => request<Envase>(`envases/${id}/estado`, { method: 'PATCH', body: JSON.stringify({ activo }) }),
  estadoCerveza: (id: number, activo: boolean) => request<Cerveza>(`cervezas/${id}/estado`, { method: 'PATCH', body: JSON.stringify({ activo }) }),
  estadoAlerta: (clave: string, activo: boolean) => request<AlertaConfig>(`alertas/${encodeURIComponent(clave)}/estado`, { method: 'PATCH', body: JSON.stringify({ activo }) }),
  envases: () => request<Envase[]>('envases'),
  coloresCervezas: () => request<{ nombreCerveza: string; color: string }[]>('colores-cervezas'),
  cervezasActivas: () => request<Cerveza[]>('cervezas-activas'),
  cervezas: () => request<Cerveza[]>('cervezas'),
  alertas: () => request<AlertaConfig[]>('alertas'),
  guardarEnvase: (data: Omit<Envase, 'idEnvase'>, id?: number) => request<Envase>(`envases${id ? `/${id}` : ''}`, { method: id ? 'PUT' : 'POST', body: JSON.stringify(data) }),
  guardarCerveza: (data: Omit<Cerveza, 'idCerveza'>, id?: number) => request<Cerveza>(`cervezas${id ? `/${id}` : ''}`, { method: id ? 'PUT' : 'POST', body: JSON.stringify(data) }),
  guardarAlerta: (data: Omit<AlertaConfig, 'clave'>, clave?: string) => request<AlertaConfig>(`alertas${clave ? `/${encodeURIComponent(clave)}` : ''}`, { method: clave ? 'PUT' : 'POST', body: JSON.stringify(data) }),
};
