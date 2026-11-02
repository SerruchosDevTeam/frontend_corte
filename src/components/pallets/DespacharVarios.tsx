'use client';

import { useState } from 'react';
import { Truck, Loader2 } from 'lucide-react';
import { Pallet } from '@/lib/types';
import { fifoLabel } from '@/lib/fifo';
import { calcularVencimiento } from '@/lib/vencimiento';
import { describirPosicionCamara } from '@/lib/posiciones-camara';
import { precedeSalida } from '@/lib/prioridad-salida';

export function DespacharVarios({ selected, pallets, onCancel, onConfirm }: {
  selected: Pallet[]; pallets: Pallet[]; onCancel: () => void; onConfirm: (destino: string) => Promise<void>;
}) {
  const [destino, setDestino] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fifoAccepted, setFifoAccepted] = useState(false);
  const selectedIds = new Set(selected.map(p => p.id));
  const omittedOlder = pallets.some(p => !selectedIds.has(p.id) && selected.some(s => precedeSalida(p, s)));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving || !selected.length || !destino.trim() || (omittedOlder && !fifoAccepted)) return;
    setSaving(true); setError('');
    try { await onConfirm(destino.trim()); }
    catch (error) { setError(error instanceof Error ? error.message : 'No se pudo registrar el despacho.'); }
    finally { setSaving(false); }
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="despachar-varios-title" aria-busy={saving} className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-[#1a1a1a] border border-[#2a2a2a] shadow-2xl">
        <div className="px-5 pt-6 pb-4 text-center border-b border-[#2a2a2a]"><div className="mx-auto mb-3 w-14 h-14 rounded-2xl bg-red-500/15 text-red-400 flex items-center justify-center"><Truck size={30} /></div><h2 id="despachar-varios-title" className="text-white text-xl sm:text-2xl font-semibold">¿Seguro que quieres despachar {new Set(selected.map(p => p.lote)).size} {new Set(selected.map(p => p.lote)).size === 1 ? 'lote' : 'lotes'}?</h2><p className="text-gray-400 text-sm mt-2">{selected.length} pallets seleccionados · Salida hacia camión</p></div>
        <div className="overflow-y-auto p-5 space-y-4">
          <ul className="space-y-3">{selected.map(p => {
            const vencimiento = calcularVencimiento(p.fechaEnvasado, p.fechaVencimiento);
            const fifo = vencimiento?.fifo ?? null;
            const color = fifo === 'critico' ? 'border-red-500/30 bg-red-500/5' : fifo === 'preventivo' ? 'border-amber-500/30 bg-amber-500/5' : fifo === 'activo' ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-gray-500/30';
            return <li key={p.id} className={`rounded-xl border p-4 ${color}`}><div className="flex flex-wrap justify-between gap-2 mb-3"><span className="font-semibold text-white">{p.lote} · {p.estilo}</span><span className="text-xs text-gray-400">Pallet #{p.id} · {fifoLabel(fifo)}</span></div><div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-gray-400"><span>Envase: {p.envase}</span><span>Cantidad: {p.cantidad}</span><span>{describirPosicionCamara(p.posicion)}</span><span>Envasado: {new Date(p.fechaEnvasado).toLocaleDateString('es-CL', { timeZone: 'UTC' })}</span><span>Tiempo restante: {vencimiento ? `${Math.max(0, vencimiento.diasRestantes)} días` : 'Sin vencimiento'}</span><span>{p.estado}</span></div></li>;
          })}</ul>
          <label className="block text-sm text-gray-400">Destino / Pedido <span className="text-red-400">*</span><input autoFocus required maxLength={150} disabled={saving} value={destino} onChange={e => setDestino(e.target.value)} placeholder="Ej. Camión Norte · Distribuidora Sur" className="mt-2 w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-4 py-3.5 text-white focus:border-amber-500 focus:outline-none" /></label><p className="text-xs text-gray-500">Camión, cliente o pedido al que se asignan los pallets.</p>
          {omittedOlder && <label className="flex gap-3 p-3 text-sm text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl"><input type="checkbox" checked={fifoAccepted} disabled={saving} onChange={e => setFifoAccepted(e.target.checked)} />Hay lotes del mismo estilo con mayor prioridad de salida sin seleccionar. Confirmo que deseo continuar con este despacho.</label>}
          {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
        </div>
        <div className="p-5 flex justify-center gap-3 border-t border-[#2a2a2a]"><button type="button" disabled={saving} onClick={onCancel} className="px-6 py-3 rounded-xl border border-[#2a2a2a] text-gray-300 hover:bg-[#252525] disabled:opacity-40">Cancelar</button><button disabled={saving || !destino.trim() || !selected.length || (omittedOlder && !fifoAccepted)} className="px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold flex items-center gap-2 disabled:opacity-40">{saving ? <Loader2 size={18} className="animate-spin" /> : <Truck size={18} />}{saving ? 'Guardando…' : 'Confirmar despacho'}</button></div>
      </form>
    </div>
  );
}
