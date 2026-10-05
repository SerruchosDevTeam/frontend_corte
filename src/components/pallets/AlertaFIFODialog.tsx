'use client';

import { AlertTriangle } from 'lucide-react';
import { Pallet } from '@/lib/types';
import { formatearFechaCalendario } from '@/lib/ingreso';
import type { OrdenSalida } from '@/lib/fifo';
import { describirPosicionCamara } from '@/lib/posiciones-camara';

interface AlertaFIFODialogProps {
  /** Pallets que se van a despachar saltándose el orden FIFO. */
  pallets: Pallet[];
  /** Lotes del mismo estilo, más antiguos, aún en cámara. */
  lotesMasAntiguos: Pallet[];
  /** Criterio vigente (regla ORDEN de Configuración): FEFO por defecto. */
  orden?: OrdenSalida;
  onCancel: () => void;
  onConfirm: () => void;
}

// US-R11 — Popup bloqueante cuando un despacho rompe el orden FIFO:
// hay lotes más antiguos del mismo estilo esperando en cámara.
export function AlertaFIFODialog({ pallets, lotesMasAntiguos, orden = 'FEFO', onCancel, onConfirm }: AlertaFIFODialogProps) {
  const fefo = orden === 'FEFO';
  const masAntiguo = lotesMasAntiguos[0];
  const lotes = pallets.map(p => p.lote).join(', ');
  const n = lotesMasAntiguos.length;

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
      <div role="alertdialog" aria-modal="true" aria-labelledby="alerta-fifo-title" aria-describedby="alerta-fifo-desc"
        className="bg-[#1a1a1a] border-2 border-red-500 rounded-2xl w-full max-w-md shadow-2xl shadow-red-900/40 overflow-hidden animate-in zoom-in-95 fade-in duration-200">
        <div className="bg-red-600 px-5 py-4 flex items-center gap-3">
          <div className="w-12 h-12 bg-white/15 rounded-xl flex items-center justify-center shrink-0">
            <AlertTriangle className="text-white animate-pulse" size={28} />
          </div>
          <div>
            <h3 id="alerta-fifo-title" className="text-white font-bold text-lg leading-tight">Despacho fuera de orden {orden}</h3>
            <p className="text-red-100 text-xs mt-0.5">
              {pallets.length === 1
                ? `El lote ${lotes} no es el ${fefo ? 'que vence primero' : 'más antiguo'} de su estilo`
                : `Los lotes ${lotes} no son los ${fefo ? 'que vencen primero' : 'más antiguos'} de su estilo`}
            </p>
          </div>
        </div>

        <div className="p-5">
          <p id="alerta-fifo-desc" className="text-gray-300 text-sm mb-3">
            Hay <strong className="text-red-400">{n} pallet{n !== 1 ? 's' : ''}</strong> en cámara que
            {n !== 1 ? ' deberían' : ' debería'} salir primero por {fefo ? 'vencer antes' : 'ser más antiguo'}{n !== 1 && !fefo ? 's' : ''}:
          </p>

          <div className="bg-[#0f0f0f] border border-red-500/30 rounded-xl divide-y divide-[#1e1e1e] mb-4 max-h-40 overflow-y-auto">
            {lotesMasAntiguos.map(p => (
              <div key={p.id} className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm">
                <span className="text-white font-medium">{p.lote} <span className="text-gray-500 font-normal">· {p.estilo}</span></span>
                <span className="text-gray-500 text-xs text-right">
                  {p.estado === 'En Cámara' ? describirPosicionCamara(p.posicion) : 'Fuera de Cámara'} · {fefo && p.fechaVencimiento ? `vence ${formatearFechaCalendario(p.fechaVencimiento, { day: '2-digit', month: '2-digit' })}` : `envasado ${formatearFechaCalendario(p.fechaEnvasado, { day: '2-digit', month: '2-digit' })}`}
                </span>
              </div>
            ))}
          </div>

          {masAntiguo && (
            <p className="text-gray-400 text-xs mb-5">
              Sugerencia {orden}: despachar primero <span className="text-amber-400 font-medium">{masAntiguo.lote}</span>.
            </p>
          )}

          <div className="flex gap-3">
            <button
              autoFocus
              onClick={onCancel}
              className="flex-1 py-3 border border-[#3a3a3a] text-white rounded-xl hover:bg-[#252525] transition-colors font-semibold text-sm"
            >
              Volver y revisar
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold transition-colors text-sm"
            >
              Despachar de todos modos
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
