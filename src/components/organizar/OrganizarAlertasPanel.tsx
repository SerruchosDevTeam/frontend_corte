'use client';

import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Info,
  OctagonAlert,
  X,
} from 'lucide-react';
import type { PlanOrganizacionResponse } from '@/lib/organizacion-api';
import type { ModoVista, ResumenAlertas } from './organizarHelpers';

export function OrganizarAyudaPanel({ onCerrar }: { onCerrar: () => void }) {
  return (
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
          onClick={onCerrar}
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
  );
}

export function OrganizarAlertasPanel({
  plan,
  modo,
  resumen,
  abiertas,
  onToggle,
}: {
  plan: PlanOrganizacionResponse;
  modo: ModoVista;
  resumen: ResumenAlertas;
  abiertas: boolean;
  onToggle: () => void;
}) {
  if (resumen.total === 0) return null;

  const toneClass =
    resumen.criticas > 0
      ? 'bg-[#1a1414] border-red-500/45'
      : resumen.preventivas > 0 || resumen.desorden > 0
        ? 'bg-[#1a1812] border-amber-500/45'
        : 'bg-[#14181e] border-blue-500/40';

  return (
    <section
      aria-label="Panel retráctil de alertas de organización"
      className={`mb-4 rounded-xl border transition-colors overflow-hidden ${toneClass}`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={abiertas}
        className="w-full min-h-12 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-white/[0.03] transition-colors"
      >
        <div className="flex flex-wrap items-center gap-2">
          {resumen.criticas > 0 ? (
            <OctagonAlert size={18} className="text-red-400 flex-shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle size={18} className="text-amber-400 flex-shrink-0" aria-hidden="true" />
          )}
          <span className="text-white font-bold text-sm">Alertas del plan ({resumen.total})</span>
          {resumen.criticas > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-red-500 text-white">
              CRÍTICO · {resumen.criticas}
            </span>
          )}
          {resumen.preventivas > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-400 text-black">
              PREVENTIVO · {resumen.preventivas}
            </span>
          )}
          {resumen.desorden > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-500/20 text-red-200 border border-red-400/40">
              DESORDEN · {resumen.desorden}
            </span>
          )}
          {resumen.informativas > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/40">
              AVISO · {resumen.informativas}
            </span>
          )}
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-200 ml-auto">
          {abiertas ? 'Ocultar alertas' : 'Ver alertas'}
          {abiertas ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </span>
      </button>

      {abiertas && (
        <div className="px-4 pb-4 pt-2 border-t border-white/10 space-y-2 max-h-60 overflow-y-auto">
          {plan.avisos.map((aviso, idx) => {
            const cfg =
              aviso.severidad === 'critica'
                ? { cls: 'bg-red-500/10 border-red-400/40 text-red-100', tagCls: 'bg-red-500 text-white', tag: 'CRÍTICO', Icon: OctagonAlert }
                : aviso.severidad === 'advertencia'
                  ? { cls: 'bg-amber-500/10 border-amber-400/40 text-amber-100', tagCls: 'bg-amber-400 text-black', tag: 'PREVENTIVO', Icon: AlertTriangle }
                  : { cls: 'bg-blue-500/10 border-blue-400/35 text-blue-100', tagCls: 'bg-blue-500 text-white', tag: 'AVISO', Icon: Info };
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
  );
}
