'use client';

import { useCallback } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { CreatePalletDTO, Pallet, UpdatePalletDTO } from '@/lib/types';
import { api, fetcher } from '@/lib/api';
// La cámara principal se resuelve por tipo en el backend, sin depender del autoincremento.
export const PALLETS_KEY = '/warehouses/main/grid';
export const TRANSITO_KEY = '/warehouses/main/grid:transito';

interface GridPayload {
  data: {
    pallets: Pallet[];
    stats?: { enTransito?: number };
  };
}

function aplicarSaldoDespacho(current: Pallet[] | undefined, id: string, saldo: number) {
  return current?.flatMap(p => {
    if (p.id !== id) return [p];
    return saldo > 0 ? [{ ...p, cantidad: saldo }] : [];
  });
}

export function usePallets(enabled = true) {
  const { mutate: globalMutate } = useSWRConfig();

  const gridFetcher = useCallback(async (url: string) => {
    const res = await fetcher<GridPayload>(url);
    void globalMutate(TRANSITO_KEY, res.data.stats?.enTransito ?? 0, { revalidate: false });
    return res.data.pallets;
  }, [globalMutate]);

  const { data, error, isLoading, mutate } = useSWR<Pallet[]>(enabled ? PALLETS_KEY : null, gridFetcher);
  const { data: stockTransito = 0 } = useSWR<number>(enabled ? TRANSITO_KEY : null, null, { fallbackData: 0 });

  const crear = (dto: CreatePalletDTO) => api.pallets.create(dto);
  const actualizar = (id: string, dto: UpdatePalletDTO) => api.pallets.update(id, dto);
  const agregarNota = async (id: string, nota: string) => {
    const result = await api.pallets.agregarNota(id, nota);
    await globalMutate<string[]>(`/pallets/${id}/notas`, current => (current ? [nota.trim(), ...current] : current));
    return result;
  };
  const despachar = async (id: string, destino?: string, cantidad?: number) => {
    const result = await api.pallets.despachar(id, destino, cantidad);
    await mutate(current => aplicarSaldoDespacho(current, id, result.data.saldo), { revalidate: false });
    if (result.data.saldo === 0) {
      void globalMutate<number>(TRANSITO_KEY, current => (current ?? 0) + 1, { revalidate: false });
    }
    return result;
  };

  return { pallets: data ?? [], stockTransito, error, isLoading, mutate, crear, actualizar, agregarNota, despachar };
}
