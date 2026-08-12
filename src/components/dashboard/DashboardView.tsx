'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Package, AlertTriangle, Truck, ChevronRight, Plus } from 'lucide-react';
import { KPICard } from './KPICard';
import { TemperaturaIndicator } from './TemperaturaIndicator';
import { CamaraGrid } from '@/components/camara/CamaraGrid';
import { AlertasList } from '@/components/alertas/AlertasList';
import { useApp } from '@/components/layout/AppProvider';
import { useRequireRole } from '@/hooks/useRequireRole';
import { calcularHorasRestantes } from '@/lib/fifo';
import { ALERTA_CRITICA_HORAS, CAMARA_CAPACIDAD } from '@/lib/constants';

export function DashboardView() {
  const { isAllowed, currentRole } = useRequireRole(['JEFE_PLANTA']);
  const { pallets, temperatura, selectedPallet, selectPallet, openNuevoIngreso } = useApp();

  const capacidadPct = Math.round((pallets.filter(p => p.estado === 'En Cámara').length / CAMARA_CAPACIDAD) * 100);
  const alertasCriticas = pallets.filter(p => calcularHorasRestantes(p.fechaEnvasado, p.estilo) < ALERTA_CRITICA_HORAS).length;
  const stockTransito = pallets.filter(p => p.estado === 'En Camión').length;

  // "Lotes Para Despachar" debe tener la misma altura que la columna de cámara:
  // se mide esa columna (solo en desktop, donde van lado a lado) y se pasa como tope de altura.
  const camaraColRef = useRef<HTMLDivElement>(null);
  const [camaraColHeight, setCamaraColHeight] = useState<number | null>(null);
  useEffect(() => {
    const el = camaraColRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (window.matchMedia('(min-width: 1024px)').matches) setCamaraColHeight(el.offsetHeight);
      else setCamaraColHeight(null);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (!isAllowed) return null;

  return (
    <div className="p-4 sm:p-8">
      {/* Header — se apila en móvil */}
      <div className="flex flex-col gap-3 mb-6 sm:flex-row sm:items-start sm:justify-between sm:mb-7">
        <div>
          <h2 className="text-white text-xl sm:text-2xl font-semibold mb-1">Dashboard General</h2>
          <p className="text-gray-400 text-sm">Gestión FIFO — Cervecería Cuello Negro</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <TemperaturaIndicator temp={temperatura} />
          {currentRole === 'JEFE_PLANTA' && (
            <button
              onClick={openNuevoIngreso}
              className="flex-1 sm:flex-none px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2"
            >
              <Plus size={16} />
              Nuevo Ingreso
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards — 1 col móvil, 3 col desktop */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <KPICard
          title="Capacidad de Cámara"
          value={`${capacidadPct}%`}
          icon={Package}
          trend={`${pallets.filter(p => p.estado === 'En Cámara').length}/${CAMARA_CAPACIDAD} posiciones`}
          status={capacidadPct > 85 ? 'warning' : 'normal'}
        />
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

      {/* Grid + Alertas — la cámara ocupa 2/3, los lotes a despachar 1/3 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 lg:self-start" ref={camaraColRef}>
          <CamaraGrid
            pallets={pallets}
            temperatura={temperatura}
            onPalletClick={(p) => selectPallet(p, true)}
            selectedPallet={selectedPallet}
          />
          <Link
            href="/camara"
            className="mt-3 w-full py-2.5 text-sm text-gray-400 border border-[#2a2a2a] rounded-xl hover:bg-[#1a1a1a] hover:text-white transition-colors flex items-center justify-center gap-2"
          >
            Ver vista completa de cámara
            <ChevronRight size={14} />
          </Link>
        </div>
        <AlertasList pallets={pallets} onPalletClick={(p) => selectPallet(p, true)} maxHeight={camaraColHeight ?? undefined} />
      </div>
    </div>
  );
}
