'use client';

import { useColoresCerveza } from '@/hooks/useColoresCerveza';

import { X, AlertTriangle, Clock } from 'lucide-react';
import { Pallet } from '@/lib/types';
import { calcularEstadoFIFO } from '@/lib/fifo';
import { MAX_NIVELES } from '@/lib/constants';
import { posicionVisibleCamara } from '@/lib/posiciones-camara';



interface PalletStackModalProps {
  /** Pallets de una misma celda, en cualquier orden */
  pallets: Pallet[];
  row: number;
  col: number;
  onClose: () => void;
  onSelectPallet: (pallet: Pallet) => void;
}

export function PalletStackModal({ pallets, row, col, onClose, onSelectPallet }: PalletStackModalProps) {
  const { color } = useColoresCerveza();
  const posicion = posicionVisibleCamara({ row, col });
  // Niveles de arriba (MAX_NIVELES) hacia abajo (1), para que la lista se vea como la torre real
  const niveles = Array.from({ length: MAX_NIVELES }, (_, i) => MAX_NIVELES - i);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl w-full sm:w-[380px] max-h-[85vh] overflow-y-auto p-5"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-white font-semibold">{posicion.zona} · Posición {posicion.fila}{posicion.columna}</h3>
            <p className="text-gray-400 text-sm">{pallets.length} de {MAX_NIVELES} niveles ocupados</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/5">
            <X size={20} />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {niveles.map(nivel => {
            const pallet = pallets.find(p => (p.posicion.nivel ?? 1) === nivel);

            if (!pallet) {
              return (
                <div
                  key={nivel}
                  className="rounded-lg border border-dashed border-[#2a2a2a] bg-[#0f0f0f] px-3 py-3 flex items-center gap-3"
                >
                  <span className="text-gray-600 text-[10px] font-semibold w-14 shrink-0">NIVEL {nivel}</span>
                  <span className="text-gray-600 text-xs">Vacío</span>
                </div>
              );
            }

            const fifoStatus = calcularEstadoFIFO(pallet);

            return (
              <button
                key={nivel}
                onClick={() => onSelectPallet(pallet)}
                style={{ borderColor: color(pallet.estilo) }}
                className={`rounded-lg border-2 bg-[#0f0f0f] px-3 py-3 flex items-center gap-3 text-left transition-colors hover:bg-[#161616]`}
              >
                <span className="text-gray-500 text-[10px] font-semibold w-14 shrink-0">NIVEL {nivel}</span>
                <div style={{ backgroundColor: color(pallet.estilo) }} className={`w-2 h-2 rounded-full shrink-0 `} />
                <img
                  src={pallet.envase === 'Lata' ? '/lata.png' : '/barril.png'}
                  alt={pallet.envase}
                  className="w-5 h-5 object-contain shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">{pallet.lote}</p>
                  <p className="text-gray-400 text-xs">{pallet.estilo} · {pallet.estado}</p>
                </div>
                {fifoStatus === 'critico' && <AlertTriangle size={14} className="text-[#EF4444] shrink-0" />}
                {fifoStatus === 'preventivo' && <Clock size={14} className="text-[#F97316] shrink-0" />}
              </button>
            );
          })}
        </div>

        <p className="text-gray-500 text-xs mt-4">Toca un nivel para ver el detalle completo del pallet.</p>
      </div>
    </div>
  );
}
