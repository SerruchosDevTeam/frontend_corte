import { AlertTriangle, Clock } from 'lucide-react';
import type { FIFOStatus } from '@/lib/types';

interface PalletFIFOIndicatorProps {
  estado: FIFOStatus | null;
  grande?: boolean;
}

export function PalletFIFOIndicator({ estado, grande = false }: PalletFIFOIndicatorProps) {
  if (!estado || estado === 'activo') return null;

  const critico = estado === 'critico';
  const Icon = critico ? AlertTriangle : Clock;
  const label = critico ? 'FIFO crítico' : 'FIFO preventivo';

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`absolute -top-2 -right-2 z-20 flex items-center justify-center rounded-full border bg-[#1a1a1a] shadow-sm pointer-events-none ${grande ? 'w-7 h-7' : 'w-6 h-6'} ${critico ? 'text-[#EF4444]' : 'text-[#F97316]'}`}
    >
      <Icon size={grande ? 16 : 14} aria-hidden="true" />
    </span>
  );
}
