'use client';

import { EstadoVencimiento } from './EstadoVencimiento';
import { X, FileText, Calendar, Truck, Fence } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import useSWR from 'swr';
import { requestData } from '@/lib/api';
import { Pallet } from '@/lib/types';
import { describirPosicionCamara } from '@/lib/posiciones-camara';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { usePalletPermissions } from '@/hooks/usePalletPermissions';
import { PalletInfoCard } from './PalletInfoCard';
import { HistorialPallet } from './HistorialPallet';

interface PalletDetailPanelProps {
  pallet: Pallet | null;
  onClose: () => void;
  onUpdate: (pallet: Pallet, nota: string) => Promise<void>;
  onDespacho: (pallet: Pallet) => void;
  onDevolverAPatio?: (pallet: Pallet) => Promise<void>;
  pallets?: Pallet[];                          // para poder abrir otro pallet del lote
  onSelectPallet?: (pallet: Pallet) => void;
}

export function PalletDetailPanel({ pallet, onClose, onUpdate, onDespacho, onDevolverAPatio, pallets = [], onSelectPallet }: PalletDetailPanelProps) {
  const { badge } = useColoresCerveza();
  const { editar } = usePalletPermissions();
  const [nota, setNota] = useState('');
  const [editandoNota, setEditandoNota] = useState(false);
  const [guardandoNota, setGuardandoNota] = useState(false);
  const [errorNota, setErrorNota] = useState('');
  const [confirmarPatio, setConfirmarPatio] = useState(false);
  const [devolviendoPatio, setDevolviendoPatio] = useState(false);
  const [errorPatio, setErrorPatio] = useState('');
  const confirmarPatioRef = useRef<HTMLDivElement>(null);
  const { data: notas = [], error: errorHistorial, isLoading: cargandoNotas } = useSWR<string[]>(pallet ? `/pallets/${pallet.id}/notas` : null, requestData);
  useEffect(() => {
    setNota(''); setEditandoNota(false); setErrorNota('');
    setConfirmarPatio(false); setDevolviendoPatio(false); setErrorPatio('');
  }, [pallet?.id]);
  useEffect(() => { if (confirmarPatio) confirmarPatioRef.current?.focus(); }, [confirmarPatio]);
  const confirmarDevolverPatio = async () => {
    if (!pallet || !onDevolverAPatio || devolviendoPatio) return;
    setDevolviendoPatio(true); setErrorPatio('');
    try {
      await onDevolverAPatio(pallet);
      setConfirmarPatio(false);
    } catch (error) {
      setErrorPatio(error instanceof Error ? error.message : 'No se pudo devolver el pallet a Patio.');
    } finally { setDevolviendoPatio(false); }
  };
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
            <h3 className="text-white font-semibold">Detalles del pallet #{pallet.id}</h3>
            <p className="text-gray-500 text-xs">Lote {pallet.lote}</p>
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
            <EstadoVencimiento fechaEnvasado={pallet.fechaEnvasado} vencimiento={pallet.fechaVencimiento} />

            <PalletInfoCard id={Number(pallet.id)} lote={pallet.lote} cerveza={pallet.estilo} cervezaStyle={badge(pallet.estilo)}
              envase={pallet.envase} cantidad={`${pallet.cantidad} ${pallet.envase === 'Barril' ? 'barriles' : 'cajas'}`}
              estado={pallet.estado} estadoStyle={estadoColor}
              posicionCamara={pallet.estado === 'En Cámara' ? describirPosicionCamara(pallet.posicion) : undefined} />

            {/* Fecha */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="text-amber-400" size={15} />
                <span className="text-gray-400 text-sm font-medium">Fechas</span>
              </div>
              <div className="bg-[#0f0f0f] rounded-xl p-4 grid grid-cols-2 gap-4 text-sm">
                <Field label="Envasado" value={new Date(pallet.fechaEnvasado).toLocaleDateString('es-CL', { timeZone: 'UTC' })} />
                {pallet.fechaVencimiento && <Field label="Vencimiento" value={new Date(pallet.fechaVencimiento).toLocaleDateString('es-CL', { timeZone: 'UTC' })} />}
              </div>
            </div>



            {/* Notas previas */}
            {cargandoNotas && <p className="text-gray-400 text-sm">Cargando notas…</p>}
            {errorHistorial && <p role="alert" className="text-red-400 text-sm">No se pudo cargar el historial de notas.</p>}
            {notas.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="text-amber-400" size={15} />
                  <span className="text-gray-400 text-sm font-medium">Historial de notas de calidad</span>
                </div>
                <div className="space-y-2">
                  {notas.map((n, i) => (
                    <div key={i} className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-lg p-3 text-sm text-gray-300">{n}</div>
                  ))}
                </div>
              </div>
            )}
            {!cargandoNotas && !errorHistorial && notas.length === 0 && <p className="bg-[#0f0f0f] rounded-xl p-4 text-sm text-gray-400">Este pallet no tiene notas de calidad registradas.</p>}
            <HistorialPallet
              idPallet={pallet.id}
              envase={pallet.envase}
              onSelectPallet={onSelectPallet && (id => {
                const otro = pallets.find(p => p.id === id);   // solo si está en la Cámara
                if (otro) onSelectPallet(otro);
              })}
            />

            {/* Nueva nota */}
            {editandoNota && <div>
              <div className="flex items-center gap-2 mb-2">
                <FileText className="text-amber-400" size={15} />
                <label htmlFor="detalle-nota-calidad" className="text-gray-400 text-sm font-medium">Nueva Nota de Calidad</label>
              </div>
              <textarea
                id="detalle-nota-calidad" autoFocus maxLength={1000} disabled={guardandoNota}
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
            disabled={guardandoNota || devolviendoPatio}
            onClick={() => onDespacho(pallet)}
            className="w-full py-3 border border-amber-600/50 text-amber-400 rounded-xl hover:bg-amber-600/10 transition-colors font-medium flex items-center justify-center gap-2"
          >
            <Truck size={16} />
            Registrar Despacho
          </button>
          {editar && pallet.estado === 'En Cámara' && onDevolverAPatio && (
            <button
              type="button"
              disabled={guardandoNota || devolviendoPatio}
              onClick={() => { setErrorPatio(''); setConfirmarPatio(true); }}
              className="w-full py-3 border border-blue-500/50 text-blue-300 rounded-xl hover:bg-blue-500/10 transition-colors font-medium flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Fence size={16} />
              Devolver a Patio
            </button>
          )}

        </div>
      </div>

      {confirmarPatio && (
        <div className="fixed inset-0 z-[90] bg-black/75 flex items-center justify-center p-4">
          <div
            ref={confirmarPatioRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirmar-devolver-patio-titulo"
            onKeyDown={e => { if (e.key === 'Escape' && !devolviendoPatio) { e.stopPropagation(); setConfirmarPatio(false); } }}
            className="w-full max-w-lg bg-[#1a1a1a] border border-[#363636] rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="p-6 text-center">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5 bg-blue-500/20 text-blue-400">
                <Fence size={34} />
              </div>
              <h2 id="confirmar-devolver-patio-titulo" className="text-xl sm:text-2xl font-bold text-white">
                ¿Devolver el pallet #{pallet.id} del lote {pallet.lote} a Patio?
              </h2>
              <p className="text-gray-400 mt-4 text-sm sm:text-base">
                El pallet volverá a Patio sin eliminarse, conservará sus notas de calidad y su posición en Cámara quedará libre (si está en una torre, los niveles superiores se ordenarán automáticamente).
              </p>
              {errorPatio && <p role="alert" className="text-red-400 text-sm mt-4">{errorPatio}</p>}
            </div>
            <div className="border-t border-[#303030] p-5 flex justify-center gap-3">
              <button
                type="button"
                disabled={devolviendoPatio}
                onClick={() => setConfirmarPatio(false)}
                className="px-7 py-3 min-h-12 border border-[#363636] rounded-xl text-gray-300 hover:bg-[#252525] disabled:opacity-40"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={devolviendoPatio}
                onClick={() => void confirmarDevolverPatio()}
                className="px-8 py-3 min-h-12 rounded-xl text-white font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-40"
              >
                {devolviendoPatio ? 'Devolviendo…' : 'Confirmar devolución'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return <div><p className="text-gray-500 text-xs mb-1">{label}</p><p className="text-white">{value}</p></div>;
}
