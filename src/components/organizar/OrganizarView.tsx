'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSWRConfig } from 'swr';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Move,
  Pause,
  Play,
  RefreshCw,
  SkipBack,
  SkipForward,
  Sparkles,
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
import { OrganizarCamaraMap } from './OrganizarCamaraMap';

type ModoVista = 'resumen' | 'guiado' | 'completado';

function describirUbicacion(codigo: string, nivel: number | null) {
  if (codigo === 'PATIO') return 'Patio';
  return nivel ? `${codigo} · Nivel ${nivel}` : codigo;
}

function formatoFecha(iso: string) {
  if (!iso || iso.length < 10) return iso;
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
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

  // Simulador paso a paso en Resumen (como camara_pygame.py)
  const [simPaso, setSimPaso] = useState(0);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [velocidad, setVelocidad] = useState<number>(1);

  // Modo guiado (HU-15 CA-04, CA-05, CA-06)
  const [indiceGuiado, setIndiceGuiado] = useState(0);
  const [pasosGuardados, setPasosGuardados] = useState(0);
  const [guardandoPaso, setGuardandoPaso] = useState(false);
  const [avisoCaducado, setAvisoCaducado] = useState<string | null>(null);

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
          : 'No se pudo calcular el plan de organización. Revisa la conexión o avisa al PO.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargarPlan();
  }, [cargarPlan]);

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
      setPasosGuardados(prev => prev + 1);
      revalidarVistas();

      if (indiceGuiado + 1 >= plan.pasos.length) {
        toast.success('¡Organización completada! Todos los pasos se guardaron en la base de datos.');
        setModo('completado');
      } else {
        toast.success(`Paso ${paso.numero} guardado: ${paso.pallet.lote} → ${describirUbicacion(paso.destino, paso.nivelDestino)}`);
        setIndiceGuiado(prev => prev + 1);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // HU-15 CA-06: la cámara o patio cambió por otra vía -> caducan pasos restantes y se recalcula.
        const msg = err.message || 'La cámara o el patio cambiaron; los pasos pendientes caducaron y se recalculó el plan.';
        setAvisoCaducado(msg);
        toast.warning('La cámara cambió: recalculando pasos restantes…');
        await cargarPlan(true);
      } else {
        const msg = err instanceof ApiError ? err.message : 'No se pudo guardar el paso. Intenta nuevamente.';
        toast.error(msg);
      }
    } finally {
      setGuardandoPaso(false);
    }
  };

  const salirModoGuiado = async () => {
    toast.info('Organización pausada. Los pasos ya confirmados quedaron guardados en la base de datos.');
    await cargarPlan();
  };

  // Estado mostrado actualmente en el mapa
  const pasoActivo: PasoOrganizacion | null = useMemo(() => {
    if (!plan || plan.pasos.length === 0) return null;
    if (modo === 'guiado') return plan.pasos[indiceGuiado] ?? null;
    if (modo === 'completado') return null;
    return simPaso > 0 ? plan.pasos[simPaso - 1] ?? null : null;
  }, [plan, modo, indiceGuiado, simPaso]);

  const estadoMapa = useMemo(() => {
    if (!plan || estadosIntermedios.length === 0) return null;
    if (modo === 'guiado') return estadosIntermedios[indiceGuiado] ?? plan.estadoInicial;
    if (modo === 'completado') return plan.estadoFinal;
    return estadosIntermedios[simPaso] ?? plan.estadoInicial;
  }, [plan, estadosIntermedios, modo, indiceGuiado, simPaso]);

  const estadoBadge = useMemo((): { texto: string; tono: 'ok' | 'warn' | 'bad' } => {
    if (!plan) return { texto: 'Cargando…', tono: 'warn' };
    if (modo === 'completado') return { texto: 'Cámara ordenada', tono: 'ok' };
    if (modo === 'guiado') {
      return { texto: `Paso ${indiceGuiado + 1} de ${plan.pasos.length}`, tono: 'warn' };
    }
    if (plan.pasos.length === 0) return { texto: 'Cámara ordenada', tono: 'ok' };
    if (simPaso === 0) {
      return plan.ordenadaInicial
        ? { texto: 'Cámara ordenada · hay ingresos en patio', tono: 'warn' }
        : { texto: `Cámara desordenada · ${plan.alertasOrdenInicial.length}`, tono: 'bad' };
    }
    if (simPaso >= plan.pasos.length) {
      return plan.ordenadaFinal
        ? { texto: 'Resultado final: cámara ordenada', tono: 'ok' }
        : { texto: 'Resultado final con observaciones', tono: 'warn' };
    }
    return { texto: `Simulando… paso ${simPaso} de ${plan.pasos.length}`, tono: 'warn' };
  }, [plan, modo, indiceGuiado, simPaso]);

  const fueraIds = useMemo(() => new Set((plan?.palletsAfuera ?? []).map(p => p.id)), [plan]);

  return (
    <div className="p-4 sm:p-8 max-w-[1440px] mx-auto">
      {/* Encabezado */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles size={20} className="text-amber-400" />
            <h2
              className="text-white text-xl sm:text-2xl font-semibold uppercase tracking-wider"
              style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}
            >
              Organizar Cámara
            </h2>
          </div>
          <p className="text-gray-400 text-sm">
            Sugerencia de ubicación óptima y guía paso a paso según reglas FEFO/FIFO y zonas de Cuello Negro.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {modo === 'resumen' && (
            <>
              <button
                type="button"
                onClick={() => void cargarPlan()}
                disabled={loading}
                className="min-h-12 px-4 py-2.5 rounded-xl font-semibold text-sm bg-[#242424] hover:bg-[#2f2f2f] text-gray-200 border border-[#353535] flex items-center gap-2 disabled:opacity-50"
              >
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                Recalcular
              </button>
              {plan && plan.pasos.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  className="min-h-12 px-5 py-2.5 rounded-xl font-semibold text-sm bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-900/30 flex items-center gap-2"
                >
                  <Play size={16} />
                  Comenzar organización ({plan.pasos.length})
                </button>
              )}
            </>
          )}
          {modo === 'guiado' && (
            <button
              type="button"
              onClick={() => void salirModoGuiado()}
              disabled={guardandoPaso}
              className="min-h-12 px-4 py-2.5 rounded-xl font-semibold text-sm bg-[#262626] hover:bg-[#333] text-gray-200 border border-[#3a3a3a] flex items-center gap-2"
            >
              <X size={16} />
              Pausar y salir
            </button>
          )}
          <Link
            href="/camara"
            className="min-h-12 px-4 py-2.5 rounded-xl font-semibold text-sm bg-[#1a1a1a] hover:bg-[#252525] text-gray-300 border border-[#2f2f2f] flex items-center gap-2"
          >
            <Move size={16} />
            Vista de Cámara
          </Link>
        </div>
      </div>

      {/* Aviso de recálculo por cambio concurrente (HU-15 CA-06) */}
      {avisoCaducado && (
        <div className="mb-4 p-4 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 flex items-start gap-3">
          <AlertTriangle size={20} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="text-sm flex-1">
            <p className="font-semibold">Plan recalculado automáticamente</p>
            <p className="text-amber-200/90 mt-0.5">{avisoCaducado}</p>
          </div>
          <button type="button" onClick={() => setAvisoCaducado(null)} className="text-amber-300 hover:text-white">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Estado de carga / error */}
      {loading && (
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-10 text-center">
          <RefreshCw size={28} className="text-amber-400 animate-spin mx-auto mb-3" />
          <p className="text-white font-semibold">Calculando el plan óptimo de organización…</p>
          <p className="text-gray-400 text-sm mt-1">Revisando estado actual de Cámara y Patio</p>
        </div>
      )}

      {!loading && error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle size={22} className="text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-white font-semibold">No se pudo calcular la organización</p>
              <p className="text-red-200/90 text-sm mt-1">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void cargarPlan()}
            className="min-h-11 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-sm"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Contenido principal */}
      {!loading && !error && plan && estadoMapa && (
        <>
          {/* Pantalla de completado */}
          {modo === 'completado' && (
            <div className="mb-6 p-6 rounded-xl bg-emerald-500/10 border border-emerald-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 size={28} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-white font-semibold text-lg">¡Cámara organizada correctamente!</h3>
                  <p className="text-emerald-200/90 text-sm mt-0.5">
                    Se confirmaron y guardaron {pasosGuardados} {pasosGuardados === 1 ? 'traslado' : 'traslados'} con sus movimientos y registros de auditoría ({plan.organizacionId}).
                  </p>
                </div>
              </div>
              <div className="flex gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => void cargarPlan()}
                  className="min-h-11 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm"
                >
                  Revisar estado actual
                </button>
                <Link
                  href="/camara"
                  className="min-h-11 px-4 py-2 rounded-xl bg-[#242424] hover:bg-[#303030] text-white font-semibold text-sm flex items-center"
                >
                  Ir a Vista de Cámara
                </Link>
              </div>
            </div>
          )}

          {/* Sin nada que mover (HU-15 CA-07) */}
          {modo === 'resumen' && plan.pasos.length === 0 && (
            <div className="mb-6 p-6 rounded-xl bg-emerald-500/10 border border-emerald-500/35 flex items-center gap-3">
              <CheckCircle2 size={26} className="text-emerald-400 flex-shrink-0" />
              <div>
                <p className="text-white font-semibold text-base">No hay nada que mover</p>
                <p className="text-emerald-200/80 text-sm">
                  La cámara ya está ordenada según las reglas FEFO/FIFO y no hay pallets pendientes por ingresar desde el Patio.
                </p>
              </div>
            </div>
          )}

          {/* Alertas destacadas del algoritmo (HU-15 CA-11) */}
          {(plan.avisos.length > 0 || (modo === 'resumen' && plan.alertasOrdenInicial.length > 0)) && (
            <div className="mb-5 space-y-2">
              {plan.avisos.map((aviso, idx) => {
                const cls =
                  aviso.severidad === 'critica'
                    ? 'bg-red-500/10 border-red-500/40 text-red-200'
                    : aviso.severidad === 'advertencia'
                      ? 'bg-amber-500/10 border-amber-500/40 text-amber-200'
                      : 'bg-blue-500/10 border-blue-500/35 text-blue-200';
                return (
                  <div key={`${aviso.tipo}-${idx}`} className={`px-4 py-2.5 rounded-xl border text-sm flex items-start gap-2.5 ${cls}`}>
                    {aviso.severidad === 'info' ? (
                      <Info size={16} className="mt-0.5 flex-shrink-0" />
                    ) : (
                      <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
                    )}
                    <span>{aviso.mensaje}</span>
                  </div>
                );
              })}

              {modo === 'resumen' && plan.alertasOrdenInicial.length > 0 && (
                <details className="bg-[#1a1a1a] border border-red-500/30 rounded-xl px-4 py-2.5 text-sm">
                  <summary className="cursor-pointer text-red-300 font-medium flex items-center gap-2">
                    <AlertTriangle size={15} />
                    Estado inicial: {plan.alertasOrdenInicial.length} {plan.alertasOrdenInicial.length === 1 ? 'motivo de desorden detectado' : 'motivos de desorden detectados'}
                  </summary>
                  <ul className="mt-2 space-y-1 text-xs text-gray-300 list-disc pl-5">
                    {plan.alertasOrdenInicial.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )}

          {/* Layout principal: Mapa 2D a la izquierda, Panel de control / guía a la derecha */}
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_400px] gap-5 items-start">
            {/* Izquierda: Mapa 2D + controles de simulación */}
            <div className="space-y-4 min-w-0">
              <OrganizarCamaraMap
                estado={estadoMapa}
                origenDestacado={pasoActivo && pasoActivo.origen !== 'PATIO' ? pasoActivo.origen : null}
                destinoDestacado={pasoActivo && pasoActivo.destino !== 'PATIO' ? pasoActivo.destino : null}
                palletMovidoId={pasoActivo?.pallet.id ?? null}
                capacidadTotal={plan.capacidadTotal}
                estadoBadge={estadoBadge}
              />

              {/* Controles del simulador (solo en modo resumen cuando hay pasos) */}
              {modo === 'resumen' && plan.pasos.length > 0 && (
                <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => { setReproduciendo(false); setSimPaso(0); }}
                        disabled={simPaso === 0}
                        className="min-h-11 px-3 rounded-lg bg-[#252525] hover:bg-[#323232] text-gray-200 disabled:opacity-40"
                        title="Inicio"
                      >
                        <SkipBack size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => { setReproduciendo(false); setSimPaso(p => Math.max(0, p - 1)); }}
                        disabled={simPaso === 0}
                        className="min-h-11 px-3 rounded-lg bg-[#252525] hover:bg-[#323232] text-gray-200 disabled:opacity-40"
                        title="Paso anterior"
                      >
                        <ChevronLeft size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!reproduciendo && simPaso >= plan.pasos.length) setSimPaso(0);
                          setReproduciendo(r => !r);
                        }}
                        className={`min-h-11 px-4 rounded-lg font-semibold text-sm flex items-center gap-2 ${
                          reproduciendo
                            ? 'bg-amber-500 text-black'
                            : 'bg-[#2a2a2a] hover:bg-[#363636] text-white'
                        }`}
                      >
                        {reproduciendo ? <Pause size={16} /> : <Play size={16} />}
                        {reproduciendo ? 'Pausa' : 'Simular'}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setReproduciendo(false); setSimPaso(p => Math.min(plan.pasos.length, p + 1)); }}
                        disabled={simPaso >= plan.pasos.length}
                        className="min-h-11 px-3 rounded-lg bg-[#252525] hover:bg-[#323232] text-gray-200 disabled:opacity-40"
                        title="Paso siguiente"
                      >
                        <ChevronRight size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => { setReproduciendo(false); setSimPaso(plan.pasos.length); }}
                        disabled={simPaso >= plan.pasos.length}
                        className="min-h-11 px-3 rounded-lg bg-[#252525] hover:bg-[#323232] text-gray-200 disabled:opacity-40"
                        title="Resultado final"
                      >
                        <SkipForward size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setVelocidad(v => (v >= 4 ? 0.5 : v * 2))}
                        className="min-h-11 px-3 rounded-lg bg-[#252525] hover:bg-[#323232] text-xs font-bold text-amber-300"
                        title="Velocidad de simulación"
                      >
                        x{velocidad}
                      </button>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => { setReproduciendo(false); setSimPaso(0); }}
                        className={`px-3 py-1.5 rounded-lg border ${simPaso === 0 ? 'border-amber-500 text-amber-300 bg-amber-500/10' : 'border-[#333] text-gray-400 hover:text-white'}`}
                      >
                        Estado inicial
                      </button>
                      <button
                        type="button"
                        onClick={() => { setReproduciendo(false); setSimPaso(plan.pasos.length); }}
                        className={`px-3 py-1.5 rounded-lg border ${simPaso === plan.pasos.length ? 'border-emerald-500 text-emerald-300 bg-emerald-500/10' : 'border-[#333] text-gray-400 hover:text-white'}`}
                      >
                        Cámara final
                      </button>
                    </div>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={plan.pasos.length}
                    value={simPaso}
                    onChange={e => { setReproduciendo(false); setSimPaso(Number(e.target.value)); }}
                    aria-label="Paso de simulación"
                    className="w-full accent-amber-500"
                  />

                  <p className="text-xs text-gray-300">
                    {pasoActivo ? (
                      <>
                        <strong className="text-amber-300">Paso {pasoActivo.numero} de {plan.pasos.length}:</strong>{' '}
                        mover <strong>{pasoActivo.pallet.estilo} {pasoActivo.pallet.envaseNombre}</strong> (lote {pasoActivo.pallet.lote}) de{' '}
                        <strong>{describirUbicacion(pasoActivo.origen, pasoActivo.nivelOrigen)}</strong> a{' '}
                        <strong>{describirUbicacion(pasoActivo.destino, pasoActivo.nivelDestino)}</strong>
                        {pasoActivo.nota ? ` · ${pasoActivo.nota}` : ''}.
                      </>
                    ) : (
                      'Vista previa del estado inicial. Usa Simular o toca cualquier paso de la lista para ver cómo quedará la cámara antes de comenzar.'
                    )}
                  </p>
                </div>
              )}
            </div>

            {/* Derecha: Modo Guiado O Resumen + Patio + Lista de pasos */}
            <aside className="space-y-4">
              {/* Tarjeta activa del Modo Guiado (HU-15 CA-04, CA-05) */}
              {modo === 'guiado' && pasoActivo && (
                <div className="bg-[#1a1a1a] border-2 border-amber-500/60 rounded-xl p-5 space-y-4 shadow-xl shadow-amber-950/20">
                  <div>
                    <div className="flex items-center justify-between text-xs text-amber-300 font-semibold mb-1.5">
                      <span>MODO GUIADO</span>
                      <span>Paso {indiceGuiado + 1} de {plan.pasos.length}</span>
                    </div>
                    <div className="w-full h-2.5 bg-[#2a2a2a] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 transition-all"
                        style={{ width: `${Math.round(((indiceGuiado + 1) / plan.pasos.length) * 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Tarjeta del pallet */}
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
                          <p className="text-gray-200 text-sm font-semibold">
                            Lote {pasoActivo.pallet.lote} · Pallet #{pasoActivo.pallet.id}
                          </p>
                          <p className="text-gray-300 text-xs mt-0.5">
                            Envasado {formatoFecha(pasoActivo.pallet.envasado)} · {pasoActivo.pallet.cantidad} unidades
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Origen -> Destino */}
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 bg-[#111111] border border-[#2a2a2a] rounded-xl p-3.5 text-center">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-red-400 font-bold block">Retirar de</span>
                      <span className="text-white font-bold text-base">
                        {describirUbicacion(pasoActivo.origen, pasoActivo.nivelOrigen)}
                      </span>
                    </div>
                    <ArrowRight size={22} className="text-amber-400" />
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-amber-400 font-bold block">Colocar en</span>
                      <span className="text-amber-300 font-bold text-base">
                        {describirUbicacion(pasoActivo.destino, pasoActivo.nivelDestino)}
                      </span>
                    </div>
                  </div>

                  {pasoActivo.esEmergencia && (
                    <div className="p-3 rounded-lg bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200 flex items-start gap-2">
                      <AlertTriangle size={15} className="text-amber-400 flex-shrink-0 mt-0.5" />
                      <span>Posición de emergencia para latas ({pasoActivo.destino}, nivel 1 sin nada encima).</span>
                    </div>
                  )}

                  {pasoActivo.temporal && (
                    <p className="text-xs text-gray-400">
                      Este movimiento es temporal para despejar paso y este pallet volverá a ubicarse en un paso posterior.
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => void confirmarPasoActual()}
                    disabled={guardandoPaso}
                    className="w-full min-h-14 px-5 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-base flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {guardandoPaso ? (
                      <>
                        <RefreshCw size={18} className="animate-spin" />
                        Guardando paso…
                      </>
                    ) : (
                      <>
                        <Check size={20} />
                        Hecho — Guardar paso
                      </>
                    )}
                  </button>

                  <p className="text-[11px] text-gray-400 text-center">
                    Cada «Hecho» guarda este traslado en la base de datos al instante. Si necesitas acomodar distinto,{' '}
                    <Link href="/camara" className="text-amber-400 underline">
                      usa Reorganizar en Vista de Cámara
                    </Link>
                    .
                  </p>
                </div>
              )}

              {/* Tarjetas KPI */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-3">
                  <p className="text-[11px] text-gray-400">Traslados</p>
                  <p className="text-2xl font-bold text-white mt-0.5">{plan.traslados}</p>
                  <p className="text-[10px] text-gray-500">{plan.duracionMs} ms</p>
                </div>
                <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-3">
                  <p className="text-[11px] text-gray-400">Ahorro patio</p>
                  <p className="text-2xl font-bold text-emerald-400 mt-0.5">
                    {plan.ahorroVsPatio === null ? '—' : plan.ahorroVsPatio >= 0 ? `+${plan.ahorroVsPatio}` : plan.ahorroVsPatio}
                  </p>
                  <p className="text-[10px] text-gray-500">
                    {plan.basePatio !== null ? `ese plan: ${plan.basePatio}` : 'sin base'}
                  </p>
                </div>
                <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-3">
                  <p className="text-[11px] text-gray-400">Ahorro vaciar</p>
                  <p className="text-2xl font-bold text-emerald-400 mt-0.5">
                    {plan.ahorroVsVaciar >= 0 ? `+${plan.ahorroVsVaciar}` : plan.ahorroVsVaciar}
                  </p>
                  <p className="text-[10px] text-gray-500">ese plan: {plan.baseVaciar}</p>
                </div>
              </div>

              {/* Patio */}
              <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">Patio</h3>
                  <span className="text-xs text-gray-500">
                    {estadoMapa.patio.length} {estadoMapa.patio.length === 1 ? 'pallet' : 'pallets'}
                  </span>
                </div>
                {estadoMapa.patio.length === 0 ? (
                  <p className="text-xs text-gray-500 py-3 text-center">Sin pallets en el patio en este paso.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                    {estadoMapa.patio.map(p => {
                      const c = rgb(p.estilo);
                      const quedaAfuera = fueraIds.has(p.id);
                      return (
                        <div
                          key={p.id}
                          style={{ backgroundColor: c.bg, borderColor: c.border }}
                          className="rounded-lg border p-2 flex items-center gap-2"
                        >
                          <img src={envaseIcon(p.envaseNombre, 'svg')} alt={p.envaseNombre} className="w-6 h-6 object-contain flex-shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-white truncate">{p.lote}</p>
                            <p className="text-[10px] text-gray-300 truncate">
                              {p.estilo} · {formatoFecha(p.envasado).slice(0, 5)}
                            </p>
                            {quedaAfuera && (
                              <span className="text-[9px] text-amber-300 font-semibold block">Queda en patio</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Orden de guardado (lista numerada de pasos) */}
              <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">Orden de guardado</h3>
                  <span className="text-xs text-gray-500">
                    {plan.pasos.length} {plan.pasos.length === 1 ? 'paso' : 'pasos'}
                  </span>
                </div>

                {plan.pasos.length === 0 ? (
                  <p className="text-xs text-gray-500">No hace falta mover ningún pallet.</p>
                ) : (
                  <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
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
                          className={`w-full text-left rounded-lg border p-2.5 flex items-center gap-2.5 transition-colors ${
                            activo
                              ? 'bg-amber-500/15 border-amber-400'
                              : hecho
                                ? 'bg-[#141414] border-[#252525] opacity-60'
                                : 'bg-[#141414] border-[#2a2a2a] hover:border-[#404040]'
                          }`}
                        >
                          <span
                            style={{ backgroundColor: hecho ? '#22c55e' : c.border }}
                            className="w-6 h-6 rounded-full text-black font-bold text-xs flex items-center justify-center flex-shrink-0"
                          >
                            {hecho ? <Check size={13} /> : p.numero}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-white truncate">
                              {p.pallet.estilo} {p.pallet.envaseNombre} · {p.pallet.lote}
                            </p>
                            <p className="text-[11px] text-gray-400 truncate">
                              {describirUbicacion(p.origen, p.nivelOrigen)} → {describirUbicacion(p.destino, p.nivelDestino)}
                            </p>
                          </div>
                          {p.esEmergencia && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-semibold">
                              Emerg.
                            </span>
                          )}
                          {!p.esEmergencia && p.temporal && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#262626] text-gray-300 border border-[#3a3a3a]">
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

      {/* Modal de confirmación (HU-15 CA-03) */}
      {confirmOpen && plan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirmar-organizacion-titulo"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-[#1a1a1a] border border-[#333333] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center flex-shrink-0">
                <Sparkles size={20} className="text-amber-400" />
              </div>
              <div>
                <h3 id="confirmar-organizacion-titulo" className="text-white font-bold text-lg">
                  ¿Comenzar la organización?
                </h3>
                <p className="text-gray-300 text-sm mt-1">
                  El plan tiene <strong>{plan.pasos.length} {plan.pasos.length === 1 ? 'paso' : 'pasos'}</strong>. Cada vez que presiones «Hecho», ese traslado se guardará de inmediato en la base de datos.
                </p>
                {plan.avisos.length > 0 && (
                  <p className="text-amber-300 text-xs mt-2">
                    Atención: este plan incluye {plan.avisos.length} {plan.avisos.length === 1 ? 'alerta' : 'alertas'} (revisar arriba antes de continuar).
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="min-h-12 px-5 py-2.5 rounded-xl bg-[#262626] hover:bg-[#333] text-gray-200 font-semibold text-sm"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={comenzarOrganizacion}
                className="min-h-12 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-sm"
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
