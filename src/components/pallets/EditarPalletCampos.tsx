'use client';
import { Boxes, CheckCircle, Package } from 'lucide-react';
import type { ReactNode } from 'react';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import type { EditInput, EditOptions } from '@/lib/pallet-edit-api';
import { EditarNotasCalidad } from './EditarNotasCalidad';
import { envaseEsAlto, envaseIcon } from '@/lib/envase-icon';

const control = 'block w-full min-h-[52px] bg-[#0f0f0f] border border-[#363636] rounded-xl px-4 py-3 text-white text-base disabled:opacity-60';
function Paso({ numero, children }: { numero: number; children: ReactNode }) {
  return <h3 className="flex items-center gap-2 mb-3 text-white font-medium text-sm"><span className="w-7 h-7 rounded-full bg-amber-600 text-white flex items-center justify-center font-bold">{numero}</span>{children}</h3>;
}

export function EditarPalletCampos({ options, value, onChange, alcanceSeleccionado, onSeleccionarAlcance }: {
  options: EditOptions; value: EditInput; onChange: (next: EditInput) => void;
  alcanceSeleccionado: boolean; onSeleccionarAlcance: (alcance: EditInput['alcance']) => void;
}) {
  const { color, rgb } = useColoresCerveza();
  const set = (key: 'idCerveza' | 'idEnvase' | 'cantidad' | 'fechaEnvasado', next: string | number) => onChange({ ...value, [key]: next });
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date());
  const soloPallet = value.alcance === 'pallet';
  const cantidadMax = options.envases.find(envase => envase.idEnvase === value.idEnvase)?.cantidadMaxima ?? 1;
  const pasoEnvase = soloPallet ? 2 : 3;
  const alcance = <div className="grid grid-cols-2 gap-3" role="group" aria-label="¿Qué deseas editar?">
    {(['pallet', 'lote'] as const).map(tipo => {
      const selected = alcanceSeleccionado && value.alcance === tipo;
      return <button key={tipo} type="button" aria-pressed={selected} disabled={tipo === 'lote' && !options.lote.edicionMasivaDisponible}
        onClick={() => onSeleccionarAlcance(tipo)}
        className={`border-2 rounded-xl px-3 py-4 flex flex-col items-center justify-center gap-2 transition-all duration-200 ease-out disabled:opacity-40 ${selected ? 'border-white bg-amber-500/15 ring-1 ring-amber-400 scale-[1.05] -translate-y-1 shadow-lg shadow-black/30' : 'border-[#2a2a2a] bg-[#0f0f0f] hover:border-[#3a3a3a] hover:scale-[1.01]'}`}>
        {tipo === 'pallet' ? <Package aria-hidden="true" size={28} className="text-gray-300" /> : <Boxes aria-hidden="true" size={28} className="text-gray-300" />}
        <span className={`text-sm font-medium ${selected ? 'text-amber-300' : 'text-gray-300'}`}>{tipo === 'pallet' ? `Solo pallet #${options.pallet.id}` : `Todo el lote ${options.pallet.lote} · ${options.lote.cantidadPallets} pallets`}</span>
      </button>;
    })}
  </div>;
  if (!alcanceSeleccionado) return <section><Paso numero={1}>¿Qué deseas editar?</Paso>{alcance}</section>;
  return <div className="space-y-5">
    <section><Paso numero={1}>¿Qué deseas editar?</Paso>{alcance}</section>
    <p className="text-sm text-gray-400">{soloPallet ? 'Los cambios se aplicarán solo a este pallet. Para cambiar la cerveza, elige todo el lote.' : `Los cambios se aplicarán a los ${options.lote.cantidadPallets} pallets del lote.`}</p>
    {!soloPallet && <section><Paso numero={2}>Tipo de cerveza</Paso><div className="grid grid-cols-2 gap-3">
      {options.cervezas.map((cerveza, index) => {
        const selected = value.idCerveza === cerveza.idCerveza;
        return <button key={cerveza.idCerveza} type="button" disabled={!cerveza.activo && !selected} aria-pressed={selected}
          onClick={() => set('idCerveza', cerveza.idCerveza)} style={{ backgroundColor: rgb(cerveza.nombreCerveza).bg, borderColor: selected ? '#ffffff' : color(cerveza.nombreCerveza) }}
          className={`${options.cervezas.length % 2 === 1 && index === options.cervezas.length - 1 ? 'col-span-2 w-[calc(50%_-_0.375rem)] justify-self-center' : ''} border-2 rounded-xl p-3.5 text-left transition-all duration-200 ease-out ${selected ? 'border-white ring-2 ring-white ring-offset-2 ring-offset-[#1a1a1a] scale-[1.03] -translate-y-1 shadow-lg shadow-white/10' : 'enabled:hover:brightness-110 enabled:hover:scale-[1.01]'}`}>
          <div className="flex items-center justify-between mb-1"><span className="text-white font-semibold text-sm">{cerveza.nombreCerveza}</span>{selected && <CheckCircle aria-hidden="true" size={14} className="text-white" />}</div>
          <p className="text-gray-400 text-xs leading-tight">Máx. {cerveza.horasMaxFueraACamara}h fuera de cámara desde el envasado</p></button>;
      })}
    </div></section>}
    <section><Paso numero={pasoEnvase}>Envase</Paso><div className="grid grid-cols-2 gap-3" role="group" aria-label="Tipo de envase">
      {options.envases.map(envase => {
        const selected = value.idEnvase === envase.idEnvase;
        const alto = envaseEsAlto(envase.nombreEnvase);
        return <button key={envase.idEnvase} type="button" aria-pressed={selected}
          disabled={!envase.activo && envase.idEnvase !== options.pallet.idEnvase} onClick={() => onChange({ ...value, idEnvase: envase.idEnvase, cantidad: Math.min(value.cantidad, envase.cantidadMaxima) })}
          className={`border-2 rounded-xl px-3 py-4 flex flex-col items-center justify-center gap-2 transition-all duration-200 ease-out disabled:opacity-40 ${selected ? 'border-white bg-amber-500/15 ring-1 ring-amber-400 scale-[1.05] -translate-y-1 shadow-lg shadow-black/30' : 'border-[#2a2a2a] bg-[#0f0f0f] hover:border-[#3a3a3a] hover:scale-[1.01]'}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={envaseIcon(envase.nombreEnvase)} alt="" aria-hidden="true" className={`object-contain ${alto ? 'w-9 h-9' : 'w-12 h-12'}`} />
          <span className={`text-sm font-medium ${selected ? 'text-amber-300' : 'text-gray-300'}`}>{envase.nombreEnvase}{!envase.activo ? ' (inactivo)' : ''}</span>
        </button>;
      })}
    </div></section>
    <section><Paso numero={pasoEnvase + 1}>Cantidad de cajas o barriles <span className="text-gray-500 text-xs">(1 a {cantidadMax})</span></Paso><input required type="number" min={1} max={cantidadMax} step={1} className={control} value={value.cantidad || ''} onChange={e => set('cantidad', Number(e.target.value))} />{!(value.cantidad >= 1 && value.cantidad <= cantidadMax) && <p role="alert" className="mt-2 text-xs text-red-400">La cantidad debe estar entre 1 y {cantidadMax} para {options.envases.find(envase => envase.idEnvase === value.idEnvase)?.nombreEnvase}.</p>}</section>
    <section><Paso numero={pasoEnvase + 2}>Fecha de envase</Paso><input aria-label="Fecha de envase" required type="date" max={hoy} className={control} value={value.fechaEnvasado} onChange={e => set('fechaEnvasado', e.target.value)} /><p className="mt-2 text-xs text-gray-500">Puedes elegir una fecha hasta hoy. El vencimiento se ajusta automáticamente.</p></section>
    <section><Paso numero={pasoEnvase + 3}>Notas de calidad existentes</Paso><EditarNotasCalidad options={options} value={value} onChange={onChange} /></section>
  </div>;
}
