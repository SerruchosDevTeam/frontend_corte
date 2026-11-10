'use client';
import { useEffect, useRef, useState } from 'react';
import { useSWRConfig } from 'swr';
import { toast } from 'sonner';
import { Package, X } from 'lucide-react';
import { palletEditApi, type EditInput, type EditOptions } from '@/lib/pallet-edit-api';
import { EditarPalletCampos } from './EditarPalletCampos';
import { ConfirmarEdicionPallet } from './ConfirmarEdicionPallet';
import { ConfirmarRechazoEdicion } from './ConfirmarRechazoEdicion';

export function EditarPalletModal({ id, onClose }: { id: number; onClose: () => void }) {
  const { mutate } = useSWRConfig();
  const [options, setOptions] = useState<EditOptions | null>(null);
  const [value, setValue] = useState<EditInput | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const inFlight = useRef(false);
  const dialog = useRef<HTMLDivElement>(null);
  const pointerStartedOnBackdrop = useRef(false);
  const pointerEndedOnBackdrop = useRef(false);
  useEffect(() => {
    let active = true;
    palletEditApi.get(id).then(result => {
      if (!active) return;
      setOptions(result);
      const { revision, idCerveza, idEnvase, cantidad, fechaEnvasado } = result.pallet;
      setValue({ revision, revisionLote: result.lote.revision, alcance: 'pallet', idCerveza, idEnvase, cantidad, fechaEnvasado, notas: [] });
    }).catch(e => active && setError(e instanceof Error ? e.message : 'No se pudo cargar el pallet.'))
      .finally(() => active && setLoading(false));
    const previousFocus = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    return () => { active = false; previousFocus?.focus(); };
  }, [id]);
  useEffect(() => { if (!confirm && !confirmDiscard) dialog.current?.focus(); }, [confirm, confirmDiscard]);
  const hasUnsavedChanges = !!value && !!options && (
    value.idCerveza !== options.pallet.idCerveza || value.idEnvase !== options.pallet.idEnvase || value.cantidad !== options.pallet.cantidad ||
    value.fechaEnvasado !== options.pallet.fechaEnvasado || value.notas.length > 0
  );
  const requestClose = () => {
    if (saving) return;
    if (hasUnsavedChanges) setConfirmDiscard(true);
    else onClose();
  };
  const save = async () => {
    if (!value || inFlight.current) return;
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
        ? ['/warehouses/inventory', '/actividad'].includes(key)
        : Array.isArray(key) && ['inventario-ubicacion', 'patio-pallet-detail'].includes(key[0]));
      toast.success(value.alcance === 'lote' ? `Cambios guardados en ${options?.lote.cantidadPallets ?? 0} pallets del lote.` : 'Cambios guardados en el pallet.');
    } catch { toast.warning('Los cambios se guardaron. Actualiza la página para verlos.'); }
    onClose();
  };
  if (confirmDiscard) return <ConfirmarRechazoEdicion onKeep={() => setConfirmDiscard(false)} onDiscard={onClose} />;
  if (confirm && options && value) return <ConfirmarEdicionPallet options={options} value={value} saving={saving} error={error}
    onCancel={() => { setError(''); setConfirm(false); }} onAccept={() => void save()} />;
  return <div className="fixed inset-0 z-[80] bg-black/75 flex items-center justify-center p-3"
    onPointerDown={event => {
      pointerStartedOnBackdrop.current = event.target === event.currentTarget;
      pointerEndedOnBackdrop.current = false;
    }}
    onPointerUp={event => {
      pointerEndedOnBackdrop.current = event.target === event.currentTarget;
    }}
    onPointerCancel={() => {
      pointerStartedOnBackdrop.current = false;
      pointerEndedOnBackdrop.current = false;
    }}
    onClick={event => {
      if (pointerStartedOnBackdrop.current && pointerEndedOnBackdrop.current && event.target === event.currentTarget) requestClose();
      pointerStartedOnBackdrop.current = false;
      pointerEndedOnBackdrop.current = false;
    }}>
    <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="editar-pallet-title"
      onKeyDown={e => {
        if (e.key === 'Escape' && !saving) { e.stopPropagation(); requestClose(); }
        if (e.key === 'Tab') {
          const controls = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button, input, select, textarea, [tabindex="0"]') ?? [])
            .filter(node => !node.matches(':disabled') && node.getClientRects().length > 0);
          const first = controls[0], last = controls[controls.length - 1];
          if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { e.preventDefault(); last?.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
        }
      }}
      className="bg-[#1a1a1a] border border-[#363636] rounded-2xl w-full sm:max-w-[640px] max-h-[92vh] flex flex-col shadow-2xl text-left">
      <div className="flex items-center justify-between p-5 border-b border-[#363636]">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 bg-amber-600/20 rounded-xl flex items-center justify-center"><Package className="text-amber-400" size={18} /></span>
          <h2 id="editar-pallet-title" className="text-white font-semibold">Editar pallet ({options?.pallet.lote ?? '…'})</h2>
        </div>
        <button aria-label="Cerrar edición" type="button" disabled={saving} onClick={requestClose} className="p-2 rounded-lg text-gray-400 transition-colors hover:text-white hover:bg-[#2a2a2a] disabled:opacity-40"><X size={20} /></button>
      </div>
      <form className="flex flex-col min-h-0" onSubmit={e => { e.preventDefault(); setError(''); setConfirm(true); }}>
        <div className="overflow-y-auto p-5">
          {loading && <p className="text-gray-400">Cargando datos…</p>}
          {options && value && <fieldset disabled={saving}><EditarPalletCampos options={options} value={value} onChange={setValue} /></fieldset>}
        </div>
        <div className="p-5 border-t border-[#363636] shrink-0">
          {error && <p role="alert" className="text-red-400 text-sm mb-4">{error}</p>}
          <div className="flex gap-3">
          <button type="button" disabled={saving} onClick={requestClose} className="flex-1 py-3 border border-[#363636] rounded-xl text-gray-300 transition-all duration-200 hover:bg-[#292929] hover:border-[#5a5a5a] hover:text-white hover:scale-[1.02] disabled:opacity-40 disabled:hover:scale-100">Cancelar</button>
          <button type="submit" disabled={loading || !value || saving} className="flex-1 py-3 bg-amber-600 text-white rounded-xl transition-all duration-200 hover:bg-amber-500 hover:scale-[1.02] hover:shadow-lg hover:shadow-amber-900/30 disabled:opacity-40 disabled:hover:scale-100">Guardar cambios</button>
          </div>
        </div>
      </form>
    </div>
  </div>;
}
