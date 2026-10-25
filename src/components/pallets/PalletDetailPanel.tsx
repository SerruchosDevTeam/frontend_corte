'use client';

import { X, FileText, Calendar, Package, Truck, AlertTriangle, Clock, CheckCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { requestData } from '@/lib/api';
import { Pallet } from '@/lib/types';
import { calcularVencimiento } from '@/lib/vencimiento';
import { describirPosicionCamara } from '@/lib/posiciones-camara';

interface PalletDetailPanelProps {
  pallet: Pallet | null;
  onClose: () => void;
  onUpdate: (pallet: Pallet, nota: string) => Promise<void>;
  onDespacho: (pallet: Pallet) => void;
}

export function PalletDetailPanel({ pallet, onClose, onUpdate, onDespacho }: PalletDetailPanelProps) {
  const [nota, setNota] = useState('');
  const [editandoNota, setEditandoNota] = useState(false);
  const [guardandoNota, setGuardandoNota] = useState(false);
  const [errorNota, setErrorNota] = useState('');
  const { data: notas = [], error: errorHistorial, isLoading: cargandoNotas } = useSWR<string[]>(pallet ? `/pallets/${pallet.id}/notas` : null, requestData);
  useEffect(() => { setNota(''); setEditandoNota(false); setErrorNota(''); }, [pallet?.id]);
  const guardarNota = async () => {
    if (!pallet || !nota.trim() || guardandoNota) return;
    setGuardandoNota(true); setErrorNota('');
    try {
      await onUpdate(pallet, nota.trim());
      setNota(''); setEditandoNota(false);
    } catch (error) {
      setErrorNota(error instanceof Error ? error.message : 'No se pudo guardar la nota. Inténtalo nuevamente.');
    } finally { setGuardandoNota(false); }
  };

  if (!pallet) return null;

  const vencimiento = calcularVencimiento(pallet.fechaEnvasado, pallet.fechaVencimiento);
  const fifoStatus = vencimiento?.fifo;

  const fifoStatusConfig = {
    critico:    { label: 'CRÍTICO',    bg: 'bg-red-500/20',     border: 'border-red-500/40',     text: 'text-red-400',     icon: AlertTriangle },
    preventivo: { label: 'PREVENTIVO', bg: 'bg-amber-500/20',   border: 'border-amber-500/40',   text: 'text-amber-400',   icon: Clock },
    activo:     { label: 'ÓPTIMO',     bg: 'bg-emerald-500/20', border: 'border-emerald-500/40', text: 'text-emerald-400', icon: CheckCircle },
  };
  const fc = fifoStatus ? fifoStatusConfig[fifoStatus] : null;
  const FifoIcon = fc?.icon;

  const estadoColor = {
    'En Cámara': 'bg-blue-500/20 text-blue-400',
    'En Camión': 'bg-amber-500/20 text-amber-400',
    'Despachado': 'bg-gray-500/20 text-gray-400',
    'Entregado': 'bg-emerald-500/20 text-emerald-400',
    'Reservado': 'bg-purple-500/20 text-purple-400',
  }[pallet.estado] ?? '';

  return (
    <>
      {/* Backdrop — solo en móvil */}
      <div
        className="fixed inset-0 bg-black/50 z-40 lg:hidden"
        onClick={onClose}
      />

      {/* Panel:
          Móvil  → bottom-sheet: fijo abajo, ancho completo, altura hasta 90vh
          Desktop → panel derecho fijo: top-0 right-0, ancho 380px, alto 100vh
      */}
      <div className="
        fixed z-50 flex flex-col bg-[#1a1a1a] border-[#2a2a2a] shadow-2xl
        bottom-0 left-0 right-0 max-h-[90vh] rounded-t-2xl border-t border-l border-r
        lg:bottom-auto lg:left-auto lg:top-0 lg:right-0 lg:h-screen lg:w-[380px] lg:max-h-none lg:rounded-none lg:border-l lg:border-t-0 lg:border-r-0
      ">
        {/* Drag handle — solo visible en móvil */}
        <div className="flex justify-center pt-3 pb-1 lg:hidden">
          <div className="w-10 h-1 bg-[#3a3a3a] rounded-full" />
        </div>

        {/* Header */}
        <div className="px-5 py-4 border-b border-[#2a2a2a] flex items-center justify-between flex-shrink-0">
          <div>
            <h3 className="text-white font-semibold">Detalles del Lote</h3>
            <p className="text-gray-500 text-xs">{pallet.lote}</p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#2a2a2a] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="p-5 space-y-4">

            {/* FIFO status */}
            {vencimiento && fc && FifoIcon ? <div className={`${fc.bg} border ${fc.border} rounded-xl p-4`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <FifoIcon size={16} className={fc.text} />
                  <span className={`${fc.text} font-semibold text-sm`}>{fc.label}</span>
                </div>
                <span className="text-white font-bold">{Math.max(0, vencimiento.diasRestantes)} días restantes</span>
              </div>
              <div className="w-full bg-black/30 rounded-full h-1.5">
                <div
                  className={`h-1.5 rounded-full ${fifoStatus === 'critico' ? 'bg-red-500' : fifoStatus === 'preventivo' ? 'bg-amber-500' : 'bg-emerald-500'}`}
                  style={{ width: `${vencimiento.porcentajeConsumido}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>{Math.round(vencimiento.porcentajeConsumido)}% consumido</span>
                <span>Vida útil {vencimiento.vidaUtilDias} días</span>
              </div>
            </div> : <p role="alert" className="text-sm text-amber-400">No se pudo calcular el vencimiento de este pallet.</p>}

            {/* Info */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Package className="text-amber-400" size={15} />
                <span className="text-gray-400 text-sm font-medium">Información del Lote</span>
              </div>
              <div className="bg-[#0f0f0f] rounded-xl p-4">
                <div className="grid grid-cols-2 gap-3">
                  <div><p className="text-gray-500 text-xs mb-0.5">ID Lote</p><p className="text-white font-semibold text-sm">{pallet.lote}</p></div>
                  <div><p className="text-gray-500 text-xs mb-0.5">Estilo</p><p className="text-white text-sm">{pallet.estilo}</p></div>
                  {pallet.estado === 'En Cámara' && <div className="col-span-2"><p className="text-gray-500 text-xs mb-0.5">Posición en Cámara</p><p className="text-white text-sm">{describirPosicionCamara(pallet.posicion)}</p></div>}
                  <div><p className="text-gray-500 text-xs mb-0.5">Cantidad</p><p className="text-white text-sm">{pallet.cantidad} {pallet.envase === 'Barril' ? 'barriles' : 'cajas'}</p></div>
                  <div><p className="text-gray-500 text-xs mb-0.5">Estado</p><span className={`inline-block px-2 py-0.5 rounded text-xs ${estadoColor}`}>{pallet.estado}</span></div>
                </div>
                <div className="mt-3 flex items-center gap-2 border-t border-[#2a2a2a] pt-3">
                  <img src={pallet.envase === 'Lata' ? '/lata.webp' : '/barril.webp'} alt={pallet.envase} width={24} height={24} loading="lazy" decoding="async" className="w-6 h-6 object-contain" />
                  <div>
                    <p className="text-gray-500 text-xs mb-0.5">Envase</p>
                    <p className="text-white text-sm">{pallet.envase}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Fecha */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="text-amber-400" size={15} />
                <span className="text-gray-400 text-sm font-medium">Fecha de Envasado</span>
              </div>
              <div className="bg-[#0f0f0f] rounded-xl p-4">
                <p className="text-white text-sm">
                  {new Date(pallet.fechaEnvasado).toLocaleDateString('es-CL', { timeZone: 'UTC', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
                {pallet.fechaVencimiento && <p className="text-gray-400 text-xs mt-1">Vencimiento: {new Date(pallet.fechaVencimiento).toLocaleDateString('es-CL', { timeZone: 'UTC' })}</p>}
              </div>
            </div>



            {/* Notas previas */}
            {cargandoNotas && <p className="text-gray-400 text-sm">Cargando notas…</p>}
            {errorHistorial && <p role="alert" className="text-red-400 text-sm">No se pudo cargar el historial de notas.</p>}
            {notas.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="text-amber-400" size={15} />
                  <span className="text-gray-400 text-sm font-medium">Historial de Notas</span>
                </div>
                <div className="space-y-2">
                  {notas.map((n, i) => (
                    <div key={i} className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-lg p-3 text-sm text-gray-300">{n}</div>
                  ))}
                </div>
              </div>
            )}

            {/* Nueva nota */}
            {editandoNota && <div>
              <div className="flex items-center gap-2 mb-2">
                <FileText className="text-amber-400" size={15} />
                <label htmlFor="detalle-nota-calidad" className="text-gray-400 text-sm font-medium">Nueva Nota de Calidad</label>
              </div>
              <textarea
                id="detalle-nota-calidad" autoFocus maxLength={2000} disabled={guardandoNota}
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                placeholder="Temperatura, estado etiquetado, observaciones…"
                className="w-full h-20 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-3 text-white placeholder-gray-600 resize-none focus:border-amber-500 focus:outline-none text-sm"
              />
            </div>}
            {errorNota && <p role="alert" className="text-red-400 text-sm">{errorNota}</p>}

          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-[#2a2a2a] space-y-2 flex-shrink-0">
          {editandoNota ? <div className="flex gap-2">
            <button disabled={guardandoNota} onClick={() => { setNota(''); setErrorNota(''); setEditandoNota(false); }} className="flex-1 py-3 border border-[#363636] text-gray-300 rounded-xl disabled:opacity-40">Cancelar</button>
            <button disabled={guardandoNota || !nota.trim()} onClick={guardarNota} className="flex-1 py-3 bg-amber-600 text-white rounded-xl disabled:opacity-40">{guardandoNota ? 'Guardando…' : 'Guardar nueva nota'}</button>
          </div> : <button onClick={() => setEditandoNota(true)} className="w-full py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-medium flex items-center justify-center gap-2"><FileText size={16} />Agregar nota de calidad</button>}
          <button
            disabled={guardandoNota}
            onClick={() => onDespacho(pallet)}
            className="w-full py-3 border border-amber-600/50 text-amber-400 rounded-xl hover:bg-amber-600/10 transition-colors font-medium flex items-center justify-center gap-2"
          >
            <Truck size={16} />
            Registrar Despacho
          </button>

        </div>
      </div>
    </>
  );
}
