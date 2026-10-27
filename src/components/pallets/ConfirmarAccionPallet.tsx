'use client';
import { useEffect, useRef } from 'react';
import { PackageX, RotateCcw } from 'lucide-react';

export function ConfirmarAccionPallet({ kind, id, lote, busy, error, onCancel, onAccept }: {
  kind: 'eliminar' | 'patio'; id: number; lote: string; busy: boolean; error: string;
  onCancel: () => void; onAccept: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  const eliminar = kind === 'eliminar';
  const Icon = eliminar ? PackageX : RotateCcw;
  return <div className="fixed inset-0 z-[90] bg-black/75 flex items-center justify-center p-4">
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="confirmar-accion-pallet"
      onKeyDown={e => { if (e.key === 'Escape' && !busy) { e.stopPropagation(); onCancel(); } }}
      className="w-full max-w-lg bg-[#1a1a1a] border border-[#363636] rounded-2xl shadow-2xl overflow-hidden">
      <div className="p-6 text-center">
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5 ${eliminar ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'}`}><Icon size={34} /></div>
        <h2 id="confirmar-accion-pallet" className="text-2xl font-bold text-white">{eliminar ? `¿Seguro que quieres eliminar el pallet #${id} del lote ${lote}?` : `¿Seguro que quieres devolver el pallet #${id} del lote ${lote} a Patio?`}</h2>
        <p className="text-gray-400 mt-4">{eliminar ? 'El pallet se eliminará de forma permanente. Sus notas se conservarán en auditoría y sus alertas se mantendrán. Si tiene movimientos, no podrá eliminarse.' : 'El pallet saldrá de la cámara y aparecerá en Patio. Se conservarán sus datos y notas.'}</p>
        {error && <p role="alert" className="text-red-400 text-sm mt-4">{error}</p>}
      </div>
      <div className="border-t border-[#303030] p-5 flex justify-center gap-3">
        <button type="button" disabled={busy} onClick={onCancel} className="px-7 py-3 border border-[#363636] rounded-xl text-gray-300">Cancelar</button>
        <button type="button" disabled={busy} onClick={onAccept} className={`px-8 py-3 rounded-xl text-white font-semibold disabled:opacity-40 ${eliminar ? 'bg-red-600 hover:bg-red-700' : 'bg-[#e87500] hover:bg-amber-700'}`}>{busy ? 'Guardando…' : 'Aceptar'}</button>
      </div>
    </div>
  </div>;
}
