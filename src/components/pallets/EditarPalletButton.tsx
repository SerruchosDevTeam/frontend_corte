'use client';
import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { EditarPalletModal } from './EditarPalletModal';
import { usePalletPermissions } from '@/hooks/usePalletPermissions';

export function EditarPalletButton({ id, compact = false }: { id: number; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const { editar } = usePalletPermissions();
  if (!editar) return null;
  return <>
    <button type="button" aria-label={`Editar pallet ${id}`} title="Editar pallet" onClick={() => setOpen(true)}
      className={compact ? 'p-2 rounded-lg border border-[#2a2a2a] text-amber-400 hover:bg-amber-500/10' : 'w-full py-3 border border-amber-600/50 text-amber-400 rounded-xl hover:bg-amber-600/10 flex justify-center items-center gap-2'}>
      <Pencil size={16} />{!compact && 'Editar pallet'}
    </button>
    {open && <EditarPalletModal key={id} id={id} onClose={() => setOpen(false)} />}
  </>;
}
