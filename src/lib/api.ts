import { ActivityEntry, ConfigFIFO, CreatePalletDTO, Pallet, UpdatePalletDTO } from './types';

// Cliente HTTP centralizado. En desarrollo apunta a las API routes de Next.js
// (proxy/mock); en producción apunta directo al backend Express vía env var.
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${path}`);
  return res.json();
}

export const fetcher = <T,>(url: string): Promise<T> =>
  fetch(url).then(r => {
    if (!r.ok) throw new Error(`API error ${r.status}: ${url}`);
    return r.json();
  });

export const api = {
  pallets: {
    list: () => request<Pallet[]>('/pallets'),
    create: (data: CreatePalletDTO) =>
      request<Pallet>('/pallets', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: UpdatePalletDTO) =>
      request<Pallet>(`/pallets/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    despachar: (id: string, destino?: string) =>
      request<Pallet>(`/pallets/${id}/despacho`, { method: 'POST', body: JSON.stringify({ destino }) }),
  },
  actividad: {
    list: () => request<ActivityEntry[]>('/actividad'),
    create: (data: Omit<ActivityEntry, 'id' | 'fechaHora'>) =>
      request<ActivityEntry>('/actividad', { method: 'POST', body: JSON.stringify(data) }),
  },
  config: {
    get: () => request<ConfigFIFO>('/config'),
    update: (data: ConfigFIFO) =>
      request<ConfigFIFO>('/config', { method: 'PUT', body: JSON.stringify(data) }),
  },
  temperatura: {
    current: () => request<{ temperatura: number }>('/temperatura'),
  },
};
