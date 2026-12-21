'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSWRConfig } from 'swr';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  HelpCircle,
  Info,
  ListOrdered,
  Move,
  OctagonAlert,
  Pause,
  Play,
  RefreshCw,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import { ApiError } from '@/lib/api';
import { envaseIcon } from '@/lib/envase-icon';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import {
  construirEstadosIntermedios,
  organizacionApi,
  type PasoOrganizacion,
  type PlanOrganizacionResponse,
} from '@/lib/organizacion-api';
import { OrganizarCamaraMap, type EstadoBadgeInfo } from './OrganizarCamaraMap';

type ModoVista = 'resumen' | 'guiado' | 'completado';

function describirUbicacion(codigo: string, nivel: number | null) {
  if (codigo === 'PATIO') return 'Patio';
  return nivel ? `${codigo} · Nivel ${nivel}` : codigo;
}

function formatoFecha(iso: string) {
  if (!iso || iso.length < 10) return iso;
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
}

function formatoHoraLocal(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function OrganizarView() {
  const { mutate } = useSWRConfig();
  const { rgb } = useColoresCerveza();

  const [plan, setPlan] = useState<PlanOrganizacionResponse | null>(null);
  const [firmaActual, setFirmaActual] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modo, setModo] = useState<ModoVista>('resumen');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [ayudaOpen, setAyudaOpen] = useState(false);
  // Pestaña retráctil de alertas: cerrada por defecto para priorizar el espacio del mapa de cámara.
  const [alertasAbiertas, setAlertasAbiertas] = useState(false);

  // Simulador paso a paso en Resumen (H7: vista previa rápida o paso a paso)
  const [simPaso, setSimPaso] = useState(0);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [velocidad, setVelocidad] = useState<number>(1);

  // Modo guiado (HU-15 CA-04, CA-05, CA-06)
  const [indiceGuiado, setIndiceGuiado] = useState(0);
  const [pasosGuardados, setPasosGuardados] = useState(0);
  const [guardandoPaso, setGuardandoPaso] = useState(false);
  const [avisoCaducado, setAvisoCaducado] = useState<{ mensaje: string; hechos: number } | null>(null);

  // H5 (Prevención): foco seguro en Cancelar al abrir el modal de confirmación.
  const cancelarModalRef = useRef<HTMLButtonElement>(null);

  const cargarPlan = useCallback(async (mantenerAvisoCaducado = false) => {
    setLoading(true);
    setError(null);
    setReproduciendo(false);
    if (!mantenerAvisoCaducado) setAvisoCaducado(null);
    try {
      const data = await organizacionApi.obtenerPlan();
      setPlan(data);
      setFirmaActual(data.firmaEstado);
      setSimPaso(0);
      setIndiceGuiado(0);
      setModo('resumen');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'No se pudo conectar con el servidor para calcular la organización. Revisa tu conexión o avisa al Product Owner.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargarPlan();
  }, [cargarPlan]);

  useEffect(() => {
    if (confirmOpen) {
      cancelarModalRef.current?.focus();
    }
  }, [confirmOpen]);

  const estadosIntermedios = useMemo(() => {
    if (!plan) return [];
    return construirEstadosIntermedios(plan.estadoInicial, plan.pasos);
  }, [plan]);

  // Reproducción automática del simulador
  useEffect(() => {
    if (!reproduciendo || !plan || modo !== 'resumen') return;
    if (simPaso >= plan.pasos.length) {
      setReproduciendo(false);
      return;
    }
    const ms = Math.max(250, Math.round(1100 / velocidad));
    const timer = setTimeout(() => {
      setSimPaso(prev => Math.min(plan.pasos.length, prev + 1));
    }, ms);
    return () => clearTimeout(timer);
  }, [reproduciendo, simPaso, velocidad, plan, modo]);

  // H7 (Flexibilidad y eficiencia) + H3 (Esc cierra modales): atajos de teclado en el simulador.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmOpen) {
          setConfirmOpen(false);
          return;
        }
        if (ayudaOpen) {
          setAyudaOpen(false);
          return;
        }
      }
      if (modo !== 'resumen' || !plan || plan.pasos.length === 0 || confirmOpen || ayudaOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setReproduciendo(false);
        setSimPaso(p => Math.min(plan.pasos.length, p + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setReproduciendo(false);
        setSimPaso(p => Math.max(0, p - 1));
      } else if (e.key === 'Home') {
        e.preventDefault();
        setReproduciendo(false);
        setSimPaso(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setReproduciendo(false);
        setSimPaso(plan.pasos.length);
      } else if (e.key === ' ') {
        e.preventDefault();
        setReproduciendo(r => {
          if (!r && simPaso >= plan.pasos.length) setSimPaso(0);
          return !r;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modo, plan, simPaso, confirmOpen, ayudaOpen]);

  const comenzarOrganizacion = () => {
    setConfirmOpen(false);
    setReproduciendo(false);
    setIndiceGuiado(0);
    setPasosGuardados(0);
    setAvisoCaducado(null);
    setModo('guiado');
  };

  const revalidarVistas = () => {
    void mutate('/warehouses/main/grid');
    void mutate('/warehouses/locations/patio/inventory');
    void mutate('/warehouses/inventory');
    void mutate('/actividad');
  };

  const confirmarPasoActual = async () => {
    if (!plan || guardandoPaso) return;
    const paso = plan.pasos[indiceGuiado];
    if (!paso) return;

    setGuardandoPaso(true);
    try {
      const resp = await organizacionApi.ejecutarPaso({
        organizacionId: plan.organizacionId,
        pasoNumero: paso.numero,
        totalPasos: plan.pasos.length,
        palletId: paso.pallet.id,
        origen: paso.origen,
        destino: paso.destino,
        nivelDestino: paso.nivelDestino,
        firmaEstado: firmaActual,
      });
      setFirmaActual(resp.firmaEstado);
      const totalHechos = pasosGuardados + 1;
      setPasosGuardados(totalHechos);
      revalidarVistas();

      if (indiceGuiado + 1 >= plan.pasos.length) {
        toast.success('¡Cámara organizada! Todos los traslados quedaron guardados.');
        setModo('completado');
      } else {
        toast.success(
          `Paso ${paso.numero} guardado: ${paso.pallet.lote} → ${describirUbicacion(paso.destino, paso.nivelDestino)}`,
        );
        setIndiceGuiado(prev => prev + 1);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // H9 (Recuperación de errores) + HU-15 CA-06: informa qué pasó, confirma qué quedó guardado y recalcula.
        setAvisoCaducado({
          mensaje:
            err.message ||
            'La cámara o el patio cambiaron desde otro dispositivo. Los pasos restantes caducaron y se recalculó un nuevo plan desde el estado real.',
          hechos: pasosGuardados,
        });
        toast.warning('La cámara cambió: recalculando pasos restantes…');
        await cargarPlan(true);
      } else {
        const msg =
          err instanceof ApiError
            ? err.message
            : 'No se pudo guardar el paso. Revisa la conexión e intenta nuevamente; este movimiento aún no se registró.';
        toast.error(msg);
      }
    } finally {
      setGuardandoPaso(false);
    }
  };

  const salirModoGuiado = async () => {
    toast.info(
      pasosGuardados > 0
        ? `Organización pausada: ${pasosGuardados} ${pasosGuardados === 1 ? 'paso quedó guardado' : 'pasos quedaron guardados'} en la base de datos.`
        : 'Saliste del modo guiado sin modificar la cámara.',
    );
    await cargarPlan();
  };

  const pasoActivo: PasoOrganizacion | null = useMemo(() => {
    if (!plan || plan.pasos.length === 0) return null;
    if (modo === 'guiado') return plan.pasos[indiceGuiado] ?? null;
    if (modo === 'completado') return null;
    return simPaso > 0 ? plan.pasos[simPaso - 1] ?? null : null;
  }, [plan, modo, indiceGuiado, simPaso]);

  const proximoPaso: PasoOrganizacion | null = useMemo(() => {
    if (!plan || modo !== 'guiado') return null;
    return plan.pasos[indiceGuiado + 1] ?? null;
  }, [plan, modo, indiceGuiado]);

  const estadoMapa = useMemo(() => {
    if (!plan || estadosIntermedios.length === 0) return null;
    if (modo === 'guiado') return estadosIntermedios[indiceGuiado] ?? plan.estadoInicial;
    if (modo === 'completado') return plan.estadoFinal;
    return estadosIntermedios[simPaso] ?? plan.estadoInicial;
  }, [plan, estadosIntermedios, modo, indiceGuiado, simPaso]);

  // H1 (Visibilidad): textos claros en MAYÚSCULAS + tono semántico.
  const estadoBadge = useMemo((): EstadoBadgeInfo => {
    if (!plan) return { texto: 'CALCULANDO…', tono: 'warn' };
    if (modo === 'completado') return { texto: 'CÁMARA ORDENADA', tono: 'ok' };
    if (modo === 'guiado') {
      return { texto: `MODO GUIADO · PASO ${indiceGuiado + 1} DE ${plan.pasos.length}`, tono: 'warn' };
    }
    if (plan.pasos.length === 0) return { texto: 'CÁMARA ORDENADA', tono: 'ok' };
    if (simPaso === 0) {
      return plan.ordenadaInicial
        ? { texto: 'ORDENADA · HAY INGRESOS EN PATIO', tono: 'warn' }
        : { texto: `DESORDENADA · ${plan.alertasOrdenInicial.length} ALERTAS`, tono: 'bad' };
    }
    if (simPaso >= plan.pasos.length) {
      return plan.ordenadaFinal
        ? { texto: 'RESULTADO FINAL: ORDENADA', tono: 'ok' }
        : { texto: 'RESULTADO FINAL CON OBSERVACIONES', tono: 'warn' };
    }
    return { texto: `SIMULANDO · PASO ${simPaso} DE ${plan.pasos.length}`, tono: 'warn' };
  }, [plan, modo, indiceGuiado, simPaso]);

  const fueraIds = useMemo(() => new Set((plan?.palletsAfuera ?? []).map(p => p.id)), [plan]);

  const resumenAlertas = useMemo(() => {
    const avisos = plan?.avisos ?? [];
    const criticas = avisos.filter(a => a.severidad === 'critica').length;
    const preventivas = avisos.filter(a => a.severidad === 'advertencia').length;
    const informativas = avisos.filter(a => a.severidad === 'info').length;
    const desorden = modo === 'resumen' ? (plan?.alertasOrdenInicial.length ?? 0) : 0;
    const total = avisos.length + desorden;
    return { criticas, preventivas, informativas, desorden, total };
  }, [plan, modo]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1520px] mx-auto">
      {/* Cabecera principal */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between mb-6">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-9 h-9 rounded-lg bg-amber-600/20 border border-amber-500/40 flex items-center justify-center flex-shrink-0">
              <ListOrdered size={20} className="text-amber-400" aria-hidden="true" />
            </div>
            <h2
              className="text-white text-xl sm:text-2xl font-semibold uppercase tracking-wider"
              style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}
            >
              Organizar
            </h2>
          </div>
          <p className="text-gray-300 text-sm">
            Guía de ubicación óptima paso a paso según orden FEFO/FIFO y zonas físicas de la cámara.
            {plan && (
              <span className="text-gray-400"> · Actualizado {formatoHoraLocal(plan.generadoEn)}</span>
            )}
          </p>
        </div>

        {/* Acciones principales pegadas a la derecha (H3 control + H5 separación física + H10 ayuda contextual) */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 shrink-0 ml-auto">
          {modo === 'resumen' && (
            <>
              {plan && plan.pasos.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  className="min-h-12 px-5 py-2.5 rounded-xl font-bold text-sm bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-900/30 flex items-center gap-2 whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
                >
                  <Play size={16} />
                  Comenzar organización ({plan.pasos.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => void cargarPlan()}
                disabled={loading}
                className="min-h-12 px-4 py-2.5 rounded-xl font-semibold text-sm bg-[#242424] hover:bg-[#303030] text-gray-100 border border-[#3a3a3a] flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
              >
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                Recalcular
              </button>
              {/* H3: alternativa explícita para acomodar manualmente si el operario prefiere otra distribución */}
              <Link
                href="/camara"
                className="min-h-12 px-4 py-2.5 rounded-xl font-semibold text-sm bg-[#1a1a1a] hover:bg-[#262626] text-gray-200 border border-[#333] flex items-center gap-2 whitespace-nowrap"
              >
                <Move size={16} />
                Acomodar manual
              </Link>
            </>
          )}

          {modo === 'guiado' && (
            <button
              type="button"
              onClick={() => void salirModoGuiado()}
              disabled={guardandoPaso}
              className="min-h-12 px-4 py-2.5 rounded-xl font-semibold text-sm bg-[#262626] hover:bg-[#333] text-gray-100 border border-[#444] flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
            >
              <X size={16} />
              Pausar y salir
            </button>
          )}

          {/* H10: Ayuda contextual breve */}
          <button
            type="button"
            onClick={() => setAyudaOpen(v => !v)}
            aria-expanded={ayudaOpen}
            className={`min-h-12 px-3.5 py-2.5 rounded-xl font-semibold text-sm border flex items-center gap-1.5 whitespace-nowrap ${
              ayudaOpen
                ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                : 'bg-[#1a1a1a] hover:bg-[#252525] text-gray-300 border-[#333]'
            }`}
          >
            <HelpCircle size={17} />
            <span>¿Cómo funciona?</span>
          </button>
        </div>
      </div>

      {/* Panel de ayuda contextual (H10) */}
      {ayudaOpen && (
        <section
          aria-label="Guía rápida de Organización"
          className="mb-5 p-4 sm:p-5 rounded-xl bg-[#161a20] border border-blue-500/35 text-sm text-gray-200 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-white flex items-center gap-2">
              <HelpCircle size={18} className="text-blue-400" />
              Guía rápida de Organización
            </h3>
            <button
              type="button"
              onClick={() => setAyudaOpen(false)}
              className="min-h-10 px-3 rounded-lg bg-[#242a33] hover:bg-[#2f3743] text-xs font-semibold text-gray-200 flex items-center gap-1"
            >
              <X size={14} /> Cerrar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs leading-relaxed">
            <div className="bg-[#11151b] border border-[#262f3d] rounded-lg p-3">
              <p className="font-bold text-amber-300 mb-1">1. Qué muestra el mapa</p>
              <p className="text-gray-300">
                La fila <strong>A</strong> es el fondo y la fila <strong>D</strong> está junto a la puerta. El borde <strong className="text-red-300">rojo punteado (SALE)</strong> indica de dónde retiras el pallet y el <strong className="text-amber-300">ámbar (AQUÍ)</strong> dónde lo colocas. <strong>N1</strong> es siempre el nivel inferior (piso).
              </p>
            </div>
            <div className="bg-[#11151b] border border-[#262f3d] rounded-lg p-3">
              <p className="font-bold text-amber-300 mb-1">2. Guardado seguro paso a paso</p>
              <p className="text-gray-300">
                En <strong>Modo Guiado</strong>, cada vez que presionas <strong>«Hecho»</strong> ese traslado se guarda inmediatamente en la base de datos. Si pausas a mitad de camino o alguien más modifica la cámara, lo ya confirmado no se pierde y se recalcula solo lo pendiente.
              </p>
            </div>
            <div className="bg-[#11151b] border border-[#262f3d] rounded-lg p-3">
              <p className="font-bold text-amber-300 mb-1">3. Reglas y atajos</p>
              <p className="text-gray-300">
                Latas van en nivel 1 sin nada encima; Petainer siempre arriba; los pallets más antiguos de cada estilo/envase quedan más cerca de la puerta. En computador: <kbd className="px-1 py-0.5 rounded bg-[#222] text-white">←</kbd> <kbd className="px-1 py-0.5 rounded bg-[#222] text-white">→</kbd> pasos, <kbd className="px-1 py-0.5 rounded bg-[#222] text-white">Espacio</kbd> simular, <kbd className="px-1 py-0.5 rounded bg-[#222] text-white">Esc</kbd> cerrar.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Aviso de recuperación ante cambio concurrente (H9 + HU-15 CA-06) */}
      {avisoCaducado && (
        <div
          role="alert"
          className="mb-5 p-4 rounded-xl bg-amber-500/15 border-2 border-amber-400/60 text-amber-100 flex items-start gap-3"
        >
          <AlertTriangle size={22} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="text-sm flex-1 space-y-1">
            <p className="font-bold uppercase tracking-wide text-amber-200">
              PREVENTIVO · Plan recalculado por cambio en la cámara
            </p>
            <p>{avisoCaducado.mensaje}</p>
            <p className="text-xs text-amber-200/90">
              {avisoCaducado.hechos > 0
                ? `Los ${avisoCaducado.hechos} ${avisoCaducado.hechos === 1 ? 'paso que ya confirmaste sigue guardado' : 'pasos que ya confirmaste siguen guardados'} y no se deshicieron. Revisa el nuevo plan y pulsa «Comenzar organización» para continuar.`
                : 'Revisa el nuevo plan actualizado y pulsa «Comenzar organización» para continuar.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAvisoCaducado(null)}
            aria-label="Cerrar aviso"
            className="min-h-10 min-w-10 flex items-center justify-center rounded-lg hover:bg-amber-500/20 text-amber-200"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Estado de carga (H1) */}
      {loading && (
        <div role="status" className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-10 text-center">
          <RefreshCw size={30} className="text-amber-400 animate-spin mx-auto mb-3" />
          <p className="text-white font-bold text-base">Calculando el orden óptimo de la cámara…</p>
          <p className="text-gray-300 text-sm mt-1">Revisando existencias en Cámara y Patio</p>
        </div>
      )}

      {/* Estado de error recuperable (H9) */}
      {!loading && error && (
        <div
          role="alert"
          className="bg-red-500/10 border-2 border-red-400/50 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <OctagonAlert size={24} className="text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-red-200 font-bold uppercase text-xs tracking-wider">CRÍTICO · Error de cálculo</p>
              <p className="text-white font-semibold text-base mt-0.5">No se pudo calcular la organización</p>
              <p className="text-red-100/90 text-sm mt-1">{error}</p>
              <p className="text-gray-300 text-xs mt-1.5">
                Qué hacer: intenta recalcular. Si el problema persiste o falta una regla de negocio, avisa al Product Owner o usa «Acomodar manual».
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void cargarPlan()}
            className="min-h-12 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm flex items-center gap-2 flex-shrink-0"
          >
            <RefreshCw size={16} />
            Reintentar
          </button>
        </div>
      )}

      {/* Contenido principal */}
      {!loading && !error && plan && estadoMapa && (
        <>
          {/* Confirmación al completar todos los pasos (H1 + H3) */}
          {modo === 'completado' && (
            <div
              role="status"
              className="mb-6 p-5 sm:p-6 rounded-xl bg-emerald-500/10 border-2 border-emerald-400/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 size={28} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-emerald-300 font-bold uppercase text-xs tracking-wider">COMPLETADO</p>
                  <h3 className="text-white font-bold text-lg">¡Cámara organizada correctamente!</h3>
                  <p className="text-emerald-100/90 text-sm mt-0.5">
                    Se guardaron {pasosGuardados} {pasosGuardados === 1 ? 'traslado' : 'traslados'} con sus movimientos y auditoría.
                  </p>
                </div>
              </div>
              <div className="flex gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => void cargarPlan()}
                  className="min-h-12 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm"
                >
                  Verificar estado actual
                </button>
                <Link
                  href="/camara"
                  className="min-h-12 px-4 py-2.5 rounded-xl bg-[#242424] hover:bg-[#323232] text-white font-semibold text-sm flex items-center"
                >
                  Ir a Vista de Cámara
                </Link>
              </div>
            </div>
          )}

          {/* Sin nada que mover (HU-15 CA-07 + H1) */}
          {modo === 'resumen' && plan.pasos.length === 0 && (
            <div
              role="status"
              className="mb-6 p-5 rounded-xl bg-emerald-500/10 border-2 border-emerald-400/45 flex items-center gap-3.5"
            >
              <CheckCircle2 size={28} className="text-emerald-400 flex-shrink-0" />
              <div>
                <p className="text-emerald-300 font-bold uppercase text-xs tracking-wider">ÓPTIMO</p>
                <p className="text-white font-bold text-base">No hay nada que mover</p>
                <p className="text-emerald-100/85 text-sm">
                  La cámara ya cumple el orden FEFO/FIFO y no hay pallets pendientes por ingresar desde el Patio.
                </p>
              </div>
            </div>
          )}

          {/* Pestaña retráctil de alertas (H1 + H8: visible en una sola franja sin desplazar el mapa de la cámara) */}
          {resumenAlertas.total > 0 && (
            <section
              aria-label="Panel retráctil de alertas de organización"
              className={`mb-4 rounded-xl border transition-colors overflow-hidden ${
                resumenAlertas.criticas > 0
                  ? 'bg-[#1a1414] border-red-500/45'
                  : resumenAlertas.preventivas > 0 || resumenAlertas.desorden > 0
                    ? 'bg-[#1a1812] border-amber-500/45'
                    : 'bg-[#14181e] border-blue-500/40'
              }`}
            >
              <button
                type="button"
                onClick={() => setAlertasAbiertas(v => !v)}
                aria-expanded={alertasAbiertas}
                className="w-full min-h-12 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-white/[0.03] transition-colors"
              >
                <div className="flex flex-wrap items-center gap-2">
                  {resumenAlertas.criticas > 0 ? (
                    <OctagonAlert size={18} className="text-red-400 flex-shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertTriangle size={18} className="text-amber-400 flex-shrink-0" aria-hidden="true" />
                  )}
                  <span className="text-white font-bold text-sm">
                    Alertas del plan ({resumenAlertas.total})
                  </span>
                  {resumenAlertas.criticas > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-red-500 text-white">
                      CRÍTICO · {resumenAlertas.criticas}
                    </span>
                  )}
                  {resumenAlertas.preventivas > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-400 text-black">
                      PREVENTIVO · {resumenAlertas.preventivas}
                    </span>
                  )}
                  {resumenAlertas.desorden > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-500/20 text-red-200 border border-red-400/40">
                      DESORDEN · {resumenAlertas.desorden}
                    </span>
                  )}
                  {resumenAlertas.informativas > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/40">
                      AVISO · {resumenAlertas.informativas}
                    </span>
                  )}
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-200 ml-auto">
                  {alertasAbiertas ? 'Ocultar alertas' : 'Ver alertas'}
                  {alertasAbiertas ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </span>
              </button>

              {alertasAbiertas && (
                <div className="px-4 pb-4 pt-2 border-t border-white/10 space-y-2 max-h-60 overflow-y-auto">
                  {plan.avisos.map((aviso, idx) => {
                    const cfg =
                      aviso.severidad === 'critica'
                        ? {
                            cls: 'bg-red-500/10 border-red-400/40 text-red-100',
                            tagCls: 'bg-red-500 text-white',
                            tag: 'CRÍTICO',
                            Icon: OctagonAlert,
                          }
                        : aviso.severidad === 'advertencia'
                          ? {
                              cls: 'bg-amber-500/10 border-amber-400/40 text-amber-100',
                              tagCls: 'bg-amber-400 text-black',
                              tag: 'PREVENTIVO',
                              Icon: AlertTriangle,
                            }
                          : {
                              cls: 'bg-blue-500/10 border-blue-400/35 text-blue-100',
                              tagCls: 'bg-blue-500 text-white',
                              tag: 'AVISO',
                              Icon: Info,
                            };
                    const Icon = cfg.Icon;
                    return (
                      <div
                        key={`${aviso.tipo}-${idx}`}
                        role={aviso.severidad === 'critica' ? 'alert' : 'status'}
                        className={`px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm flex items-start gap-2.5 ${cfg.cls}`}
                      >
                        <Icon size={16} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
                        <div className="flex-1">
                          <span className={`inline-block text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded mr-2 align-middle ${cfg.tagCls}`}>
                            {cfg.tag}
                          </span>
                          <span className="align-middle">{aviso.mensaje}</span>
                        </div>
                      </div>
                    );
                  })}

                  {modo === 'resumen' && plan.alertasOrdenInicial.length > 0 && (
                    <div className="bg-[#121212] border border-red-500/30 rounded-lg px-3.5 py-2.5 text-xs">
                      <p className="text-red-200 font-bold uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
                        <OctagonAlert size={14} className="text-red-400" />
                        Motivos de desorden inicial ({plan.alertasOrdenInicial.length})
                      </p>
                      <ul className="space-y-1 text-gray-200 list-disc pl-5">
                        {plan.alertasOrdenInicial.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Layout principal: máximo espacio para el mapa de cámara con panel derecho compacto */}
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_330px] 2xl:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start">
            {/* Columna izquierda: Mapa + barra de simulación (solo en modo resumen) */}
            <div className="space-y-4 min-w-0">
              <OrganizarCamaraMap
                estado={estadoMapa}
                origenDestacado={pasoActivo && pasoActivo.origen !== 'PATIO' ? pasoActivo.origen : null}
                destinoDestacado={pasoActivo && pasoActivo.destino !== 'PATIO' ? pasoActivo.destino : null}
                nivelDestinoDestacado={pasoActivo && pasoActivo.destino !== 'PATIO' ? pasoActivo.nivelDestino : null}
                palletMovidoId={pasoActivo?.pallet.id ?? null}
                capacidadTotal={plan.capacidadTotal}
                estadoBadge={estadoBadge}
              />

              {/* Controles de vista previa / simulación (solo en modo resumen cuando hay pasos — H7 y H8) */}
              {modo === 'resumen' && plan.pasos.length > 0 && (
                <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 space-y-3">
                  {/* Atajos de 1 toque para operarios expertos (H7) */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => { setReproduciendo(false); setSimPaso(0); }}
                        disabled={simPaso === 0}
                        aria-label="Ir al inicio"
                        className="min-h-11 min-w-11 px-3 rounded-lg bg-[#252525] hover:bg-[#323232] text-gray-100 disabled:opacity-40 flex items-center justify-center"
                      >
                        <SkipBack size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => { setReproduciendo(false); setSimPaso(p => Math.max(0, p - 1)); }}
                        disabled={simPaso === 0}
                        aria-label="Paso anterior"
                        className="min-h-11 min-w-11 px-3 rounded-lg bg-[#252525] hover:bg-[#323232] text-gray-100 disabled:opacity-40 flex items-center justify-center"
                      >
                        <ChevronLeft size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!reproduciendo && simPaso >= plan.pasos.length) setSimPaso(0);
                          setReproduciendo(r => !r);
                        }}
                        className={`min-h-11 px-4 rounded-lg font-bold text-sm flex items-center gap-2 ${
                          reproduciendo
                            ? 'bg-amber-400 text-black'
                            : 'bg-[#2a2a2a] hover:bg-[#383838] text-white'
                        }`}
                      >
                        {reproduciendo ? <Pause size={16} /> : <Play size={16} />}
                        {reproduciendo ? 'Pausar' : 'Simular'}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setReproduciendo(false); setSimPaso(p => Math.min(plan.pasos.length, p + 1)); }}
                        disabled={simPaso >= plan.pasos.length}
                        aria-label="Paso siguiente"
                        className="min-h-11 min-w-11 px-3 rounded-lg bg-[#252525] hover:bg-[#323232] text-gray-100 disabled:opacity-40 flex items-center justify-center"
                      >
                        <ChevronRight size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => { setReproduciendo(false); setSimPaso(plan.pasos.length); }}
                        disabled={simPaso >= plan.pasos.length}
                        aria-label="Ver resultado final"
                        className="min-h-11 min-w-11 px-3 rounded-lg bg-[#252525] hover:bg-[#323232] text-gray-100 disabled:opacity-40 flex items-center justify-center"
                      >
                        <SkipForward size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setVelocidad(v => (v >= 4 ? 0.5 : v * 2))}
                        aria-label="Cambiar velocidad de simulación"
                        className="min-h-11 px-3 rounded-lg bg-[#252525] hover:bg-[#323232] text-xs font-bold text-amber-300"
                      >
                        x{velocidad}
                      </button>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => { setReproduciendo(false); setSimPaso(0); }}
                        className={`min-h-10 px-3 rounded-lg border font-semibold ${
                          simPaso === 0
                            ? 'border-amber-400 text-amber-200 bg-amber-500/15'
                            : 'border-[#353535] text-gray-300 hover:text-white'
                        }`}
                      >
                        Estado actual
                      </button>
                      <button
                        type="button"
                        onClick={() => { setReproduciendo(false); setSimPaso(plan.pasos.length); }}
                        className={`min-h-10 px-3 rounded-lg border font-semibold ${
                          simPaso === plan.pasos.length
                            ? 'border-emerald-400 text-emerald-200 bg-emerald-500/15'
                            : 'border-[#353535] text-gray-300 hover:text-white'
                        }`}
                      >
                        Resultado final
                      </button>
                    </div>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={plan.pasos.length}
                    value={simPaso}
                    onChange={e => { setReproduciendo(false); setSimPaso(Number(e.target.value)); }}
                    aria-label="Barra de progreso de la simulación"
                    className="w-full accent-amber-500 cursor-pointer"
                  />

                  <p className="text-xs sm:text-sm text-gray-200">
                    {pasoActivo ? (
                      <>
                        <strong className="text-amber-300">Paso {pasoActivo.numero} de {plan.pasos.length}:</strong>{' '}
                        retira <strong>{pasoActivo.pallet.estilo} {pasoActivo.pallet.envaseNombre}</strong> (lote {pasoActivo.pallet.lote}) de{' '}
                        <strong className="text-red-300">{describirUbicacion(pasoActivo.origen, pasoActivo.nivelOrigen)}</strong> y colócalo en{' '}
                        <strong className="text-amber-300">{describirUbicacion(pasoActivo.destino, pasoActivo.nivelDestino)}</strong>.
                      </>
                    ) : (
                      'Vista previa sin cambios en la base de datos. Toca «Simular» o «Resultado final» para revisar el plan antes de comenzar.'
                    )}
                  </p>
                </div>
              )}
            </div>

            {/* Columna derecha: en Modo Guiado solo foco operativo (H8); en Resumen métricas + Patio + Guía */}
            <aside className="space-y-4">
              {/* Tarjeta activa del Modo Guiado (H1, H2, H3, H5, H6, H8) */}
              {modo === 'guiado' && pasoActivo && (
                <div className="bg-[#1a1a1a] border-2 border-amber-400/70 rounded-xl p-5 space-y-4 shadow-xl shadow-amber-950/20">
                  {/* Progreso visible (H1) */}
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                      <span className="text-amber-300 uppercase tracking-wider">Paso actual</span>
                      <span className="text-white">
                        {indiceGuiado + 1} de {plan.pasos.length} ({Math.round(((indiceGuiado + 1) / plan.pasos.length) * 100)}%)
                      </span>
                    </div>
                    <div className="w-full h-3 bg-[#2a2a2a] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 transition-all duration-300"
                        style={{ width: `${Math.round(((indiceGuiado + 1) / plan.pasos.length) * 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Identificación inequívoca del pallet (H6: reconocer, no recordar) */}
                  {(() => {
                    const c = rgb(pasoActivo.pallet.estilo);
                    return (
                      <div
                        style={{ backgroundColor: c.bg, borderColor: c.border }}
                        className="rounded-xl border-2 p-4 flex items-center gap-3.5"
                      >
                        <img
                          src={envaseIcon(pasoActivo.pallet.envaseNombre, 'svg')}
                          alt={pasoActivo.pallet.envaseNombre}
                          className="w-12 h-12 object-contain flex-shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-white font-bold text-base truncate">
                            {pasoActivo.pallet.estilo} · {pasoActivo.pallet.envaseNombre}
                          </p>
                          <p className="text-gray-100 text-sm font-semibold">
                            Lote {pasoActivo.pallet.lote} · Pallet #{pasoActivo.pallet.id}
                          </p>
                          <p className="text-gray-200 text-xs mt-0.5">
                            Envasado {formatoFecha(pasoActivo.pallet.envasado)} · {pasoActivo.pallet.cantidad} unidades
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Instrucción física directa (H2: mundo real) */}
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 bg-[#111111] border border-[#2f2f2f] rounded-xl p-4 text-center">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-red-300 font-bold block">1. Retira de</span>
                      <span className="text-white font-extrabold text-base mt-0.5 block">
                        {describirUbicacion(pasoActivo.origen, pasoActivo.nivelOrigen)}
                      </span>
                    </div>
                    <ArrowRight size={24} className="text-amber-400" aria-hidden="true" />
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-amber-300 font-bold block">2. Coloca en</span>
                      <span className="text-amber-300 font-extrabold text-base mt-0.5 block">
                        {describirUbicacion(pasoActivo.destino, pasoActivo.nivelDestino)}
                      </span>
                    </div>
                  </div>

                  {pasoActivo.esEmergencia && (
                    <div className="p-3 rounded-lg bg-amber-500/15 border border-amber-400/50 text-xs text-amber-100 flex items-start gap-2">
                      <AlertTriangle size={16} className="text-amber-400 flex-shrink-0 mt-0.5" />
                      <span>
                        <strong>PREVENTIVO · Emergencia de latas:</strong> se usa {pasoActivo.destino} (nivel 1, sin apilar nada encima).
                      </span>
                    </div>
                  )}

                  {pasoActivo.temporal && (
                    <p className="text-xs text-gray-300 bg-[#141414] border border-[#2a2a2a] rounded-lg px-3 py-2">
                      Movimiento temporal para despejar paso: este pallet volverá a ubicarse en un paso posterior.
                    </p>
                  )}

                  {/* CTA grande para guantes (H5: deshabilitado mientras guarda) */}
                  <button
                    type="button"
                    onClick={() => void confirmarPasoActual()}
                    disabled={guardandoPaso}
                    className="w-full min-h-14 px-5 py-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-base flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50 shadow-lg shadow-emerald-950/40"
                  >
                    {guardandoPaso ? (
                      <>
                        <RefreshCw size={20} className="animate-spin" />
                        Guardando traslado…
                      </>
                    ) : (
                      <>
                        <Check size={22} />
                        Hecho — Guardar paso
                      </>
                    )}
                  </button>

                  {/* Vista previa del siguiente paso (H6: anticipación sin memorizar) */}
                  {proximoPaso && (
                    <div className="pt-2 border-t border-[#2a2a2a] text-xs text-gray-300">
                      <span className="text-gray-400 uppercase font-bold tracking-wider block mb-0.5">
                        A continuación (Paso {proximoPaso.numero}):
                      </span>
                      <span>
                        {proximoPaso.pallet.estilo} {proximoPaso.pallet.envaseNombre} ({proximoPaso.pallet.lote}):{' '}
                        <strong>{describirUbicacion(proximoPaso.origen, proximoPaso.nivelOrigen)}</strong> →{' '}
                        <strong>{describirUbicacion(proximoPaso.destino, proximoPaso.nivelDestino)}</strong>
                      </span>
                    </div>
                  )}

                  {/* H3: alternativa manual siempre accesible */}
                  <div className="pt-2 border-t border-[#2a2a2a] flex items-center justify-between gap-2 text-xs">
                    <span className="text-gray-400">¿Prefieres otra posición?</span>
                    <Link href="/camara" className="text-amber-300 hover:text-amber-200 font-semibold underline">
                      Ir a Reorganizar manual
                    </Link>
                  </div>
                </div>
              )}

              {/* Resumen compacto (visible en resumen y completado; oculto en modo guiado para minimizar ruido H8) */}
              {modo !== 'guiado' && (
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-3">
                    <p className="text-[11px] text-gray-300 font-medium">Traslados</p>
                    <p className="text-2xl font-bold text-white mt-0.5">{plan.traslados}</p>
                    <p className="text-[10px] text-gray-400">en orden óptimo</p>
                  </div>
                  <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-3">
                    <p className="text-[11px] text-gray-300 font-medium">Ahorro vs. llegada</p>
                    <p className="text-2xl font-bold text-emerald-400 mt-0.5">
                      {plan.ahorroVsPatio === null ? '—' : plan.ahorroVsPatio > 0 ? `-${plan.ahorroVsPatio}` : plan.ahorroVsPatio === 0 ? '0' : `+${Math.abs(plan.ahorroVsPatio)}`}
                    </p>
                    <p className="text-[10px] text-gray-400">
                      {plan.basePatio !== null ? `sin plan: ${plan.basePatio}` : 'sin referencia'}
                    </p>
                  </div>
                  <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-3">
                    <p className="text-[11px] text-gray-300 font-medium">Ahorro vs. vaciar</p>
                    <p className="text-2xl font-bold text-emerald-400 mt-0.5">
                      {plan.ahorroVsVaciar > 0 ? `-${plan.ahorroVsVaciar}` : plan.ahorroVsVaciar === 0 ? '0' : `+${Math.abs(plan.ahorroVsVaciar)}`}
                    </p>
                    <p className="text-[10px] text-gray-400">vaciando: {plan.baseVaciar}</p>
                  </div>
                </div>
              )}

              {/* Patio (H6: incluye microcopy temporal explícito de límite de horas fuera) */}
              <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300">Patio</h3>
                  <span className="text-xs font-semibold text-gray-400">
                    {estadoMapa.patio.length} {estadoMapa.patio.length === 1 ? 'pallet' : 'pallets'}
                  </span>
                </div>
                <p className="text-[11px] text-gray-400 mb-2.5">
                  Límites fuera de cámara desde el ingreso a patio: latas máx. 12 h; barriles según su estilo.
                </p>
                {estadoMapa.patio.length === 0 ? (
                  <p className="text-xs text-gray-400 py-3 text-center bg-[#141414] rounded-lg border border-[#242424]">
                    Sin pallets en el patio en este paso.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                    {estadoMapa.patio.map(p => {
                      const c = rgb(p.estilo);
                      const quedaAfuera = fueraIds.has(p.id);
                      const limite = p.envase === 'LATA' ? 12 : (p.horasMaxFuera ?? 24);
                      return (
                        <div
                          key={p.id}
                          style={{ backgroundColor: c.bg, borderColor: c.border }}
                          className="rounded-lg border p-2 flex items-center gap-2"
                        >
                          <img
                            src={envaseIcon(p.envaseNombre, 'svg')}
                            alt={p.envaseNombre}
                            className={`w-8 h-8 object-contain flex-shrink-0 drop-shadow-[0_0_0.75px_rgba(255,255,255,0.5)] ${
                              p.envaseNombre.toLowerCase().includes('euro') ? 'scale-[1.25]' : ''
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-white truncate">{p.lote}</p>
                            <p className="text-[10px] text-gray-200 truncate">
                              {p.estilo} · {formatoFecha(p.envasado).slice(0, 5)}
                            </p>
                            <p className="text-[10px] text-gray-300 truncate">
                              Máx. {limite} h fuera
                            </p>
                            {quedaAfuera && (
                              <span className="text-[9px] text-amber-300 font-bold uppercase block">Queda en patio</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Lista numerada de pasos */}
              <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300">Orden de guardado</h3>
                  <span className="text-xs font-semibold text-gray-400">
                    {plan.pasos.length} {plan.pasos.length === 1 ? 'paso' : 'pasos'}
                  </span>
                </div>

                {plan.pasos.length === 0 ? (
                  <p className="text-xs text-gray-400">No hace falta mover ningún pallet.</p>
                ) : (
                  <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                    {plan.pasos.map((p, idx) => {
                      const activo = modo === 'guiado' ? idx === indiceGuiado : simPaso === idx + 1;
                      const hecho = modo === 'guiado' ? idx < indiceGuiado : modo === 'completado' || idx + 1 < simPaso;
                      const c = rgb(p.pallet.estilo);
                      return (
                        <button
                          key={p.numero}
                          type="button"
                          disabled={modo === 'guiado'}
                          onClick={() => {
                            setReproduciendo(false);
                            setSimPaso(idx + 1);
                          }}
                          className={`w-full min-h-12 text-left rounded-lg border p-2.5 flex items-center gap-2.5 transition-colors ${
                            activo
                              ? 'bg-amber-500/15 border-amber-400'
                              : hecho
                                ? 'bg-[#141414] border-[#252525] opacity-65'
                                : 'bg-[#141414] border-[#2a2a2a] hover:border-[#454545]'
                          } ${modo === 'guiado' ? 'cursor-default' : 'cursor-pointer'}`}
                        >
                          <span
                            style={{ backgroundColor: hecho ? '#22c55e' : c.border }}
                            className="w-6 h-6 rounded-full text-black font-extrabold text-xs flex items-center justify-center flex-shrink-0"
                          >
                            {hecho ? <Check size={13} /> : p.numero}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-white truncate">
                              {p.pallet.estilo} {p.pallet.envaseNombre} · {p.pallet.lote}
                            </p>
                            <p className="text-[11px] text-gray-300 truncate">
                              {describirUbicacion(p.origen, p.nivelOrigen)} → {describirUbicacion(p.destino, p.nivelDestino)}
                            </p>
                          </div>
                          {p.esEmergencia && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400 text-black font-extrabold uppercase">
                              Emerg.
                            </span>
                          )}
                          {!p.esEmergencia && p.temporal && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#2a2a2a] text-gray-200 border border-[#404040] font-semibold">
                              Temp.
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </aside>
          </div>
        </>
      )}

      {/* Modal de confirmación (H3 + H5 + HU-15 CA-03: foco inicial seguro en Cancelar) */}
      {confirmOpen && plan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirmar-organizacion-titulo"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-[#1a1a1a] border border-[#3a3a3a] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center flex-shrink-0">
                <ListOrdered size={22} className="text-amber-400" />
              </div>
              <div>
                <h3 id="confirmar-organizacion-titulo" className="text-white font-bold text-lg">
                  ¿Comenzar la organización?
                </h3>
                <p className="text-gray-200 text-sm mt-1">
                  Seguirás una guía de <strong>{plan.pasos.length} {plan.pasos.length === 1 ? 'paso' : 'pasos'}</strong>. Cada vez que presiones <strong>«Hecho»</strong>, ese traslado se guardará de inmediato en la base de datos.
                </p>
                <p className="text-gray-400 text-xs mt-1.5">
                  Puedes pausar o salir en cualquier momento sin perder los pasos ya confirmados.
                </p>
                {plan.avisos.length > 0 && (
                  <p className="text-amber-300 text-xs font-semibold mt-2">
                    Atención: este plan tiene {plan.avisos.length} {plan.avisos.length === 1 ? 'alerta activa' : 'alertas activas'}.
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-2">
              <button
                ref={cancelarModalRef}
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="min-h-12 px-5 py-2.5 rounded-xl bg-[#262626] hover:bg-[#343434] text-gray-100 font-semibold text-sm border border-[#3f3f3f]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={comenzarOrganizacion}
                className="min-h-12 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm"
              >
                Sí, comenzar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
