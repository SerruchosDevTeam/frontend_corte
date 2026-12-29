'use client';

import { useState, type FormEvent } from 'react';
import { Loader2, Lock, ShieldCheck } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { configApi, type CargoPermisos, type PermisoItem } from '@/lib/config-api';
import { notify } from '@/lib/notifications';
import { CONFIG_INPUT_CLASS, CONFIG_PRIMARY_BTN, CONFIG_SECONDARY_BTN } from './configHelpers';

const PERMISOS_OBLIGATORIOS_JEFE = new Set(['Administrar usuarios', 'Configuración']);

interface CargoPermisosDialogProps {
  cargo: CargoPermisos | null;
  permisos: PermisoItem[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function CargoPermisosDialog({ cargo, permisos, onClose, onSaved }: CargoPermisosDialogProps) {
  const esEdicion = Boolean(cargo);
  const esJefe = Boolean(cargo?.esJefePlanta);
  const [nombreTipo, setNombreTipo] = useState(cargo?.nombreTipo ?? '');
  const [seleccionados, setSeleccionados] = useState<Set<number>>(
    () => new Set(cargo ? cargo.permisosIds : permisos.slice(0, 2).map(p => p.idPermiso)),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const esBloqueado = (permiso: PermisoItem) =>
    esJefe && PERMISOS_OBLIGATORIOS_JEFE.has(permiso.nombrePermiso);

  const togglePermiso = (permiso: PermisoItem) => {
    if (esBloqueado(permiso)) return;
    setSeleccionados(prev => {
      const next = new Set(prev);
      if (next.has(permiso.idPermiso)) next.delete(permiso.idPermiso);
      else next.add(permiso.idPermiso);
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const trimmed = nombreTipo.trim();
    if (!trimmed) {
      setError('Ingrese un nombre para el cargo.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const permisosIds = Array.from(seleccionados);
      if (cargo) {
        const updated = await configApi.actualizarPermisosCargo(cargo.idTipoUsuario, {
          ...(esJefe ? {} : { nombreTipo: trimmed }),
          permisosIds,
        });
        const afectados = updated.usuariosAfectados ?? updated.usuariosCount;
        const detalle = afectados > 0
          ? `${trimmed} · Sesiones de ${afectados} ${afectados === 1 ? 'empleado afectado recalculadas' : 'empleados afectados recalculadas'}`
          : trimmed;
        notify.configuracion('Permisos actualizados', detalle);
      } else {
        await configApi.crearCargo({ nombreTipo: trimmed, permisosIds });
        notify.configuracion('Cargo creado', trimmed);
      }
      await onSaved();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudieron guardar los permisos.';
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={open => { if (!open && !saving) onClose(); }}>
      <DialogContent className="bg-[#1a1a1a] border-[#2a2a2a] text-white rounded-2xl sm:max-w-lg max-h-[90vh] overflow-y-auto" aria-busy={saving}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-600/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
            <ShieldCheck size={20} />
          </div>
          <div>
            <DialogTitle className="text-lg">
              {esEdicion ? `Editar permisos · ${cargo!.nombreTipo}` : 'Nuevo cargo'}
            </DialogTitle>
            <DialogDescription className="text-gray-400 text-xs mt-0.5">
              {esEdicion
                ? 'Selecciona qué acciones y secciones puede utilizar este cargo.'
                : 'Define el nombre del nuevo cargo y sus permisos iniciales.'}
            </DialogDescription>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <label className="block text-sm text-gray-300">
            Nombre del cargo
            <input
              type="text"
              required
              maxLength={100}
              value={nombreTipo}
              disabled={saving || esJefe}
              onChange={e => setNombreTipo(e.target.value)}
              placeholder="Ej.: Supervisor de turno"
              className={`${CONFIG_INPUT_CLASS} disabled:opacity-60 disabled:cursor-not-allowed`}
            />
            {esJefe && (
              <span className="mt-1 block text-xs text-gray-400">
                El cargo principal «Jefe de Planta» no puede renombrarse.
              </span>
            )}
          </label>

          <div>
            <p className="text-sm text-gray-300 mb-2">Permisos habilitados</p>
            <div className="space-y-2">
              {permisos.map(permiso => {
                const checked = seleccionados.has(permiso.idPermiso);
                const locked = esBloqueado(permiso);
                return (
                  <label
                    key={permiso.idPermiso}
                    className={`flex items-start gap-3 p-3 rounded-xl border transition-colors ${
                      checked
                        ? 'bg-amber-500/10 border-amber-500/40'
                        : 'bg-[#121212] border-[#2a2a2a] hover:border-[#3a3a3a]'
                    } ${locked ? 'opacity-80 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={saving || locked}
                      onChange={() => togglePermiso(permiso)}
                      className="mt-0.5 w-4 h-4 accent-amber-500 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-white">{permiso.nombrePermiso}</span>
                        {locked && (
                          <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                            <Lock size={10} />
                            Obligatorio
                          </span>
                        )}
                      </div>
                      {permiso.descripcion && (
                        <p className="text-xs text-gray-400 mt-0.5">{permiso.descripcion}</p>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}

          <div className="pt-4 border-t border-[#2a2a2a] flex justify-end gap-3">
            <button type="button" disabled={saving} onClick={onClose} className={CONFIG_SECONDARY_BTN}>
              Cancelar
            </button>
            <button type="submit" disabled={saving} className={CONFIG_PRIMARY_BTN}>
              {saving && <Loader2 size={15} className="animate-spin" />}
              {saving ? 'Guardando…' : esEdicion ? 'Guardar permisos' : 'Crear cargo'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
