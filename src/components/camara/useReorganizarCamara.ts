import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pallet } from '@/lib/types';
import { puedeApilar, aplicarMovimiento, esPosicionValida } from '@/lib/apilado';
import { maxNivelesPara } from '@/lib/constants';
import { describirPosicionCamara } from '@/lib/posiciones-camara';

type ReorganizarPallets = (moves: Pallet[], esperado: Pallet[]) => Promise<void>;

export function useReorganizarCamara(
  pallets: Pallet[],
  selectPallet: (pallet: Pallet) => void,
  reorganizarPallets: ReorganizarPallets,
) {
  const router = useRouter();
  const [modoReorganizar, setModoReorganizar] = useState(false);
  const [movingPallet, setMovingPallet] = useState<Pallet | null>(null);
  const [previewDestino, setPreviewDestino] = useState<{ row: number; col: number; nivel: number } | null>(null);
  const [moves, setMoves] = useState<Pallet[]>([]);
  const [base, setBase] = useState<Pallet[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const pendingActionRef = useRef<(() => void) | null>(null);

  // La cámara muestra los movimientos antes de enviarlos al servidor.
  const projected = useMemo(() => {
    let next = modoReorganizar ? base.filter(p => p.estado === 'En Cámara') : pallets;
    for (const move of moves) next = aplicarMovimiento(next, move.id, move.posicion);
    return next;
  }, [pallets, moves, modoReorganizar, base]);

  const movementSummary = useMemo(() => {
    let current = base.filter(p => p.estado === 'En Cámara');
    return moves.map(move => {
      const before = current.find(pallet => pallet.id === move.id);
      current = aplicarMovimiento(current, move.id, move.posicion);
      return {
        id: move.id,
        lote: move.lote,
        origen: before ? describirPosicionCamara(before.posicion) : 'Ubicación anterior',
        destino: describirPosicionCamara(move.posicion),
      };
    });
  }, [base, moves]);

  const toggleReorganizar = () => {
    if (modoReorganizar) {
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
      return;
    }
    setBase(pallets.filter(p => p.estado === 'En Cámara'));
    setSaveError('');
    setModoReorganizar(true);
    setMovingPallet(null);
    setPreviewDestino(null);
  };

  const abrirConfirmacion = () => {
    if (moves.length === 0) return;
    pendingActionRef.current = null;
    setSaveError('');
    setConfirmOpen(true);
  };

  const confirmarCambios = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError('');
    try {
      await reorganizarPallets(moves, base.filter(p => p.estado === 'En Cámara'));
      setBase(projected);
      setMoves([]);
      setConfirmOpen(false);
      pendingActionRef.current?.();
      pendingActionRef.current = null;
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'No se pudo guardar la reorganización.');
    } finally {
      setSaving(false);
    }
  };

  const cancelarConfirmacion = () => {
    if (saving) return;
    setConfirmOpen(false);
    pendingActionRef.current = null;
  };

  const descartarCambios = () => {
    if (saving) return;
    const pendingAction = pendingActionRef.current;
    pendingActionRef.current = null;
    setMoves([]);
    setBase(pallets.filter(p => p.estado === 'En Cámara'));
    setMovingPallet(null);
    setPreviewDestino(null);
    setSaveError('');
    setConfirmOpen(false);
    pendingAction?.();
  };

  // Apila respetando la zona del envase y el máximo de niveles de la celda.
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
      ? nivelMax
      : Math.max(1, Math.min(nivelSolicitado ?? nivelMax, nivelMax));
    setMoves(prev => [...prev, { ...movingPallet, posicion: { row, col, nivel } }]);
    setMovingPallet(null);
  };

  const handlePalletClick = (pallet: Pallet) => {
    if (modoReorganizar) setMovingPallet(pallet);
    else selectPallet(pallet);
  };

  // Intercepta la navegación interna mientras haya movimientos sin guardar.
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

  const projectedEnCamara = useMemo(
    () => projected.filter(p => p.estado === 'En Cámara'),
    [projected],
  );

  return {
    modoReorganizar, movingPallet, previewDestino, moves, saving, saveError,
    confirmOpen, movementSummary, projectedEnCamara, toggleReorganizar,
    abrirConfirmacion, confirmarCambios, cancelarConfirmacion, descartarCambios,
    applyDrop, handlePalletClick, setMovingPallet,
    handleCellDragOver: (row: number, col: number, nivel: number) => setPreviewDestino({ row, col, nivel }),
    handleCellDragLeave: () => setPreviewDestino(null),
  };
}
