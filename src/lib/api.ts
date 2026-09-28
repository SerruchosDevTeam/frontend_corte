import { CreatePalletDTO, Pallet, UpdatePalletDTO } from './types';

// Cliente HTTP centralizado. En desarrollo apunta a las API routes de Next.js
// (proxy/mock); en producción apunta directo al backend Express vía env var.
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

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
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${path}`);
  return res.json();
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
          posicion: data.posicion,
          notaCalidad: data.notasCalidad?.[0],
        }),
      });

      return response.data;
    },
    update: (id: string, data: UpdatePalletDTO) =>
      request<Pallet>(`/pallets/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    despachar: (id: string, destino?: string) =>
      request<Pallet>(`/pallets/${id}/despacho`, { method: 'POST', body: JSON.stringify({ destino }) }),
  },
};
