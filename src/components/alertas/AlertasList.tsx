'use client';

import Link from 'next/link';
import useSWR from 'swr';
import { AlertTriangle, CheckCircle, Clock, TrendingDown, TrendingUp } from 'lucide-react';
import { Pallet } from '@/lib/types';
import { calcularVencimiento, formatearDiasRestantes } from '@/lib/vencimiento';
import { compararPrioridadSalida } from '@/lib/prioridad-salida';
import { ALERTAS_STOCK_KEY, configApi, type AlertaStockEvaluada } from '@/lib/config-api';
import { formatAlcanceStock } from './AlertasCard';

interface AlertasListProps {
  pallets: Pallet[];
  onPalletClick: (pallet: Pallet) => void;
  /** Altura máxima de la caja (alto de la columna de cámara en el dashboard): con muchos lotes aparece barra, si caben todos no. */
  maxHeight?: number;
}

function StockMiniAlertCard({ item }: { item: AlertaStockEvaluada }) {
  const esMin = item.tipo === 'STOCK_MINIMO';
  const esCritico = item.severidad === 'critico';
  const Icon = esMin ? TrendingDown : TrendingUp;
  const surface = esCritico
    ? 'bg-red-500/10 border-red-500/35'
    : esMin
      ? 'bg-amber-500/10 border-amber-500/30'
      : 'bg-purple-500/10 border-purple-500/30';
  const badgeClass = esCritico
    ? 'bg-red-500 text-white'
    : esMin
      ? 'bg-amber-500 text-black'
      : 'bg-purple-500 text-white';

  return (
    <Link
      href="/alertas"
      className={`block w-full border rounded-lg p-2.5 transition-all hover:scale-[1.01] text-left ${surface}`}
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <Icon size={14} className={esCritico ? 'text-red-400 shrink-0' : esMin ? 'text-amber-400 shrink-0' : 'text-purple-300 shrink-0'} />
          <span className="text-white font-semibold text-xs truncate">{item.nombre}</span>
        </div>
        <span className={`px-1.5 py-0.5 rounded text-[10px] shrink-0 font-semibold ${badgeClass}`}>
          {esMin ? 'STOCK BAJO' : 'SOBRESTOCK'}
        </span>
      </div>
      <p className="text-[11px] text-gray-300 pl-5 truncate">{formatAlcanceStock(item)}</p>
      <p className="text-[10px] text-gray-400 pl-5 mt-0.5">
        Actual: <span className="text-white font-medium">{item.stockActual} {item.stockActual === 1 ? 'pallet' : 'pallets'}</span> ·{' '}
        {esMin ? `Mínimo ${item.umbral}` : `Máximo ${item.umbral}`} {item.umbral === 1 ? 'pallet' : 'pallets'}
      </p>
    </Link>
  );
}

export function AlertasList({ pallets, onPalletClick, maxHeight }: AlertasListProps) {
  const { data: stockData } = useSWR(ALERTAS_STOCK_KEY, configApi.alertasStock, { refreshInterval: 30000 });
  const stockAlerts = stockData?.alertas ?? [];
  const palletsConAlertas = pallets
    .filter(p => p.estado === 'En Cámara')
    .flatMap(p => {
      const vencimiento = calcularVencimiento(p.fechaEnvasado, p.fechaVencimiento);
      return vencimiento && vencimiento.fifo !== 'activo' ? [{ ...p, vencimiento }] : [];
    })
    .sort(compararPrioridadSalida);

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
        <p className="text-gray-400 text-sm">Prioridad por vencimiento y avisos de stock</p>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-2 min-h-0">
        {stockAlerts.length > 0 && (
          <div className="space-y-2 pb-2 mb-2 border-b border-[#2a2a2a]">
            {stockAlerts.map(item => <StockMiniAlertCard key={item.clave} item={item} />)}
          </div>
        )}
        {palletsConAlertas.length === 0 && stockAlerts.length === 0 ? (
          <div className="h-full min-h-36 flex flex-col items-center justify-center text-center px-4 py-8 text-gray-400">
            <CheckCircle size={28} className="text-emerald-500/80 mb-2" />
            <p className="text-sm font-medium text-gray-200">Sin alertas activas</p>
            <p className="text-xs text-gray-500 mt-0.5">Todos los lotes en cámara están en estado Óptimo.</p>
          </div>
        ) : (
          palletsConAlertas.map((pallet) => (
            <button
              key={pallet.id}
              onClick={() => onPalletClick(pallet)}
              className={`w-full border rounded-lg p-2.5 transition-all hover:scale-[1.02] text-left ${getStatusColor(pallet.vencimiento.fifo)}`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 min-w-0">
                  {getStatusIcon(pallet.vencimiento.fifo)}
                  <span className="text-white font-semibold text-sm truncate">{pallet.lote}</span>
                  <span className="text-gray-400 text-sm shrink-0">• {pallet.estilo} · {pallet.envase}</span>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] shrink-0 font-semibold ${
                  pallet.vencimiento.fifo === 'critico' ? 'bg-red-500 text-white' : 'bg-amber-500 text-black'
                }`}>
                  {pallet.vencimiento.fifo === 'critico' ? 'CRÍTICO' : 'PREVENTIVO'}
                </span>
              </div>
              <div className="flex items-stretch gap-3 text-[10px] pl-6 mt-1">
                <div className="flex-1 flex flex-col items-center">
                  <span className="text-gray-500">Envasado:</span>
                  <span className="text-gray-300 font-medium">{new Date(pallet.fechaEnvasado).toLocaleDateString('es-CL', { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: '2-digit' })}</span>
                </div>
                <div className="flex-1 flex flex-col items-center">
                  <span className="text-gray-500">Estado:</span>
                  <span className="text-gray-300 font-medium">{formatearDiasRestantes(pallet.vencimiento.diasRestantes)}</span>
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
