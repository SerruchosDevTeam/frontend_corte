'use client';

import { useEffect, useState, ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Toaster } from 'sonner';
import { Sidebar } from './Sidebar';
import { AppProvider, useApp } from './AppProvider';
const PalletDetailPanel = dynamic(() => import('@/components/pallets/PalletDetailPanel').then(module => module.PalletDetailPanel));
const NuevoIngresoModal = dynamic(() => import('@/components/pallets/NuevoIngresoModal').then(module => module.NuevoIngresoModal));
const RegistroDespachoForm = dynamic(() => import('@/components/pallets/RegistroDespachoForm').then(module => module.RegistroDespachoForm));

// Paneles/modales globales: disponibles en cualquier página, igual que en el wireframe.
function GlobalOverlays() {
  const {
    pallets,
    selectedPallet,
    selectPallet,
    actualizarPallet,
    devolverPalletAPatio,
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
          onDevolverAPatio={devolverPalletAPatio}
          pallets={pallets}
          onSelectPallet={selectPallet}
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

function useSessionRouteGuard(sessionReady: boolean, isLoggedIn: boolean, enLogin: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!sessionReady) return;
    if (!isLoggedIn && !enLogin) router.replace('/login');
    else if (isLoggedIn && enLogin) router.replace('/dashboard');
  }, [sessionReady, isLoggedIn, enLogin, router]);
}

// Shell interior: decide si mostrar la sidebar según la ruta y el estado de sesión.
function ShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { isLoggedIn, sessionReady, selectedPallet } = useApp();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    setSidebarCollapsed(window.innerWidth < 1280);
  }, []);

  const enLogin = pathname === '/login';
  useSessionRouteGuard(sessionReady, isLoggedIn, enLogin);

  const showSidebar = !enLogin && isLoggedIn;
  const canRenderChildren = enLogin || (sessionReady && isLoggedIn);
  const camaraPanelMargin = selectedPallet && pathname === '/camara' ? 'xl:mr-[380px]' : '';

  return (
    <div className="flex h-dvh bg-[#0f0f0f] text-white overflow-hidden">
      <Toaster position="top-right" theme="dark" richColors />

      {showSidebar && (
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(c => !c)}
        />
      )}

      <main className={`flex-1 overflow-auto min-w-0 ${camaraPanelMargin}`}>
        {/* No renderizar páginas protegidas antes de saber si hay sesión (evita parpadeos y fetch sin token). */}
        {canRenderChildren ? children : null}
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

