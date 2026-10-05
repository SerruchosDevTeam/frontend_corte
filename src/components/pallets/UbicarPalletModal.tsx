'use client';

import { useState } from 'react';
import { X, Snowflake, Loader2, Truck } from 'lucide-react';
import { Pallet } from '@/lib/types';
import { calcularEstadoFueraDeFrio, fifoLabel, horasRestantesFueraDeFrio, plazoConsumidoPct, textoHorasFueraDeFrio } from '@/lib/fifo';
import { useParametros } from '@/hooks/useParametros';
import { SeleccionUbicacion, type DestinoCamara } from '@/components/camara/SeleccionUbicacion';

interface UbicarPalletModalProps {
  pallet: Pallet;
  pallets: Pallet[];
  onClose: () => void;
  onConfirm: (posicion: DestinoCamara) => Promise<void>;
}

const colores = { critico: 'text-red-400 bg-red-500', preventivo: 'text-amber-400 bg-amber-500', activo: 'text-emerald-400 bg-emerald-500' };

// RF-ING-07 — Pasa un pallet del patio a la cámara: sugerencia u otra celda, primer nivel libre.
export function UbicarPalletModal({ pallet, pallets, onClose, onConfirm }: UbicarPalletModalProps) {
  const { parametros } = useParametros();
  const [destino, setDestino] = useState<DestinoCamara | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const estado = calcularEstadoFueraDeFrio(pallet, parametros);
  const [texto, barra] = colores[estado].split(' ');

  const confirmar = async () => {
    if (!destino || saving) return;
    setSaving(true); setError('');
    try { await onConfirm(destino); }
    catch (err) { setError(err instanceof Error ? err.message : 'No se pudo ubicar el pallet.'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/75 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={e => e.target === e.currentTarget && !saving && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="ubicar-title" aria-busy={saving}
        className="bg-[#1a1a1a] border border-[#2a2a2a] w-full sm:max-w-[640px] shadow-2xl flex flex-col max-h-[92vh] rounded-t-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a2a2a] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-sky-500/15 rounded-xl flex items-center justify-center"><Snowflake className="text-sky-400" size={18} /></div>
            <div>
              <h2 id="ubicar-title" className="text-white font-semibold">Ubicar en cámara</h2>
              <p className="text-gray-400 text-xs">Lote {pallet.lote} · {pallet.estilo} · {pallet.envase} · {pallet.cantidad} {pallet.envase === 'Barril' ? 'barriles' : 'cajas'}</p>
            </div>
          </div>
          <button onClick={onClose} disabled={saving} aria-label="Cerrar" className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#2a2a2a]"><X size={18} /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-4">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="flex items-center gap-2 text-gray-300"><Truck size={14} className="text-gray-500" />Fuera de frío</span>
              <span className={`font-semibold ${texto}`}>{fifoLabel(estado)} · {textoHorasFueraDeFrio(horasRestantesFueraDeFrio(pallet))}</span>
            </div>
            <div className="w-full bg-black/30 rounded-full h-1.5"><div className={`h-1.5 rounded-full ${barra}`} style={{ width: `${plazoConsumidoPct(pallet)}%` }} /></div>
            <p className="text-gray-500 text-xs mt-2">Plazo de {pallet.estilo}: {pallet.horasMaxFueraDeFrio} h desde su llegada al patio{pallet.ingresoPatio && ` (${new Date(pallet.ingresoPatio).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })})`}.</p>
          </div>

          <SeleccionUbicacion pallets={pallets} estilo={pallet.estilo} envase={pallet.envase} onChange={setDestino} />
          {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
        </div>

        <div className="px-5 py-4 border-t border-[#2a2a2a] flex gap-3 shrink-0">
          <button onClick={onClose} disabled={saving} className="flex-1 py-3.5 border border-[#2a2a2a] text-gray-400 rounded-xl hover:bg-[#252525] hover:text-white font-medium">Cancelar</button>
          <button onClick={confirmar} disabled={!destino || saving} className="flex-[2] py-3.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
            {saving && <Loader2 size={16} className="animate-spin" />}{saving ? 'Ubicando…' : 'Ubicar en cámara'}
          </button>
        </div>
      </div>
    </div>
  );
}
