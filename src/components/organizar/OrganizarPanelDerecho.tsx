'use client';

import type React from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, Check, ListOrdered, RefreshCw } from 'lucide-react';
import { envaseIcon } from '@/lib/envase-icon';
import type { ColorPalette } from '@/components/camara/camaraGridHelpers';
import type {
  EstadoSnapshot,
  PasoOrganizacion,
  PlanOrganizacionResponse,
} from '@/lib/organizacion-api';
import { describirUbicacion, esBarrilEuro, formatoFecha, type ModoVista } from './organizarHelpers';

interface OrganizarPanelDerechoProps {
  plan: PlanOrganizacionResponse;
  estadoMapa: EstadoSnapshot;
  modo: ModoVista;
  simPaso: number;
  indiceGuiado: number;
  pasoActivo: PasoOrganizacion | null;
  proximoPaso: PasoOrganizacion | null;
  guardandoPaso: boolean;
  fueraIds: Set<number>;
  rgb: (estilo: string) => ColorPalette;
  onConfirmarPaso: () => void;
  onSeleccionarPasoSim: (paso: number) => void;
}

function TarjetaPasoGuiado({
  plan,
  indiceGuiado,
  pasoActivo,
  proximoPaso,
  guardandoPaso,
  rgb,
  onConfirmarPaso,
}: {
  plan: PlanOrganizacionResponse;
  indiceGuiado: number;
  pasoActivo: PasoOrganizacion;
  proximoPaso: PasoOrganizacion | null;
  guardandoPaso: boolean;
  rgb: (estilo: string) => ColorPalette;
  onConfirmarPaso: () => void;
}) {
  const c = rgb(pasoActivo.pallet.estilo);
  const pct = Math.round(((indiceGuiado + 1) / plan.pasos.length) * 100);

  return (
    <div className="bg-[#1a1a1a] border-2 border-amber-400/70 rounded-xl p-5 space-y-4 shadow-xl shadow-amber-950/20">
      <div>
        <div className="flex items-center justify-between text-xs font-bold mb-1.5">
          <span className="text-amber-300 uppercase tracking-wider">Paso actual</span>
          <span className="text-white">
            {indiceGuiado + 1} de {plan.pasos.length} ({pct}%)
          </span>
        </div>
        <div className="w-full h-3 bg-[#2a2a2a] rounded-full overflow-hidden">
          <div className="h-full bg-amber-400 transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div style={{ backgroundColor: c.bg, borderColor: c.border }} className="rounded-xl border-2 p-4 flex items-center gap-3.5">
        <img
          src={envaseIcon(pasoActivo.pallet.envaseNombre, 'svg')}
          alt={pasoActivo.pallet.envaseNombre}
          className={`w-12 h-12 object-contain flex-shrink-0 ${esBarrilEuro(pasoActivo.pallet.envaseNombre) ? 'scale-[1.25]' : ''}`}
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

      <button
        type="button"
        onClick={onConfirmarPaso}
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

      <div className="pt-2 border-t border-[#2a2a2a] flex items-center justify-between gap-2 text-xs">
        <span className="text-gray-400">¿Prefieres otra posición?</span>
        <Link href="/camara" className="text-amber-300 hover:text-amber-200 font-semibold underline">
          Ir a Reorganizar manual
        </Link>
      </div>
    </div>
  );
}

function formatAhorro(valor: number | null): string {
  if (valor === null) return '—';
  if (valor > 0) return `-${valor}`;
  if (valor === 0) return '0';
  return `+${Math.abs(valor)}`;
}

export function OrganizarPanelDerecho({
  plan,
  estadoMapa,
  modo,
  simPaso,
  indiceGuiado,
  pasoActivo,
  proximoPaso,
  guardandoPaso,
  fueraIds,
  rgb,
  onConfirmarPaso,
  onSeleccionarPasoSim,
}: OrganizarPanelDerechoProps) {
  return (
    <aside className="space-y-4">
      {modo === 'guiado' && pasoActivo && (
        <TarjetaPasoGuiado
          plan={plan}
          indiceGuiado={indiceGuiado}
          pasoActivo={pasoActivo}
          proximoPaso={proximoPaso}
          guardandoPaso={guardandoPaso}
          rgb={rgb}
          onConfirmarPaso={onConfirmarPaso}
        />
      )}

      {modo !== 'guiado' && (
        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-3">
            <p className="text-[11px] text-gray-300 font-medium">Traslados</p>
            <p className="text-2xl font-bold text-white mt-0.5">{plan.traslados}</p>
            <p className="text-[10px] text-gray-400">en orden óptimo</p>
          </div>
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-3">
            <p className="text-[11px] text-gray-300 font-medium">Ahorro vs. llegada</p>
            <p className="text-2xl font-bold text-emerald-400 mt-0.5">{formatAhorro(plan.ahorroVsPatio)}</p>
            <p className="text-[10px] text-gray-400">
              {plan.basePatio !== null ? `sin plan: ${plan.basePatio}` : 'sin referencia'}
            </p>
          </div>
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-3">
            <p className="text-[11px] text-gray-300 font-medium">Ahorro vs. vaciar</p>
            <p className="text-2xl font-bold text-emerald-400 mt-0.5">{formatAhorro(plan.ahorroVsVaciar)}</p>
            <p className="text-[10px] text-gray-400">vaciando: {plan.baseVaciar}</p>
          </div>
        </div>
      )}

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
                      esBarrilEuro(p.envaseNombre) ? 'scale-[1.25]' : ''
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-white truncate">{p.lote}</p>
                    <p className="text-[10px] text-gray-200 truncate">
                      {p.estilo} · {formatoFecha(p.envasado).slice(0, 5)}
                    </p>
                    <p className="text-[10px] text-gray-300 truncate">Máx. {limite} h fuera</p>
                    {fueraIds.has(p.id) && (
                      <span className="text-[9px] text-amber-300 font-bold uppercase block">Queda en patio</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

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
                  onClick={() => onSeleccionarPasoSim(idx + 1)}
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
  );
}

export function ConfirmarInicioModal({
  plan,
  cancelarRef,
  onCancelar,
  onConfirmar,
}: {
  plan: PlanOrganizacionResponse;
  cancelarRef: React.RefObject<HTMLButtonElement>;
  onCancelar: () => void;
  onConfirmar: () => void;
}) {
  return (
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
            ref={cancelarRef}
            type="button"
            onClick={onCancelar}
            className="min-h-12 px-5 py-2.5 rounded-xl bg-[#262626] hover:bg-[#343434] text-gray-100 font-semibold text-sm border border-[#3f3f3f]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            className="min-h-12 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm"
          >
            Sí, comenzar
          </button>
        </div>
      </div>
    </div>
  );
}
