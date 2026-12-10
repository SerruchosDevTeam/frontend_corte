'use client';
import { useEffect, useRef } from 'react';
import { PackageX } from 'lucide-react';

export function ConfirmarAccionPallet({ id, lote, busy, error, onCancel, onAccept }: {
  id: number; lote: string; busy: boolean; error: string;
  onCancel: () => void; onAccept: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return <div className="fixed inset-0 z-[90] bg-black/75 flex items-center justify-center p-4">
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="confirmar-accion-pallet"
      onKeyDown={e => { if (e.key === 'Escape' && !busy) { e.stopPropagation(); onCancel(); } }}
      className="w-full max-w-lg bg-[#1a1a1a] border border-[#363636] rounded-2xl shadow-2xl overflow-hidden">
      <div className="p-6 text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5 bg-red-500/20 text-red-400"><PackageX size={34} /></div>
        <h2 id="confirmar-accion-pallet" className="text-2xl font-bold text-white">¿Seguro que quieres eliminar el pallet #{id} del lote {lote}?</h2>
        <p className="text-gray-400 mt-4">El pallet dejará de aparecer en el inventario de Patio y su estado cambiará a Eliminado. El lote, las notas, las alertas y el historial permanecerán registrados.</p>
        {error && <p role="alert" className="text-red-400 text-sm mt-4">{error}</p>}
      </div>
      <div className="border-t border-[#303030] p-5 flex justify-center gap-3">
        <button type="button" disabled={busy} onClick={onCancel} className="px-7 py-3 border border-[#363636] rounded-xl text-gray-300">Cancelar</button>
        <button type="button" disabled={busy} onClick={onAccept} className="px-8 py-3 rounded-xl text-white font-semibold disabled:opacity-40 bg-red-600 hover:bg-red-700">{busy ? 'Actualizando…' : 'Aceptar'}</button>
      </div>
    </div>
  </div>;
}
