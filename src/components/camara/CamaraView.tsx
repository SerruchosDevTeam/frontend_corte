'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Move, X } from 'lucide-react';
import { CamaraGrid } from './CamaraGrid';
import { useApp } from '@/components/layout/AppProvider';
import { Pallet } from '@/lib/types';
import { puedeApilar, aplicarMovimiento, esPosicionValida } from '@/lib/apilado';
import { maxNivelesPara } from '@/lib/constants';

export function CamaraView() {
  const router = useRouter();
  const { pallets, selectedPallet, selectPallet, openNuevoIngreso, reorganizarPallets, currentRole } = useApp();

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

  // Soltar / tocar una celda destino: apila (si aplica) respetando la regla de Lata y MAX_NIVELES.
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
    if (!puedeApilar(stack, movingPallet, row, col)) return;
    const nivelMax = Math.min(stack.length + 1, maxNivelesPara(row, col));
    const nivel = movingPallet.envase === 'Lata'
      ? nivelMax // la Lata siempre en el tope
      : Math.max(1, Math.min(nivelSolicitado ?? nivelMax, nivelMax));
    setMoves(prev => [...prev, { ...movingPallet, posicion: { row, col, nivel } }]);
    setMovingPallet(null);
  };

  const handlePalletClick = (pallet: Pallet) => {
    if (modoReorganizar) {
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
            {modoReorganizar
              ? movingPallet
                ? `Moviendo ${movingPallet.lote} — arrastra a la celda destino · puntero arriba = nivel superior, abajo = inferior`
                : moves.length > 0
                ? `Reorganizando · ${moves.length} cambio${moves.length !== 1 ? 's' : ''} pendiente${moves.length !== 1 ? 's' : ''} · toca un pallet para moverlo`
                : 'Modo reorganizar — arrastra (o toca) el pallet que quieres mover'
              : 'Distribución en tiempo real · Toca un pallet para ver detalles'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
            {currentRole === 'JEFE_PLANTA' && (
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
          <button
            onClick={openNuevoIngreso}
            className="flex-1 sm:flex-none px-4 py-2.5 text-white rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 btn-golden"
          >
            <Plus size={16} />
            Nuevo Ingreso
          </button>
        </div>
      </div>

      {moves.length > 0 && (
        <div className="mb-4 flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-2.5 text-sm text-amber-300">
          <Move size={14} />
          {moves.length} movimiento{moves.length !== 1 ? 's' : ''} pendiente{moves.length !== 1 ? 's' : ''} de guardar
        </div>
      )}

      <CamaraGrid
        pallets={projectedEnCamara}
        onPalletClick={handlePalletClick}
        selectedPallet={modoReorganizar ? movingPallet : selectedPallet}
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
