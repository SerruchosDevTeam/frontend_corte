'use client';
import useSWR from 'swr';
import { configApi, type ParametrosOperacion } from '@/lib/config-api';

export const PARAMETROS_KEY = 'config/parametros';

/** Valores acordados con el cliente, solo mientras se cargan los de Configuración. */
const INICIALES: ParametrosOperacion = {
  vencimientoCriticoDias: 7, vencimientoPreventivoDias: 14, fueraDeFrioCriticoHoras: 6, fueraDeFrioPreventivoHoras: 12,
  maxNivelesTorre: 4, capacidadCamara: 45,
  cantidadMaximaPorEnvase: { Lata: 72, Barril: 16 }, reglas: [],
};

/** Parámetros de operación vigentes (US-15): los comparten alertas, cámara e ingreso. */
export function useParametros() {
  const { data, error, isLoading, mutate } = useSWR(PARAMETROS_KEY, configApi.parametros, { refreshInterval: 30000 });
  return { parametros: data ?? INICIALES, cargado: !!data, error, isLoading, mutate };
}
