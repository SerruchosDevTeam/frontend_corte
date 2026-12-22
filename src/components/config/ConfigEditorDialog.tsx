'use client';

import { useState, type FormEvent } from 'react';
import { Bell, BellOff, Beer, CircleCheck, CircleX, Loader2, PackageCheck, PackageX, Settings } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { AlertaConfig } from '@/lib/config-api';
import { notify } from '@/lib/notifications';
import {
  ALERTA_TIPOS,
  CONFIG_INPUT_CLASS,
  CONFIG_PRIMARY_BTN,
  CONFIG_SECONDARY_BTN,
  ConfigEditorTarget,
  EditorFormState,
  StatusTarget,
  getColorOptions,
  getEditorTitle,
  getInitialEditorState,
  getSaveToastTitle,
  getStatusDialogCopy,
  persistEditorChanges,
} from './configHelpers';

interface StatusIconProps {
  target: StatusTarget;
}

function StatusTargetIcon({ target }: StatusIconProps) {
  if (target.tipo === 'envase') {
    return target.row.activo ? <PackageX size={40} /> : <PackageCheck size={40} />;
  }
  if (target.tipo === 'cerveza') {
    const BadgeIcon = target.row.activo ? CircleX : CircleCheck;
    return (
      <span className="relative">
        <Beer size={40} />
        <BadgeIcon size={20} className="absolute -bottom-2 -right-2" />
      </span>
    );
  }
  return target.row.activo ? <BellOff size={40} /> : <Bell size={40} />;
}

interface ConfigStatusDialogProps {
  target: StatusTarget;
  saving: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfigStatusDialog({ target, saving, error, onClose, onConfirm }: ConfigStatusDialogProps) {
  const { title, description } = getStatusDialogCopy(target);
  const iconTone = target.row.activo ? 'bg-amber-600/20 text-amber-400' : 'bg-emerald-600/20 text-emerald-400';

  return (
    <Dialog open onOpenChange={open => { if (!open && !saving) onClose(); }}>
      <DialogContent className="bg-[#1a1a1a] border-[#2a2a2a] text-white rounded-2xl sm:max-w-lg" aria-busy={saving}>
        <div className={`w-20 h-20 mx-auto mt-4 mb-2 rounded-2xl flex items-center justify-center ${iconTone}`}>
          <StatusTargetIcon target={target} />
        </div>
        <DialogTitle className="text-center text-2xl leading-snug">{title}</DialogTitle>
        <DialogDescription className="text-center text-gray-400 leading-relaxed">
          {description}
        </DialogDescription>
        {error && <p role="alert" className="text-center text-red-400 text-sm">{error}</p>}
        <div className="pt-5 mt-2 border-t border-[#2a2a2a] flex gap-3 justify-center">
          <button autoFocus disabled={saving} onClick={onClose} className={`${CONFIG_SECONDARY_BTN} px-7 py-3.5 rounded-xl`}>
            Cancelar
          </button>
          <button disabled={saving} onClick={onConfirm} className={`${CONFIG_PRIMARY_BTN} px-7 py-3.5 rounded-xl`}>
            {saving && <Loader2 size={15} className="animate-spin" />}
            {saving ? 'Guardando…' : 'Aceptar'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface FieldUpdaterProps {
  form: EditorFormState;
  saving: boolean;
  onChange: (patch: Partial<EditorFormState>) => void;
}

function EnvaseFields({ form, onChange }: Omit<FieldUpdaterProps, 'saving'>) {
  return (
    <label className="block text-sm text-gray-300">
      Cantidad máxima por pallet
      <input
        type="number"
        required
        min={1}
        max={9999}
        step={1}
        value={form.maximo}
        onChange={e => onChange({ maximo: e.target.value })}
        className={CONFIG_INPUT_CLASS}
      />
      <span className="mt-1 block text-xs text-gray-400">
        Límite de cajas o barriles por pallet al ingresar o editar. Los pallets ya registrados no cambian.
      </span>
    </label>
  );
}

function CervezaFields({ form, saving, onChange }: FieldUpdaterProps) {
  const colorOptions = getColorOptions(form);
  return (
    <>
      <div className="text-sm text-gray-300">
        <label id="cerveza-color-label">Color</label>
        <Select value={form.color} onValueChange={color => onChange({ color })} disabled={saving}>
          <SelectTrigger aria-labelledby="cerveza-color-label" className="mt-2 bg-[#111111] border-[#363636] text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-[#1a1a1a] text-white border-[#363636]">
            {colorOptions.map(c => (
              <SelectItem key={c.color} value={c.color}>
                <span className="inline-flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full border border-white/30" style={{ backgroundColor: c.color }} />
                  {c.nombre}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <label className="block text-sm text-gray-300">
        Vida útil (días)
        <input
          type="number"
          required
          min={1}
          max={2147483647}
          step={1}
          value={form.vidaUtil}
          onChange={e => onChange({ vidaUtil: e.target.value })}
          className={CONFIG_INPUT_CLASS}
        />
      </label>
      <label className="block text-sm text-gray-300">
        Máximo fuera de cámara (horas)
        <input
          type="number"
          required
          min={1}
          max={2147483647}
          step={1}
          value={form.horas}
          onChange={e => onChange({ horas: e.target.value })}
          className={CONFIG_INPUT_CLASS}
        />
      </label>
      <p className="text-xs text-gray-400">
        Cambiar la vida útil no modifica las fechas de vencimiento de pallets ya registrados.
      </p>
    </>
  );
}

function AlertaFields({ form, onChange }: Omit<FieldUpdaterProps, 'saving'>) {
  const umbralLabel = form.tipo === 'VENCIMIENTO'
    ? 'Anticipación al vencimiento (días)'
    : 'Umbral de stock (unidades)';

  return (
    <>
      <label className="block text-sm text-gray-300">
        Tipo de alerta
        <span className="mt-2 flex items-center bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-3 py-2.5 focus-within:border-amber-500">
          <select
            value={form.tipo}
            onChange={e => onChange({ tipo: e.target.value as AlertaConfig['tipo'] })}
            className="w-full bg-transparent text-white text-sm focus:outline-none"
          >
            {Object.entries(ALERTA_TIPOS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </span>
      </label>
      {form.tipo === 'ORDEN' ? (
        <label className="block text-sm text-gray-300">
          Orden de salida
          <select
            value={form.orden}
            onChange={e => onChange({ orden: e.target.value as AlertaConfig['orden'] })}
            className={CONFIG_INPUT_CLASS}
          >
            <option value="FEFO">FEFO — Primero en vencer</option>
            <option value="FIFO">FIFO — Primero en ingresar</option>
          </select>
        </label>
      ) : (
        <label className="block text-sm text-gray-300">
          {umbralLabel}
          <input
            type="number"
            required
            min={0}
            max={2147483647}
            step={1}
            value={form.valor}
            onChange={e => onChange({ valor: e.target.value })}
            className={CONFIG_INPUT_CLASS}
          />
        </label>
      )}
    </>
  );
}

interface EntityFieldsProps extends FieldUpdaterProps {
  tipo: ConfigEditorTarget['tipo'];
}

function EntityFields({ tipo, form, saving, onChange }: EntityFieldsProps) {
  if (tipo === 'envase') return <EnvaseFields form={form} onChange={onChange} />;
  if (tipo === 'cerveza') return <CervezaFields form={form} saving={saving} onChange={onChange} />;
  return <AlertaFields form={form} onChange={onChange} />;
}

interface EditorFooterProps {
  saving: boolean;
  error: string;
  onClose: () => void;
}

function EditorFooter({ saving, error, onClose }: EditorFooterProps) {
  return (
    <>
      {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
      <div className="flex justify-end gap-3 pt-4 border-t border-[#2a2a2a]">
        <button type="button" onClick={onClose} className={CONFIG_SECONDARY_BTN}>Cancelar</button>
        <button type="submit" className={CONFIG_PRIMARY_BTN}>
          {saving && <Loader2 size={16} className="animate-spin" />}
          {saving ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </div>
    </>
  );
}

interface ConfigEditorDialogProps {
  editor: ConfigEditorTarget;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function ConfigEditorDialog({ editor, onClose, onSaved }: ConfigEditorDialogProps) {
  const [form, setForm] = useState<EditorFormState>(() => getInitialEditorState(editor));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const updateForm = (patch: Partial<EditorFormState>) => {
    setForm(prev => ({ ...prev, ...patch }));
  };

  const handleOpenChange = (open: boolean) => {
    if (!open && !saving) onClose();
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setError('');
    setSaving(true);
    try {
      await persistEditorChanges(editor, form);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo guardar.';
      setError(message);
      notify.error(`Falló el guardado de ${editor.tipo}: ${message}`);
      setSaving(false);
      return;
    }
    notify.configuracion(getSaveToastTitle(editor), form.nombre.trim());
    setSaving(false);
    await onSaved();
  }

  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent className="bg-[#1a1a1a] border-[#2a2a2a] text-white rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogTitle className="flex items-center gap-2">
          <Settings size={18} className="text-amber-400" />
          {getEditorTitle(editor)}
        </DialogTitle>
        <DialogDescription className="text-gray-400">
          Completa los datos y guarda los cambios.
        </DialogDescription>
        <form onSubmit={submit} aria-busy={saving}>
          <fieldset disabled={saving} className="space-y-4">
            <label className="block text-sm text-gray-300">
              Nombre
              <input
                autoFocus
                required
                maxLength={100}
                value={form.nombre}
                onChange={e => updateForm({ nombre: e.target.value })}
                className={CONFIG_INPUT_CLASS}
              />
            </label>
            <EntityFields tipo={editor.tipo} form={form} saving={saving} onChange={updateForm} />
            {editor.row && (
              <label className="flex items-center gap-2 text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={form.activo}
                  onChange={e => updateForm({ activo: e.target.checked })}
                  className="accent-amber-500 w-4 h-4"
                />
                Registro activo
              </label>
            )}
            <EditorFooter saving={saving} error={error} onClose={onClose} />
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  );
}
