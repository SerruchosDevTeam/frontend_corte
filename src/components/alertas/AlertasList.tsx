'use client';

import { AlertTriangle, Clock, CheckCircle } from 'lucide-react';
import { Pallet } from '@/lib/types';

interface AlertasListProps {
  pallets: Pallet[];
  onPalletClick: (pallet: Pallet) => void;
}

export function AlertasList({ pallets, onPalletClick }: AlertasListProps) {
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
    .filter(p => p.estado === 'En Cámara' || p.estado === 'En Camión')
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
      default:
        return <CheckCircle size={16} className="text-emerald-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'critico':
        return 'bg-red-500/10 border-red-500/30';
      case 'preventivo':
        return 'bg-amber-500/10 border-amber-500/30';
      default:
        return 'bg-emerald-500/10 border-emerald-500/30';
    }
  };

  return (
    <div className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] p-6">
      <div className="mb-4">
        <h3 className="text-white font-semibold mb-1">Alertas de Vencimiento FIFO</h3>
        <p className="text-gray-400 text-sm">Prioridad por criticidad y tipo de cerveza</p>
      </div>

      <div className="space-y-2 max-h-[400px] overflow-y-auto">
        {palletsConAlertas.map((pallet) => (
          <button
            key={pallet.id}
            onClick={() => onPalletClick(pallet)}
            className={`w-full border rounded-lg p-4 transition-all hover:scale-[1.02] ${getStatusColor(pallet.tiempoRestante.status)}`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                {getStatusIcon(pallet.tiempoRestante.status)}
                <span className="text-white font-semibold">{pallet.lote}</span>
                <span className="text-gray-400 text-sm">• {pallet.estilo}</span>
              </div>
              <span className={`px-2 py-1 rounded text-xs ${
                pallet.tiempoRestante.status === 'critico' ? 'bg-red-500 text-white' :
                pallet.tiempoRestante.status === 'preventivo' ? 'bg-amber-500 text-black' :
                'bg-emerald-500 text-white'
              }`}>
                {pallet.tiempoRestante.status === 'critico' ? 'CRÍTICO' :
                 pallet.tiempoRestante.status === 'preventivo' ? 'PREVENTIVO' : 'ÓPTIMO'}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <div className="text-gray-400">
                Envasado: <span className="text-white">{new Date(pallet.fechaEnvasado).toLocaleDateString('es-ES')}</span>
              </div>
              <div className="text-gray-400">
                Tiempo restante: <span className="text-white font-semibold">{pallet.tiempoRestante.horas}h</span>
              </div>
              <div className="text-gray-400">
                Estado: <span className="text-white">{pallet.estado}</span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
