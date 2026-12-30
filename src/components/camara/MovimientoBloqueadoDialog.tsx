'use client';

import { useEffect, useRef } from 'react';
import { Ban } from 'lucide-react';
import { Pallet } from '@/lib/types';

interface MovimientoBloqueadoDialogProps {
  pallet: Pallet;
  destinoLabel: string;
  motivo: string;
  onClose: () => void;
}

export function MovimientoBloqueadoDialog({
  pallet,
  destinoLabel,
  motivo,
  onClose,
}: MovimientoBloqueadoDialogProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    buttonRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="blocked-move-title"
        aria-describedby="blocked-move-desc"
        className="bg-[#1a1a1a] border border-amber-500/50 rounded-2xl w-full max-w-md shadow-2xl"
      >
        <div className="p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-amber-500/15 rounded-xl flex items-center justify-center shrink-0">
              <Ban className="text-amber-400" size={20} aria-hidden="true" />
            </div>
            <div>
              <h3 id="blocked-move-title" className="text-white font-semibold">
                Movimiento no permitido
              </h3>
              <p className="text-gray-400 text-xs">
                No es posible mover el lote {pallet.lote} hacia {destinoLabel}
              </p>
            </div>
          </div>

          <div className="bg-[#121212] border border-[#2a2a2a] rounded-xl px-3.5 py-2.5 mb-3 text-xs text-gray-300 flex items-center justify-between gap-2">
            <span>
              Pallet: <strong className="text-white">{pallet.lote}</strong> ({pallet.estilo} · {pallet.envaseNombre ?? pallet.envase})
            </span>
            <span className="text-amber-300 font-semibold shrink-0">Destino: {destinoLabel}</span>
          </div>

          <p id="blocked-move-desc" className="text-gray-200 text-sm leading-relaxed mb-5">
            {motivo}
          </p>

          <button
            ref={buttonRef}
            type="button"
            onClick={onClose}
            className="w-full min-h-12 py-3 px-4 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-semibold transition-colors text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
