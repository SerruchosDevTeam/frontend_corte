'use client';

import { useEffect, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Pallet } from '@/lib/types';
import { describirPosicionCamara } from '@/lib/posiciones-camara';

interface AlertaFIFODialogProps {
  pallet: Pallet;
  /** Lotes con mayor prioridad de salida que quedarían omitidos o bloqueados. */
  lotesMasAntiguos: Pallet[];
  onCancel: () => void;
  onConfirm: () => void;
  /** Textos opcionales: por defecto muestran el aviso de DESPACHO (HU-11). */
  titulo?: string;
  subtitulo?: string;
  intro?: string;
  confirmLabel?: string;
}

const formatFecha = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString('es-CL', { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: '2-digit' }) : 'Sin fecha';

// HU-11 / HU-13 — Pop-up accesible (role="dialog", foco en Cancelar, Esc cancela).
export function AlertaFIFODialog({
  pallet,
  lotesMasAntiguos,
  onCancel,
  onConfirm,
  titulo = 'Despacho fuera de orden FIFO',
  subtitulo = `El lote ${pallet.lote} no es el primero en el orden de salida de su estilo`,
  intro,
  confirmLabel = 'Despachar de todos modos',
}: AlertaFIFODialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const masAntiguo = lotesMasAntiguos[0];
  const introTexto =
    intro ??
    `Hay ${lotesMasAntiguos.length} lote${lotesMasAntiguos.length !== 1 ? 's' : ''} ${pallet.estilo} con mayor prioridad de salida en cámara:`;

  useEffect(() => {
    cancelRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onCancel()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="fifo-alert-title"
        aria-describedby="fifo-alert-desc"
        className="bg-[#1a1a1a] border border-red-500/45 rounded-2xl w-full max-w-md shadow-2xl"
      >
        <div className="p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-red-500/15 rounded-xl flex items-center justify-center shrink-0">
              <AlertTriangle className="text-red-400" size={20} aria-hidden="true" />
            </div>
            <div>
              <h3 id="fifo-alert-title" className="text-white font-semibold">{titulo}</h3>
              <p className="text-gray-400 text-xs">{subtitulo}</p>
            </div>
          </div>

          <div className="bg-[#121212] border border-[#2a2a2a] rounded-xl px-3.5 py-2.5 mb-3 text-xs text-gray-300 flex items-center justify-between gap-2">
            <span>
              Pallet seleccionado: <strong className="text-white">{pallet.lote}</strong> ({pallet.estilo})
            </span>
            <span className="text-gray-400 shrink-0">Vence: {formatFecha(pallet.fechaVencimiento)}</span>
          </div>

          <p id="fifo-alert-desc" className="text-gray-300 text-sm mb-3">{introTexto}</p>

          <div className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl divide-y divide-[#1e1e1e] mb-4 max-h-40 overflow-y-auto">
            {lotesMasAntiguos.map(p => (
              <div key={p.id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <span className="text-white font-medium">{p.lote}</span>
                  <span className="text-gray-400 text-xs ml-1.5">· {p.estilo}</span>
                </div>
                <span className="text-gray-400 text-xs shrink-0">
                  {p.estado === 'En Cámara' ? describirPosicionCamara(p.posicion) : 'Fuera de Cámara'} · Vence: {formatFecha(p.fechaVencimiento)}
                </span>
              </div>
            ))}
          </div>

          {masAntiguo && (
            <p className="text-gray-400 text-xs mb-4">
              Sugerencia FEFO/FIFO: dar prioridad de salida a <span className="text-amber-400 font-semibold">{masAntiguo.lote}</span> (vence {formatFecha(masAntiguo.fechaVencimiento)}).
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-3">
            <button
              ref={cancelRef}
              type="button"
              onClick={onCancel}
              className="flex-1 min-h-12 py-3 px-4 border border-[#3a3a3a] text-gray-200 rounded-xl hover:bg-[#252525] transition-colors font-medium text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="flex-1 min-h-12 py-3 px-4 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold transition-colors text-sm"
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
