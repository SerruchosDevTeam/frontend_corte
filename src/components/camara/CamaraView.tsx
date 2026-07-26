'use client';

import { Plus } from 'lucide-react';
import { CamaraGrid } from './CamaraGrid';
import { TemperaturaIndicator } from '@/components/dashboard/TemperaturaIndicator';
import { useApp } from '@/components/layout/AppProvider';

export function CamaraView() {
  const { pallets, temperatura, selectedPallet, selectPallet, openNuevoIngreso } = useApp();

  return (
    <div className="p-4 sm:p-8">
      <div className="flex flex-col gap-3 mb-6 sm:flex-row sm:items-start sm:justify-between sm:mb-7">
        <div>
          <h2 className="text-white text-xl sm:text-2xl font-semibold mb-1">Vista de Cámara</h2>
          <p className="text-gray-400 text-sm">Distribución en tiempo real · Toca un pallet para ver detalles</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <TemperaturaIndicator temp={temperatura} />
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
        onPalletClick={selectPallet}
        selectedPallet={selectedPallet}
        showLabels
      />
    </div>
  );
}
