'use client';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useSWRConfig } from 'swr';
import { api } from '@/lib/api';
import { ConfirmarAccionPallet } from './ConfirmarAccionPallet';
import { INVENTORY_KEY } from '@/lib/account-inventory-api';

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
      await mutate(key => typeof key === 'string' ? ['/pallets/lista', '/actividad', INVENTORY_KEY].includes(key) || (key.startsWith('/pallets/') && (key.endsWith('/trazabilidad') || key.endsWith('/notas'))) : Array.isArray(key) && ['inventario-ubicacion', 'warehouse-pallet-detail'].includes(key[0]));
      toast.success('Pallet marcado como Eliminado.', { position: 'top-right', duration: 4000 });
    } catch { toast.warning('El pallet se marcó como Eliminado. Actualiza la página para ver los datos.'); }
    inFlight.current = false; setBusy(false);
  };
  return <>
    <button type="button" title="Eliminar pallet" aria-label={`Eliminar pallet ${id} del lote ${lote}`} onClick={() => setOpen(true)} className="inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#2a2a2a] text-red-400 hover:bg-red-500/10"><Trash2 size={18} /></button>
    {open && createPortal(<ConfirmarAccionPallet id={id} lote={lote} busy={busy} error={error} onCancel={() => { setOpen(false); setError(''); }} onAccept={() => void confirm()} />, document.body)}
  </>;
}
