'use client';

import useSWR from 'swr';
import { API_BASE, fetcher } from '@/lib/api';

export const TEMPERATURA_KEY = `${API_BASE}/temperatura`;

// Polling de temperatura de cámara cada 4s (igual que la simulación del wireframe).
export function useTemperatura() {
  const { data } = useSWR<{ temperatura: number }>(TEMPERATURA_KEY, fetcher, {
    fallbackData: { temperatura: 2.1 },
    refreshInterval: 4000,
  });

  return data?.temperatura ?? 2.1;
}
