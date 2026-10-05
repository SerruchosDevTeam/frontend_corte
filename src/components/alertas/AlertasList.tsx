'use client';

import { AlertTriangle, Clock } from 'lucide-react';
import { Pallet } from '@/lib/types';
import { formatearFechaCalendario } from '@/lib/ingreso';
import { calcularEstadoAlerta, textoAlerta, tipoAlerta, urgenciaHoras } from '@/lib/fifo';
import { useParametros } from '@/hooks/useParametros';

interface AlertasListProps {
  pallets: Pallet[];
  onPalletClick: (pallet: Pallet) => void;
  /** Altura máxima de la caja (alto de la columna de cámara en el dashboard): con muchos lotes aparece barra, si caben todos no. */
  maxHeight?: number;
}

export function AlertasList({ pallets, onPalletClick, maxHeight }: AlertasListProps) {
  const { parametros } = useParametros();
  const palletsConAlertas = pallets
    // Ambas alertas (DPO-002): Fuera de frío en el patio y Vencimiento en la cámara.
    .filter(p => p.estado === 'En Cámara' || p.estado === 'Patio')
    .map(p => ({ ...p, tiempoRestante: { urgencia: urgenciaHoras(p), status: calcularEstadoAlerta(p, parametros) } }))
    .filter(p => p.tiempoRestante.status !== 'activo')
    .sort((a, b) => a.tiempoRestante.urgencia - b.tiempoRestante.urgencia);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'critico':
        return <AlertTriangle size={16} className="text-red-400" />;
      case 'preventivo':
        return <Clock size={16} className="text-amber-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'critico':
        return 'bg-red-500/10 border-red-500/30';
      case 'preventivo':
        return 'bg-amber-500/10 border-amber-500/30';
    }
  };

  return (
    <div
      className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] p-4 flex flex-col min-h-0"
      style={maxHeight ? { height: maxHeight } : undefined}
    >
      <div className="mb-3 flex-shrink-0">
        <h3 className="text-white font-semibold mb-1">Lotes Para Despachar</h3>
        <p className="text-gray-400 text-sm">Patio por plazo fuera de frío y cámara por días para vencer</p>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-2 min-h-0">
        {palletsConAlertas.map((pallet) => (
          <button
            key={pallet.id}
            onClick={() => onPalletClick(pallet)}
            className={`w-full border rounded-lg p-2.5 transition-all hover:scale-[1.02] text-left ${getStatusColor(pallet.tiempoRestante.status)}`}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 min-w-0">
                {getStatusIcon(pallet.tiempoRestante.status)}
                <span className="text-white font-semibold text-sm truncate">{pallet.lote}</span>
                <span className="text-gray-400 text-sm shrink-0">• {pallet.estilo} · {pallet.envase}</span>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] shrink-0 font-semibold ${
                pallet.tiempoRestante.status === 'critico' ? 'bg-red-500 text-white' : 'bg-amber-500 text-black'
              }`}>
                {pallet.tiempoRestante.status === 'critico' ? 'CRÍTICO' : 'PREVENTIVO'}
              </span>
            </div>
            <div className="flex items-stretch gap-3 text-[10px] pl-6 mt-1">
              <div className="flex-1 flex flex-col items-center">
                <span className="text-gray-500">Envasado:</span>
                <span className="text-gray-300 font-medium">{formatearFechaCalendario(pallet.fechaEnvasado, { day: '2-digit', month: '2-digit', year: '2-digit' })}</span>
              </div>
              <div className="flex-1 flex flex-col items-center">
                <span className="text-gray-500">{tipoAlerta(pallet) === 'fuera-de-frio' ? 'Patio · fuera de frío:' : 'Vence en:'}</span>
                <span className="text-gray-300 font-medium">{textoAlerta(pallet)}</span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
