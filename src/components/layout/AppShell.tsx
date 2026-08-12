'use client';

import { useEffect, useState, ReactNode } from 'react';
import { Toaster } from 'sonner';
import { Sidebar } from './Sidebar';
import { AppProvider, useApp } from './AppProvider';
import { PalletDetailPanel } from '@/components/pallets/PalletDetailPanel';
import { NuevoIngresoModal } from '@/components/pallets/NuevoIngresoModal';
import { RegistroDespachoForm } from '@/components/pallets/RegistroDespachoForm';

// Paneles/modales globales: disponibles en cualquier página, igual que en el wireframe.
function GlobalOverlays() {
  const {
    pallets,
    selectedPallet,
    selectPallet,
    ocultarMoverPosicion,
    actualizarPallet,
    despacharPallet,
    palletDespacho,
    confirmarDespacho,
    cancelarDespacho,
    showNuevoIngreso,
    closeNuevoIngreso,
    registrarIngreso,
  } = useApp();

  return (
    <>
      {selectedPallet && (
        <PalletDetailPanel
          pallet={selectedPallet}
          pallets={pallets}
          onClose={() => selectPallet(null)}
          onUpdate={actualizarPallet}
          onDespacho={despacharPallet}
          ocultarMover={ocultarMoverPosicion}
        />
      )}
      {showNuevoIngreso && (
        <NuevoIngresoModal
          pallets={pallets}
          onClose={closeNuevoIngreso}
          onConfirm={registrarIngreso}
        />
      )}
      {palletDespacho && (
        <RegistroDespachoForm
          pallet={palletDespacho}
          pallets={pallets}
          onClose={cancelarDespacho}
          onConfirm={confirmarDespacho}
        />
      )}
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  // Colapsar sidebar por defecto en pantallas pequeñas.
  // Se inicializa en false (SSR) y se ajusta tras montar para evitar hydration mismatch.
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    setSidebarCollapsed(window.innerWidth < 768);
  }, []);

  return (
    <AppProvider>
      <div className="flex h-screen bg-[#0f0f0f] text-white overflow-hidden">
        <Toaster position="top-right" theme="dark" richColors />

        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(c => !c)}
        />

        <main className="flex-1 overflow-auto min-w-0">
          {children}
        </main>

        <GlobalOverlays />
      </div>
    </AppProvider>
  );
}
