'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import useSWR, { useSWRConfig } from 'swr';
import { toast } from 'sonner';
import { CreatePalletDTO, Pallet } from '@/lib/types';
import { api, ApiError, ExcepcionFifoPayload, fetcher } from '@/lib/api';
import { BODEGA2_STOCK_KEY, INVENTORY_KEY } from '@/lib/account-inventory-api';
import { notify } from '@/lib/notifications';
import { usePallets, PALLETS_KEY } from '@/hooks/usePallets';
import { ACTIVIDAD_KEY } from '@/hooks/useActividad';

export type AppRole = 'JEFE_PLANTA' | 'PERSONAL_REPARTO' | 'OPERARIO' | 'ENCARGADO_CALIDAD';

const APP_ROLES: AppRole[] = ['JEFE_PLANTA', 'PERSONAL_REPARTO', 'OPERARIO', 'ENCARGADO_CALIDAD'];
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

interface AuthMePayload {
  data?: {
    user?: { idUsuario: number; rut: string | null; correo: string; rol: string; cargo?: string };
    permisos?: string[];
    permisosVersion?: string;
  };
}

const ROUTE_REQUIRED_PERMISSION: Array<{ prefix: string; permiso: string }> = [
  { prefix: '/config', permiso: 'Configuración' },
  { prefix: '/registro', permiso: 'Configuración' },
  { prefix: '/usuarios', permiso: 'Administrar usuarios' },
  { prefix: '/camara', permiso: 'Ver cámara y alertas' },
  { prefix: '/organizar', permiso: 'Ver cámara y alertas' },
  { prefix: '/alertas', permiso: 'Ver cámara y alertas' },
  { prefix: '/inventario', permiso: 'Consultar inventario' },
  { prefix: '/patio', permiso: 'Consultar inventario' },
  { prefix: '/bodega-2', permiso: 'Consultar inventario' },
];

// Estado global mínimo compartido entre páginas (React Context liviano):
// pallet seleccionado, modal de nuevo ingreso, form de despacho, y los datos del API vía SWR.
interface AppContextValue {
  currentRole: AppRole;
  currentCargo: string | null;
  currentRut: string | null;
  permisos: string[];
  permisosLoaded: boolean;
  hasPermission: (permiso: string) => boolean;
  isLoggedIn: boolean;
  /** false hasta terminar de restaurar la sesión desde localStorage (no redirigir antes). */
  sessionReady: boolean;
  sessionNotice: string;
  login: (rut: string, role: AppRole, token?: string) => void;
  logout: () => void;
  pallets: Pallet[];
  stockTransito: number;
  selectedPallet: Pallet | null;
  selectPallet: (pallet: Pallet | null) => void;
  verEnCamara: (pallet: Pallet) => void;
  showNuevoIngreso: boolean;
  openNuevoIngreso: () => void;
  closeNuevoIngreso: () => void;
  registrarIngreso: (data: CreatePalletDTO) => Promise<void>;
  reorganizarPallets: (moves: Pallet[], esperado: Pallet[], excepcionesFifo?: ExcepcionFifoPayload[]) => Promise<void>;
  actualizarPallet: (pallet: Pallet, nota: string) => Promise<void>;
  devolverPalletAPatio: (pallet: Pallet) => Promise<void>;
  /** US-R5/R7: no despacha directo — abre el RegistroDespachoForm global. */
  despacharPallet: (pallet: Pallet) => void;
  palletDespacho: Pallet | null;
  confirmarDespacho: (destino: string, cantidad: number) => Promise<void>;
  cancelarDespacho: () => void;
}

const isAuthRejection = (error: unknown): error is ApiError =>
  error instanceof ApiError && (error.status === 401 || error.status === 403);

const hasCellChanged = (prev: Pallet | undefined, next: Pallet): boolean => {
  if (!prev) return false;
  return prev.posicion.row !== next.posicion.row || prev.posicion.col !== next.posicion.col;
};

const hasPositionOrLevelChanged = (prev: Pallet | undefined, next: Pallet): boolean => {
  if (!prev) return false;
  if (hasCellChanged(prev, next)) return true;
  return prev.posicion.nivel !== next.posicion.nivel;
};

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de <AppProvider>');
  return ctx;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { mutate: globalMutate } = useSWRConfig();
  const [currentRole, setRole] = useState<AppRole>('JEFE_PLANTA');
  const [currentCargo, setCurrentCargo] = useState<string | null>(null);
  const [currentRut, setCurrentRut] = useState<string | null>(null);
  const [permisos, setPermisos] = useState<string[]>([]);
  const [permisosLoaded, setPermisosLoaded] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionNotice, setSessionNotice] = useState('');
  const [selectedPalletId, setSelectedPalletId] = useState<string | null>(null);
  const [showNuevoIngreso, setShowNuevoIngreso] = useState(false);
  const [palletDespachoId, setPalletDespachoId] = useState<string | null>(null);
  const lastPermisosVersionRef = useRef<string | null>(null);
  const { pallets, stockTransito, crear, actualizar, agregarNota, despachar } = usePallets(sessionReady && isLoggedIn);

  useEffect(() => {
    const sesion = leerSesionGuardada();
    if (sesion) {
      setIsLoggedIn(true);
      setCurrentRut(sesion.rut);
      setRole(sesion.role);
    }
    setSessionReady(true);
  }, []);

  const logout = useCallback((notice = '') => {
    setIsLoggedIn(false);
    setCurrentRut(null);
    setCurrentCargo(null);
    setPermisos([]);
    setPermisosLoaded(false);
    lastPermisosVersionRef.current = null;
    localStorage.removeItem(TOKEN_KEY);
    setSessionNotice(notice);
    setSelectedPalletId(null);
    setShowNuevoIngreso(false);
    setPalletDespachoId(null);
    void globalMutate(() => true, undefined, { revalidate: false });
    router.push('/login');
  }, [router, globalMutate]);

  // SWR comparte la consulta y suspende el sondeo cuando la pestaña está oculta.
  const { data: sessionResp, error: sessionError } = useSWR<AuthMePayload>(isLoggedIn ? '/auth/me' : null, fetcher, {
    refreshInterval: 5000,
    shouldRetryOnError: (error: ApiError) => !isAuthRejection(error),
  });
  useEffect(() => {
    if (isAuthRejection(sessionError)) logout(sessionError.message);
  }, [sessionError, logout]);

  // Recalcula la sesión local del empleado automáticamente cuando cambian los permisos o cargo en el servidor.
  useEffect(() => {
    if (!isLoggedIn || !sessionResp?.data) return;
    const { user, permisos: nextPermisos, permisosVersion } = sessionResp.data;
    if (!Array.isArray(nextPermisos)) return;

    const nextRole = user?.rol && APP_ROLES.includes(user.rol as AppRole) ? (user.rol as AppRole) : null;
    const prevVersion = lastPermisosVersionRef.current;

    if (nextRole && nextRole !== currentRole) setRole(nextRole);
    if (user?.cargo) setCurrentCargo(user.cargo);
    setPermisos(nextPermisos);
    setPermisosLoaded(true);

    if (permisosVersion && prevVersion && prevVersion !== permisosVersion) {
      toast.info('Tus permisos fueron actualizados. Sesión recalculada automáticamente.');
      void globalMutate('/pallets/permisos');
      void globalMutate(PALLETS_KEY);
      void globalMutate(INVENTORY_KEY);
      void globalMutate(BODEGA2_STOCK_KEY);
      void globalMutate(ACTIVIDAD_KEY);
    }
    if (permisosVersion) lastPermisosVersionRef.current = permisosVersion;

    // Si el empleado perdió permiso para la ruta actual, redirigir a una vista permitida.
    if (pathname) {
      const regla = ROUTE_REQUIRED_PERMISSION.find(r => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`));
      if (regla && !nextPermisos.includes(regla.permiso)) {
        const destinoSeguro = nextPermisos.includes('Ver cámara y alertas') || nextPermisos.includes('Consultar inventario')
          ? '/dashboard'
          : '/mi-perfil';
        router.replace(destinoSeguro);
      }
    }
  }, [isLoggedIn, sessionResp, currentRole, pathname, router, globalMutate]);

  const hasPermission = useCallback(
    (permiso: string) => {
      if (!permisosLoaded) return currentRole === 'JEFE_PLANTA';
      return permisos.includes(permiso);
    },
    [permisosLoaded, permisos, currentRole],
  );

  const login = (rut: string, role: AppRole, token?: string) => {
    setSessionNotice('');
    setIsLoggedIn(true);
    setCurrentRut(rut);
    setRole(role);
    if (token) localStorage.setItem(TOKEN_KEY, token);
    router.push('/dashboard');
  };

  // Derivar de la lista para que el panel refleje los datos frescos tras mutaciones.
  const selectedPallet = pallets.find(p => p.id === selectedPalletId) ?? null;
  const palletDespacho = pallets.find(p => p.id === palletDespachoId) ?? null;

  const revalidate = () => {
    void globalMutate(INVENTORY_KEY).catch(() => undefined);
    void globalMutate(BODEGA2_STOCK_KEY).catch(() => undefined);
    void globalMutate(PALLETS_KEY);
    void globalMutate(ACTIVIDAD_KEY);
    void globalMutate('/pallets/lista');
    void globalMutate(key => Array.isArray(key) && key[0] === 'inventario-ubicacion');
  };

  // Un detalle abierto no debe sobrevivir al cierre de sesión ni pasar a otra cuenta.
  useEffect(() => {
    if (!isLoggedIn) setSelectedPalletId(null);
  }, [isLoggedIn]);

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
      notify.ingreso(data.lote);
    } catch (error) {
      notify.error('No se pudo registrar el ingreso');
      throw error;
    }
  };

  const actualizarPallet = async (palletActualizado: Pallet, nota: string) => {
    const oldPallet = pallets.find(p => p.id === palletActualizado.id);
    const hasNota = Boolean(nota.trim());
    const movido = hasPositionOrLevelChanged(oldPallet, palletActualizado);

    try {
      if (hasNota && !movido) {
        await agregarNota(palletActualizado.id, nota);
      } else {
        await actualizar(palletActualizado.id, { posicion: palletActualizado.posicion, nota });
        revalidate();
        if (hasNota) void globalMutate(`/pallets/${palletActualizado.id}/notas`);
      }
      if (hasNota) notify.nota(palletActualizado.lote);
      if (hasCellChanged(oldPallet, palletActualizado)) notify.movimiento(palletActualizado.lote);
    } catch (error) {
      notify.error('No se pudo actualizar el pallet');
      throw error;
    }
    if (!hasNota) setSelectedPalletId(null);
  };

  // US-R5: toda salida pasa por el RegistroDespachoForm (destino + guarda FIFO).
  const despacharPallet = (pallet: Pallet) => {
    setSelectedPalletId(null); // el form queda como único overlay
    setPalletDespachoId(pallet.id);
  };

  const confirmarDespacho = async (destino: string, cantidad: number) => {
    if (!palletDespacho) throw new Error('El pallet ya no está disponible. Actualiza la página.');
    try {
      await despachar(palletDespacho.id, destino, cantidad);
      revalidate();
      notify.despacho(palletDespacho.lote, destino);
    } catch (error) {
      notify.error('No se pudo registrar el despacho');
      throw error;
    }
    setPalletDespachoId(null);
  };

  const reorganizarPallets = async (moves: Pallet[], esperado: Pallet[], excepcionesFifo?: ExcepcionFifoPayload[]) => {
    await api.pallets.reorganizar(moves, esperado, excepcionesFifo);
    const updated = esperado.map(pallet => moves.find(move => move.id === pallet.id) ?? pallet);
    await globalMutate(PALLETS_KEY, updated, { revalidate: false });
    revalidate();
    notify.reorganizacion(moves.length);
  };

  const devolverPalletAPatio = async (pallet: Pallet) => {
    await api.pallets.devolverAPatio(pallet.id);
    setSelectedPalletId(null);
    revalidate();
    notify.devueltoAPatio(pallet.lote);
  };

  const cancelarDespacho = () => setPalletDespachoId(null);

  return (
    <AppContext.Provider
      value={{
        currentRole,
        currentCargo,
        currentRut,
        permisos,
        permisosLoaded,
        hasPermission,
        isLoggedIn,
        sessionReady,
        sessionNotice,
        login,
        logout: () => logout(),
        pallets,
        stockTransito,
        selectedPallet,
        selectPallet,
        verEnCamara,
        showNuevoIngreso,
        openNuevoIngreso: () => setShowNuevoIngreso(true),
        closeNuevoIngreso: () => setShowNuevoIngreso(false),
        registrarIngreso,
        actualizarPallet,
        reorganizarPallets,
        devolverPalletAPatio,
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
