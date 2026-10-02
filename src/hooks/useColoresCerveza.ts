'use client';
import useSWR from 'swr';
import { configApi } from '@/lib/config-api';
import { colorPredeterminado, fondoCerveza, normalizarCerveza } from '@/lib/colores-cerveza';
export const COLORES_CERVEZA_KEY = 'config/colores-cervezas';
export function useColoresCerveza() {
  const { data } = useSWR(COLORES_CERVEZA_KEY, configApi.coloresCervezas, { refreshInterval: 30000 });
  const color = (nombre: string) => data?.find(row => normalizarCerveza(row.nombreCerveza) === normalizarCerveza(nombre))?.color ?? colorPredeterminado(nombre);
  const badge = (nombre: string) => ({ color: color(nombre), borderColor: `${color(nombre)}80`, backgroundColor: `${color(nombre)}26` });
  const rgb = (nombre: string) => ({ border: color(nombre), bg: fondoCerveza(color(nombre)) });
  const estilos = Array.from(new Set(['Lager', 'IPA', 'Ámbar', 'Stout', ...(data ?? []).map(row => row.nombreCerveza)]));
  return { color, badge, rgb, estilos };
}
