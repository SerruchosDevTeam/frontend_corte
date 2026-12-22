'use client';

import { ChevronLeft, ChevronRight, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import type { PasoOrganizacion } from '@/lib/organizacion-api';
import { describirUbicacion } from './organizarHelpers';

interface OrganizarSimuladorBarProps {
  totalPasos: number;
  simPaso: number;
  reproduciendo: boolean;
  velocidad: number;
  pasoActivo: PasoOrganizacion | null;
  onIrA: (paso: number) => void;
  onToggleReproducir: () => void;
  onCiclarVelocidad: () => void;
}

export function OrganizarSimuladorBar({
  totalPasos,
  simPaso,
  reproduciendo,
  velocidad,
  pasoActivo,
  onIrA,
  onToggleReproducir,
  onCiclarVelocidad,
}: OrganizarSimuladorBarProps) {
  return (
    <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => onIrA(0)}
            disabled={simPaso === 0}
            aria-label="Ir al inicio"
            className="min-h-11 min-w-11 px-3 rounded-lg bg-[#252525] hover:bg-[#323232] text-gray-100 disabled:opacity-40 flex items-center justify-center"
          >
            <SkipBack size={16} />
          </button>
          <button
            type="button"
            onClick={() => onIrA(Math.max(0, simPaso - 1))}
            disabled={simPaso === 0}
            aria-label="Paso anterior"
            className="min-h-11 min-w-11 px-3 rounded-lg bg-[#252525] hover:bg-[#323232] text-gray-100 disabled:opacity-40 flex items-center justify-center"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={onToggleReproducir}
            className={`min-h-11 px-4 rounded-lg font-bold text-sm flex items-center gap-2 ${
              reproduciendo ? 'bg-amber-400 text-black' : 'bg-[#2a2a2a] hover:bg-[#383838] text-white'
            }`}
          >
            {reproduciendo ? <Pause size={16} /> : <Play size={16} />}
            {reproduciendo ? 'Pausar' : 'Simular'}
          </button>
          <button
            type="button"
            onClick={() => onIrA(Math.min(totalPasos, simPaso + 1))}
            disabled={simPaso >= totalPasos}
            aria-label="Paso siguiente"
            className="min-h-11 min-w-11 px-3 rounded-lg bg-[#252525] hover:bg-[#323232] text-gray-100 disabled:opacity-40 flex items-center justify-center"
          >
            <ChevronRight size={18} />
          </button>
          <button
            type="button"
            onClick={() => onIrA(totalPasos)}
            disabled={simPaso >= totalPasos}
            aria-label="Ver resultado final"
            className="min-h-11 min-w-11 px-3 rounded-lg bg-[#252525] hover:bg-[#323232] text-gray-100 disabled:opacity-40 flex items-center justify-center"
          >
            <SkipForward size={16} />
          </button>
          <button
            type="button"
            onClick={onCiclarVelocidad}
            aria-label="Cambiar velocidad de simulación"
            className="min-h-11 px-3 rounded-lg bg-[#252525] hover:bg-[#323232] text-xs font-bold text-amber-300"
          >
            x{velocidad}
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onIrA(0)}
            className={`min-h-10 px-3 rounded-lg border font-semibold ${
              simPaso === 0
                ? 'border-amber-400 text-amber-200 bg-amber-500/15'
                : 'border-[#353535] text-gray-300 hover:text-white'
            }`}
          >
            Estado actual
          </button>
          <button
            type="button"
            onClick={() => onIrA(totalPasos)}
            className={`min-h-10 px-3 rounded-lg border font-semibold ${
              simPaso === totalPasos
                ? 'border-emerald-400 text-emerald-200 bg-emerald-500/15'
                : 'border-[#353535] text-gray-300 hover:text-white'
            }`}
          >
            Resultado final
          </button>
        </div>
      </div>

      <input
        type="range"
        min={0}
        max={totalPasos}
        value={simPaso}
        onChange={e => onIrA(Number(e.target.value))}
        aria-label="Barra de progreso de la simulación"
        className="w-full accent-amber-500 cursor-pointer"
      />

      <p className="text-xs sm:text-sm text-gray-200">
        {pasoActivo ? (
          <>
            <strong className="text-amber-300">Paso {pasoActivo.numero} de {totalPasos}:</strong>{' '}
            retira <strong>{pasoActivo.pallet.estilo} {pasoActivo.pallet.envaseNombre}</strong> (lote {pasoActivo.pallet.lote}) de{' '}
            <strong className="text-red-300">{describirUbicacion(pasoActivo.origen, pasoActivo.nivelOrigen)}</strong> y colócalo en{' '}
            <strong className="text-amber-300">{describirUbicacion(pasoActivo.destino, pasoActivo.nivelDestino)}</strong>.
          </>
        ) : (
          'Vista previa sin cambios en la base de datos. Toca «Simular» o «Resultado final» para revisar el plan antes de comenzar.'
        )}
      </p>
    </div>
  );
}
