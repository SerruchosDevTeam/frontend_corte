'use client';

import useSWR, { useSWRConfig } from 'swr';
import { CreatePalletDTO, Pallet, UpdatePalletDTO } from '@/lib/types';
import { api, fetcher } from '@/lib/api';
// La cámara principal se resuelve por tipo en el backend, sin depender del autoincremento.
export const PALLETS_KEY = '/warehouses/main/grid';

// Custom fetcher para extraer el array de pallets de la respuesta estructurada
const gridFetcher = (url: string) =>
  fetcher<{ data: { pallets: Pallet[] } }>(url).then(res => res.data.pallets);
export function usePallets(enabled = true) {
  const { data, error, isLoading, mutate } = useSWR<Pallet[]>(enabled ? PALLETS_KEY : null, gridFetcher);
  const { mutate: globalMutate } = useSWRConfig();

  const crear = (dto: CreatePalletDTO) => api.pallets.create(dto);
  const actualizar = (id: string, dto: UpdatePalletDTO) => api.pallets.update(id, dto);
  const agregarNota = async (id: string, nota: string) => {
    const result = await api.pallets.agregarNota(id, nota);
    await globalMutate<string[]>(`/pallets/${id}/notas`, current => current ? [nota.trim(), ...current] : current);
    return result;
  };
  const despachar = async (id: string, destino?: string, cantidad?: number) => {
    const result = await api.pallets.despachar(id, destino, cantidad);
    await mutate(current => current?.flatMap(p => p.id !== id ? [p] : result.data.saldo > 0 ? [{ ...p, cantidad: result.data.saldo }] : []), { revalidate: false });
    return result;
  };

  return { pallets: data ?? [], error, isLoading, mutate, crear, actualizar, agregarNota, despachar };
}
