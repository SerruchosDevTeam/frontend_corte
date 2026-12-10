'use client';
import { useEffect, useRef, useState } from 'react';
import { useSWRConfig } from 'swr';
import { toast } from 'sonner';
import { Package, X } from 'lucide-react';
import { palletEditApi, type EditInput, type EditOptions } from '@/lib/pallet-edit-api';
import { EditarPalletCampos } from './EditarPalletCampos';
import { INVENTORY_KEY } from '@/lib/account-inventory-api';

export function EditarPalletModal({ id, onClose }: { id: number; onClose: () => void }) {
  const { mutate } = useSWRConfig();
  const [options, setOptions] = useState<EditOptions | null>(null);
  const [value, setValue] = useState<EditInput | null>(null);
  const [alcanceSeleccionado, setAlcanceSeleccionado] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [intento, setIntento] = useState(0);
  const inFlight = useRef(false);
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    palletEditApi.get(id).then(result => {
      if (!active) return;
      setOptions(result);
      const { revision, idCerveza, idEnvase, cantidad, fechaEnvasado } = result.pallet;
      setValue({ revision, revisionLote: result.lote.revision, alcance: 'pallet', idCerveza, idEnvase, cantidad, fechaEnvasado, nota: '', notas: [] });
      setAlcanceSeleccionado(false);
    }).catch(e => active && setError(e instanceof Error ? e.message : 'No se pudo cargar el pallet.'))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id, intento]);
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    return () => { previousFocus?.focus(); };
  }, [id]);
  const cantidadMax = options?.envases.find(envase => envase.idEnvase === value?.idEnvase)?.cantidadMaxima ?? 0;
  const cantidadValida = !value || (Number.isInteger(value.cantidad) && value.cantidad >= 1 && value.cantidad <= cantidadMax);
  const save = async () => {
    if (!value || !alcanceSeleccionado || inFlight.current) return;
    inFlight.current = true; setSaving(true); setError('');
    try {
      await palletEditApi.save(id, value);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar.');
      setSaving(false); inFlight.current = false; return;
    }
    // Un error al refrescar no debe ofrecer repetir una escritura ya confirmada.
    try {
      await mutate(key => typeof key === 'string'
        ? ['/warehouses/main/grid', '/pallets/lista', '/actividad', INVENTORY_KEY].includes(key) || (key.startsWith('/pallets/') && (key.endsWith('/trazabilidad') || key.endsWith('/notas')))
        : Array.isArray(key) && ['inventario-ubicacion', 'warehouse-pallet-detail'].includes(key[0]));
      toast.success(value.alcance === 'lote' ? `Cambios guardados en ${options?.lote.cantidadPallets ?? 0} pallets del lote.` : 'Cambios guardados en el pallet.', { position: 'top-right', duration: 4000 });
    } catch { toast.warning('Los cambios se guardaron. Actualiza la página para verlos.'); }
    onClose();
  };
  return <div className="fixed inset-0 z-[80] bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
    <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="editar-pallet-title"
      onKeyDown={e => {
        if (e.key === 'Escape' && !saving) { e.stopPropagation(); onClose(); }
        if (e.key === 'Tab') {
          const controls = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button, input, select, textarea, [tabindex="0"]') ?? [])
            .filter(node => !node.matches(':disabled') && node.getClientRects().length > 0);
          const first = controls[0], last = controls[controls.length - 1];
          if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { e.preventDefault(); last?.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
        }
      }}
      className="bg-[#1a1a1a] border border-[#363636] rounded-t-2xl sm:rounded-2xl w-full sm:max-w-[640px] max-h-[92vh] flex flex-col shadow-2xl text-left">
      <div className="flex items-center justify-between p-5 border-b border-[#363636]">
        <div className="flex items-center gap-3"><span className="w-10 h-10 bg-amber-600/20 rounded-xl flex items-center justify-center"><Package className="text-amber-400" size={20} /></span><h2 id="editar-pallet-title" className="text-white font-semibold text-lg">Editar</h2></div>
        <button aria-label="Cerrar edición" type="button" disabled={saving} onClick={onClose} className="p-2 text-gray-400"><X size={20} /></button>
      </div>
      <form className="flex flex-col min-h-0" onSubmit={e => { e.preventDefault(); void save(); }}>
        <div className="overflow-y-auto p-5">
          {loading && <p className="text-gray-400">Cargando datos…</p>}
          {options && value && <fieldset disabled={saving}><EditarPalletCampos options={options} value={value} onChange={setValue} alcanceSeleccionado={alcanceSeleccionado} onSeleccionarAlcance={alcance => { setValue({ ...value, alcance, ...(alcance === 'pallet' ? { idCerveza: options.pallet.idCerveza, notas: value.notas.filter(n => n.idPallet === id) } : {}) }); setAlcanceSeleccionado(true); }} /></fieldset>}
        </div>
        <div className="p-5 border-t border-[#363636] shrink-0">
          {error && <p role="alert" className="text-red-400 text-sm mb-4">{error}</p>}
          <div className="flex gap-3">
          <button type="button" disabled={saving} onClick={onClose} className="flex-1 py-3 border border-[#363636] rounded-xl text-gray-300">Cancelar</button>
          {/* Si no se pudieron cargar los datos, la acción principal permite reintentar sin cerrar la ventana. */}
          {!loading && !options
            ? <button type="button" onClick={() => setIntento(n => n + 1)} className="flex-1 py-3 bg-amber-600 text-white rounded-xl">Reintentar</button>
            : <button type="submit" disabled={saving || loading || !value || !alcanceSeleccionado || !cantidadValida} className="flex-1 py-3 bg-amber-600 text-white rounded-xl disabled:opacity-40">{saving ? 'Guardando…' : 'Guardar cambios'}</button>}
          </div>
        </div>
      </form>
    </div>
  </div>;
}
