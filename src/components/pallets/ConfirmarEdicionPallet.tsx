'use client';
import { useEffect, useRef } from 'react';
import { PackageCheck } from 'lucide-react';
import type { EditInput, EditOptions } from '@/lib/pallet-edit-api';

const fecha = (value: string) => value.split('-').reverse().join('/');
export function ConfirmarEdicionPallet({ options, value, saving, error, onCancel, onAccept }: {
  options: EditOptions; value: EditInput; saving: boolean; error: string;
  onCancel: () => void; onAccept: () => void;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => { dialog.current?.focus(); }, []);
  const current = options.pallet;
  const cerveza = (id: number) => options.cervezas.find(item => item.idCerveza === id)?.nombreCerveza ?? String(id);
  const envase = (id: number) => options.envases.find(item => item.idEnvase === id)?.nombreEnvase ?? String(id);
  const todoLote = value.alcance === 'lote';
  const changes = (todoLote ? [
    `Cerveza: ${cerveza(value.idCerveza)}`,
    `Envase: ${envase(value.idEnvase)}`,
    `Cantidad por pallet: ${value.cantidad}`,
    `Ingreso: ${fecha(value.fechaIngreso)}`,
    `Vencimiento: ${fecha(value.fechaVencimiento)}`,
    value.nota.trim() && 'Se agregará la nota de calidad a cada pallet.',
  ] : [
    current.idEnvase !== value.idEnvase && `Envase: ${envase(current.idEnvase)} → ${envase(value.idEnvase)}`,
    current.cantidad !== value.cantidad && `Cantidad: ${current.cantidad} → ${value.cantidad}`,
    current.fechaIngreso !== value.fechaIngreso && `Ingreso: ${fecha(current.fechaIngreso)} → ${fecha(value.fechaIngreso)}`,
    current.fechaVencimiento !== value.fechaVencimiento && `Vencimiento: ${fecha(current.fechaVencimiento)} → ${fecha(value.fechaVencimiento)}`,
    value.nota.trim() && 'Se agregará una nota de calidad.',
  ]).filter((item): item is string => typeof item === 'string' && item.length > 0);
  return <div className="fixed inset-0 z-[80] bg-black/75 flex items-center justify-center p-3">
    <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="confirmar-edicion-title"
      onKeyDown={event => {
        if (event.key === 'Escape' && !saving) { event.stopPropagation(); onCancel(); }
        if (event.key === 'Tab') {
          const buttons = Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
          if (event.shiftKey && (document.activeElement === buttons[0] || document.activeElement === dialog.current)) { event.preventDefault(); buttons.at(-1)?.focus(); }
          else if (!event.shiftKey && document.activeElement === buttons.at(-1)) { event.preventDefault(); buttons[0]?.focus(); }
        }
      }} className="bg-[#1a1a1a] border border-[#363636] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
      <div className="p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto mb-5"><PackageCheck size={34} /></div>
        <h2 id="confirmar-edicion-title" className="text-2xl font-bold text-white">{todoLote
          ? `¿Seguro que quieres editar los ${options.lote.cantidadPallets} pallets del lote ${current.lote}?`
          : `¿Seguro que quieres editar los datos del pallet #${current.id}?`}</h2>
        <p className="text-gray-400 mt-4">{todoLote
          ? 'Todos los pallets del lote recibirán los valores siguientes, incluso si alguno tiene valores distintos. La cerveza es única para el lote.'
          : 'Estos cambios se aplicarán solo al pallet seleccionado. La cerveza y los demás pallets del lote no cambiarán.'} El estado, la ubicación y el ID de cada pallet se conservarán.</p>
        <div className="mt-5 p-4 bg-[#101010] border border-[#303030] rounded-xl text-left text-sm text-gray-200 max-h-40 overflow-y-auto">
          {changes.length ? <ul className="space-y-2">{changes.map((change, index) => <li key={index}>{change}</li>)}</ul> : <p>No hay datos nuevos para guardar.</p>}
        </div>
        {error && <p role="alert" className="text-red-400 text-sm mt-4">{error}</p>}
      </div>
      <div className="border-t border-[#303030] p-5 flex justify-center gap-3">
        <button type="button" disabled={saving} onClick={onCancel} className="px-7 py-3 border border-[#363636] rounded-xl text-gray-300">Cancelar</button>
        <button type="button" disabled={saving || changes.length === 0} onClick={onAccept} className="px-8 py-3 bg-[#e87500] rounded-xl text-white font-semibold disabled:opacity-40">{saving ? 'Guardando…' : 'Aceptar'}</button>
      </div>
    </div>
  </div>;
}
