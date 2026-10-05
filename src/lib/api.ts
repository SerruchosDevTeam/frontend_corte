import { CreatePalletDTO, Pallet, UpdatePalletDTO } from './types';

// Cliente HTTP centralizado. En desarrollo apunta a las API routes de Next.js
// (proxy/mock); en producción apunta directo al backend Express vía env var.
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

interface PalletOperationResponse { success: boolean; data: { guardado: boolean } }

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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(typeof window !== 'undefined' && localStorage.getItem('corte_token') ? { Authorization: `Bearer ${localStorage.getItem('corte_token')}` } : {}) },
  });
  const result = await res.json();
  if (!res.ok || result.success === false) throw new Error(typeof result.error === 'string' ? result.error : 'No se pudo guardar la operación.');
  return result;
}

export const fetcher = async <T,>(url: string): Promise<T> => {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('corte_token')
      : null;

  const response = await fetch(`${API_BASE}${url}`, {
    headers: token
      ? {
        Authorization: `Bearer ${token}`,
      }
      : {},
  });

  if (!response.ok) {
    throw new Error(`API error ${response.status}: ${url}`);
  }

  return response.json();
};

export const api = {
  pallets: {
    list: () => request<Pallet[]>('/pallets'),
    create: async (data: CreatePalletDTO) => {
      const response = await request<CrearPalletResponse>('/pallets', {
        method: 'POST',
        body: JSON.stringify({
          cantidadCajas: data.cantidad,
          codigoLoteNuevo: data.lote,
          fechaProducida: data.fechaEnvasado,
          estilo: data.estilo,
          envase: data.envase,
          // Con posición entra directo a la cámara; sin ella queda en el patio.
          ...(data.estado === 'En Cámara' ? { posicion: data.posicion } : {}),
          nota: data.notasCalidad?.[0],
        }),
      });

      return response.data;
    },
    /** Pasa un pallet del patio a la cámara (RF-ING-07). */
    ubicar: (id: string, posicion: { row: number; col: number; nivel?: number }) =>
      request<{ success: boolean; data: { posicion: { row: number; col: number; nivel: number }; excedioFueraDeFrio: boolean } }>(`/pallets/${id}/ubicar`, { method: 'POST', body: JSON.stringify({ posicion }) }).then(r => r.data),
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
    despachar: (id: string, destino?: string) =>
      request<PalletOperationResponse>(`/pallets/${id}/despacho`, { method: 'POST', body: JSON.stringify({ destino }) }),
  },
};
