'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSWRConfig } from 'swr';
import { toast } from 'sonner';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  ListOrdered,
  Move,
  OctagonAlert,
  Play,
  RefreshCw,
  X,
} from 'lucide-react';
import { ApiError } from '@/lib/api';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import {
  construirEstadosIntermedios,
  organizacionApi,
  type PasoOrganizacion,
  type PlanOrganizacionResponse,
} from '@/lib/organizacion-api';
import { OrganizarCamaraMap } from './OrganizarCamaraMap';
import { OrganizarAlertasPanel, OrganizarAyudaPanel } from './OrganizarAlertasPanel';
import { OrganizarSimuladorBar } from './OrganizarSimuladorBar';
import { ConfirmarInicioModal, OrganizarPanelDerecho } from './OrganizarPanelDerecho';
import {
  calcularEstadoBadge,
  describirUbicacion,
  formatoHoraLocal,
  resumirAlertas,
  type ModoVista,
} from './organizarHelpers';

export function OrganizarView() {
  const { mutate } = useSWRConfig();
  const { rgb } = useColoresCerveza();

  const [plan, setPlan] = useState<PlanOrganizacionResponse | null>(null);
  const [firmaActual, setFirmaActual] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modo, setModo] = useState<ModoVista>('resumen');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [ayudaOpen, setAyudaOpen] = useState(false);
  const [alertasAbiertas, setAlertasAbiertas] = useState(false);

  const [simPaso, setSimPaso] = useState(0);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [velocidad, setVelocidad] = useState<number>(1);

  const [indiceGuiado, setIndiceGuiado] = useState(0);
  const [pasosGuardados, setPasosGuardados] = useState(0);
  const [guardandoPaso, setGuardandoPaso] = useState(false);
  const [avisoCaducado, setAvisoCaducado] = useState<{ mensaje: string; hechos: number } | null>(null);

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

  useEffect(() => { void cargarPlan(); }, [cargarPlan]);
  useEffect(() => { if (confirmOpen) cancelarModalRef.current?.focus(); }, [confirmOpen]);

  const estadosIntermedios = useMemo(
    () => (plan ? construirEstadosIntermedios(plan.estadoInicial, plan.pasos) : []),
    [plan],
  );

  useEffect(() => {
    if (!reproduciendo || !plan || modo !== 'resumen') return;
    if (simPaso >= plan.pasos.length) {
      setReproduciendo(false);
      return;
    }
    const ms = Math.max(250, Math.round(1100 / velocidad));
    const timer = setTimeout(() => setSimPaso(prev => Math.min(plan.pasos.length, prev + 1)), ms);
    return () => clearTimeout(timer);
  }, [reproduciendo, simPaso, velocidad, plan, modo]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmOpen) { setConfirmOpen(false); return; }
        if (ayudaOpen) { setAyudaOpen(false); return; }
      }
      if (modo !== 'resumen' || !plan || plan.pasos.length === 0 || confirmOpen || ayudaOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowRight') { e.preventDefault(); setReproduciendo(false); setSimPaso(p => Math.min(plan.pasos.length, p + 1)); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); setReproduciendo(false); setSimPaso(p => Math.max(0, p - 1)); }
      else if (e.key === 'Home') { e.preventDefault(); setReproduciendo(false); setSimPaso(0); }
      else if (e.key === 'End') { e.preventDefault(); setReproduciendo(false); setSimPaso(plan.pasos.length); }
      else if (e.key === ' ') {
        e.preventDefault();
        setReproduciendo(r => { if (!r && simPaso >= plan.pasos.length) setSimPaso(0); return !r; });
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
      setPasosGuardados(prev => prev + 1);
      revalidarVistas();

      if (indiceGuiado + 1 >= plan.pasos.length) {
        toast.success('¡Cámara organizada! Todos los traslados quedaron guardados.');
        setModo('completado');
      } else {
        toast.success(`Paso ${paso.numero} guardado: ${paso.pallet.lote} → ${describirUbicacion(paso.destino, paso.nivelDestino)}`);
        setIndiceGuiado(prev => prev + 1);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setAvisoCaducado({
          mensaje: err.message || 'La cámara o el patio cambiaron desde otro dispositivo. Los pasos restantes caducaron y se recalculó un nuevo plan desde el estado real.',
          hechos: pasosGuardados,
        });
        toast.warning('La cámara cambió: recalculando pasos restantes…');
        await cargarPlan(true);
      } else {
        const msg = err instanceof ApiError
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
    if (!plan || plan.pasos.length === 0 || modo === 'completado') return null;
    if (modo === 'guiado') return plan.pasos[indiceGuiado] ?? null;
    return simPaso > 0 ? plan.pasos[simPaso - 1] ?? null : null;
  }, [plan, modo, indiceGuiado, simPaso]);

  const proximoPaso = modo === 'guiado' && plan ? (plan.pasos[indiceGuiado + 1] ?? null) : null;
  const estadoMapa = useMemo(() => {
    if (!plan || estadosIntermedios.length === 0) return null;
    if (modo === 'guiado') return estadosIntermedios[indiceGuiado] ?? plan.estadoInicial;
    if (modo === 'completado') return plan.estadoFinal;
    return estadosIntermedios[simPaso] ?? plan.estadoInicial;
  }, [plan, estadosIntermedios, modo, indiceGuiado, simPaso]);

  const estadoBadge = useMemo(() => calcularEstadoBadge(plan, modo, indiceGuiado, simPaso), [plan, modo, indiceGuiado, simPaso]);
  const resumen = useMemo(() => resumirAlertas(plan, modo), [plan, modo]);
  const fueraIds = useMemo(() => new Set((plan?.palletsAfuera ?? []).map(p => p.id)), [plan]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1520px] mx-auto">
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
            {plan && <span className="text-gray-400"> · Actualizado {formatoHoraLocal(plan.generadoEn)}</span>}
          </p>
        </div>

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

      {ayudaOpen && <OrganizarAyudaPanel onCerrar={() => setAyudaOpen(false)} />}

      {avisoCaducado && (
        <div role="alert" className="mb-5 p-4 rounded-xl bg-amber-500/15 border-2 border-amber-400/60 text-amber-100 flex items-start gap-3">
          <AlertTriangle size={22} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="text-sm flex-1 space-y-1">
            <p className="font-bold uppercase tracking-wide text-amber-200">PREVENTIVO · Plan recalculado por cambio en la cámara</p>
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

      {loading && (
        <div role="status" className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-10 text-center">
          <RefreshCw size={30} className="text-amber-400 animate-spin mx-auto mb-3" />
          <p className="text-white font-bold text-base">Calculando el orden óptimo de la cámara…</p>
          <p className="text-gray-300 text-sm mt-1">Revisando existencias en Cámara y Patio</p>
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="bg-red-500/10 border-2 border-red-400/50 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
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

      {!loading && !error && plan && estadoMapa && (
        <>
          {modo === 'completado' && (
            <div role="status" className="mb-6 p-5 sm:p-6 rounded-xl bg-emerald-500/10 border-2 border-emerald-400/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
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
                <Link href="/camara" className="min-h-12 px-4 py-2.5 rounded-xl bg-[#242424] hover:bg-[#323232] text-white font-semibold text-sm flex items-center">
                  Ir a Vista de Cámara
                </Link>
              </div>
            </div>
          )}

          {modo === 'resumen' && plan.pasos.length === 0 && (
            <div role="status" className="mb-6 p-5 rounded-xl bg-emerald-500/10 border-2 border-emerald-400/45 flex items-center gap-3.5">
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

          <OrganizarAlertasPanel
            plan={plan}
            modo={modo}
            resumen={resumen}
            abiertas={alertasAbiertas}
            onToggle={() => setAlertasAbiertas(v => !v)}
          />

          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_330px] 2xl:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start">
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

              {modo === 'resumen' && plan.pasos.length > 0 && (
                <OrganizarSimuladorBar
                  totalPasos={plan.pasos.length}
                  simPaso={simPaso}
                  reproduciendo={reproduciendo}
                  velocidad={velocidad}
                  pasoActivo={pasoActivo}
                  onIrA={p => { setReproduciendo(false); setSimPaso(p); }}
                  onToggleReproducir={() => {
                    if (!reproduciendo && simPaso >= plan.pasos.length) setSimPaso(0);
                    setReproduciendo(r => !r);
                  }}
                  onCiclarVelocidad={() => setVelocidad(v => (v >= 4 ? 0.5 : v * 2))}
                />
              )}
            </div>

            <OrganizarPanelDerecho
              plan={plan}
              estadoMapa={estadoMapa}
              modo={modo}
              simPaso={simPaso}
              indiceGuiado={indiceGuiado}
              pasoActivo={pasoActivo}
              proximoPaso={proximoPaso}
              guardandoPaso={guardandoPaso}
              fueraIds={fueraIds}
              rgb={rgb}
              onConfirmarPaso={() => void confirmarPasoActual()}
              onSeleccionarPasoSim={p => { setReproduciendo(false); setSimPaso(p); }}
            />
          </div>
        </>
      )}

      {confirmOpen && plan && (
        <ConfirmarInicioModal
          plan={plan}
          cancelarRef={cancelarModalRef}
          onCancelar={() => setConfirmOpen(false)}
          onConfirmar={comenzarOrganizacion}
        />
      )}
    </div>
  );
}
