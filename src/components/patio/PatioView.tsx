'use client';

import { AlertTriangle, CheckCircle, Clock, Plus, Snowflake, Truck } from 'lucide-react';
import { useApp } from '@/components/layout/AppProvider';
import { useParametros } from '@/hooks/useParametros';
import { calcularEstadoFueraDeFrio, fifoLabel, horasRestantesFueraDeFrio, plazoConsumidoPct, textoHorasFueraDeFrio } from '@/lib/fifo';
import { formatearFechaCalendario } from '@/lib/ingreso';

const estilos = {
  critico: { texto: 'text-red-400', barra: 'bg-red-500', badge: 'bg-red-500 text-white', Icono: AlertTriangle },
  preventivo: { texto: 'text-amber-400', barra: 'bg-amber-500', badge: 'bg-amber-500 text-black', Icono: Clock },
  activo: { texto: 'text-emerald-400', barra: 'bg-emerald-500', badge: 'bg-emerald-600 text-white', Icono: CheckCircle },
};

// Patio (DPO-005): pallets registrados que esperan entrar a la cámara, del más urgente al menos.
export function PatioView() {
  const { pallets, selectPallet, abrirUbicar, openNuevoIngreso, currentRole } = useApp();
  const { parametros } = useParametros();
  const enPatio = pallets
    .filter(p => p.estado === 'Patio')
    .map(p => ({ ...p, horas: horasRestantesFueraDeFrio(p), alerta: calcularEstadoFueraDeFrio(p, parametros) }))
    .sort((a, b) => a.horas - b.horas);
  const cuenta = (estado: keyof typeof estilos) => enPatio.filter(p => p.alerta === estado).length;

  return (
    <div className="h-full flex flex-col">
      <div className="px-4 sm:px-8 pt-5 sm:pt-8 pb-4 border-b border-[#2a2a2a]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between mb-4">
          <div>
            <h1 className="text-white text-xl sm:text-2xl font-semibold uppercase tracking-wider" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>Patio</h1>
            <p className="text-gray-400 text-sm mt-1">Pallets esperando entrar a la cámara · Fuera de frío: Crítico con menos de {parametros.fueraDeFrioCriticoHoras} h, Preventivo con menos de {parametros.fueraDeFrioPreventivoHoras} h</p>
          </div>
          {currentRole === 'JEFE_PLANTA' && <button onClick={openNuevoIngreso} className="flex items-center justify-center gap-2 px-4 py-2.5 text-white rounded-xl font-semibold text-sm btn-golden"><Plus size={16} />Nuevo Ingreso</button>}
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="px-3 py-1.5 bg-[#0f0f0f] border border-[#2a2a2a] rounded-lg text-sm text-gray-300">{enPatio.length} en el patio</span>
          {cuenta('critico') > 0 && <span className="px-3 py-1.5 bg-red-500/15 border border-red-500/30 rounded-lg text-sm text-red-400 font-semibold">{cuenta('critico')} críticos</span>}
          {cuenta('preventivo') > 0 && <span className="px-3 py-1.5 bg-amber-500/15 border border-amber-500/30 rounded-lg text-sm text-amber-400 font-semibold">{cuenta('preventivo')} preventivos</span>}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4 space-y-3">
        {enPatio.map(p => {
          const e = estilos[p.alerta];
          return (
            <div key={p.id} className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
              <div className="flex items-start justify-between gap-2 mb-3">
                <button type="button" onClick={() => selectPallet(p)} className="flex items-center gap-2 min-w-0 text-left" aria-label={`Ver detalles del pallet ${p.lote}`}>
                  <e.Icono size={15} className={`${e.texto} shrink-0`} />
                  <span className="text-white font-semibold">{p.lote}</span>
                  <span className="text-gray-400 text-sm truncate">· {p.estilo} · {p.envase} · {p.cantidad}</span>
                </button>
                <span className={`px-2 py-0.5 rounded text-xs font-bold shrink-0 ${e.badge}`}>{fifoLabel(p.alerta)}</span>
              </div>
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Plazo fuera de frío ({p.horasMaxFueraDeFrio} h)</span>
                <span className={`font-semibold ${e.texto}`}>{textoHorasFueraDeFrio(p.horas)}</span>
              </div>
              <div className="w-full bg-black/30 rounded-full h-2 mb-3"><div className={`h-2 rounded-full ${e.barra}`} style={{ width: `${plazoConsumidoPct(p)}%` }} /></div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-400 mb-3">
                <span className="flex items-center gap-1"><Truck size={11} />Llegó {p.ingresoPatio && new Date(p.ingresoPatio).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                <span>Envasado: <span className="text-gray-300">{formatearFechaCalendario(p.fechaEnvasado)}</span></span>
              </div>
              <button onClick={() => abrirUbicar(p)} className={`w-full py-2.5 text-sm rounded-lg font-semibold flex items-center justify-center gap-2 ${p.alerta === 'critico' ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-sky-600 hover:bg-sky-700 text-white'}`}>
                <Snowflake size={14} />Ubicar en cámara
              </button>
            </div>
          );
        })}
        {!enPatio.length && (
          <div className="text-center py-16 text-gray-500">
            <CheckCircle size={36} className="mx-auto mb-3 text-gray-600" />
            <p className="text-sm">No hay pallets esperando en el patio.</p>
          </div>
        )}
      </div>
    </div>
  );
}
