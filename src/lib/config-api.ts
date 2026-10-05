import { API_BASE } from './api';

export interface Envase { idEnvase: number; nombreEnvase: string; cantidadMaxima: number; activo: boolean }
export interface Cerveza { idCerveza: number; nombreCerveza: string; vidaUtil: number; horasMaxFueraACamara: number; color: string; activo: boolean }
export interface AlertaConfig { clave: string; nombre: string; tipo: 'STOCK_MINIMO' | 'STOCK_MAXIMO' | 'VENCIMIENTO' | 'ORDEN'; valor: number | null; orden: 'FEFO' | 'FIFO'; activo: boolean }
/** Umbrales y capacidades editables en Configuración (DPO-010). */
export interface Parametros {
  vencimientoCriticoDias: number; vencimientoPreventivoDias: number;
  fueraDeFrioCriticoHoras: number; fueraDeFrioPreventivoHoras: number;
  maxNivelesTorre: number; capacidadCamara: number;
}
/** Lo que usan las alertas y el ingreso: parámetros, cantidad máxima por envase y reglas activas. */
export interface ParametrosOperacion extends Parametros {
  cantidadMaximaPorEnvase: Record<string, number | null>;
  reglas: AlertaConfig[];
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem('corte_token');
  if (!token) throw new Error('Inicie sesión nuevamente para administrar la configuración.');
  const response = await fetch(`${API_BASE}/config/${path}`, {
    ...init, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  });
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error(typeof result.error === 'string' ? result.error : 'No se pudo completar la operación.');
  return result.data;
}

export const configApi = {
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
  parametros: () => request<ParametrosOperacion>('parametros'),
  guardarParametros: (data: Parametros) => request<Parametros>('parametros', { method: 'PUT', body: JSON.stringify(data) }),
  guardarAlerta: (data: Omit<AlertaConfig, 'clave'>, clave?: string) => request<AlertaConfig>(`alertas${clave ? `/${encodeURIComponent(clave)}` : ''}`, { method: clave ? 'PUT' : 'POST', body: JSON.stringify(data) }),
};
