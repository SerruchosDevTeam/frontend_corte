'use client';
import { useRef, useState } from 'react';
import { useSWRConfig } from 'swr';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { usePalletPermissions } from '@/hooks/usePalletPermissions';
import { ConfirmarAccionPallet } from './ConfirmarAccionPallet';

export function VolverPatioButton({ id, lote, onDone }: { id: number; lote: string; onDone: () => void }) {
  const { editar } = usePalletPermissions();
  const { mutate } = useSWRConfig();
  const inFlight = useRef(false);
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  if (!editar) return null;
  const confirm = async () => {
    if (inFlight.current) return;
    inFlight.current = true; setBusy(true); setError('');
    try { await api.pallets.volverPatio(String(id)); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo devolver el pallet.'); inFlight.current = false; setBusy(false); return; }
    onDone();
    try {
      await mutate(key => typeof key === 'string' ? ['/warehouses/main/grid', '/pallets/lista', '/actividad'].includes(key) : Array.isArray(key) && key[0] === 'inventario-ubicacion');
      toast.success('Pallet devuelto a Patio.');
    } catch { toast.warning('El pallet fue devuelto. Actualiza la página para ver los datos.'); }
  };
  return <>
    <button type="button" onClick={() => setOpen(true)} className="w-full py-3 border border-blue-500/50 text-blue-400 rounded-xl hover:bg-blue-500/10 flex justify-center items-center gap-2"><RotateCcw size={16} />Volver a Patio</button>
    {open && <ConfirmarAccionPallet kind="patio" id={id} lote={lote} busy={busy} error={error} onCancel={() => { setOpen(false); setError(''); }} onAccept={() => void confirm()} />}
  </>;
}
