'use client';

import useSWR from 'swr';
import { ActivityEntry } from '@/lib/types';
import { API_BASE, fetcher } from '@/lib/api';
export const ACTIVIDAD_KEY = `${API_BASE}/actividad`;

// Registro de actividad (ingresos/despachos/movimientos/notas).
// fallbackData: el frontend sigue siendo demostrable sin backend.
export function useActividad() {
  const { data, error, mutate } = useSWR<ActivityEntry[]>(ACTIVIDAD_KEY, fetcher);

  return { actividad: data ?? [], error, mutate };
}
