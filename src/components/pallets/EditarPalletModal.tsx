'use client';

import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { useSWRConfig } from 'swr';
import { toast } from 'sonner';
import { Package, X } from 'lucide-react';
import { palletEditApi, type EditInput, type EditOptions } from '@/lib/pallet-edit-api';
import { EditarPalletCampos } from './EditarPalletCampos';
import { INVENTORY_KEY } from '@/lib/account-inventory-api';

const STATIC_CACHE_KEYS = ['/warehouses/main/grid', '/pallets/lista', '/actividad', INVENTORY_KEY];
const ARRAY_CACHE_PREFIXES = ['inventario-ubicacion', 'warehouse-pallet-detail'];

const isPalletSubKey = (key: string): boolean => {
  if (!key.startsWith('/pallets/')) return false;
  return key.endsWith('/trazabilidad') || key.endsWith('/notas');
};

const isPalletRelatedCacheKey = (key: unknown): boolean => {
  if (typeof key === 'string') return STATIC_CACHE_KEYS.includes(key) || isPalletSubKey(key);
  return Array.isArray(key) && ARRAY_CACHE_PREFIXES.includes(key[0]);
};

const buildInitialEditInput = (result: EditOptions): EditInput => {
  const { revision, idCerveza, idEnvase, cantidad, fechaEnvasado } = result.pallet;
  return {
    revision,
    revisionLote: result.lote.revision,
    alcance: 'pallet',
    idCerveza,
    idEnvase,
    cantidad,
    fechaEnvasado,
    nota: '',
    notas: [],
  };
};

const isCantidadEdicionValida = (value: EditInput | null, options: EditOptions | null): boolean => {
  if (!value) return true;
  const envase = options?.envases.find(e => e.idEnvase === value.idEnvase);
  const max = envase ? envase.cantidadMaxima : 0;
  return Number.isInteger(value.cantidad) && value.cantidad >= 1 && value.cantidad <= max;
};

const getVisibleFocusableControls = (container: HTMLDivElement | null): HTMLElement[] => {
  if (!container) return [];
  const selector = 'button, input, select, textarea, [tabindex="0"]';
  return Array.from(container.querySelectorAll<HTMLElement>(selector))
    .filter(node => !node.matches(':disabled') && node.getClientRects().length > 0);
};

const trapFocusOnTab = (e: React.KeyboardEvent, container: HTMLDivElement | null): void => {
  const controls = getVisibleFocusableControls(container);
  if (controls.length === 0) return;
  const first = controls[0];
  const last = controls[controls.length - 1];
  const active = document.activeElement;
  const atStart = active === first || active === container;

  if (e.shiftKey) {
    if (atStart) {
      e.preventDefault();
      last.focus();
    }
    return;
  }
  if (active === last) {
    e.preventDefault();
    first.focus();
  }
};

const buildNextScopeValue = (
  value: EditInput,
  options: EditOptions,
  alcance: EditInput['alcance'],
  id: number,
): EditInput => {
  if (alcance !== 'pallet') return { ...value, alcance };
  return {
    ...value,
    alcance,
    idCerveza: options.pallet.idCerveza,
    notas: value.notas.filter(n => n.idPallet === id),
  };
};

const getSavedToastMessage = (value: EditInput, options: EditOptions | null): string => {
  if (value.alcance !== 'lote') return 'Cambios guardados en el pallet.';
  const count = options ? options.lote.cantidadPallets : 0;
  return `Cambios guardados en ${count} pallets del lote.`;
};

const formatError = (err: unknown, fallback: string): string =>
  (err instanceof Error ? err.message : fallback);

function EditModalHeader({ saving, onClose }: { saving: boolean; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between p-5 border-b border-[#363636]">
      <div className="flex items-center gap-3">
        <span className="w-10 h-10 bg-amber-600/20 rounded-xl flex items-center justify-center">
          <Package className="text-amber-400" size={20} />
        </span>
        <h2 id="editar-pallet-title" className="text-white font-semibold text-lg">Editar</h2>
      </div>
      <button aria-label="Cerrar edición" type="button" disabled={saving} onClick={onClose} className="p-2 text-gray-400">
        <X size={20} />
      </button>
    </div>
  );
}

interface EditModalFooterProps {
  error: string;
  loading: boolean;
  hasOptions: boolean;
  saving: boolean;
  canSubmit: boolean;
  onClose: () => void;
  onRetry: () => void;
}

function EditModalFooter({ error, loading, hasOptions, saving, canSubmit, onClose, onRetry }: EditModalFooterProps) {
  const showRetry = !loading && !hasOptions;
  return (
    <div className="p-5 border-t border-[#363636] shrink-0">
      {error && <p role="alert" className="text-red-400 text-sm mb-4">{error}</p>}
      <div className="flex gap-3">
        <button type="button" disabled={saving} onClick={onClose} className="flex-1 py-3 border border-[#363636] rounded-xl text-gray-300">
          Cancelar
        </button>
        {showRetry ? (
          <button type="button" onClick={onRetry} className="flex-1 py-3 bg-amber-600 text-white rounded-xl">
            Reintentar
          </button>
        ) : (
          <button type="submit" disabled={!canSubmit} className="flex-1 py-3 bg-amber-600 text-white rounded-xl disabled:opacity-40">
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </button>
        )}
      </div>
    </div>
  );
}

interface EditModalBodyProps {
  loading: boolean;
  saving: boolean;
  options: EditOptions | null;
  value: EditInput | null;
  alcanceSeleccionado: boolean;
  onChange: (next: EditInput) => void;
  onSelectAlcance: (alcance: EditInput['alcance']) => void;
}

function EditModalBody({
  loading,
  saving,
  options,
  value,
  alcanceSeleccionado,
  onChange,
  onSelectAlcance,
}: EditModalBodyProps) {
  return (
    <div className="overflow-y-auto p-5">
      {loading && <p className="text-gray-400">Cargando datos…</p>}
      {options && value && (
        <fieldset disabled={saving}>
          <EditarPalletCampos
            options={options}
            value={value}
            onChange={onChange}
            alcanceSeleccionado={alcanceSeleccionado}
            onSeleccionarAlcance={onSelectAlcance}
          />
        </fieldset>
      )}
    </div>
  );
}

interface EditSubmitFlags {
  saving: boolean;
  loading: boolean;
  value: EditInput | null;
  options: EditOptions | null;
  alcanceSeleccionado: boolean;
}

const canSubmitEdit = (flags: EditSubmitFlags): boolean => {
  if (flags.saving || flags.loading) return false;
  if (!flags.value || !flags.alcanceSeleccionado) return false;
  return isCantidadEdicionValida(flags.value, flags.options);
};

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
    setLoading(true);
    setError('');
    palletEditApi.get(id)
      .then(result => {
        if (!active) return;
        setOptions(result);
        setValue(buildInitialEditInput(result));
        setAlcanceSeleccionado(false);
      })
      .catch(e => { if (active) setError(formatError(e, 'No se pudo cargar el pallet.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, intento]);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    return () => { previousFocus?.focus(); };
  }, [id]);

  const canSubmit = canSubmitEdit({ saving, loading, value, options, alcanceSeleccionado });

  const handleSelectAlcance = (alcance: EditInput['alcance']) => {
    if (!value || !options) return;
    setValue(buildNextScopeValue(value, options, alcance, id));
    setAlcanceSeleccionado(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && !saving) {
      e.stopPropagation();
      onClose();
    } else if (e.key === 'Tab') {
      trapFocusOnTab(e, dialog.current);
    }
  };

  const refreshAfterSave = async (savedValue: EditInput) => {
    try {
      await mutate(isPalletRelatedCacheKey);
      toast.success(getSavedToastMessage(savedValue, options), { position: 'top-right', duration: 4000 });
    } catch {
      toast.warning('Los cambios se guardaron. Actualiza la página para verlos.');
    }
  };

  const save = async () => {
    if (!value || !alcanceSeleccionado) return;
    if (inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    setError('');
    try {
      await palletEditApi.save(id, value);
    } catch (e) {
      setError(formatError(e, 'No se pudo guardar.'));
      setSaving(false);
      inFlight.current = false;
      return;
    }
    await refreshAfterSave(value);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[80] bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="editar-pallet-title"
        onKeyDown={handleKeyDown}
        className="bg-[#1a1a1a] border border-[#363636] rounded-t-2xl sm:rounded-2xl w-full sm:max-w-[640px] max-h-[92vh] flex flex-col shadow-2xl text-left"
      >
        <EditModalHeader saving={saving} onClose={onClose} />
        <form className="flex flex-col min-h-0" onSubmit={e => { e.preventDefault(); void save(); }}>
          <EditModalBody
            loading={loading}
            saving={saving}
            options={options}
            value={value}
            alcanceSeleccionado={alcanceSeleccionado}
            onChange={setValue}
            onSelectAlcance={handleSelectAlcance}
          />
          <EditModalFooter
            error={error}
            loading={loading}
            hasOptions={Boolean(options)}
            saving={saving}
            canSubmit={canSubmit}
            onClose={onClose}
            onRetry={() => setIntento(n => n + 1)}
          />
        </form>
      </div>
    </div>
  );
}
