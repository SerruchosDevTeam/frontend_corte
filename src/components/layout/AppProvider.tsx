'use client';

import { createContext, useContext, useState, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useSWRConfig } from 'swr';
import { ActivityEntry, CreatePalletDTO, Pallet } from '@/lib/types';
import { notify } from '@/lib/notifications';
import { usePallets, PALLETS_KEY } from '@/hooks/usePallets';
import { useActividad, ACTIVIDAD_KEY } from '@/hooks/useActividad';
import { useTemperatura } from '@/hooks/useTemperatura';

export type AppRole = 'JEFE_PLANTA' | 'PERSONAL_REPARTO';

// Estado global mínimo compartido entre páginas (React Context liviano):
// pallet seleccionado, modal de nuevo ingreso, form de despacho, y los datos del API vía SWR.
interface AppContextValue {
  currentRole: AppRole;
  setRole: (role: AppRole) => void;
  pallets: Pallet[];
  actividad: ActivityEntry[];
  temperatura: number;
  selectedPallet: Pallet | null;
  selectPallet: (pallet: Pallet | null, ocultarMover?: boolean) => void;
  /** El panel de detalle oculta "Mover a otra posición" (vista de solo consulta). */
  ocultarMoverPosicion: boolean;
  verEnCamara: (pallet: Pallet) => void;
  showNuevoIngreso: boolean;
  openNuevoIngreso: () => void;
  closeNuevoIngreso: () => void;
  registrarIngreso: (data: CreatePalletDTO) => Promise<void>;
  actualizarPallet: (pallet: Pallet, nota: string) => Promise<void>;
  /** US-R5/R7: no despacha directo — abre el RegistroDespachoForm global. */
  despacharPallet: (pallet: Pallet) => void;
  palletDespacho: Pallet | null;
  confirmarDespacho: (destino: string) => Promise<void>;
  cancelarDespacho: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de <AppProvider>');
  return ctx;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { mutate: globalMutate } = useSWRConfig();
  const { pallets, crear, actualizar, despachar } = usePallets();
  const { actividad } = useActividad();
  const temperatura = useTemperatura();

  const [currentRole, setRole] = useState<AppRole>('JEFE_PLANTA');

  const [selectedPalletId, setSelectedPalletId] = useState<string | null>(null);
  const [ocultarMoverPosicion, setOcultarMoverPosicion] = useState(false);
  const [showNuevoIngreso, setShowNuevoIngreso] = useState(false);
  const [palletDespachoId, setPalletDespachoId] = useState<string | null>(null);

  // Derivar de la lista para que el panel refleje los datos frescos tras mutaciones.
  const selectedPallet = pallets.find(p => p.id === selectedPalletId) ?? null;
  const palletDespacho = pallets.find(p => p.id === palletDespachoId) ?? null;

  const revalidate = () => {
    globalMutate(PALLETS_KEY);
    globalMutate(ACTIVIDAD_KEY);
  };

  const selectPallet = (pallet: Pallet | null, ocultarMover = false) => {
    setSelectedPalletId(pallet?.id ?? null);
    setOcultarMoverPosicion(!!pallet && ocultarMover);
  };

  const verEnCamara = (pallet: Pallet) => {
    setSelectedPalletId(pallet.id);
    router.push('/camara');
  };

  const registrarIngreso = async (data: CreatePalletDTO) => {
    try {
      await crear(data);
      revalidate();
      notify.ingreso(data.lote);
    } catch {
      notify.error('No se pudo registrar el ingreso');
    }
  };

  const actualizarPallet = async (palletActualizado: Pallet, nota: string) => {
    const oldPallet = pallets.find(p => p.id === palletActualizado.id);
    try {
      await actualizar(palletActualizado.id, { posicion: palletActualizado.posicion, nota });
      revalidate();
      if (nota.trim()) {
        notify.nota(palletActualizado.lote);
      }
      if (oldPallet && (oldPallet.posicion.row !== palletActualizado.posicion.row || oldPallet.posicion.col !== palletActualizado.posicion.col)) {
        notify.movimiento(palletActualizado.lote);
      }
    } catch {
      notify.error('No se pudo actualizar el pallet');
    }
    setSelectedPalletId(null);
  };

  // US-R5: toda salida pasa por el RegistroDespachoForm (destino + guarda FIFO).
  const despacharPallet = (pallet: Pallet) => {
    setSelectedPalletId(null); // el form queda como único overlay
    setPalletDespachoId(pallet.id);
  };

  const confirmarDespacho = async (destino: string) => {
    if (!palletDespacho) return;
    try {
      await despachar(palletDespacho.id, destino);
      revalidate();
      notify.despacho(palletDespacho.lote, destino);
    } catch {
      notify.error('No se pudo registrar el despacho');
    }
    setPalletDespachoId(null);
  };

  const cancelarDespacho = () => setPalletDespachoId(null);

  return (
    <AppContext.Provider
      value={{
        currentRole,
        setRole,
        pallets,
        actividad,
        temperatura,
        selectedPallet,
        selectPallet,
        ocultarMoverPosicion,
        verEnCamara,
        showNuevoIngreso,
        openNuevoIngreso: () => setShowNuevoIngreso(true),
        closeNuevoIngreso: () => setShowNuevoIngreso(false),
        registrarIngreso,
        actualizarPallet,
        despacharPallet,
        palletDespacho,
        confirmarDespacho,
        cancelarDespacho,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
