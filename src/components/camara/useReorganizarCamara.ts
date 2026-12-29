import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pallet } from '@/lib/types';
import { ExcepcionFifoPayload } from '@/lib/api';
import { aplicarMovimiento, esPetainer, motivoMovimientoInvalido, movimientosNetos } from '@/lib/apilado';
import { maxNivelesPara } from '@/lib/constants';
import { describirPosicionCamara, posicionVisibleCamara } from '@/lib/posiciones-camara';
import { lotesBloqueadosPorMovimiento } from '@/lib/prioridad-salida';

type ReorganizarPallets = (moves: Pallet[], esperado: Pallet[], excepcionesFifo?: ExcepcionFifoPayload[]) => Promise<void>;

export interface FifoMoveWarning {
  move: Pallet;
  lotes: Pallet[];
}

export interface BlockedMoveWarning {
  pallet: Pallet;
  destinoLabel: string;
  motivo: string;
}

export function useReorganizarCamara(
  pallets: Pallet[],
  selectPallet: (pallet: Pallet) => void,
  reorganizarPallets: ReorganizarPallets,
  logout: () => void,
) {
  const router = useRouter();
  const [modoReorganizar, setModoReorganizar] = useState(false);
  const [movingPallet, setMovingPallet] = useState<Pallet | null>(null);
  const [previewDestino, setPreviewDestino] = useState<{ row: number; col: number; nivel: number } | null>(null);
  const [pasos, setPasos] = useState<Pallet[]>([]);
  const [base, setBase] = useState<Pallet[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [fifoWarning, setFifoWarning] = useState<FifoMoveWarning | null>(null);
  const [blockedWarning, setBlockedWarning] = useState<BlockedMoveWarning | null>(null);
  const [excepcionesFifo, setExcepcionesFifo] = useState<ExcepcionFifoPayload[]>([]);
  const pendingActionRef = useRef<(() => void) | null>(null);

  // La cámara muestra los movimientos antes de enviarlos al servidor.
  const projected = useMemo(() => {
    let next = modoReorganizar ? base.filter(p => p.estado === 'En Cámara') : pallets;
    for (const paso of pasos) next = aplicarMovimiento(next, paso.id, paso.posicion);
    return next;
  }, [pallets, pasos, modoReorganizar, base]);

  // Los pasos solo proyectan la vista; lo pendiente es la diferencia con la cámara inicial.
  const moves = useMemo(
    () => movimientosNetos(base.filter(p => p.estado === 'En Cámara'), projected),
    [base, projected],
  );

  const movementSummary = useMemo(() => moves.map(move => {
    const before = base.find(pallet => pallet.id === move.id);
    return {
      id: move.id,
      lote: move.lote,
      origen: before ? describirPosicionCamara(before.posicion) : 'Ubicación anterior',
      destino: describirPosicionCamara(move.posicion),
    };
  }), [base, moves]);

  const toggleReorganizar = () => {
    if (modoReorganizar) {
      if (moves.length > 0) {
        pendingActionRef.current = null;
        setDiscardOpen(true);
      } else {
        setPasos([]);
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
    setSaveError('');
    setConfirmOpen(true);
  };

  const abrirDescarte = () => {
    if (moves.length === 0 || saving) return;
    pendingActionRef.current = null;
    setDiscardOpen(true);
  };

  const confirmarCambios = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError('');
    try {
      await reorganizarPallets(moves, base.filter(p => p.estado === 'En Cámara'), excepcionesFifo);
      setBase(projected);
      setPasos([]);
      setExcepcionesFifo([]);
      setConfirmOpen(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'No se pudieron guardar los movimientos.');
    } finally {
      setSaving(false);
    }
  };

  const cancelarConfirmacion = () => {
    if (saving) return;
    setConfirmOpen(false);
  };

  const cancelarDescarte = () => {
    setDiscardOpen(false);
    pendingActionRef.current = null;
  };

  const descartarCambios = () => {
    if (saving) return;
    const pendingAction = pendingActionRef.current;
    pendingActionRef.current = null;
    setPasos([]);
    setExcepcionesFifo([]);
    setFifoWarning(null);
    setBlockedWarning(null);
    setBase(pallets.filter(p => p.estado === 'En Cámara'));
    setModoReorganizar(false);
    setMovingPallet(null);
    setPreviewDestino(null);
    setSaveError('');
    setDiscardOpen(false);
    pendingAction?.();
  };

  // Apila respetando la zona del envase y el máximo de niveles de la celda; informa por pop-up si no es posible.
  const applyDrop = (row: number, col: number, nivelSolicitado?: number) => {
    setPreviewDestino(null);
    if (!movingPallet) return;
    if (movingPallet.posicion.row === row && movingPallet.posicion.col === col) {
      setMovingPallet(null);
      return;
    }
    const stack = projected.filter(p => p.estado === 'En Cámara' && p.posicion.row === row && p.posicion.col === col);
    const motivo = motivoMovimientoInvalido(stack, movingPallet, row, col);
    if (motivo) {
      const { fila, columna } = posicionVisibleCamara({ row, col });
      setBlockedWarning({ pallet: movingPallet, destinoLabel: `${fila}${columna}`, motivo });
      setMovingPallet(null);
      return;
    }
    const nivelMax = Math.min(stack.length + 1, maxNivelesPara(row, col));
    // Lata siempre nivel 1 y Petainer siempre en el tope de la torre (nunca debajo de otro pallet).
    const nivel = movingPallet.envase === 'Lata' || esPetainer(movingPallet)
      ? nivelMax
      : Math.max(1, Math.min(nivelSolicitado ?? nivelMax, nivelMax));
    const destino = { row, col, nivel };
    const nuevoMove: Pallet = { ...movingPallet, posicion: destino };

    // HU-13: advertir antes de apilar sobre un pallet con mayor prioridad FEFO/FIFO.
    const bloqueados = lotesBloqueadosPorMovimiento(projected, movingPallet, destino);
    if (bloqueados.length > 0) {
      setFifoWarning({ move: nuevoMove, lotes: bloqueados });
      setMovingPallet(null);
      return;
    }

    setPasos(prev => [...prev, nuevoMove]);
    setMovingPallet(null);
  };

  const confirmarMovimientoFifo = () => {
    if (!fifoWarning) return;
    const { move, lotes } = fifoWarning;
    setPasos(prev => [...prev, move]);
    setExcepcionesFifo(prev => [
      ...prev.filter(item => item.idPallet !== Number(move.id)),
      {
        idPallet: Number(move.id),
        lote: move.lote,
        destino: describirPosicionCamara(move.posicion),
        fechaVencimiento: move.fechaVencimiento,
        palletsBloqueados: lotes.map(p => ({
          idPallet: Number(p.id),
          lote: p.lote,
          fechaVencimiento: p.fechaVencimiento,
        })),
      },
    ]);
    setFifoWarning(null);
  };

  const cancelarMovimientoFifo = () => setFifoWarning(null);
  const cerrarAvisoBloqueado = () => setBlockedWarning(null);

  const handlePalletClick = (pallet: Pallet) => {
    if (modoReorganizar) setMovingPallet(pallet);
    else selectPallet(pallet);
  };

  // Intercepta la navegación interna y el cierre de sesión mientras haya movimientos sin guardar.
  useEffect(() => {
    if (!modoReorganizar || moves.length === 0) return;
    const onClickCapture = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('[data-cerrar-sesion]')) {
        e.preventDefault();
        e.stopPropagation();
        pendingActionRef.current = logout;
        setDiscardOpen(true);
        return;
      }
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || /^(https?:|mailto:|tel:|#)/.test(href)) return;
      e.preventDefault();
      e.stopPropagation();
      pendingActionRef.current = () => router.push(href);
      setDiscardOpen(true);
    };
    // Recargar o cerrar la pestaña queda fuera de la app: se usa el aviso del navegador.
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    document.addEventListener('click', onClickCapture, true);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('click', onClickCapture, true);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [modoReorganizar, moves.length, router, logout]);

  const projectedEnCamara = useMemo(
    () => projected.filter(p => p.estado === 'En Cámara'),
    [projected],
  );

  return {
    modoReorganizar, movingPallet, previewDestino, moves, saving, saveError,
    confirmOpen, discardOpen, fifoWarning, blockedWarning, movementSummary, projectedEnCamara, toggleReorganizar,
    abrirConfirmacion, confirmarCambios, cancelarConfirmacion,
    abrirDescarte, cancelarDescarte, descartarCambios,
    confirmarMovimientoFifo, cancelarMovimientoFifo, cerrarAvisoBloqueado,
    applyDrop, handlePalletClick, setMovingPallet,
    handleCellDragOver: (row: number, col: number, nivel: number) => setPreviewDestino({ row, col, nivel }),
    handleCellDragLeave: () => setPreviewDestino(null),
  };
}
