'use client';

import { useState } from 'react';
import { Plus, Move, X } from 'lucide-react';
import { CamaraGrid } from './CamaraGrid';
import { TemperaturaIndicator } from '@/components/dashboard/TemperaturaIndicator';
import { MoverPalletForm } from '@/components/pallets/MoverPalletForm';
import { useApp } from '@/components/layout/AppProvider';
import { Pallet, Posicion } from '@/lib/types';

export function CamaraView() {
  const { pallets, temperatura, selectedPallet, selectPallet, openNuevoIngreso, actualizarPallet, currentRole } = useApp();

  // US-R9 — modo Reorganizar: toca un pallet y luego la celda destino.
  // ponytail: tap-tap en vez de drag&drop — HTML5 DnD no funciona en táctil
  // (la app es mobile-first); añadir lib de DnD solo si se exige el gesto de arrastre.
  const [modoReorganizar, setModoReorganizar] = useState(false);
  const [movingPallet, setMovingPallet] = useState<Pallet | null>(null);
  const [moveDestino, setMoveDestino] = useState<Posicion | null>(null);

  const toggleReorganizar = () => {
    setModoReorganizar(v => !v);
    setMovingPallet(null);
    setMoveDestino(null);
  };

  const handlePalletClick = (pallet: Pallet) => {
    if (modoReorganizar) {
      setMovingPallet(pallet);
    } else {
      selectPallet(pallet);
    }
  };

  const handleEmptyCellClick = (row: number, col: number) => {
    if (!movingPallet) return;
    setMoveDestino({ row, col });
  };

  const handleConfirmMove = (nota: string) => {
    if (!movingPallet || !moveDestino) return;
    const niveles = pallets
      .filter(p => p.estado === 'En Cámara' && p.posicion.row === moveDestino.row && p.posicion.col === moveDestino.col)
      .map(p => p.posicion.nivel ?? 1);
    const nivel = niveles.length ? Math.max(...niveles) + 1 : 1;
    actualizarPallet({ ...movingPallet, posicion: { ...moveDestino, nivel } }, nota);
    setMovingPallet(null);
    setMoveDestino(null);
  };

  return (
    <div className="p-4 sm:p-8">
      <div className="flex flex-col gap-3 mb-6 sm:flex-row sm:items-start sm:justify-between sm:mb-7">
        <div>
          <h2 className="text-white text-xl sm:text-2xl font-semibold mb-1">Vista de Cámara</h2>
          <p className="text-gray-400 text-sm">
            {modoReorganizar
              ? movingPallet
                ? `Moviendo ${movingPallet.lote} — toca una celda libre de destino`
                : 'Modo reorganizar — toca el pallet que quieres mover'
              : 'Distribución en tiempo real · Toca un pallet para ver detalles'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <TemperaturaIndicator temp={temperatura} />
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
            className="flex-1 sm:flex-none px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2"
          >
            <Plus size={16} />
            Nuevo Ingreso
          </button>
        </div>
      </div>
      <CamaraGrid
        pallets={pallets}
        temperatura={temperatura}
        onPalletClick={handlePalletClick}
        selectedPallet={modoReorganizar ? movingPallet : selectedPallet}
        showLabels
        modoReorganizar={modoReorganizar}
        onEmptyCellClick={handleEmptyCellClick}
        alertasGrandes
      />

      {movingPallet && moveDestino && (
        <MoverPalletForm
          pallet={movingPallet}
          destino={moveDestino}
          onClose={() => setMoveDestino(null)}
          onConfirm={handleConfirmMove}
        />
      )}
    </div>
  );
}
