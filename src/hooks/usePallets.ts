'use client';

import useSWR from 'swr';
import { CreatePalletDTO, Pallet, UpdatePalletDTO } from '@/lib/types';
import { api, fetcher } from '@/lib/api';
// La cámara principal se resuelve por tipo en el backend, sin depender del autoincremento.
export const PALLETS_KEY = '/warehouses/main/grid';

// Custom fetcher para extraer el array de pallets de la respuesta estructurada
const gridFetcher = (url: string) => 
  fetcher(url).then((res: any) => res.data.pallets);
// CRUD de pallets contra el API (Express en producción, API routes mock en dev).
// fallbackData: el frontend sigue siendo demostrable sin backend.
export function usePallets() {
  const { data, error, mutate } = useSWR<Pallet[]>(PALLETS_KEY, gridFetcher);

  const crear = (dto: CreatePalletDTO) => api.pallets.create(dto).then(p => { mutate(); return p; });
  const actualizar = (id: string, dto: UpdatePalletDTO) => api.pallets.update(id, dto).then(p => { mutate(); return p; });
  const despachar = async (id: string, destino?: string) => {
    const result = await api.pallets.despachar(id, destino);
    await mutate(current => current?.filter(p => p.id !== id), { revalidate: false });
    return result;
  };

  return { pallets: data ?? [], error, mutate, crear, actualizar, despachar };
}
