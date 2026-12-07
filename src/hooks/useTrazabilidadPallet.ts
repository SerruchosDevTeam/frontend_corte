'use client';

import useSWR from 'swr';
import { TrazabilidadPallet } from '@/lib/types';
import { fetcher } from '@/lib/api';

interface TrazabilidadResponse {
  success: boolean;
  data: TrazabilidadPallet;
}

export function useTrazabilidadPallet(idPallet?: string) {
  const { data, error, isLoading, mutate } = useSWR<TrazabilidadResponse>(
    idPallet ? `/pallets/${idPallet}/trazabilidad` : null,
    fetcher,
  );

  return { trazabilidad: data?.data, error, isLoading, mutate };
}
