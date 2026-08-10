'use client';

import { useState } from 'react';
import { ArrowRight, Move, X } from 'lucide-react';
import { Pallet, Posicion } from '@/lib/types';
import { ROW_LABELS } from '@/lib/constants';

interface MoverPalletFormProps {
  pallet: Pallet;
  destino: Posicion;
  onClose: () => void;
  onConfirm: (nota: string) => void;
}

const posLabel = (p: Posicion) => `${ROW_LABELS[p.row]}${p.col + 1}`;

// US-R10 — Confirma el movimiento de un pallet dentro de la cámara
// (se abre desde el modo Reorganizar de la Vista de Cámara, US-R9).
export function MoverPalletForm({ pallet, destino, onClose, onConfirm }: MoverPalletFormProps) {
  const [nota, setNota] = useState('');

  return (
    <div
      className="fixed inset-0 bg-black/75 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] w-full sm:max-w-[440px] shadow-2xl flex flex-col
        rounded-t-2xl sm:rounded-2xl border-t sm:border
      ">
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-10 h-1 bg-[#3a3a3a] rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a2a2a]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-amber-600/20 rounded-xl flex items-center justify-center">
              <Move className="text-amber-400" size={18} />
            </div>
            <div>
              <h2 className="text-white font-semibold">Mover Pallet</h2>
              <p className="text-gray-400 text-xs">{pallet.lote} · {pallet.estilo}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#2a2a2a] transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-5 space-y-4">
          {/* Origen → Destino */}
          <div className="flex items-center justify-center gap-4 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-4">
            <div className="text-center">
              <p className="text-gray-500 text-xs mb-1">Origen</p>
              <p className="text-white font-bold text-lg">{posLabel(pallet.posicion)}</p>
            </div>
            <ArrowRight size={20} className="text-amber-400 shrink-0" />
            <div className="text-center">
              <p className="text-gray-500 text-xs mb-1">Destino</p>
              <p className="text-amber-400 font-bold text-lg">{posLabel(destino)}</p>
            </div>
          </div>

          {/* Nota opcional */}
          <div>
            <label className="text-gray-400 text-sm block mb-2">
              Motivo <span className="text-gray-600">(opcional)</span>
            </label>
            <textarea
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              placeholder="Reorganización FIFO, acceso para despacho…"
              className="w-full h-20 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-3 text-white placeholder-gray-600 resize-none focus:border-amber-500 focus:outline-none text-sm"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-[#2a2a2a] flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3.5 border border-[#2a2a2a] text-gray-400 rounded-xl hover:bg-[#252525] hover:text-white transition-colors font-medium"
          >
            Cancelar
          </button>
          <button
            onClick={() => onConfirm(nota.trim())}
            className="flex-[2] py-3.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold transition-colors"
          >
            Confirmar Movimiento
          </button>
        </div>
      </div>
    </div>
  );
}
