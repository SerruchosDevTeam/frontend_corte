import { API_BASE } from './api';

export interface Usuario {
  id: number;
  rut: string;
  correo: string;
  nombre: string;
  apellido: string;
  apellido_paterno: string;
  apellido_materno: string;
  id_tipo_usuario: string;
  telefono: string;
  estado: boolean;
}

export type CrearUsuario = Omit<Usuario, 'id' | 'estado' | 'apellido_paterno'>;

async function request<T>(path = '', init?: RequestInit): Promise<T> {
  const token = localStorage.getItem('corte_token');
  if (!token) throw new Error('Inicie sesión nuevamente para administrar usuarios.');
  const response = await fetch(`${API_BASE}/usuarios${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  });
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(typeof result.error === 'string' ? result.error : 'No se pudo completar la operación.');
  }
  return result.data;
}

export const usuariosApi = {
  get: (id: number) => request<Usuario>(`/${id}`),
  update: (id: number, data: CrearUsuario & { estado: boolean; password?: string }) =>
    request<Usuario>(`/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  list: () => request<Usuario[]>(),
  create: (data: CrearUsuario) => request<Usuario>('', { method: 'POST', body: JSON.stringify(data) }),
  setEstado: (id: number, estado: boolean) =>
    request<Usuario>(`/${id}/estado`, { method: 'PATCH', body: JSON.stringify({ estado }) }),
};
