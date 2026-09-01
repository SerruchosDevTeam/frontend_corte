'use client';

import { useEffect, useState, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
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
          onClose={() => selectPallet(null)}
          onUpdate={actualizarPallet}
          onDespacho={despacharPallet}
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

// Shell interior: decide si mostrar la sidebar según la ruta y el estado de sesión.
function ShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { isLoggedIn } = useApp();

  // Colapsar sidebar por defecto en pantallas pequeñas.
  // Se inicializa en false (SSR) y se ajusta tras montar para evitar hydration mismatch.
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    setSidebarCollapsed(window.innerWidth < 768);
  }, []);

  // Se oculta la sidebar en /login (pantalla de acceso completa) y mientras no haya sesión.
  const esLogin = pathname === '/login' || !isLoggedIn;
  const showSidebar = !esLogin;

  return (
    <div className="flex h-screen bg-[#0f0f0f] text-white overflow-hidden">
      <Toaster position="top-right" theme="dark" richColors />

      {showSidebar && (
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(c => !c)}
        />
      )}

      <main className="flex-1 overflow-auto min-w-0">
        {children}
      </main>

      {showSidebar && <GlobalOverlays />}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AppProvider>
      <ShellInner>{children}</ShellInner>
    </AppProvider>
  );
}

