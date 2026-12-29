'use client';

import { AlertTriangle, Clock } from 'lucide-react';
import { EXTRA_ZONE_LABEL } from '@/lib/constants';
import { Pallet } from '@/lib/types';
import { ColorPalette } from './camaraGridHelpers';

interface CamaraLegendProps {
  showEntrance: boolean;
  estilos: string[];
  pallets: Pallet[];
  rgb: (estilo: string) => ColorPalette;
}

function CamaraEntrance() {
  return (
    <div className="flex justify-center mt-1.5" role="img" aria-label="Puerta de la cámara de frío">
      <svg viewBox="0 0 240 44" className="w-32 h-auto text-gray-300" fill="none" stroke="currentColor" strokeWidth="2">
        <title>Puerta de la cámara de frío</title>
        <path d="M4 4h16v36h100M236 4h-16v36H120" />
        <path d="M20 40V6M220 40V6" strokeWidth="3" />
        <path d="M20 6Q120 6 120 40M220 6Q120 6 120 40" strokeDasharray="4 4" opacity="0.65" />
      </svg>
    </div>
  );
}

export function CamaraLegend({ showEntrance, estilos, pallets, rgb }: CamaraLegendProps) {
  const todosEstilos = Array.from(new Set([...estilos, ...pallets.map(p => p.estilo)]));

  return (
    <>
      {showEntrance && <CamaraEntrance />}

      {/* Leyenda compacta: alertas, estilos y zonas sin ocupar altura excesiva */}
      <div className="mt-3 pt-2.5 border-t border-[#2a2a2a] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-400">
        <div className="flex items-center gap-1.5">
          <Clock size={12} className="text-orange-400" />
          <span>Preventivo</span>
        </div>
        <div className="flex items-center gap-1.5">
          <AlertTriangle size={12} className="text-red-400" />
          <span>Crítico</span>
        </div>

        <span className="text-[#3a3a3a] hidden sm:inline" aria-hidden="true">|</span>

        {todosEstilos.map(estilo => (
          <div key={estilo} className="flex items-center gap-1.5">
            <div
              className="w-3 h-3 border-2 rounded-sm"
              style={{ backgroundColor: rgb(estilo).bg, borderColor: rgb(estilo).border }}
            />
            <span>{estilo}</span>
          </div>
        ))}

        <span className="text-[#3a3a3a] hidden sm:inline" aria-hidden="true">|</span>

        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-blue-500/10 border border-blue-500/30" />
          <span>Barriles (A-C, 5-6)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-green-500/10 border border-green-500/30" />
          <span>Latas (A-C, 1-3)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-amber-500/10 border border-amber-500/30 border-dashed" />
          <span>
            Extra (A{EXTRA_ZONE_LABEL}-D{EXTRA_ZONE_LABEL} · D1-D3)
          </span>
        </div>
      </div>
    </>
  );
}
