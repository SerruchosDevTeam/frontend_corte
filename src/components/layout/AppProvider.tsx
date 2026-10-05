'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useSWRConfig } from 'swr';
import { ActivityEntry, CreatePalletDTO, Pallet } from '@/lib/types';
import { api } from '@/lib/api';
import { aplicarMovimiento } from '@/lib/apilado';
import { notify } from '@/lib/notifications';
import { describirPosicionCamara } from '@/lib/posiciones-camara';
import { usePallets, PALLETS_KEY } from '@/hooks/usePallets';
import { useActividad, ACTIVIDAD_KEY } from '@/hooks/useActividad';

export type AppRole = 'JEFE_PLANTA' | 'PERSONAL_REPARTO' | 'OPERARIO' | 'ENCARGADO';

const APP_ROLES: AppRole[] = ['JEFE_PLANTA', 'PERSONAL_REPARTO', 'OPERARIO', 'ENCARGADO'];
const TOKEN_KEY = 'corte_token';

interface SesionGuardada { rut: string | null; role: AppRole }

// Lee la sesión desde el JWT guardado (payload: { rut, rol, exp }) para sobrevivir a un F5.
// Solo decodifica: la firma la valida el backend en cada request.
function leerSesionGuardada(): SesionGuardada | null {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(decodeURIComponent(escape(atob(base64))));
    const expirado = typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();
    if (expirado || !APP_ROLES.includes(payload.rol)) {
      localStorage.removeItem(TOKEN_KEY);
      return null;
    }
    return { rut: payload.rut ?? null, role: payload.rol };
  } catch {
    return null;
  }
}

// Estado global mínimo compartido entre páginas (React Context liviano):
// pallet seleccionado, modal de nuevo ingreso, form de despacho, y los datos del API vía SWR.
interface AppContextValue {
  currentRole: AppRole;
  currentRut: string | null;
  isLoggedIn: boolean;
  /** false hasta terminar de restaurar la sesión desde localStorage (no redirigir antes). */
  sessionReady: boolean;
  login: (rut: string, role: AppRole, token?: string) => void;
  logout: () => void;
  pallets: Pallet[];
  actividad: ActivityEntry[];
  selectedPallet: Pallet | null;
  selectPallet: (pallet: Pallet | null) => void;
  verEnCamara: (pallet: Pallet) => void;
  showNuevoIngreso: boolean;
  openNuevoIngreso: () => void;
  closeNuevoIngreso: () => void;
  registrarIngreso: (data: CreatePalletDTO) => Promise<void>;
  reorganizarPallets: (moves: Pallet[], esperado: Pallet[]) => Promise<void>;
  actualizarPallet: (pallet: Pallet, nota: string) => Promise<void>;
  /** US-R5/R7: no despacha directo — abre el RegistroDespachoForm global. */
  despacharPallet: (pallet: Pallet) => void;
  palletDespacho: Pallet | null;
  confirmarDespacho: (destino: string) => Promise<void>;
  cancelarDespacho: () => void;
  despacharVarios: (seleccion: Pallet[], destino: string) => Promise<void>;
  /** Patio → cámara (RF-ING-07): abre el UbicarPalletModal global. */
  abrirUbicar: (pallet: Pallet) => void;
  palletUbicar: Pallet | null;
  confirmarUbicacion: (posicion: { row: number; col: number; nivel: number }) => Promise<void>;
  cancelarUbicar: () => void;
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
  const { pallets, crear, actualizar, agregarNota, despachar } = usePallets();
  const [currentRole, setRole] = useState<AppRole>('JEFE_PLANTA');
  const [currentRut, setCurrentRut] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    const sesion = leerSesionGuardada();
    if (sesion) {
      setIsLoggedIn(true);
      setCurrentRut(sesion.rut);
      setRole(sesion.role);
    }
    setSessionReady(true);
  }, []);

  // /api/actividad exige token: no se consulta hasta que haya sesión (evita 401 en /login).
  const { actividad } = useActividad(isLoggedIn);

  const login = (rut: string, role: AppRole, token?: string) => {
    setIsLoggedIn(true);
    setCurrentRut(rut);
    setRole(role);
    if (token) localStorage.setItem(TOKEN_KEY, token);
    router.push('/dashboard');
  };

  const logout = () => {
    setIsLoggedIn(false);
    setCurrentRut(null);
    localStorage.removeItem(TOKEN_KEY);
    router.push('/login');
  };


  const [selectedPalletId, setSelectedPalletId] = useState<string | null>(null);
  const [showNuevoIngreso, setShowNuevoIngreso] = useState(false);
  const [palletDespachoId, setPalletDespachoId] = useState<string | null>(null);
  const [palletUbicarId, setPalletUbicarId] = useState<string | null>(null);

  // Derivar de la lista para que el panel refleje los datos frescos tras mutaciones.
  const selectedPallet = pallets.find(p => p.id === selectedPalletId) ?? null;
  const palletDespacho = pallets.find(p => p.id === palletDespachoId) ?? null;
  const palletUbicar = pallets.find(p => p.id === palletUbicarId && p.estado === 'Patio') ?? null;

  const revalidate = () => {
    void globalMutate(PALLETS_KEY);
    void globalMutate(ACTIVIDAD_KEY);
    void globalMutate('/pallets/lista');
    void globalMutate(key => Array.isArray(key) && key[0] === 'inventario-ubicacion');
  };

  const selectPallet = (pallet: Pallet | null) => {
    setSelectedPalletId(pallet?.id ?? null);
  };

  const verEnCamara = (pallet: Pallet) => {
    setSelectedPalletId(pallet.id);
    router.push('/camara');
  };

  const registrarIngreso = async (data: CreatePalletDTO) => {
    try {
      await crear(data);
      revalidate();
      notify.ingreso(data.lote, data.estado === 'Patio');
    } catch (error) {
      notify.error('No se pudo registrar el ingreso');
      throw error;
    }
  };

  const actualizarPallet = async (palletActualizado: Pallet, nota: string) => {
    const oldPallet = pallets.find(p => p.id === palletActualizado.id);
    try {
      const movido = oldPallet && (oldPallet.posicion.row !== palletActualizado.posicion.row || oldPallet.posicion.col !== palletActualizado.posicion.col || oldPallet.posicion.nivel !== palletActualizado.posicion.nivel);
      if (nota.trim() && !movido) await agregarNota(palletActualizado.id, nota);
      else await actualizar(palletActualizado.id, { posicion: palletActualizado.posicion, nota });
      revalidate();
      if (nota.trim()) {
        notify.nota(palletActualizado.lote);
      }
      if (oldPallet && (oldPallet.posicion.row !== palletActualizado.posicion.row || oldPallet.posicion.col !== palletActualizado.posicion.col)) {
        notify.movimiento(palletActualizado.lote);
      }
    } catch (error) {
      notify.error('No se pudo actualizar el pallet');
      throw error;
    }
    if (!nota.trim()) setSelectedPalletId(null);
  };

  // US-R5: toda salida pasa por el RegistroDespachoForm (destino + guarda FIFO).
  const despacharPallet = (pallet: Pallet) => {
    setSelectedPalletId(null); // el form queda como único overlay
    setPalletDespachoId(pallet.id);
  };

  const confirmarDespacho = async (destino: string) => {
    if (!palletDespacho) throw new Error('El pallet ya no está disponible. Actualiza la página.');
    try {
      await despachar(palletDespacho.id, destino);
      revalidate();
      notify.despacho(palletDespacho.lote, destino);
    } catch (error) {
      notify.error('No se pudo registrar el despacho');
      throw error;
    }
    setPalletDespachoId(null);
  };

  // Despacho múltiple (Alertas y Vista de Cámara): todo o nada en el backend.
  // El error se propaga para que DespacharVarios lo muestre en el diálogo.
  const despacharVarios = async (seleccion: Pallet[], destino: string) => {
    const ids = seleccion.map(p => p.id);
    await api.pallets.despacharVarios(ids, destino);
    await globalMutate(PALLETS_KEY, (current: Pallet[] | undefined) => current?.filter(p => !ids.includes(p.id)), { revalidate: false });
    revalidate();
    notify.despachoVarios(ids.length, destino);
  };

  const reorganizarPallets = async (moves: Pallet[], esperado: Pallet[]) => {
    await api.pallets.reorganizar(moves, esperado);
    const updated = moves.reduce((items, move) => aplicarMovimiento(items, move.id, move.posicion), esperado);
    await globalMutate(PALLETS_KEY, updated, { revalidate: false });
    revalidate();
    notify.movimiento('Reorganización de cámara');
  };

  const cancelarDespacho = () => setPalletDespachoId(null);

  const abrirUbicar = (pallet: Pallet) => {
    setSelectedPalletId(null); // el modal queda como único overlay
    setPalletUbicarId(pallet.id);
  };

  // El error se propaga para que el modal lo muestre (torre ocupada, pallet ya ubicado…).
  const confirmarUbicacion = async (posicion: { row: number; col: number; nivel: number }) => {
    if (!palletUbicar) throw new Error('El pallet ya no está en el patio. Actualiza la página.');
    const { posicion: final, excedioFueraDeFrio } = await api.pallets.ubicar(palletUbicar.id, posicion);
    await globalMutate(PALLETS_KEY, (current: Pallet[] | undefined) =>
      current?.map(p => p.id === palletUbicar.id ? { ...p, estado: 'En Cámara' as const, posicion: final, excedioFueraDeFrio } : p), { revalidate: false });
    revalidate();
    notify.ubicacion(palletUbicar.lote, describirPosicionCamara(final), excedioFueraDeFrio);
    setPalletUbicarId(null);
  };

  return (
    <AppContext.Provider
      value={{
        currentRole,
        currentRut,
        isLoggedIn,
        sessionReady,
        login,
        logout,
        pallets,
        actividad,
        selectedPallet,
        selectPallet,
        verEnCamara,
        showNuevoIngreso,
        openNuevoIngreso: () => setShowNuevoIngreso(true),
        closeNuevoIngreso: () => setShowNuevoIngreso(false),
        registrarIngreso,
        actualizarPallet,
        reorganizarPallets,
        despacharPallet,
        palletDespacho,
        confirmarDespacho,
        cancelarDespacho,
        despacharVarios,
        abrirUbicar,
        palletUbicar,
        confirmarUbicacion,
        cancelarUbicar: () => setPalletUbicarId(null),
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
