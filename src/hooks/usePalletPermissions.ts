'use client';
import useSWR from 'swr';
import { palletEditApi } from '@/lib/pallet-edit-api';

export function usePalletPermissions() {
  const { data } = useSWR('/pallets/permisos', palletEditApi.permissions, { refreshInterval: 5000 });
  return {
    editar: data?.editar ?? false,
    traspasar: data?.traspasar ?? data?.editar ?? false,
    ingresar: data?.ingresar ?? true,
    despachar: data?.despachar ?? true,
    reorganizar: data?.reorganizar ?? false,
    historial: data?.historial ?? true,
  };
}
