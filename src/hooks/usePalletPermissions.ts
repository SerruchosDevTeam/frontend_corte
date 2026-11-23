'use client';
import useSWR from 'swr';
import { palletEditApi } from '@/lib/pallet-edit-api';

export function usePalletPermissions() {
  const { data } = useSWR('/pallets/permisos', palletEditApi.permissions, { refreshInterval: 5000 });
  return data ?? { editar: false, reorganizar: false, historial: false };
}
