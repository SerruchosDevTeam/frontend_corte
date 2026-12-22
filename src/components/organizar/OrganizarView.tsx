'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSWRConfig } from 'swr';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import {
  construirEstadosIntermedios,
  organizacionApi,
  type EstadoSnapshot,
  type PasoOrganizacion,
  type PlanOrganizacionResponse,
} from '@/lib/organizacion-api';
import { OrganizarCamaraMap } from './OrganizarCamaraMap';
import { OrganizarAlertasPanel, OrganizarAyudaPanel } from './OrganizarAlertasPanel';
import { OrganizarSimuladorBar } from './OrganizarSimuladorBar';
import { ConfirmarInicioModal, OrganizarPanelDerecho } from './OrganizarPanelDerecho';
import {
  AvisoCaducadoBanner,
  OrganizarCompletadoBanner,
  OrganizarErrorCard,
  OrganizarHeader,
  OrganizarLoadingCard,
  OrganizarSinCambiosBanner,
} from './OrganizarSections';
import {
  calcularEstadoBadge,
  describirUbicacion,
  resumirAlertas,
  type ModoVista,
} from './organizarHelpers';

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

interface SimuladorKeyboardInput {
  enabled: boolean;
  totalPasos: number;
  confirmOpen: boolean;
  ayudaOpen: boolean;
  onCloseConfirm: () => void;
  onCloseAyuda: () => void;
  onStop: () => void;
  onStepChange: (updater: (prev: number) => number) => void;
  onTogglePlay: () => void;
}

function handleSimuladorKey(e: KeyboardEvent, ctx: SimuladorKeyboardInput) {
  if (e.key === 'ArrowRight') {
    e.preventDefault();
    ctx.onStop();
    ctx.onStepChange(p => Math.min(ctx.totalPasos, p + 1));
    return;
  }
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    ctx.onStop();
    ctx.onStepChange(p => Math.max(0, p - 1));
    return;
  }
  if (e.key === 'Home' || e.key === 'End') {
    e.preventDefault();
    ctx.onStop();
    ctx.onStepChange(() => (e.key === 'Home' ? 0 : ctx.totalPasos));
    return;
  }
  if (e.key === ' ') {
    e.preventDefault();
    ctx.onTogglePlay();
  }
}

function isModalOpen(ctx: SimuladorKeyboardInput): boolean {
  return ctx.confirmOpen || ctx.ayudaOpen;
}

function isEditableElement(target: EventTarget | null): boolean {
  const tag = (target as HTMLElement | null)?.tagName;
  return Boolean(tag && EDITABLE_TAGS.has(tag));
}

function useSimuladorKeyboard(ctx: SimuladorKeyboardInput) {
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const current = ctxRef.current;
      if (e.key === 'Escape') {
        if (current.confirmOpen) current.onCloseConfirm();
        else if (current.ayudaOpen) current.onCloseAyuda();
        return;
      }
      if (!current.enabled || isModalOpen(current)) return;
      if (isEditableElement(e.target)) return;
      handleSimuladorKey(e, current);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}

function useSimuladorAutoplay(input: {
  activo: boolean;
  simPaso: number;
  totalPasos: number;
  velocidad: number;
  onFinish: () => void;
  onAdvance: () => void;
}) {
  const { activo, simPaso, totalPasos, velocidad, onFinish, onAdvance } = input;
  useEffect(() => {
    if (!activo) return;
    if (simPaso >= totalPasos) {
      onFinish();
      return;
    }
    const ms = Math.max(250, Math.round(1100 / velocidad));
    const timer = setTimeout(onAdvance, ms);
    return () => clearTimeout(timer);
  }, [activo, simPaso, totalPasos, velocidad, onFinish, onAdvance]);
}

function resolverPasoActivo(
  plan: PlanOrganizacionResponse | null,
  modo: ModoVista,
  indiceGuiado: number,
  simPaso: number,
): PasoOrganizacion | null {
  if (!plan || plan.pasos.length === 0) return null;
  if (modo === 'completado') return null;
  if (modo === 'guiado') return plan.pasos[indiceGuiado] ?? null;
  return simPaso > 0 ? plan.pasos[simPaso - 1] ?? null : null;
}

interface EstadoMapaInput {
  plan: PlanOrganizacionResponse | null;
  estadosIntermedios: EstadoSnapshot[];
  modo: ModoVista;
  indiceGuiado: number;
  simPaso: number;
}

function resolverEstadoMapa({ plan, estadosIntermedios, modo, indiceGuiado, simPaso }: EstadoMapaInput): EstadoSnapshot | null {
  if (!plan || estadosIntermedios.length === 0) return null;
  if (modo === 'guiado') return estadosIntermedios[indiceGuiado] ?? plan.estadoInicial;
  if (modo === 'completado') return plan.estadoFinal;
  return estadosIntermedios[simPaso] ?? plan.estadoInicial;
}

function obtenerProximoPaso(plan: PlanOrganizacionResponse | null, modo: ModoVista, indiceGuiado: number): PasoOrganizacion | null {
  if (modo !== 'guiado' || !plan) return null;
  return plan.pasos[indiceGuiado + 1] ?? null;
}

function puedeSimular(modo: ModoVista, totalPasos: number): boolean {
  return modo === 'resumen' && totalPasos > 0;
}

function getCeldaDestacada(paso: PasoOrganizacion | null, campo: 'origen' | 'destino'): string | null {
  if (!paso) return null;
  const valor = paso[campo];
  return valor === 'PATIO' ? null : valor;
}

function formatCargarPlanError(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  return 'No se pudo conectar con el servidor para calcular la organización. Revisa tu conexión o avisa al Product Owner.';
}

function formatPasoError(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  return 'No se pudo guardar el paso. Revisa la conexión e intenta nuevamente; este movimiento aún no se registró.';
}

interface OrganizarWorkspaceProps {
  plan: PlanOrganizacionResponse;
  estadoMapa: EstadoSnapshot;
  modo: ModoVista;
  simPaso: number;
  indiceGuiado: number;
  pasosGuardados: number;
  guardandoPaso: boolean;
  reproduciendo: boolean;
  velocidad: number;
  alertasAbiertas: boolean;
  pasoActivo: PasoOrganizacion | null;
  proximoPaso: PasoOrganizacion | null;
  fueraIds: Set<number>;
  rgb: ReturnType<typeof useColoresCerveza>['rgb'];
  onToggleAlertas: () => void;
  onVerificar: () => void;
  onIrAPaso: (paso: number) => void;
  onToggleReproducir: () => void;
  onCiclarVelocidad: () => void;
  onConfirmarPaso: () => void;
}

function OrganizarWorkspace({
  plan,
  estadoMapa,
  modo,
  simPaso,
  indiceGuiado,
  pasosGuardados,
  guardandoPaso,
  reproduciendo,
  velocidad,
  alertasAbiertas,
  pasoActivo,
  proximoPaso,
  fueraIds,
  rgb,
  onToggleAlertas,
  onVerificar,
  onIrAPaso,
  onToggleReproducir,
  onCiclarVelocidad,
  onConfirmarPaso,
}: OrganizarWorkspaceProps) {
  const estadoBadge = useMemo(() => calcularEstadoBadge(plan, modo, indiceGuiado, simPaso), [plan, modo, indiceGuiado, simPaso]);
  const resumen = useMemo(() => resumirAlertas(plan, modo), [plan, modo]);
  const destinoDestacado = getCeldaDestacada(pasoActivo, 'destino');
  const nivelDestinoDestacado = destinoDestacado ? (pasoActivo?.nivelDestino ?? null) : null;

  return (
    <>
      {modo === 'completado' && <OrganizarCompletadoBanner pasosGuardados={pasosGuardados} onVerificar={onVerificar} />}
      {modo === 'resumen' && plan.pasos.length === 0 && <OrganizarSinCambiosBanner />}

      <OrganizarAlertasPanel
        plan={plan}
        modo={modo}
        resumen={resumen}
        abiertas={alertasAbiertas}
        onToggle={onToggleAlertas}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_270px] xl:grid-cols-[minmax(0,1fr)_320px] 2xl:grid-cols-[minmax(0,1fr)_360px] gap-4 lg:gap-5 items-start">
        <div className="space-y-4 min-w-0">
          <OrganizarCamaraMap
            estado={estadoMapa}
            origenDestacado={getCeldaDestacada(pasoActivo, 'origen')}
            destinoDestacado={destinoDestacado}
            nivelDestinoDestacado={nivelDestinoDestacado}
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
              onIrA={onIrAPaso}
              onToggleReproducir={onToggleReproducir}
              onCiclarVelocidad={onCiclarVelocidad}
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
          onConfirmarPaso={onConfirmarPaso}
          onSeleccionarPasoSim={onIrAPaso}
        />
      </div>
    </>
  );
}

interface OrganizarContentProps {
  loading: boolean;
  error: string | null;
  plan: PlanOrganizacionResponse | null;
  estadoMapa: EstadoSnapshot | null;
  workspaceProps: Omit<OrganizarWorkspaceProps, 'plan' | 'estadoMapa'>;
  onRetry: () => void;
}

function OrganizarContent({
  loading,
  error,
  plan,
  estadoMapa,
  workspaceProps,
  onRetry,
}: OrganizarContentProps) {
  if (loading) return <OrganizarLoadingCard />;
  if (error) return <OrganizarErrorCard error={error} onRetry={onRetry} />;
  if (!plan || !estadoMapa) return null;
  return <OrganizarWorkspace plan={plan} estadoMapa={estadoMapa} {...workspaceProps} />;
}

interface UseSimuladorOrganizacionInput {
  modo: ModoVista;
  totalPasos: number;
  confirmOpen: boolean;
  ayudaOpen: boolean;
  onCloseConfirm: () => void;
  onCloseAyuda: () => void;
}

function useSimuladorOrganizacion({
  modo,
  totalPasos,
  confirmOpen,
  ayudaOpen,
  onCloseConfirm,
  onCloseAyuda,
}: UseSimuladorOrganizacionInput) {
  const [simPaso, setSimPaso] = useState(0);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [velocidad, setVelocidad] = useState<number>(1);

  const habilitada = puedeSimular(modo, totalPasos);
  const detener = useCallback(() => setReproduciendo(false), []);
  const reiniciar = useCallback(() => {
    setReproduciendo(false);
    setSimPaso(0);
  }, []);
  const irAPaso = useCallback((paso: number) => {
    setReproduciendo(false);
    setSimPaso(paso);
  }, []);
  const avanzar = useCallback(() => setSimPaso(prev => Math.min(totalPasos, prev + 1)), [totalPasos]);
  const ciclarVelocidad = useCallback(() => setVelocidad(v => (v >= 4 ? 0.5 : v * 2)), []);
  const toggleReproducir = useCallback(() => {
    setReproduciendo(activo => {
      if (!activo && simPaso >= totalPasos) setSimPaso(0);
      return !activo;
    });
  }, [simPaso, totalPasos]);

  useSimuladorAutoplay({
    activo: reproduciendo && habilitada,
    simPaso,
    totalPasos,
    velocidad,
    onFinish: detener,
    onAdvance: avanzar,
  });

  useSimuladorKeyboard({
    enabled: habilitada,
    totalPasos,
    confirmOpen,
    ayudaOpen,
    onCloseConfirm,
    onCloseAyuda,
    onStop: detener,
    onStepChange: setSimPaso,
    onTogglePlay: toggleReproducir,
  });

  return { simPaso, reproduciendo, velocidad, detener, reiniciar, irAPaso, toggleReproducir, ciclarVelocidad };
}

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
  const [indiceGuiado, setIndiceGuiado] = useState(0);
  const [pasosGuardados, setPasosGuardados] = useState(0);
  const [guardandoPaso, setGuardandoPaso] = useState(false);
  const [avisoCaducado, setAvisoCaducado] = useState<{ mensaje: string; hechos: number } | null>(null);
  const cancelarModalRef = useRef<HTMLButtonElement>(null);

  const totalPasos = plan?.pasos.length ?? 0;
  const cerrarConfirm = useCallback(() => setConfirmOpen(false), []);
  const cerrarAyuda = useCallback(() => setAyudaOpen(false), []);
  const sim = useSimuladorOrganizacion({
    modo,
    totalPasos,
    confirmOpen,
    ayudaOpen,
    onCloseConfirm: cerrarConfirm,
    onCloseAyuda: cerrarAyuda,
  });

  const cargarPlan = useCallback(async (mantenerAvisoCaducado = false) => {
    setLoading(true);
    setError(null);
    sim.detener();
    if (!mantenerAvisoCaducado) setAvisoCaducado(null);
    try {
      const data = await organizacionApi.obtenerPlan();
      setPlan(data);
      setFirmaActual(data.firmaEstado);
      sim.reiniciar();
      setIndiceGuiado(0);
      setModo('resumen');
    } catch (err) {
      setError(formatCargarPlanError(err));
    } finally {
      setLoading(false);
    }
  }, [sim.detener, sim.reiniciar]);

  useEffect(() => { void cargarPlan(); }, [cargarPlan]);
  useEffect(() => { if (confirmOpen) cancelarModalRef.current?.focus(); }, [confirmOpen]);

  const estadosIntermedios = useMemo(
    () => (plan ? construirEstadosIntermedios(plan.estadoInicial, plan.pasos) : []),
    [plan],
  );

  const comenzarOrganizacion = () => {
    setConfirmOpen(false);
    sim.detener();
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

  const manejarErrorPaso = async (err: unknown) => {
    if (err instanceof ApiError && err.status === 409) {
      setAvisoCaducado({
        mensaje: err.message || 'La cámara o el patio cambiaron desde otro dispositivo. Los pasos restantes caducaron y se recalculó un nuevo plan desde el estado real.',
        hechos: pasosGuardados,
      });
      toast.warning('La cámara cambió: recalculando pasos restantes…');
      await cargarPlan(true);
      return;
    }
    toast.error(formatPasoError(err));
  };

  const confirmarPasoActual = async () => {
    const paso = plan?.pasos[indiceGuiado];
    if (!plan || !paso) return;
    if (guardandoPaso) return;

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
      await manejarErrorPaso(err);
    } finally {
      setGuardandoPaso(false);
    }
  };

  const salirModoGuiado = async () => {
    const mensaje = pasosGuardados > 0
      ? `Organización pausada: ${pasosGuardados} ${pasosGuardados === 1 ? 'paso quedó guardado' : 'pasos quedaron guardados'} en la base de datos.`
      : 'Saliste del modo guiado sin modificar la cámara.';
    toast.info(mensaje);
    await cargarPlan();
  };

  const pasoActivo = useMemo(() => resolverPasoActivo(plan, modo, indiceGuiado, sim.simPaso), [plan, modo, indiceGuiado, sim.simPaso]);
  const proximoPaso = obtenerProximoPaso(plan, modo, indiceGuiado);
  const estadoMapa = useMemo(
    () => resolverEstadoMapa({ plan, estadosIntermedios, modo, indiceGuiado, simPaso: sim.simPaso }),
    [plan, estadosIntermedios, modo, indiceGuiado, sim.simPaso],
  );
  const fueraIds = useMemo(() => new Set((plan?.palletsAfuera ?? []).map(p => p.id)), [plan]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1520px] mx-auto">
      <OrganizarHeader
        plan={plan}
        modo={modo}
        loading={loading}
        guardandoPaso={guardandoPaso}
        ayudaOpen={ayudaOpen}
        onOpenConfirm={() => setConfirmOpen(true)}
        onRecalcular={() => void cargarPlan()}
        onSalirGuiado={() => void salirModoGuiado()}
        onToggleAyuda={() => setAyudaOpen(v => !v)}
      />

      {ayudaOpen && <OrganizarAyudaPanel onCerrar={cerrarAyuda} />}
      {avisoCaducado && <AvisoCaducadoBanner aviso={avisoCaducado} onCerrar={() => setAvisoCaducado(null)} />}

      <OrganizarContent
        loading={loading}
        error={error}
        plan={plan}
        estadoMapa={estadoMapa}
        onRetry={() => void cargarPlan()}
        workspaceProps={{
          modo,
          simPaso: sim.simPaso,
          indiceGuiado,
          pasosGuardados,
          guardandoPaso,
          reproduciendo: sim.reproduciendo,
          velocidad: sim.velocidad,
          alertasAbiertas,
          pasoActivo,
          proximoPaso,
          fueraIds,
          rgb,
          onToggleAlertas: () => setAlertasAbiertas(v => !v),
          onVerificar: () => void cargarPlan(),
          onIrAPaso: sim.irAPaso,
          onToggleReproducir: sim.toggleReproducir,
          onCiclarVelocidad: sim.ciclarVelocidad,
          onConfirmarPaso: () => void confirmarPasoActual(),
        }}
      />

      {confirmOpen && plan && (
        <ConfirmarInicioModal
          plan={plan}
          cancelarRef={cancelarModalRef}
          onCancelar={cerrarConfirm}
          onConfirmar={comenzarOrganizacion}
        />
      )}
    </div>
  );
}
