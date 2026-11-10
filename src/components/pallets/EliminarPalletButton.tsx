'use client';
import { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useSWRConfig } from 'swr';
import { api } from '@/lib/api';
import { ConfirmarEliminarPallet } from './ConfirmarEliminarPallet';

export function EliminarPalletButton({ id, lote }: { id: number; lote: string }) {
  const { mutate } = useSWRConfig();
  const inFlight = useRef(false);
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const confirm = async () => {
    if (inFlight.current) return;
    inFlight.current = true; setBusy(true); setError('');
    try { await api.pallets.eliminarPatio(String(id)); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo eliminar el pallet.'); inFlight.current = false; setBusy(false); return; }
    setOpen(false);
    try {
      await mutate(key => typeof key === 'string' ? ['/warehouses/inventory', '/actividad'].includes(key) : Array.isArray(key) && key[0] === 'inventario-ubicacion');
      toast.success('Pallet marcado como Eliminado y retirado del inventario de Patio.');
    } catch { toast.warning('El pallet quedó marcado como Eliminado. Actualiza la página para ver los datos.'); }
    inFlight.current = false; setBusy(false);
  };
  return <>
    <button type="button" title="Eliminar pallet" aria-label={`Eliminar pallet ${id} del lote ${lote}`} onClick={() => setOpen(true)} className="p-2 rounded-lg border border-[#2a2a2a] text-red-400 hover:bg-red-500/10"><Trash2 size={16} /></button>
    {open && <ConfirmarEliminarPallet id={id} lote={lote} busy={busy} error={error} onCancel={() => { setOpen(false); setError(''); }} onAccept={() => void confirm()} />}
  </>;
}
