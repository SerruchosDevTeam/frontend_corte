'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Package, AlertTriangle, Truck, ChevronRight, Plus, PieChart as PieChartIcon } from 'lucide-react';
import { KPICard } from './KPICard';
import { DashboardPieChart } from './DashboardPieChart';
import { CamaraGrid } from '@/components/camara/CamaraGrid';
import { AlertasList } from '@/components/alertas/AlertasList';
import { useApp } from '@/components/layout/AppProvider';
import { useRequireRole } from '@/hooks/useRequireRole';
import { calcularEstadoAlerta } from '@/lib/fifo';
import { useParametros } from '@/hooks/useParametros';

export function DashboardView() {
  const { isAllowed, currentRole } = useRequireRole(['JEFE_PLANTA', 'PERSONAL_REPARTO', 'OPERARIO', 'ENCARGADO']);
  const { pallets, selectedPallet, selectPallet, openNuevoIngreso } = useApp();

  const { parametros } = useParametros();
  const enCamara = pallets.filter(p => p.estado === 'En Cámara');
  const capacidadPct = Math.round((enCamara.length / parametros.capacidadCamara) * 100);
  // Críticos de ambas alertas: Fuera de frío (patio) y Vencimiento (cámara).
  const alertasCriticas = pallets.filter(p => (p.estado === 'En Cámara' || p.estado === 'Patio') && calcularEstadoAlerta(p, parametros) === 'critico').length;
  const stockTransito = pallets.filter(p => p.estado === 'En Camión').length;

  const camaraColRef = useRef<HTMLDivElement>(null);
  const [camaraHeight, setCamaraHeight] = useState<number | null>(null);
  useEffect(() => {
    const el = camaraColRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (window.matchMedia('(min-width: 1024px)').matches) setCamaraHeight(el.offsetHeight);
      else setCamaraHeight(null);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (!isAllowed) return null;

  return (
    <div className="p-4 sm:p-8">
      {/* Header */}
      <div className="flex flex-col gap-3 mb-6 sm:flex-row sm:items-start sm:justify-between sm:mb-7">
        <div>
          <h2 className="text-white text-xl sm:text-2xl font-semibold mb-1 uppercase tracking-wider" style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}>PANEL PRINCIPAL</h2>
          <p className="text-gray-400 text-sm">Control de stock en tiempo real</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {currentRole === 'JEFE_PLANTA' && (
            <button
              onClick={openNuevoIngreso}
              className="flex-1 sm:flex-none px-4 py-2.5 text-white rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 btn-golden"
            >
              <Plus size={16} />
              Nuevo Ingreso
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards — fila completa. Para Jefe, 'Capacidad de Cámara' se
          reemplaza por la tarjeta de porcentaje por tipo de cerveza. */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {currentRole === 'JEFE_PLANTA' ? (
          <div className="bg-gradient-to-br from-purple-500/20 to-indigo-600/25 border border-purple-500/30 rounded-xl p-6 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-3 rounded-lg bg-black/20 text-purple-300">
                <PieChartIcon size={32} />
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
            trend={`${enCamara.length}/${parametros.capacidadCamara} pallets`}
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
          value={stockTransito}
          icon={Truck}
          trend={`${stockTransito} pallet${stockTransito !== 1 ? 's' : ''} en camión`}
          status="blue"
        />
      </div>

      {/* Cámara de Frío + Lotes Para Despachar — lado a lado */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start">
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
