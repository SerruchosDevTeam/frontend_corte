'use client';
import { ChevronDown } from 'lucide-react';
import { describirCodigoPosicionCamara } from '@/lib/posiciones-camara';
import type { EditInput, EditOptions } from '@/lib/pallet-edit-api';

const control = 'block w-full min-h-[52px] bg-[#0f0f0f] border border-[#363636] rounded-xl px-4 py-3 text-white text-base disabled:opacity-60';
const selector = `${control} h-[56px] appearance-none pr-12`;
export function EditarPalletCampos({ options, value, onChange }: {
  options: EditOptions; value: EditInput; onChange: (next: EditInput) => void;
}) {
  const set = (key: keyof EditInput, next: string | number) => onChange({ ...value, [key]: next });
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date());
  const states: Record<string, string> = { PATIO: 'En patio', EN_CAMARA: 'En cámara', RESERVADO: 'Reservado' };
  const posicion = options.pallet.tipoBodega === 'CAMARA_FRIO_1'
    ? options.pallet.posicion.replace(/^[A-D][1-6]/, describirCodigoPosicionCamara)
    : options.pallet.posicion;
  const soloPallet = value.alcance === 'pallet';
  return <div className="space-y-4">
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Alcance de la edición">
      <button type="button" aria-pressed={soloPallet} onClick={() => onChange({ ...value, alcance: 'pallet', idCerveza: options.pallet.idCerveza })}
        className={`rounded-xl border px-3 py-3 text-sm ${soloPallet ? 'border-amber-500 bg-amber-500/15 text-white' : 'border-[#363636] text-gray-400'}`}>Solo pallet #{options.pallet.id}</button>
      <button type="button" aria-pressed={!soloPallet} disabled={!options.lote.edicionMasivaDisponible}
        onClick={() => set('alcance', 'lote')}
        className={`rounded-xl border px-3 py-3 text-sm disabled:opacity-40 ${!soloPallet ? 'border-amber-500 bg-amber-500/15 text-white' : 'border-[#363636] text-gray-400'}`}>Todo el lote · {options.lote.cantidadPallets} pallets</button>
    </div>
    <p className="text-sm text-gray-400">{soloPallet
      ? 'Envase, cantidad, ingreso, vencimiento y nota cambiarán solo en este pallet. Para corregir la cerveza, selecciona todo el lote.'
      : `Cerveza, envase, cantidad, ingreso, vencimiento y nota se aplicarán a los ${options.lote.cantidadPallets} pallets del lote. La fecha de envasado se conserva.`}</p>
    {!options.lote.edicionMasivaDisponible && <p className="text-xs text-amber-400">La edición masiva requiere que todos los pallets del lote estén disponibles en Cámara, Patio o Bodega 2.</p>}
    <label className="block text-sm text-gray-400">Cerveza
      <span className="relative block">
        <select className={selector} value={value.idCerveza} disabled={soloPallet} onChange={e => set('idCerveza', Number(e.target.value))}>
          {options.cervezas.map(c => <option key={c.idCerveza} value={c.idCerveza} disabled={!c.activo && c.idCerveza !== options.pallet.idCerveza}>{c.nombreCerveza}{!c.activo ? ' (inactiva)' : ''}</option>)}
        </select>
        <ChevronDown aria-hidden="true" size={20} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" />
      </span>
    </label>
    <label className="block text-sm text-gray-400">Envase
      <span className="relative block">
        <select className={selector} value={value.idEnvase} onChange={e => set('idEnvase', Number(e.target.value))}>
          {options.envases.map(c => <option key={c.idEnvase} value={c.idEnvase} disabled={!c.activo && c.idEnvase !== options.pallet.idEnvase}>{c.nombreEnvase}{!c.activo ? ' (inactivo)' : ''}</option>)}
        </select>
        <ChevronDown aria-hidden="true" size={20} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" />
      </span>
    </label>
    <label className="block text-sm text-gray-400">Cantidad de cajas o barriles
      <input required type="number" min={1} max={60} step={1} className={control} value={value.cantidad || ''} onChange={e => set('cantidad', Number(e.target.value))} />
    </label>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <label className="text-sm text-gray-400">Ingreso<input required type="date" min={options.pallet.fechaEnvasado} max={hoy} className={control} value={value.fechaIngreso} onChange={e => set('fechaIngreso', e.target.value)} /></label>
      <label className="text-sm text-gray-400">Vencimiento<input required type="date" min={options.pallet.fechaEnvasado} className={control} value={value.fechaVencimiento} onChange={e => set('fechaVencimiento', e.target.value)} /></label>
    </div>
    <div className="rounded-xl bg-[#0f0f0f] p-3 text-sm text-gray-400">
      <p>Estado: {states[options.pallet.estado] ?? options.pallet.estado}</p>
      <p>Ubicación: {options.pallet.bodega} · {posicion}</p>
      <p className="text-xs mt-1">Para cambiar su posición en cámara utiliza Reorganizar.</p>
    </div>
    <label className="block text-sm text-gray-400">Agregar nota de calidad (opcional)
      <textarea maxLength={2000} className={control} value={value.nota} onChange={e => set('nota', e.target.value)} rows={3} placeholder="Motivo de la corrección u observaciones…" />
    </label>
  </div>;
}
