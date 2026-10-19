'use client';

import { useState } from 'react';
import { X, Truck, MapPin } from 'lucide-react';
import { Pallet } from '@/lib/types';
import { describirPosicionCamara } from '@/lib/posiciones-camara';
import { AlertaFIFODialog } from './AlertaFIFODialog';

interface RegistroDespachoFormProps {
  pallet: Pallet;
  pallets: Pallet[];
  onClose: () => void;
  onConfirm: (destino: string, cantidad: number) => Promise<void>;
}

// US-R7 — Formulario de registro de despacho. Punto único de salida de pallets:
// lo abren AlertasView, InventarioTable y PalletDetailPanel vía AppProvider.
export function RegistroDespachoForm({ pallet, pallets, onClose, onConfirm }: RegistroDespachoFormProps) {
  const [destino, setDestino] = useState('');
  const [cantidad, setCantidad] = useState(String(pallet.cantidad));
  const unidades = Number(cantidad);
  const cantidadValida = cantidad.trim() !== '' && Number.isInteger(unidades) && unidades > 0 && unidades <= pallet.cantidad;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const close = () => { if (!saving) onClose(); };
  const save = async () => {
    if (saving || !cantidadValida) return;
    setShowFifoAlert(false); setSaving(true); setError('');
    try { await onConfirm(destino.trim(), unidades); }
    catch (err) { setError(err instanceof Error ? err.message : 'No se pudo registrar el despacho.'); }
    finally { setSaving(false); }
  };
  const [showFifoAlert, setShowFifoAlert] = useState(false);

  // US-R11: violación FIFO = despachar este lote habiendo en cámara
  // otro más antiguo del mismo estilo.
  const lotesMasAntiguos = pallets
    .filter(p =>
      p.id !== pallet.id &&
      p.estado === 'En Cámara' &&
      p.estilo === pallet.estilo &&
      new Date(p.fechaEnvasado).getTime() < new Date(pallet.fechaEnvasado).getTime()
    )
    .sort((a, b) => new Date(a.fechaEnvasado).getTime() - new Date(b.fechaEnvasado).getTime());

  const destinoValido = destino.trim().length > 0;

  const handleSubmit = () => {
    if (!destinoValido || !cantidadValida || saving) return;
    if (lotesMasAntiguos.length > 0) setShowFifoAlert(true);
    else void save();
  };

  return (
    <>
      {/* Móvil: bottom-sheet. Desktop: centrado */}
      <div
        className="fixed inset-0 bg-black/75 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] w-full sm:max-w-[480px] shadow-2xl flex flex-col
          max-h-[92vh] rounded-t-2xl sm:rounded-2xl border-t sm:border
        ">
          {/* Drag handle móvil */}
          <div className="flex justify-center pt-3 pb-1 sm:hidden">
            <div className="w-10 h-1 bg-[#3a3a3a] rounded-full" />
          </div>

          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a2a2a] flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-amber-600/20 rounded-xl flex items-center justify-center">
                <Truck className="text-amber-400" size={18} />
              </div>
              <div>
                <h2 className="text-white font-semibold">Registrar Despacho</h2>
                <p className="text-gray-400 text-xs">Salida de pallet hacia camión</p>
              </div>
            </div>
            <button onClick={close} disabled={saving} className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#2a2a2a] transition-colors">
              <X size={18} />
            </button>
          </div>

          <div className="overflow-y-auto flex-1 px-5 py-5 space-y-5">
            {/* Resumen del pallet */}
            <div className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-white font-semibold">{pallet.lote}</span>
                <span className="text-gray-400 text-sm">{pallet.estilo}</span>
              </div>
              <div className="flex items-center gap-4 text-xs text-gray-400">
                <span>{pallet.cantidad} cajas</span>
                <span className="flex items-center gap-1">
                  <MapPin size={11} />
                  {pallet.estado === 'En Cámara' ? describirPosicionCamara(pallet.posicion) : 'Fuera de Cámara'}
                </span>
                <span>Envasado {new Date(pallet.fechaEnvasado).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' })}</span>
              </div>
            </div>

            <div>
              <label htmlFor="cantidad-despacho" className="text-gray-400 text-sm block mb-2">
                Cantidad a despachar <span className="text-red-400">*</span>
              </label>
              <input id="cantidad-despacho" type="number" min={1} max={pallet.cantidad} step={1}
                value={cantidad} onChange={e => setCantidad(e.target.value)} disabled={saving}
                aria-invalid={!cantidadValida} aria-describedby="saldo-despacho"
                className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-4 py-3.5 text-white focus:border-amber-500 focus:outline-none text-sm" />
              <p id="saldo-despacho" className={`text-xs mt-1.5 ${cantidadValida ? 'text-gray-400' : 'text-red-400'}`}>
                {cantidadValida ? `Saldo en cámara: ${pallet.cantidad - unidades}.` : `Ingresa una cantidad entera entre 1 y ${pallet.cantidad}.`}
              </p>
            </div>

            {/* Destino */}
            <div>
              <label className="text-gray-400 text-sm block mb-2">
                Destino / Pedido <span className="text-red-400">*</span>
              </label>
              <input
                maxLength={150}
                disabled={saving}
                value={destino}
                onChange={(e) => setDestino(e.target.value)}
                placeholder="Ej. Camión Norte · Distribuidora Sur"
                autoFocus
                className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-4 py-3.5 text-white placeholder-gray-600 focus:border-amber-500 focus:outline-none text-sm"
              />
              <p className="text-gray-600 text-xs mt-1.5">Camión, cliente o pedido al que se asigna el pallet.</p>
            </div>

            {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
            {lotesMasAntiguos.length > 0 && (
              <p className="text-amber-300/90 text-xs bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
                Este lote no es el más antiguo de su estilo — se pedirá confirmación FIFO.
              </p>
            )}
          </div>

          {/* Footer */}
          <div className="px-5 py-4 border-t border-[#2a2a2a] flex gap-3 flex-shrink-0">
            <button
              onClick={close} disabled={saving}
              className="flex-1 py-3.5 border border-[#2a2a2a] text-gray-400 rounded-xl hover:bg-[#252525] hover:text-white transition-colors font-medium"
            >
              Cancelar
            </button>
            <button
              onClick={handleSubmit}
              disabled={!destinoValido || !cantidadValida || saving}
              className="flex-[2] py-3.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Truck size={16} />
              {saving ? 'Guardando…' : 'Confirmar Despacho'}
            </button>
          </div>
        </div>
      </div>

      {showFifoAlert && (
        <AlertaFIFODialog
          pallet={pallet}
          lotesMasAntiguos={lotesMasAntiguos}
          onCancel={() => setShowFifoAlert(false)}
          onConfirm={() => void save()}
        />
      )}
    </>
  );
}
