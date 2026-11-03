'use client';

import { AlertTriangle } from 'lucide-react';
import { Pallet } from '@/lib/types';
import { describirPosicionCamara } from '@/lib/posiciones-camara';

interface AlertaFIFODialogProps {
  pallet: Pallet;
  /** Lotes del mismo estilo, más antiguos, aún en cámara. */
  lotesMasAntiguos: Pallet[];
  onCancel: () => void;
  onConfirm: () => void;
  /** Textos opcionales: por defecto muestran el aviso de DESPACHO (US-R11). */
  titulo?: string;
  subtitulo?: string;
  intro?: string;
  confirmLabel?: string;
}

// Se muestra cuando una acción rompe el orden FIFO (despacho o movimiento):
// hay lotes más antiguos del mismo estilo esperando en cámara.
export function AlertaFIFODialog({
  pallet,
  lotesMasAntiguos,
  onCancel,
  onConfirm,
  titulo = 'Despacho fuera de orden FIFO',
  subtitulo = `El lote ${pallet.lote} no es el más antiguo de su estilo`,
  intro,
  confirmLabel = 'Despachar de todos modos',
}: AlertaFIFODialogProps) {
  const masAntiguo = lotesMasAntiguos[0];
  const introTexto = intro ?? `Hay ${lotesMasAntiguos.length} lote${lotesMasAntiguos.length !== 1 ? 's' : ''} ${pallet.estilo} más antiguo${lotesMasAntiguos.length !== 1 ? 's' : ''} en cámara que deberían salir primero:`;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="fifo-alert-title" className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4">
      <div className="bg-[#1a1a1a] border border-red-500/40 rounded-2xl w-full max-w-md shadow-2xl">
        <div className="p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-red-500/15 rounded-xl flex items-center justify-center shrink-0">
              <AlertTriangle className="text-red-400" size={20} />
            </div>
            <div>
              <h3 id="fifo-alert-title" className="text-white font-semibold">{titulo}</h3>
              <p className="text-gray-400 text-xs">{subtitulo}</p>
            </div>
          </div>

          <p className="text-gray-300 text-sm mb-3">{introTexto}</p>

          <div className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl divide-y divide-[#1e1e1e] mb-5 max-h-40 overflow-y-auto">
            {lotesMasAntiguos.map(p => (
              <div key={p.id} className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-white font-medium">{p.lote}</span>
                <span className="text-gray-500 text-xs">
                  {p.estado === 'En Cámara' ? describirPosicionCamara(p.posicion) : 'Fuera de Cámara'} · {new Date(p.fechaEnvasado).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' })}
                </span>
              </div>
            ))}
          </div>

          {masAntiguo && (
            <p className="text-gray-500 text-xs mb-4">
              Sugerencia FIFO: priorizar primero <span className="text-amber-400 font-medium">{masAntiguo.lote}</span>.
            </p>
          )}

          <div className="flex gap-3">
            <button onClick={onCancel} className="flex-1 py-3 border border-[#2a2a2a] text-gray-300 rounded-xl hover:bg-[#252525] transition-colors font-medium text-sm">
              Cancelar
            </button>
            <button onClick={onConfirm} className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold transition-colors text-sm">
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}