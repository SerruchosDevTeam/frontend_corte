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

// Shell interior: decide si mostrar la sidebar según la ruta y el estado de sesión.
function ShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isLoggedIn, sessionReady, selectedPallet } = useApp();

  // Colapsar sidebar por defecto en pantallas pequeñas.
  // Se inicializa en false (SSR) y se ajusta tras montar para evitar hydration mismatch.
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    setSidebarCollapsed(window.innerWidth < 768);
  }, []);

  // Guardia central: sin sesión solo se puede estar en /login; con sesión, /login lleva al dashboard.
  const enLogin = pathname === '/login';
  useEffect(() => {
    if (!sessionReady) return;
    if (!isLoggedIn && !enLogin) router.replace('/login');
    else if (isLoggedIn && enLogin) router.replace('/dashboard');
  }, [sessionReady, isLoggedIn, enLogin, router]);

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

      <main className={`flex-1 overflow-auto min-w-0 ${selectedPallet && pathname === '/camara' ? 'lg:mr-[380px]' : ''}`}>
        {/* No renderizar páginas protegidas antes de saber si hay sesión (evita parpadeos y fetch sin token). */}
        {enLogin || (sessionReady && isLoggedIn) ? children : null}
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

