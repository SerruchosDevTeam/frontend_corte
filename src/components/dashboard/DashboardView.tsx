'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Package, AlertTriangle, Truck, ChevronRight, PieChart as PieChartIcon } from 'lucide-react';
import { KPICard } from './KPICard';
import { DashboardPieChart } from './DashboardPieChart';
import { CamaraGrid } from '@/components/camara/CamaraGrid';
import { AlertasList } from '@/components/alertas/AlertasList';
import { useApp } from '@/components/layout/AppProvider';
import { useRequireRole } from '@/hooks/useRequireRole';
import { calcularEstadoFIFO } from '@/lib/fifo';
import { CAMARA_CAPACIDAD } from '@/lib/constants';

import type { Pallet } from '@/lib/types';

function DashboardKpiRow({ pallets, stockTransito, isJefe }: { pallets: Pallet[]; stockTransito: number; isJefe: boolean }) {
  const enCamara = pallets.filter(p => p.estado === 'En Cámara');
  const capacidadPct = Math.round((enCamara.length / CAMARA_CAPACIDAD) * 100);
  const alertasCriticas = enCamara.filter(p => calcularEstadoFIFO(p) === 'critico').length;
  const totalTransito = stockTransito || pallets.filter(p => p.estado === 'En Camión').length;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      {isJefe ? (
        <div className="bg-gradient-to-br from-purple-500/20 to-indigo-600/25 border border-purple-500/30 rounded-xl p-5 lg:p-6 backdrop-blur-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 rounded-lg bg-black/20 text-purple-300">
              <PieChartIcon size={28} />
            </div>
            <p className="text-gray-200 text-sm">Porcentaje Tipo Cerveza</p>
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
        title="Alertas Críticas FIFO"
        value={alertasCriticas}
        icon={AlertTriangle}
        trend={alertasCriticas > 0 ? 'Requieren atención' : 'Sin alertas activas'}
        status={alertasCriticas > 0 ? 'critical' : 'normal'}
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
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 mb-6 sm:flex-row sm:items-start sm:justify-between sm:mb-7">
        <div>
          <h2 className="text-white text-xl sm:text-2xl font-semibold mb-1 uppercase tracking-wider" style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}>PANEL PRINCIPAL</h2>
          <p className="text-gray-400 text-sm">Control de stock en tiempo real</p>
        </div>
      </div>

      <DashboardKpiRow pallets={pallets} stockTransito={stockTransito} isJefe={currentRole === 'JEFE_PLANTA'} />

      {/* Cámara de Frío + Lotes Para Despachar — lado a lado en escritorio (xl+); apilados en tablet para no comprimir la grilla */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] 2xl:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start">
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
            className="mt-3 w-full py-2.5 text-sm text-gray-400 border border-[#2a2a2a] rounded-xl hover:bg-[#1a1a1a] hover:text-white transition-colors flex items-center justify-center gap-2"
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
