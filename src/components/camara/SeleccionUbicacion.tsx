'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle, MapPin } from 'lucide-react';
import { Pallet, TipoEnvase } from '@/lib/types';
import { maxNivelesPara } from '@/lib/constants';
import { esPosicionValida, puedeApilar } from '@/lib/apilado';
import { sugerirUbicacion } from '@/lib/ingreso';
import { describirPosicionCamara } from '@/lib/posiciones-camara';
import { useParametros } from '@/hooks/useParametros';
import { useApp } from '@/components/layout/AppProvider';
import { UbicacionIngresoGrid } from './UbicacionIngresoGrid';

export interface DestinoCamara { row: number; col: number; nivel: number }

interface SeleccionUbicacionProps {
  pallets: Pallet[];
  estilo: string;
  envase: TipoEnvase;
  /** Destino listo para confirmar, o null si no hay lugar o el usuario está eligiendo otra celda. */
  onChange: (destino: DestinoCamara | null) => void;
}

// RF-OPT-01/02 — Ubicación sugerida y, para el Jefe, otra celda válida. Siempre el primer
// nivel libre de la torre (DPO-014); el backend lo vuelve a verificar al confirmar.
export function SeleccionUbicacion({ pallets, estilo, envase, onChange }: SeleccionUbicacionProps) {
  const { currentRole } = useApp();
  const { parametros: { maxNivelesTorre: maxNiveles } } = useParametros();
  const [posicionManual, setPosicionManual] = useState<{ row: number; col: number } | null>(null);
  const [eligiendo, setEligiendo] = useState(false);
  const seleccionAnterior = useRef<{ row: number; col: number } | null>(null);

  const sugerencia = sugerirUbicacion(estilo, envase, pallets, maxNiveles);
  const posicionFinal = posicionManual ?? sugerencia;
  const stackFinal = posicionFinal
    ? pallets.filter(p => p.estado === 'En Cámara' && p.posicion.row === posicionFinal.row && p.posicion.col === posicionFinal.col)
    : [];
  const nivel = envase === 'Lata' ? 1 : stackFinal.length + 1;
  const disponible = !!posicionFinal && esPosicionValida(posicionFinal.row, posicionFinal.col, envase) && puedeApilar(stackFinal, { envase }, posicionFinal.row, posicionFinal.col, maxNiveles);

  const listo = disponible && !eligiendo ? `${posicionFinal!.row}-${posicionFinal!.col}-${nivel}` : '';
  useEffect(() => {
    onChange(listo ? { row: posicionFinal!.row, col: posicionFinal!.col, nivel } : null);
    // Solo avisa cuando cambia el destino listo para confirmar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo]);

  const elegirCelda = (row: number, col: number) => {
    if (!esPosicionValida(row, col, envase)) return;
    const stack = pallets.filter(p => p.estado === 'En Cámara' && p.posicion.row === row && p.posicion.col === col);
    if (!puedeApilar(stack, { envase }, row, col, maxNiveles)) return;
    setPosicionManual({ row, col });
  };

  if (!posicionFinal) {
    return (
      <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-center">
        <p className="text-red-400 font-medium">Cámara llena</p>
        <p className="text-gray-400 text-sm mt-1">Registra un despacho primero.</p>
      </div>
    );
  }

  return (
    <div className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-4">
      {eligiendo && <p className="text-amber-300 text-xs mb-3 text-center">Toca una celda libre para ubicar el pallet</p>}

      <UbicacionIngresoGrid pallets={pallets} envase={envase} posicion={posicionFinal} nivel={nivel} editable={eligiendo} manual={!!posicionManual} onSelect={elegirCelda} />

      <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg px-4 py-3 mb-3">
        <p className="text-amber-400 font-semibold">{describirPosicionCamara({ ...posicionFinal, nivel })}</p>
        <p className="text-gray-400 text-xs mt-0.5">
          {posicionManual ? `Ubicación elegida manualmente para ${estilo}` : `Mejor posición disponible para ${estilo}`}
          {nivel > 1 && ` · primer nivel libre de la torre (${stackFinal.length} pallet${stackFinal.length !== 1 ? 's' : ''} debajo)`}
        </p>
      </div>

      {currentRole === 'JEFE_PLANTA' && !eligiendo && (
        <button
          type="button"
          onClick={() => { seleccionAnterior.current = posicionManual; setEligiendo(true); }}
          className="w-full mb-3 py-2.5 border border-amber-600/50 text-amber-400 rounded-lg text-sm font-medium hover:bg-amber-600/10 transition-colors flex items-center justify-center gap-2"
        >
          <MapPin size={14} />
          Elegir otra ubicación
        </button>
      )}
      {eligiendo && <div className="flex gap-2 mb-3">
        <button type="button" onClick={() => { setPosicionManual(seleccionAnterior.current); setEligiendo(false); }} className="flex-1 py-2 border border-[#363636] text-gray-300 rounded-lg text-sm">Cancelar selección</button>
        <button type="button" disabled={!disponible} onClick={() => setEligiendo(false)} className="flex-1 py-2 bg-amber-600 text-white rounded-lg text-sm disabled:opacity-40">Confirmar ubicación escogida</button>
      </div>}
      {posicionManual && !eligiendo && (
        <button type="button" onClick={() => setPosicionManual(null)} className="w-full mb-3 py-2 text-gray-400 text-xs hover:text-white transition-colors">
          Volver a la sugerencia del sistema
        </button>
      )}

      {!posicionManual && (
        <ul className="space-y-1.5 text-xs text-gray-400">
          <li className="flex items-center gap-2"><CheckCircle size={11} className="text-emerald-400 shrink-0" />Sin necesidad de mover otros pallets</li>
          <li className="flex items-center gap-2"><CheckCircle size={11} className="text-emerald-400 shrink-0" />Agrupa con otros pallets {estilo}</li>
          <li className="flex items-center gap-2"><CheckCircle size={11} className="text-emerald-400 shrink-0" />Compatible con flujo FIFO</li>
          {nivel > 1 && (
            <li className="flex items-center gap-2"><CheckCircle size={11} className="text-emerald-400 shrink-0" />Apila en nivel {nivel} de {maxNivelesPara(posicionFinal.row, posicionFinal.col, maxNiveles)}</li>
          )}
          {envase === 'Lata' && (
            <li className="flex items-center gap-2"><CheckCircle size={11} className="text-emerald-400 shrink-0" />La Lata no se apila, siempre nivel 1</li>
          )}
        </ul>
      )}
    </div>
  );
}
