import { requestData } from './api';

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
export interface CargoOption { idTipoUsuario: number; nombreTipo: string }

const request = <T,>(path = '', init?: RequestInit) => requestData<T>(`/usuarios${path}`, init);

export const usuariosApi = {
  get: (id: number) => request<Usuario>(`/${id}`),
  update: (id: number, data: CrearUsuario & { estado: boolean; password?: string }) =>
    request<Usuario>(`/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  list: () => request<Usuario[]>(),
  cargos: () => request<CargoOption[]>('/cargos'),
  create: (data: CrearUsuario) => request<Usuario>('', { method: 'POST', body: JSON.stringify(data) }),
  setEstado: (id: number, estado: boolean) =>
    request<Usuario>(`/${id}/estado`, { method: 'PATCH', body: JSON.stringify({ estado }) }),
};
