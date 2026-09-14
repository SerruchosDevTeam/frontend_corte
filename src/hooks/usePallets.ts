'use client';

import useSWR from 'swr';
import { CreatePalletDTO, Pallet, UpdatePalletDTO } from '@/lib/types';
import { API_BASE, api, fetcher } from '@/lib/api';
import { initialPallets } from '@/lib/mock-data';

// Apuntamos al nuevo endpoint real del backend (Bodega 1 = ID 3 según el seed)
export const PALLETS_KEY = `${API_BASE}/warehouses/3/grid`;

// Custom fetcher para extraer el array de pallets de la respuesta estructurada
const gridFetcher = (url: string) => 
  fetcher(url).then((res: any) => res.data.pallets);
// CRUD de pallets contra el API (Express en producción, API routes mock en dev).
// fallbackData: el frontend sigue siendo demostrable sin backend.
export function usePallets() {
  const { data, error, mutate } = useSWR<Pallet[]>(PALLETS_KEY, gridFetcher, {
    fallbackData: initialPallets,
  });

  const crear = (dto: CreatePalletDTO) => api.pallets.create(dto).then(p => { mutate(); return p; });
  const actualizar = (id: string, dto: UpdatePalletDTO) => api.pallets.update(id, dto).then(p => { mutate(); return p; });
  const despachar = (id: string, destino?: string) => api.pallets.despachar(id, destino).then(p => { mutate(); return p; });

  return { pallets: data ?? [], error, mutate, crear, actualizar, despachar };
}
