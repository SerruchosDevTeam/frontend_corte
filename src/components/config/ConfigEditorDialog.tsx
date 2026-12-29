'use client';

import { useState, type FormEvent } from 'react';
import { Bell, BellOff, Beer, CircleCheck, CircleX, Loader2, PackageCheck, PackageX, Settings } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { AlertaConfig, Cerveza, Envase } from '@/lib/config-api';
import { notify } from '@/lib/notifications';
import {
  ALERTA_STOCK_TIPOS,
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

function AlertaFields({
  form,
  onChange,
  cervezas = [],
  envases = [],
}: Omit<FieldUpdaterProps, 'saving'> & { cervezas?: Cerveza[]; envases?: Envase[] }) {
  const esStock = form.tipo === 'STOCK_MINIMO' || form.tipo === 'STOCK_MAXIMO';
  const opcionesTipo = esStock
    ? Object.entries(ALERTA_STOCK_TIPOS)
    : Object.entries(ALERTA_TIPOS);
  const umbralLabel = form.tipo === 'VENCIMIENTO'
    ? 'Anticipación al vencimiento (días)'
    : form.tipo === 'STOCK_MINIMO'
      ? 'Stock mínimo (pallets)'
      : 'Stock máximo (pallets)';

  const cervezasOpciones = cervezas.filter(c => c.activo || String(c.idCerveza) === form.idCerveza);
  const envasesOpciones = envases.filter(e => e.activo || String(e.idEnvase) === form.idEnvase);
  const cervezaSel = cervezas.find(c => String(c.idCerveza) === form.idCerveza)?.nombreCerveza;
  const envaseSel = envases.find(e => String(e.idEnvase) === form.idEnvase)?.nombreEnvase;
  const alcanceTexto = cervezaSel && envaseSel
    ? `${cervezaSel} en ${envaseSel}`
    : cervezaSel
      ? `${cervezaSel} (todos los envases)`
      : envaseSel
        ? `${envaseSel} (todos los estilos)`
        : 'todo el inventario activo';

  return (
    <>
      <label className="block text-sm text-gray-300">
        Tipo de alerta
        <select
          value={form.tipo}
          onChange={e => onChange({ tipo: e.target.value as AlertaConfig['tipo'] })}
          className={CONFIG_INPUT_CLASS}
        >
          {opcionesTipo.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>

      {esStock && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block text-sm text-gray-300">
            Estilo de cerveza
            <select
              value={form.idCerveza}
              onChange={e => onChange({ idCerveza: e.target.value })}
              className={CONFIG_INPUT_CLASS}
            >
              <option value="">Todos los estilos</option>
              {cervezasOpciones.map(c => (
                <option key={c.idCerveza} value={String(c.idCerveza)}>
                  {c.nombreCerveza}{!c.activo ? ' (inactiva)' : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm text-gray-300">
            Tipo de envase
            <select
              value={form.idEnvase}
              onChange={e => onChange({ idEnvase: e.target.value })}
              className={CONFIG_INPUT_CLASS}
            >
              <option value="">Todos los envases</option>
              {envasesOpciones.map(e => (
                <option key={e.idEnvase} value={String(e.idEnvase)}>
                  {e.nombreEnvase}{!e.activo ? ' (inactivo)' : ''}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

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
            min={esStock ? 1 : 0}
            max={2147483647}
            step={1}
            value={form.valor}
            onChange={e => onChange({ valor: e.target.value })}
            className={CONFIG_INPUT_CLASS}
          />
        </label>
      )}

      {esStock && (
        <p className="rounded-lg bg-[#111111] border border-[#2a2a2a] px-3 py-2 text-xs text-gray-300">
          Avisará en <strong className="text-amber-400">Alertas</strong> cuando el stock activo (Cámara + Patio + Bodega 2) de{' '}
          <strong className="text-white">{alcanceTexto}</strong>{' '}
          {form.tipo === 'STOCK_MINIMO' ? 'baje de' : 'supere'}{' '}
          <strong className="text-white">{form.valor || '0'} {Number(form.valor) === 1 ? 'pallet' : 'pallets'}</strong>.
        </p>
      )}
    </>
  );
}

interface EntityFieldsProps extends FieldUpdaterProps {
  tipo: ConfigEditorTarget['tipo'];
  cervezas?: Cerveza[];
  envases?: Envase[];
}

function EntityFields({ tipo, form, saving, onChange, cervezas, envases }: EntityFieldsProps) {
  if (tipo === 'envase') return <EnvaseFields form={form} onChange={onChange} />;
  if (tipo === 'cerveza') return <CervezaFields form={form} saving={saving} onChange={onChange} />;
  return <AlertaFields form={form} onChange={onChange} cervezas={cervezas} envases={envases} />;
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
  cervezas?: Cerveza[];
  envases?: Envase[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function ConfigEditorDialog({ editor, cervezas, envases, onClose, onSaved }: ConfigEditorDialogProps) {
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
            <EntityFields
              tipo={editor.tipo}
              form={form}
              saving={saving}
              onChange={updateForm}
              cervezas={cervezas}
              envases={envases}
            />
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
