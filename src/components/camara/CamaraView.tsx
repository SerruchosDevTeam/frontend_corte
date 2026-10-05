'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Move, X, Truck } from 'lucide-react';
import { CamaraGrid } from './CamaraGrid';
import { DespacharVarios } from '@/components/pallets/DespacharVarios';
import { useApp } from '@/components/layout/AppProvider';
import { Pallet } from '@/lib/types';
import { puedeApilar, aplicarMovimiento, esPosicionValida } from '@/lib/apilado';
import { maxNivelesPara } from '@/lib/constants';
import { useParametros } from '@/hooks/useParametros';
import { calcularEstadoFueraDeFrio, horasRestantesFueraDeFrio } from '@/lib/fifo';

export function CamaraView() {
  const router = useRouter();
  const { pallets, selectedPallet, selectPallet, openNuevoIngreso, reorganizarPallets, despacharVarios, currentRole, abrirUbicar } = useApp();
  const { parametros } = useParametros();
  const enPatio = pallets.filter(p => p.estado === 'Patio').sort((x, y) => horasRestantesFueraDeFrio(x) - horasRestantesFueraDeFrio(y));
  const criticosPatio = enPatio.filter(p => calcularEstadoFueraDeFrio(p, parametros) === 'critico').length;

  // US-R9 — modo Reorganizar: arrastra (o toca-toca) el pallet a la celda destino.
  // Los movimientos quedan pendientes hasta confirmar al salir ("¿Desea guardar los cambios?").
  const [modoReorganizar, setModoReorganizar] = useState(false);
  const [movingPallet, setMovingPallet] = useState<Pallet | null>(null);
  const [previewDestino, setPreviewDestino] = useState<{ row: number; col: number; nivel: number } | null>(null);
  const [moves, setMoves] = useState<Pallet[]>([]);
  const [base, setBase] = useState<Pallet[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  // Acción a ejecutar tras responder el diálogo (salir del modo o navegar a otra página).
  const pendingActionRef = useRef<(() => void) | null>(null);

  // Modo Despachar: toca uno o más pallets y confírmalos en el mismo diálogo de Alertas.
  // Solo el Jefe de Planta y el Personal de reparto despachan desde la cámara.
  const puedeDespachar = currentRole === 'JEFE_PLANTA' || currentRole === 'PERSONAL_REPARTO';
  const [modoDespacho, setModoDespacho] = useState(false);
  const [despachoIds, setDespachoIds] = useState<string[]>([]);
  const [confirmacionDespacho, setConfirmacionDespacho] = useState<Pallet[] | null>(null);
  const seleccionDespacho = pallets.filter(p => p.estado === 'En Cámara' && despachoIds.includes(p.id));
  const salirDespacho = () => { setModoDespacho(false); setDespachoIds([]); setConfirmacionDespacho(null); };
  const toggleDespacho = () => {
    if (modoDespacho) salirDespacho();
    else { selectPallet(null); setModoDespacho(true); }
  };
  const confirmarDespacho = async (destino: string) => {
    if (!confirmacionDespacho) return;
    await despacharVarios(confirmacionDespacho, destino);
    salirDespacho();
  };

  // Pallets con los movimientos pendientes ya aplicados → el grid previsualiza en vivo cómo quedaría.
  // Cada movimiento se simula con la misma lógica del store: la celda de origen se compacta
  // (nivel 2 → 1) y la de destino se desplaza si entra en un nivel ocupado.
  const projected = useMemo(() => {
    let next = modoReorganizar ? base : pallets;
    for (const m of moves) {
      next = aplicarMovimiento(next, m.id, m.posicion);
    }
    return next;
  }, [pallets, moves, modoReorganizar, base]);

  const salirReorganizar = () => {
    if (moves.length > 0) {
      pendingActionRef.current = () => {
        setModoReorganizar(false);
        setMovingPallet(null);
        setPreviewDestino(null);
      };
      setConfirmOpen(true);
    } else {
      setModoReorganizar(false);
      setMovingPallet(null);
      setPreviewDestino(null);
    }
  };

  const toggleReorganizar = () => {
    if (modoReorganizar) {
      salirReorganizar();
    } else {
      setBase(pallets);
      setSaveError('');
      setModoReorganizar(true);
      setMovingPallet(null);
      setPreviewDestino(null);
    }
  };

  const handleConfirmAceptar = async () => {
    if (saving) return;
    setSaving(true); setSaveError('');
    try {
      await reorganizarPallets(moves, base);
      setMoves([]);
      setConfirmOpen(false);
      pendingActionRef.current?.();
      pendingActionRef.current = null;
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'No se pudo guardar la reorganización.');
    } finally { setSaving(false); }
  };

  const handleConfirmCancelar = () => {
    if (saving) return;
    setMoves([]);
    setConfirmOpen(false);
    pendingActionRef.current?.();
    pendingActionRef.current = null;
  };

  // Soltar / tocar una celda destino: apila (si aplica) respetando la regla de Lata y los niveles configurados.
  // nivelSolicitado viene del arrastre (altura del puntero); sin él (toca-toca) se apila en el tope.
  const applyDrop = (row: number, col: number, nivelSolicitado?: number) => {
    setPreviewDestino(null);
    if (!movingPallet) return;
    if (!esPosicionValida(row, col, movingPallet.envase)) return;
    if (movingPallet.posicion.row === row && movingPallet.posicion.col === col) {
      setMovingPallet(null);
      return;
    }
    const stack = projected.filter(p => p.estado === 'En Cámara' && p.posicion.row === row && p.posicion.col === col);
    if (!puedeApilar(stack, movingPallet, row, col, parametros.maxNivelesTorre)) return;
    const nivelMax = Math.min(stack.length + 1, maxNivelesPara(row, col, parametros.maxNivelesTorre));
    const nivel = movingPallet.envase === 'Lata'
      ? nivelMax // la Lata siempre en el tope
      : Math.max(1, Math.min(nivelSolicitado ?? nivelMax, nivelMax));
    setMoves(prev => [...prev, { ...movingPallet, posicion: { row, col, nivel } }]);
    setMovingPallet(null);
  };

  const handlePalletClick = (pallet: Pallet) => {
    if (modoDespacho) {
      setDespachoIds(ids => ids.includes(pallet.id) ? ids.filter(id => id !== pallet.id) : [...ids, pallet.id]);
    } else if (modoReorganizar) {
      setMovingPallet(pallet);
    } else {
      // El mover de posición se hace desde Reorganizar, no desde el detalle.
      selectPallet(pallet);
    }
  };

  const handleCellDragOver = (row: number, col: number, nivel: number) => setPreviewDestino({ row, col, nivel });
  const handleCellDragLeave = () => setPreviewDestino(null);

  // Si hay movimientos pendientes y se intenta navegar a otra página → confirmar guardar.
  useEffect(() => {
    if (!modoReorganizar || moves.length === 0) return;
    const onClickCapture = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || /^(https?:|mailto:|tel:|#)/.test(href)) return;
      e.preventDefault();
      e.stopPropagation();
      pendingActionRef.current = () => router.push(href);
      setConfirmOpen(true);
    };
    document.addEventListener('click', onClickCapture, true);
    return () => document.removeEventListener('click', onClickCapture, true);
  }, [modoReorganizar, moves.length, router]);

  // Solo pallets "En Cámara" se muestran en el grid (los "En Camión" no ocupan posición visual).
  const projectedEnCamara = useMemo(
    () => projected.filter(p => p.estado === 'En Cámara'),
    [projected]
  );

  return (
    <div className="p-4 sm:p-8">
      <div className="flex flex-col gap-3 mb-6 sm:flex-row sm:items-start sm:justify-between sm:mb-7">
        <div>
          <h2 className="text-white text-xl sm:text-2xl font-semibold mb-1 uppercase tracking-wider" style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}>Vista de Cámara</h2>
          <p className="text-gray-400 text-sm">
            {modoDespacho
              ? despachoIds.length > 0
                ? `Despachar · ${despachoIds.length} pallet${despachoIds.length !== 1 ? 's' : ''} seleccionado${despachoIds.length !== 1 ? 's' : ''} · toca para agregar o quitar`
                : 'Modo despacho — toca los pallets que quieres despachar'
              : modoReorganizar
              ? movingPallet
                ? `Moviendo ${movingPallet.lote} — arrastra a la celda destino · puntero arriba = nivel superior, abajo = inferior`
                : moves.length > 0
                ? `Reorganizando · ${moves.length} cambio${moves.length !== 1 ? 's' : ''} pendiente${moves.length !== 1 ? 's' : ''} · toca un pallet para moverlo`
                : 'Modo reorganizar — arrastra (o toca) el pallet que quieres mover'
              : 'Distribución en tiempo real · Toca un pallet para ver detalles'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
            {puedeDespachar && !modoReorganizar && (
              <button
                onClick={toggleDespacho}
                className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 ${
                  modoDespacho
                    ? 'bg-[#3a3a3a] text-white border border-[#4a4a4a]'
                    : 'bg-red-600 hover:bg-red-700 text-white border border-red-600'
                }`}
              >
                {modoDespacho ? <X size={16} /> : <Truck size={16} />}
                {modoDespacho ? 'Salir de Despachar' : 'Despachar'}
              </button>
            )}
            {currentRole === 'JEFE_PLANTA' && !modoDespacho && (
              <button
                onClick={toggleReorganizar}
                className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 ${
                  modoReorganizar
                    ? 'bg-[#3a3a3a] text-white border border-[#4a4a4a]'
                    : 'bg-blue-600 hover:bg-blue-700 text-white border border-blue-600'
                }`}
              >
              {modoReorganizar ? <X size={16} /> : <Move size={16} />}
              {modoReorganizar ? 'Salir de Reorganizar' : 'Reorganizar'}
            </button>
          )}
          {!modoDespacho && <button
            onClick={openNuevoIngreso}
            className="flex-1 sm:flex-none px-4 py-2.5 text-white rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 btn-golden"
          >
            <Plus size={16} />
            Nuevo Ingreso
          </button>}
        </div>
      </div>

      {/* Patio → cámara: los pallets que esperan entrar, con su alerta Fuera de frío. */}
      {enPatio.length > 0 && !modoReorganizar && !modoDespacho && (
        <div className="mb-4 flex flex-wrap items-center gap-2 bg-sky-500/10 border border-sky-500/30 rounded-xl px-4 py-2.5 text-sm text-sky-200">
          <Truck size={14} className="text-sky-400" />
          <span>{enPatio.length} pallet{enPatio.length !== 1 ? 's' : ''} en el patio esperando ubicación{criticosPatio > 0 && <span className="text-red-400 font-semibold"> · {criticosPatio} crítico{criticosPatio !== 1 ? 's' : ''}</span>}</span>
          <button onClick={() => abrirUbicar(enPatio[0])} className="ml-auto px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold">Ubicar el más urgente ({enPatio[0].lote})</button>
          <button onClick={() => router.push('/patio')} className="px-3 py-1.5 rounded-lg border border-sky-500/40 text-sky-300 text-xs">Ver patio</button>
        </div>
      )}

      {moves.length > 0 && (
        <div className="mb-4 flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-2.5 text-sm text-amber-300">
          <Move size={14} />
          {moves.length} movimiento{moves.length !== 1 ? 's' : ''} pendiente{moves.length !== 1 ? 's' : ''} de guardar
        </div>
      )}

      <CamaraGrid
        pallets={projectedEnCamara}
        onPalletClick={handlePalletClick}
        selectedPallet={modoReorganizar ? movingPallet : modoDespacho ? null : selectedPallet}
        selectedIds={modoDespacho ? despachoIds : undefined}
        showLabels
        showZoneNames
        modoReorganizar={modoReorganizar}
        onEmptyCellClick={applyDrop}
        alertasGrandes
        draggingPallet={modoReorganizar ? movingPallet : null}
        dragPreviewDestino={previewDestino}
        onPalletDragStart={setMovingPallet}
        onCellDragOver={handleCellDragOver}
        onCellDragLeave={handleCellDragLeave}
        onCellDrop={applyDrop}
      />

      {modoDespacho && (
        <div className="sticky bottom-0 z-20 mt-4 -mx-4 sm:mx-0 p-4 sm:rounded-xl border-t sm:border border-[#2a2a2a] bg-[#1a1a1a] flex items-center justify-center gap-3">
          <button onClick={salirDespacho} className="px-6 py-3 rounded-xl text-gray-300 border border-[#3a3a3a] hover:bg-[#252525]">Cancelar</button>
          <button disabled={!seleccionDespacho.length} onClick={() => setConfirmacionDespacho(seleccionDespacho)} className="px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-40">Despachar {seleccionDespacho.length}</button>
        </div>
      )}
      {confirmacionDespacho && (
        <DespacharVarios selected={confirmacionDespacho} pallets={pallets} onCancel={() => setConfirmacionDespacho(null)} onConfirm={confirmarDespacho} />
      )}

      {/* Diálogo: ¿Desea guardar los cambios? */}
      {confirmOpen && (
        <div
          className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4"
          onClick={(e) => e.target === e.currentTarget && handleConfirmCancelar()}
        >
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl max-w-sm w-full shadow-2xl p-5">
            <h3 className="text-white font-semibold text-base mb-1">¿Desea guardar los cambios?</h3>
            <p className="text-gray-400 text-sm mb-5">
              Hay {moves.length} movimiento{moves.length !== 1 ? 's' : ''} de reorganización sin guardar.
            </p>
            {saveError && <p role="alert" className="text-red-400 text-sm mb-4">{saveError}</p>}
            <div className="flex gap-3">
              <button
                disabled={saving}
                onClick={handleConfirmCancelar}
                className="flex-1 py-3 border border-[#2a2a2a] text-gray-400 rounded-xl hover:bg-[#252525] hover:text-white transition-colors font-medium"
              >
                Descartar
              </button>
              <button
                disabled={saving}
                onClick={handleConfirmAceptar}
                className="flex-[2] py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold transition-colors"
              >
                {saving ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
