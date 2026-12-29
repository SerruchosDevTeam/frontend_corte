import { requestData } from './api';

export interface Envase { idEnvase: number; nombreEnvase: string; cantidadMaxima: number; activo: boolean }
export interface Cerveza { idCerveza: number; nombreCerveza: string; vidaUtil: number; horasMaxFueraACamara: number; color: string; activo: boolean }
export interface AlertaConfig { clave: string; nombre: string; tipo: 'STOCK_MINIMO' | 'STOCK_MAXIMO' | 'VENCIMIENTO' | 'ORDEN'; valor: number | null; orden: 'FEFO' | 'FIFO'; activo: boolean }
export interface PermisoItem { idPermiso: number; nombrePermiso: string; descripcion: string | null }
export interface CargoPermisos { idTipoUsuario: number; nombreTipo: string; esJefePlanta: boolean; permisosIds: number[]; usuariosCount: number; usuariosAfectados?: number }
export interface PermisosMatrixResponse { permisos: PermisoItem[]; cargos: CargoPermisos[] }

const request = <T,>(path: string, init?: RequestInit) => requestData<T>(`/config/${path}`, init);

export const configApi = {
  estadoEnvase: (id: number, activo: boolean) => request<Envase>(`envases/${id}/estado`, { method: 'PATCH', body: JSON.stringify({ activo }) }),
  estadoCerveza: (id: number, activo: boolean) => request<Cerveza>(`cervezas/${id}/estado`, { method: 'PATCH', body: JSON.stringify({ activo }) }),
  estadoAlerta: (clave: string, activo: boolean) => request<AlertaConfig>(`alertas/${encodeURIComponent(clave)}/estado`, { method: 'PATCH', body: JSON.stringify({ activo }) }),
  envases: () => request<Envase[]>('envases'),
  envasesActivos: () => request<Envase[]>('envases-activos'),
  coloresCervezas: () => request<{ nombreCerveza: string; color: string }[]>('colores-cervezas'),
  cervezasActivas: () => request<Cerveza[]>('cervezas-activas'),
  cervezas: () => request<Cerveza[]>('cervezas'),
  alertas: () => request<AlertaConfig[]>('alertas'),
  permisos: () => request<PermisosMatrixResponse>('permisos'),
  crearCargo: (data: { nombreTipo: string; permisosIds: number[] }) =>
    request<CargoPermisos>('cargos', { method: 'POST', body: JSON.stringify(data) }),
  actualizarPermisosCargo: (id: number, data: { nombreTipo?: string; permisosIds: number[] }) =>
    request<CargoPermisos>(`cargos/${id}/permisos`, { method: 'PUT', body: JSON.stringify(data) }),
  guardarEnvase: (data: Omit<Envase, 'idEnvase'>, id?: number) => request<Envase>(`envases${id ? `/${id}` : ''}`, { method: id ? 'PUT' : 'POST', body: JSON.stringify(data) }),
  guardarCerveza: (data: Omit<Cerveza, 'idCerveza'>, id?: number) => request<Cerveza>(`cervezas${id ? `/${id}` : ''}`, { method: id ? 'PUT' : 'POST', body: JSON.stringify(data) }),
  guardarAlerta: (data: Omit<AlertaConfig, 'clave'>, clave?: string) => request<AlertaConfig>(`alertas${clave ? `/${encodeURIComponent(clave)}` : ''}`, { method: clave ? 'PUT' : 'POST', body: JSON.stringify(data) }),
};
