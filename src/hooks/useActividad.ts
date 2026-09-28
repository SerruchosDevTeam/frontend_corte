'use client';

import useSWR from 'swr';
import { ActivityEntry } from '@/lib/types';
import { fetcher } from '@/lib/api';

export const ACTIVIDAD_KEY = '/actividad';

interface ActividadResponse {
  success: boolean;
  data: ActivityEntry[];
}

export function useActividad(enabled: boolean = true) {
  const { data, error, mutate, isLoading } = useSWR<ActividadResponse>(
    enabled ? ACTIVIDAD_KEY : null,
    fetcher,
  );

  return {
    actividad: data?.data ?? [],
    error,
    isLoading,
    mutate,
  };
}