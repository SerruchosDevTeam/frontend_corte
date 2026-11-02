'use client';
import { useCallback, useMemo } from 'react';
import useSWR from 'swr';
import { configApi } from '@/lib/config-api';
import { colorPredeterminado, fondoCerveza, normalizarCerveza } from '@/lib/colores-cerveza';
export const COLORES_CERVEZA_KEY = 'config/colores-cervezas';
export function useColoresCerveza() {
  const { data } = useSWR(COLORES_CERVEZA_KEY, configApi.coloresCervezas, { refreshInterval: 30000 });
  const palette = useMemo(() => new Map(data?.map(row => [normalizarCerveza(row.nombreCerveza), row.color])), [data]);
  const color = useCallback((nombre: string) => palette.get(normalizarCerveza(nombre)) ?? colorPredeterminado(nombre), [palette]);
  const badge = (nombre: string) => { const value = color(nombre); return { color: value, borderColor: `${value}80`, backgroundColor: `${value}26` }; };
  const rgb = (nombre: string) => { const value = color(nombre); return { border: value, bg: fondoCerveza(value) }; };
  const estilos = useMemo(() => Array.from(new Set(['Lager', 'IPA', 'Ámbar', 'Stout', ...(data ?? []).map(row => row.nombreCerveza)])), [data]);
  return { color, badge, rgb, estilos };
}
