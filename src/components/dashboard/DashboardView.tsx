'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { Home, Package, AlertTriangle, Truck, ChevronRight, PieChart as PieChartIcon } from 'lucide-react';
import { KPICard } from './KPICard';
import { DashboardPieChart } from './DashboardPieChart';
import { CamaraGrid } from '@/components/camara/CamaraGrid';
import { AlertasList } from '@/components/alertas/AlertasList';
import { useApp } from '@/components/layout/AppProvider';
import { useRequireRole } from '@/hooks/useRequireRole';
import { calcularEstadoFIFO } from '@/lib/fifo';
import { CAMARA_CAPACIDAD } from '@/lib/constants';
import { ALERTAS_STOCK_KEY, configApi } from '@/lib/config-api';

import type { Pallet } from '@/lib/types';

function DashboardKpiRow({ pallets, stockTransito, isJefe }: { pallets: Pallet[]; stockTransito: number; isJefe: boolean }) {
  const { data: stockData } = useSWR(ALERTAS_STOCK_KEY, configApi.alertasStock, { refreshInterval: 30000 });
  const enCamara = pallets.filter(p => p.estado === 'En Cámara');
  const capacidadPct = Math.round((enCamara.length / CAMARA_CAPACIDAD) * 100);
  const alertasCriticasFifo = enCamara.filter(p => calcularEstadoFIFO(p) === 'critico').length;
  const alertasStock = stockData?.alertas.length ?? 0;
  const totalAlertas = alertasCriticasFifo + alertasStock;
  const totalTransito = stockTransito || pallets.filter(p => p.estado === 'En Camión').length;
  const alertasTrend =
    totalAlertas === 0
      ? 'Sin alertas activas'
      : alertasStock > 0 && alertasCriticasFifo > 0
        ? `${alertasCriticasFifo} FIFO · ${alertasStock} de stock`
        : alertasStock > 0
          ? `${alertasStock} alerta${alertasStock === 1 ? '' : 's'} de stock`
          : 'Requieren atención';

  return (
    <div className={`grid grid-cols-1 gap-3 mb-4 ${isJefe ? 'md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)_minmax(0,1fr)]' : 'md:grid-cols-3'}`}>
      {isJefe ? (
        <div className="bg-gradient-to-br from-purple-500/20 to-indigo-600/25 border border-purple-500/30 rounded-xl p-3.5 sm:p-4 backdrop-blur-sm flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-black/20 text-purple-300 shrink-0">
              <PieChartIcon size={18} />
            </div>
            <p className="text-gray-200 text-xs sm:text-sm font-medium">Porcentaje Tipo Cerveza</p>
          </div>
          <DashboardPieChart pallets={pallets} />
        </div>
      ) : (
        <KPICard
          title="Capacidad de Cámara"
          value={`${capacidadPct}%`}
          icon={Package}
          trend={`${enCamara.length}/${CAMARA_CAPACIDAD} posiciones`}
          status={capacidadPct > 85 ? 'warning' : 'normal'}
        />
      )}
      <KPICard
        title="Alertas Activas"
        value={totalAlertas}
        icon={AlertTriangle}
        trend={alertasTrend}
        status={totalAlertas > 0 ? 'critical' : 'normal'}
      />
      <KPICard
        title="Stock en Tránsito"
        value={totalTransito}
        icon={Truck}
        trend={`${totalTransito} pallet${totalTransito !== 1 ? 's' : ''} en camión`}
        status="blue"
      />
    </div>
  );
}

export function DashboardView() {
  const { isAllowed, currentRole } = useRequireRole(['JEFE_PLANTA', 'PERSONAL_REPARTO', 'OPERARIO', 'ENCARGADO_CALIDAD']);
  const { pallets, stockTransito, selectedPallet, selectPallet } = useApp();

  const camaraColRef = useRef<HTMLDivElement>(null);
  const [camaraHeight, setCamaraHeight] = useState<number | null>(null);
  useEffect(() => {
    const el = camaraColRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (window.matchMedia('(min-width: 1280px)').matches) setCamaraHeight(el.offsetHeight);
      else setCamaraHeight(null);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (!isAllowed) return null;

  return (
    <div className="p-3 sm:p-5 lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-600/20 border border-amber-500/40 flex items-center justify-center flex-shrink-0">
              <Home size={20} className="text-amber-400" aria-hidden="true" />
            </div>
            <h2 className="text-white text-xl sm:text-2xl font-semibold uppercase tracking-wider" style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}>PANEL PRINCIPAL</h2>
          </div>
          <p className="text-gray-400 text-xs sm:text-sm">Control de stock en tiempo real</p>
        </div>
      </div>

      <DashboardKpiRow pallets={pallets} stockTransito={stockTransito} isJefe={currentRole === 'JEFE_PLANTA'} />

      {/* Cámara de Frío + Lotes Para Despachar — lado a lado en escritorio (xl+); apilados en tablet para no comprimir la grilla */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_310px] 2xl:grid-cols-[minmax(0,1fr)_350px] gap-4 items-start">
        <div className="min-w-0" ref={camaraColRef}>
          <CamaraGrid
            pallets={pallets}
            onPalletClick={(p) => selectPallet(p)}
            selectedPallet={selectedPallet}
            showLabels
            showEntrance
          />
          <Link
            href="/camara"
            className="mt-2.5 w-full py-2 text-xs sm:text-sm text-gray-400 border border-[#2a2a2a] rounded-xl hover:bg-[#1a1a1a] hover:text-white transition-colors flex items-center justify-center gap-2"
          >
            Ver vista completa de cámara
            <ChevronRight size={14} />
          </Link>
        </div>
        <AlertasList pallets={pallets} onPalletClick={(p) => selectPallet(p)} maxHeight={camaraHeight ?? undefined} />
      </div>
    </div>
  );
}
