'use client';

import useSWR from 'swr';
import { CreatePalletDTO, Pallet, UpdatePalletDTO } from '@/lib/types';
import { api, fetcher } from '@/lib/api';
import { notify } from '@/lib/notifications';
// La cámara principal se resuelve por tipo en el backend, sin depender del autoincremento.
export const PALLETS_KEY = '/warehouses/main/grid';

// Custom fetcher para extraer el array de pallets de la respuesta estructurada
const gridFetcher = (url: string) => 
  fetcher(url).then((res: any) => res.data.pallets);
// CRUD de pallets contra el API (Express en producción, API routes mock en dev).
// fallbackData: el frontend sigue siendo demostrable sin backend.
export function usePallets() {
  const { data, error, isLoading, mutate } = useSWR<Pallet[]>(PALLETS_KEY, gridFetcher);

  const crear = (dto: CreatePalletDTO) => api.pallets.create(dto).then(p => { mutate(); return p; });
  const actualizar = async (id: string, dto: UpdatePalletDTO) => { const result = await api.pallets.update(id, dto); await mutate(); return result; };
  const agregarNota = async (id: string, nota: string) => {
    const result = await api.pallets.agregarNota(id, nota);
    // Una lectura fallida después del guardado no debe invitar a duplicar la nota.
    await mutate(current => current?.map(p => p.id === id ? { ...p, notasCalidad: [nota.trim(), ...(p.notasCalidad ?? [])] } : p), { revalidate: false });
    try { await mutate(); }
    catch { notify.error('La nota se guardó, pero falló la actualización de los datos.'); }
    return result;
  };
  const despachar = async (id: string, destino?: string, cantidad?: number) => {
    const result = await api.pallets.despachar(id, destino, cantidad);
    await mutate(current => current?.flatMap(p => p.id !== id ? [p] : result.data.saldo > 0 ? [{ ...p, cantidad: result.data.saldo }] : []), { revalidate: false });
    return result;
  };

  return { pallets: data ?? [], error, isLoading, mutate, crear, actualizar, agregarNota, despachar };
}
