'use client';

import { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { usePalletPermissions } from '@/hooks/usePalletPermissions';
import type { UbicacionTraspaso } from '@/lib/traspasos-api';
import { TraspasosModal } from './TraspasosModal';

interface BotonTraspasosProps {
  origenInicial: UbicacionTraspaso;
  className?: string;
}

// HU-18 CA-03 y CA-05: botón principal «TRASPASOS» visible solo para Encargado de calidad y Jefe de Planta.
export function BotonTraspasos({ origenInicial, className = '' }: BotonTraspasosProps) {
  const { traspasar } = usePalletPermissions();
  const [open, setOpen] = useState(false);

  if (!traspasar) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`min-h-12 px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 text-white border border-violet-500 ${className}`}
      >
        <ArrowLeftRight size={16} />
        TRASPASOS
      </button>
      {open && <TraspasosModal origenInicial={origenInicial} onClose={() => setOpen(false)} />}
    </>
  );
}
