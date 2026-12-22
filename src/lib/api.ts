import { CreatePalletDTO, Pallet, UpdatePalletDTO } from './types';

// Cliente HTTP compartido por todas las consultas y operaciones del backend.
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

interface PalletOperationResponse { success: boolean; data: { guardado: boolean } }
interface DespachoResponse { success: boolean; data: { guardado: boolean; cantidadDespachada: number; saldo: number } }

interface CrearPalletResponse {
  success: boolean;
  data: {
    idPallet: number;
    idLote: number;
    idEnvase: number;
    cantidadProductos: number;
    estado: string;
  };
}

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

// fetch solo rechaza cuando no hubo respuesta; sus mensajes son del navegador y vienen en inglés.
export async function conectar(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('No se pudo conectar con el servidor. Revisa la conexión e intenta de nuevo.', 0);
  }
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('corte_token') : null;
  const headers = new Headers(init?.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (typeof init?.body === 'string' && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const res = await conectar(`${API_BASE}${path}`, {
    ...init,
    headers,
  });
  const result = await res.json().catch(() => null);
  if (!res.ok || result?.success === false) throw new ApiError(typeof result?.error === 'string' ? result.error : 'No se pudo completar la operación.', res.status);
  if (result === null) throw new ApiError('El servidor devolvió una respuesta inválida.', res.status);
  return result;
}

export const fetcher = request;
export const requestData = <T,>(path: string, init?: RequestInit): Promise<T> =>
  request<{ data: T }>(path, init).then(result => result.data);

// HU-19: tipos de la bitácora de auditoría.
export interface RegistroBitacora {
  id: number;
  usuario: string;
  accion: string;
  entidad: string;
  idEntidad: number | null;
  detalle: string | null;
  motivo: string | null;
  fechaHora: string;
}
export interface BitacoraPagina {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  registros: RegistroBitacora[];
}
export interface UsuarioBitacora {
  id: number;
  nombre: string;
}
export interface UsuarioBitacora {
  idUsuario: number;
  nombre: string;
}

export const api = {
  pallets: {
    eliminarPatio: (id: string) => request<{ success: boolean; data: { eliminado: boolean } }>(`/pallets/${id}/patio`, { method: 'DELETE' }),
    devolverAPatio: (id: string) => request<{ success: boolean; data: { guardado: boolean; estado: string } }>(`/pallets/${id}/devolver-patio`, { method: 'POST' }),
    create: async (data: CreatePalletDTO) => {
      const response = await request<CrearPalletResponse>('/pallets', {
        method: 'POST',
        body: JSON.stringify({
          cantidadCajas: data.cantidad,
          codigoLoteNuevo: data.lote,
          fechaProducida: data.fechaEnvasado,
          estilo: data.estilo,
          envase: data.envase,
          posicion: data.posicion,
          notaCalidad: data.notasCalidad?.[0],
        }),
      });

      return response.data;
    },
    agregarNota: (id: string, nota: string) =>
      request<PalletOperationResponse>(`/pallets/${id}/notas`, { method: 'POST', body: JSON.stringify({ nota }) }),
    update: (id: string, data: UpdatePalletDTO) =>
      request<PalletOperationResponse>(`/pallets/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    reorganizar: (movimientos: Pallet[], esperado: Pallet[]) =>
      request<PalletOperationResponse>('/pallets/reorganizar', { method: 'POST', body: JSON.stringify({
        movimientos: movimientos.map(p => ({ id: Number(p.id), posicion: p.posicion })),
        esperado: esperado.map(p => ({ id: Number(p.id), posicion: p.posicion })),
      }) }),
    despacharVarios: (ids: string[], destino: string) =>
      request<PalletOperationResponse>('/pallets/despachar-varios', { method: 'POST', body: JSON.stringify({ ids: ids.map(Number), destino }) }),
    despachar: (id: string, destino?: string, cantidad?: number) =>
      request<DespachoResponse>(`/pallets/${id}/despacho`, { method: 'POST', body: JSON.stringify({ destino, cantidad }) }),
  },
  bitacora: {
    list: (params: { page?: number; pageSize?: number; idUsuario?: number; accion?: string; entidad?: string; desde?: string; hasta?: string }) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') qs.set(k, String(v)); });
      const query = qs.toString();
      return requestData<BitacoraPagina>(`/bitacora${query ? `?${query}` : ''}`);
    },
    usuarios: () => requestData<UsuarioBitacora[]>('/bitacora/usuarios'),
  },
};