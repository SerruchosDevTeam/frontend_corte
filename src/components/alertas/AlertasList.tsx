'use client';

import { AlertTriangle, Clock } from 'lucide-react';
import { Pallet } from '@/lib/types';

interface AlertasListProps {
  pallets: Pallet[];
  onPalletClick: (pallet: Pallet) => void;
  /** Altura máxima de la caja (alto de la columna de cámara en el dashboard): con muchos lotes aparece barra, si caben todos no. */
  maxHeight?: number;
}

export function AlertasList({ pallets, onPalletClick, maxHeight }: AlertasListProps) {
  const calcularTiempoRestante = (fechaEnvasado: string, estilo: string): { horas: number; status: 'critico' | 'preventivo' | 'optimo' } => {
    const envasado = new Date(fechaEnvasado);
    const ahora = new Date();
    const horasTranscurridas = (ahora.getTime() - envasado.getTime()) / (1000 * 60 * 60);

    const limites: Record<string, number> = {
      'Lager': 24,
      'IPA': 24,
      'Ámbar': 72,
      'Stout': 72,
    };

    const limite = limites[estilo] || 72;
    const horasRestantes = limite - horasTranscurridas;

    let status: 'critico' | 'preventivo' | 'optimo' = 'optimo';
    if (horasRestantes < 6) status = 'critico';
    else if (horasRestantes < 12) status = 'preventivo';

    return { horas: Math.max(0, Math.round(horasRestantes)), status };
  };

  const palletsConAlertas = pallets
    .filter(p => (p.estado === 'En Cámara' || p.estado === 'En Camión') && calcularTiempoRestante(p.fechaEnvasado, p.estilo).status !== 'optimo')
    .map(p => ({
      ...p,
      tiempoRestante: calcularTiempoRestante(p.fechaEnvasado, p.estilo),
    }))
    .sort((a, b) => a.tiempoRestante.horas - b.tiempoRestante.horas);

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
        <p className="text-gray-400 text-sm">Prioridad por criticidad y tipo de cerveza</p>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-2 min-h-0">
        {palletsConAlertas.map((pallet) => (
          <button
            key={pallet.id}
            onClick={() => onPalletClick(pallet)}
            className={`w-full border rounded-lg p-2.5 transition-all hover:scale-[1.02] text-left ${getStatusColor(pallet.tiempoRestante.status)}`}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                {getStatusIcon(pallet.tiempoRestante.status)}
                <span className="text-white font-semibold text-sm truncate">{pallet.lote}</span>
                <span className="text-gray-400 text-sm shrink-0">• {pallet.estilo}</span>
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
                <span className="text-gray-300 font-medium">{new Date(pallet.fechaEnvasado).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: '2-digit' })}</span>
              </div>
              <div className="flex-1 flex flex-col items-center">
                <span className="text-gray-500">Tiempo restante:</span>
                <span className="text-gray-300 font-medium">{pallet.tiempoRestante.horas}h</span>
              </div>
              <div className="flex-1 flex flex-col items-center">
                <span className="text-gray-500">Estado:</span>
                <span className="text-gray-300 font-medium">{pallet.estado}</span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
