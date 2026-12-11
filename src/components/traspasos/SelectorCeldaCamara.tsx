'use client';

import { UbicacionIngresoGrid } from '@/components/camara/UbicacionIngresoGrid';
import { describirPosicionCamara } from '@/lib/posiciones-camara';
import { puedeUbicarEnCelda, type PosicionCamaraInput } from '@/lib/traspasos-api';
import type { Pallet, TipoEnvase } from '@/lib/types';

interface SelectorCeldaCamaraProps {
  palletsEnCamara: Pallet[];
  envase: TipoEnvase;
  posicion: PosicionCamaraInput;
  onChange: (next: PosicionCamaraInput) => void;
}

export function SelectorCeldaCamara({
  palletsEnCamara,
  envase,
  posicion,
  onChange,
}: SelectorCeldaCamaraProps) {
  const handleSelect = (row: number, col: number) => {
    const stack = palletsEnCamara.filter(
      p => p.estado === 'En Cámara' && p.posicion.row === row && p.posicion.col === col,
    );
    if (!puedeUbicarEnCelda(stack, envase, row, col)) return;
    onChange({ row, col, nivel: stack.length + 1 });
  };

  return (
    <div className="bg-[#121212] border border-[#2a2a2a] rounded-xl p-3 mt-2">
      <div className="flex items-center justify-between gap-2 mb-3">
        <p className="text-xs text-gray-400">
          Toca una celda disponible para ubicar este pallet ({envase})
        </p>
        <span className="text-xs font-semibold text-amber-400">
          Elegida: {describirPosicionCamara(posicion)}
        </span>
      </div>
      <UbicacionIngresoGrid
        pallets={palletsEnCamara}
        envase={envase}
        posicion={{ row: posicion.row, col: posicion.col, nivel: posicion.nivel }}
        nivel={posicion.nivel}
        editable
        manual
        onSelect={handleSelect}
      />
    </div>
  );
}
