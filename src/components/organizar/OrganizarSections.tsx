'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  ListOrdered,
  Move,
  OctagonAlert,
  Play,
  RefreshCw,
  Undo2,
  X,
} from 'lucide-react';
import type { PasoOrganizacion, PlanOrganizacionResponse } from '@/lib/organizacion-api';
import { formatoHoraLocal, type ModoVista } from './organizarHelpers';

export interface OrganizarHeaderProps {
  plan: PlanOrganizacionResponse | null;
  modo: ModoVista;
  loading: boolean;
  guardandoPaso: boolean;
  ayudaOpen: boolean;
  onOpenConfirm: () => void;
  onRecalcular: () => void;
  onSalirGuiado: () => void;
  onToggleAyuda: () => void;
}

export function OrganizarHeader({
  plan,
  modo,
  loading,
  guardandoPaso,
  ayudaOpen,
  onOpenConfirm,
  onRecalcular,
  onSalirGuiado,
  onToggleAyuda,
}: OrganizarHeaderProps) {
  const hayPasos = Boolean(plan && plan.pasos.length > 0);
  const ayudaClass = ayudaOpen
    ? 'bg-violet-600 border-violet-400 text-white'
    : 'bg-violet-600/20 hover:bg-violet-600/35 text-violet-200 border-violet-500/50';

  return (
    <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between mb-3 sm:mb-4">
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
            {hayPasos && (
              <button
                type="button"
                onClick={onOpenConfirm}
                className="min-h-12 px-5 py-2.5 rounded-xl font-bold text-sm bg-amber-600 hover:bg-amber-500 text-white border border-amber-500 shadow-lg shadow-amber-900/30 flex items-center gap-2 whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                <Play size={16} />
                Comenzar organización ({plan!.pasos.length})
              </button>
            )}
            <button
              type="button"
              onClick={onRecalcular}
              disabled={loading}
              className="min-h-12 px-4 py-2.5 rounded-xl font-semibold text-sm bg-teal-600 hover:bg-teal-500 text-white border border-teal-500 flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              Recalcular
            </button>
            <Link
              href="/camara"
              className="min-h-12 px-4 py-2.5 rounded-xl font-semibold text-sm bg-blue-600 hover:bg-blue-500 text-white border border-blue-500 flex items-center gap-2 whitespace-nowrap"
            >
              <Move size={16} />
              Mover pallets
            </Link>
          </>
        )}

        {modo === 'guiado' && (
          <button
            type="button"
            onClick={onSalirGuiado}
            disabled={guardandoPaso}
            className="min-h-12 px-4 py-2.5 rounded-xl font-semibold text-sm bg-rose-600/20 hover:bg-rose-600/35 text-rose-200 border border-rose-500/50 flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
          >
            <X size={16} />
            Pausar y salir
          </button>
        )}

        <button
          type="button"
          onClick={onToggleAyuda}
          aria-expanded={ayudaOpen}
          className={`min-h-12 px-3.5 py-2.5 rounded-xl font-semibold text-sm border flex items-center gap-1.5 whitespace-nowrap transition-colors ${ayudaClass}`}
        >
          <HelpCircle size={17} />
          <span>¿Cómo funciona?</span>
        </button>
      </div>
    </div>
  );
}

export function AvisoCaducadoBanner({
  aviso,
  onCerrar,
}: {
  aviso: { mensaje: string; hechos: number };
  onCerrar: () => void;
}) {
  const textoGuardados = aviso.hechos > 0
    ? `Los ${aviso.hechos} ${aviso.hechos === 1 ? 'paso que ya confirmaste sigue guardado' : 'pasos que ya confirmaste siguen guardados'} y no se deshicieron. Revisa el nuevo plan y pulsa «Comenzar organización» para continuar.`
    : 'Revisa el nuevo plan actualizado y pulsa «Comenzar organización» para continuar.';

  return (
    <div role="alert" className="mb-5 p-4 rounded-xl bg-amber-500/15 border-2 border-amber-400/60 text-amber-100 flex items-start gap-3">
      <AlertTriangle size={22} className="text-amber-400 flex-shrink-0 mt-0.5" />
      <div className="text-sm flex-1 space-y-1">
        <p className="font-bold uppercase tracking-wide text-amber-200">PREVENTIVO · Plan recalculado por cambio en la cámara</p>
        <p>{aviso.mensaje}</p>
        <p className="text-xs text-amber-200/90">{textoGuardados}</p>
      </div>
      <button
        type="button"
        onClick={onCerrar}
        aria-label="Cerrar aviso"
        className="min-h-10 min-w-10 flex items-center justify-center rounded-lg hover:bg-amber-500/20 text-amber-200"
      >
        <X size={18} />
      </button>
    </div>
  );
}

export function OrganizarLoadingCard() {
  return (
    <div role="status" className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-10 text-center">
      <RefreshCw size={30} className="text-amber-400 animate-spin mx-auto mb-3" />
      <p className="text-white font-bold text-base">Calculando el orden óptimo de la cámara…</p>
      <p className="text-gray-300 text-sm mt-1">Revisando existencias en Cámara y Patio</p>
    </div>
  );
}

export function OrganizarErrorCard({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div role="alert" className="bg-red-500/10 border-2 border-red-400/50 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <OctagonAlert size={24} className="text-red-400 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-red-200 font-bold uppercase text-xs tracking-wider">CRÍTICO · Error de cálculo</p>
          <p className="text-white font-semibold text-base mt-0.5">No se pudo calcular la organización</p>
          <p className="text-red-100/90 text-sm mt-1">{error}</p>
          <p className="text-gray-300 text-xs mt-1.5">
            Qué hacer: intenta recalcular. Si el problema persiste o falta una regla de negocio, avisa al Product Owner o usa «Mover pallets».
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-12 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm flex items-center gap-2 flex-shrink-0"
      >
        <RefreshCw size={16} />
        Reintentar
      </button>
    </div>
  );
}

export function OrganizarCompletadoBanner({
  pasosGuardados,
  ultimoPasoConfirmado,
  deshaciendoPaso,
  onDeshacerPaso,
  onVerificar,
}: {
  pasosGuardados: number;
  ultimoPasoConfirmado?: PasoOrganizacion | null;
  deshaciendoPaso?: boolean;
  onDeshacerPaso?: () => void;
  onVerificar: () => void;
}) {
  return (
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
        {ultimoPasoConfirmado && onDeshacerPaso && (
          <button
            type="button"
            onClick={onDeshacerPaso}
            disabled={deshaciendoPaso}
            className="min-h-12 px-4 py-2.5 rounded-xl bg-[#242424] hover:bg-[#323232] text-amber-200 border border-amber-500/40 font-semibold text-sm flex items-center gap-2 disabled:opacity-50"
          >
            {deshaciendoPaso ? <RefreshCw size={16} className="animate-spin" /> : <Undo2 size={16} />}
            {deshaciendoPaso ? 'Deshaciendo…' : `Deshacer último paso (${ultimoPasoConfirmado.pallet.lote})`}
          </button>
        )}
        <button
          type="button"
          onClick={onVerificar}
          disabled={deshaciendoPaso}
          className="min-h-12 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm disabled:opacity-50"
        >
          Verificar estado actual
        </button>
        <Link href="/camara" className="min-h-12 px-4 py-2.5 rounded-xl bg-[#242424] hover:bg-[#323232] text-white font-semibold text-sm flex items-center">
          Ir a Vista de Cámara
        </Link>
      </div>
    </div>
  );
}

export function OrganizarSinCambiosBanner() {
  return (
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
  );
}
