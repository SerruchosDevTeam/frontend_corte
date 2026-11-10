'use client';
import { CheckCircle, ChevronDown } from 'lucide-react';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import type { EditInput, EditOptions } from '@/lib/pallet-edit-api';
import { EditarNotasCalidad } from './EditarNotasCalidad';

const control = 'block w-full min-h-[52px] bg-[#0f0f0f] border border-[#363636] rounded-xl px-4 py-3 text-white text-base disabled:opacity-60';
function Paso({ numero, children }: { numero: number; children: React.ReactNode }) {
  return <h3 className="flex items-center gap-2 mb-3 text-white font-medium text-sm">
    <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs flex items-center justify-center font-bold shrink-0">{numero}</span>{children}
  </h3>;
}
export function EditarPalletCampos({ options, value, onChange }: {
  options: EditOptions; value: EditInput; onChange: (next: EditInput) => void;
}) {
  const { color, rgb } = useColoresCerveza();
  const set = (key: 'idCerveza' | 'idEnvase' | 'cantidad' | 'fechaEnvasado', next: string | number) => onChange({ ...value, [key]: next });
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date());
  const states: Record<string, string> = { PATIO: 'En patio' };
  const posicion = options.pallet.posicion;
  const soloPallet = value.alcance === 'pallet';
  return <div className="space-y-6">
    <section>
      <Paso numero={1}>¿Qué deseas editar?</Paso>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Alcance de la edición">
        <button type="button" aria-pressed={soloPallet}
          onClick={() => onChange({ ...value, alcance: 'pallet', idCerveza: options.pallet.idCerveza,
            notas: value.notas.filter(nota => nota.idPallet === options.pallet.id) })}
          className={`rounded-xl border px-3 py-3 text-sm transition-all hover:scale-[1.02] ${soloPallet ? 'border-amber-500 bg-amber-500/15 text-white' : 'border-[#363636] text-gray-400 hover:border-amber-500/50 hover:text-white'}`}>Solo pallet #{options.pallet.id}</button>
        <button type="button" aria-pressed={!soloPallet} disabled={!options.lote.edicionMasivaDisponible}
          onClick={() => onChange({ ...value, alcance: 'lote' })}
          className={`rounded-xl border px-3 py-3 text-sm transition-all hover:scale-[1.02] disabled:opacity-40 disabled:hover:scale-100 ${!soloPallet ? 'border-amber-500 bg-amber-500/15 text-white' : 'border-[#363636] text-gray-400 hover:border-amber-500/50 hover:text-white'}`}>Todo el lote · {options.lote.cantidadPallets} pallets</button>
      </div>
      <p className="text-sm text-gray-400 mt-3">{soloPallet
        ? 'Los cambios se aplicarán solo a este pallet. Para cambiar la cerveza, selecciona todo el lote.'
        : `La cerveza y los demás valores se aplicarán a los ${options.lote.cantidadPallets} pallets del lote. Cada nota se edita por separado.`}</p>
      {!options.lote.edicionMasivaDisponible && <p className="text-xs text-amber-400 mt-2">La edición masiva requiere que todos los pallets activos del lote estén disponibles en Patio.</p>}
    </section>
    <section>
      <Paso numero={2}>Tipo de cerveza</Paso>
      <div className="grid grid-cols-2 gap-3" role="group" aria-label="Tipo de cerveza">
        {options.cervezas.map((cerveza, index) => {
          const selected = value.idCerveza === cerveza.idCerveza;
          const disabled = soloPallet || (!cerveza.activo && !selected);
          return <button key={cerveza.idCerveza} type="button" aria-pressed={selected} disabled={disabled}
            onClick={() => set('idCerveza', cerveza.idCerveza)}
            style={{ backgroundColor: rgb(cerveza.nombreCerveza).bg, borderColor: selected ? '#ffffff' : color(cerveza.nombreCerveza) }}
            className={`${options.cervezas.length % 2 === 1 && index === options.cervezas.length - 1 ? 'col-span-2 w-[calc(50%_-_0.375rem)] justify-self-center' : ''} border-2 rounded-xl p-3.5 text-left transition-all duration-200 ease-out ${selected ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1a1a1a] scale-[1.02] shadow-lg shadow-white/10' : 'hover:brightness-110 hover:scale-[1.01]'} disabled:cursor-not-allowed disabled:hover:scale-100`}>
            <span className="flex items-center justify-between gap-2 text-white font-semibold text-sm">{cerveza.nombreCerveza}{selected && <CheckCircle size={16} aria-hidden="true" />}</span>
            <span className="block text-gray-400 text-xs mt-1">Máx. {cerveza.horasMaxFueraACamara}h fuera de cámara{!cerveza.activo ? ' · Inactiva' : ''}</span>
          </button>;
        })}
      </div>
      {soloPallet && <p className="text-xs text-gray-500 mt-2">Para cambiar la cerveza, selecciona «Todo el lote».</p>}
    </section>
    <section>
      <Paso numero={3}>Envase</Paso>
      <div className="relative">
        <select aria-label="Envase" className={`${control} h-[52px] appearance-none pr-12`} value={value.idEnvase} onChange={e => set('idEnvase', Number(e.target.value))}>
          {options.envases.map(item => <option key={item.idEnvase} value={item.idEnvase} disabled={!item.activo && item.idEnvase !== options.pallet.idEnvase}>{item.nombreEnvase}{!item.activo ? ' (inactivo)' : ''}</option>)}
        </select>
        <ChevronDown aria-hidden="true" size={20} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" />
      </div>
    </section>
    <section>
      <Paso numero={4}>Cantidad de cajas o barriles</Paso>
      <input aria-label="Cantidad de cajas o barriles" required type="number" min={1} max={60} step={1} className={control} value={value.cantidad || ''} onChange={e => set('cantidad', Number(e.target.value))} />
    </section>
    <section>
      <Paso numero={5}>Fecha de envase</Paso>
      <input aria-label="Fecha de envase" required type="date" max={hoy} className={control} value={value.fechaEnvasado} onChange={e => set('fechaEnvasado', e.target.value)} />
      <p className="text-xs text-gray-500 mt-2">Puedes elegir una fecha hasta hoy. Al cambiarla, el vencimiento se ajusta automáticamente.</p>
    </section>
    <div className="rounded-xl bg-[#0f0f0f] p-3 text-sm text-gray-400">
      <p>Estado: {states[options.pallet.estado] ?? options.pallet.estado}</p>
      <p>Ubicación: {options.pallet.bodega} · {posicion}</p>
      <p className="text-xs mt-1">La posición no se modifica desde este formulario.</p>
    </div>
    <section>
      <Paso numero={6}>Notas de calidad existentes</Paso>
      <EditarNotasCalidad options={options} value={value} onChange={onChange} />
    </section>
  </div>;
}
