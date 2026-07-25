'use client';

import { createContext, useContext, useState, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useSWRConfig } from 'swr';
import { toast } from 'sonner';
import { ActivityEntry, CreatePalletDTO, Pallet } from '@/lib/types';
import { usePallets, PALLETS_KEY } from '@/hooks/usePallets';
import { useActividad, ACTIVIDAD_KEY } from '@/hooks/useActividad';
import { useTemperatura } from '@/hooks/useTemperatura';

// Estado global mínimo compartido entre páginas (React Context liviano):
// pallet seleccionado, modal de nuevo ingreso, y los datos del API vía SWR.
interface AppContextValue {
  pallets: Pallet[];
  actividad: ActivityEntry[];
  temperatura: number;
  selectedPallet: Pallet | null;
  selectPallet: (pallet: Pallet | null) => void;
  verEnCamara: (pallet: Pallet) => void;
  showNuevoIngreso: boolean;
  openNuevoIngreso: () => void;
  closeNuevoIngreso: () => void;
  registrarIngreso: (data: CreatePalletDTO) => Promise<void>;
  actualizarPallet: (pallet: Pallet, nota: string) => Promise<void>;
  despacharPallet: (pallet: Pallet) => Promise<void>;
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

  const [selectedPalletId, setSelectedPalletId] = useState<string | null>(null);
  const [showNuevoIngreso, setShowNuevoIngreso] = useState(false);

  // Derivar de la lista para que el panel refleje los datos frescos tras mutaciones.
  const selectedPallet = pallets.find(p => p.id === selectedPalletId) ?? null;

  const revalidate = () => {
    globalMutate(PALLETS_KEY);
    globalMutate(ACTIVIDAD_KEY);
  };

  const selectPallet = (pallet: Pallet | null) => setSelectedPalletId(pallet?.id ?? null);

  const verEnCamara = (pallet: Pallet) => {
    setSelectedPalletId(pallet.id);
    router.push('/camara');
  };

  const registrarIngreso = async (data: CreatePalletDTO) => {
    try {
      await crear(data);
      revalidate();
      toast.success('Ingreso registrado', { description: `Lote ${data.lote} ingresado a la cámara` });
    } catch {
      toast.error('No se pudo registrar el ingreso');
    }
  };

  const actualizarPallet = async (palletActualizado: Pallet, nota: string) => {
    const oldPallet = pallets.find(p => p.id === palletActualizado.id);
    try {
      await actualizar(palletActualizado.id, { posicion: palletActualizado.posicion, nota });
      revalidate();
      if (nota.trim()) {
        toast.success('Nota registrada', { description: `Lote ${palletActualizado.lote}` });
      }
      if (oldPallet && (oldPallet.posicion.row !== palletActualizado.posicion.row || oldPallet.posicion.col !== palletActualizado.posicion.col)) {
        toast.success('Ubicación actualizada', { description: `Lote ${palletActualizado.lote} movido` });
      }
    } catch {
      toast.error('No se pudo actualizar el pallet');
    }
    setSelectedPalletId(null);
  };

  const despacharPallet = async (pallet: Pallet) => {
    try {
      await despachar(pallet.id);
      revalidate();
      toast.success('Despacho registrado', { description: `Lote ${pallet.lote} marcado como En Camión` });
    } catch {
      toast.error('No se pudo registrar el despacho');
    }
    setSelectedPalletId(null);
  };

  return (
    <AppContext.Provider
      value={{
        pallets,
        actividad,
        temperatura,
        selectedPallet,
        selectPallet,
        verEnCamara,
        showNuevoIngreso,
        openNuevoIngreso: () => setShowNuevoIngreso(true),
        closeNuevoIngreso: () => setShowNuevoIngreso(false),
        registrarIngreso,
        actualizarPallet,
        despacharPallet,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
