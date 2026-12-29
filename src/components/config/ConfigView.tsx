'use client';

import { useState, type ReactNode } from 'react';
import useSWR, { mutate, type KeyedMutator } from 'swr';
import { Bell, Beer, Loader2, Package, Pencil, Plus, Settings, ShieldCheck } from 'lucide-react';
import { COLORES_CERVEZA_KEY } from '@/hooks/useColoresCerveza';
import { BODEGA2_STOCK_KEY } from '@/lib/account-inventory-api';
import { notify } from '@/lib/notifications';
import { ALERTAS_STOCK_KEY, configApi, type AlertaConfig, type CargoPermisos, type Cerveza, type Envase, type PermisoItem } from '@/lib/config-api';
import {
  ALERTA_TIPOS,
  CONFIG_CELL_CLASS,
  CONFIG_PRIMARY_BTN,
  CONFIG_SECONDARY_BTN,
  ConfigEditorTarget,
  StatusTarget,
  formatAlertaAlcance,
  formatAlertaUmbral,
  getColorLabel,
  getStatusTargetName,
  getStatusToastTitle,
} from './configHelpers';
import { ConfigEditorDialog, ConfigStatusDialog } from './ConfigEditorDialog';
import { CargoPermisosDialog } from './CargoPermisosDialog';

interface SectionProps {
  title: string;
  description: string;
  icon: ReactNode;
  action: ReactNode;
  children: ReactNode;
}

function Section({ title, description, icon, action, children }: SectionProps) {
  return (
    <section className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-hidden">
      <div className="p-4 border-b border-[#2a2a2a] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="text-amber-400 mt-0.5">{icon}</span>
          <div>
            <h3 className="text-white font-semibold text-sm">{title}</h3>
            <p className="text-gray-400 text-xs mt-1">{description}</p>
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Table({ title, headers, children }: { title: string; headers: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table aria-label={title} className="w-full text-left">
        <thead className="bg-[#151515] text-gray-400 text-xs">
          <tr>
            {headers.map(header => (
              <th key={header} scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#2a2a2a]">{children}</tbody>
      </table>
    </div>
  );
}

interface StateProps {
  loading: boolean;
  error: unknown;
  empty: boolean;
  retry: () => void;
}

function State({ loading, error, empty, retry }: StateProps) {
  if (error) {
    const message = error instanceof Error ? error.message : 'No se pudieron cargar los datos.';
    return (
      <div role="alert" className="p-4 text-red-400 text-sm">
        {message}
        <button onClick={retry} className={`${CONFIG_SECONDARY_BTN} ml-3`}>Reintentar</button>
      </div>
    );
  }
  if (loading) {
    return (
      <p role="status" className="p-4 text-gray-400 text-sm flex items-center gap-2">
        <Loader2 size={16} className="animate-spin" />
        Cargando registros…
      </p>
    );
  }
  if (empty) {
    return <p className="p-4 text-gray-400 text-sm">Aún no hay registros. Agrega el primero con el botón superior.</p>;
  }
  return null;
}

interface StatusToggleProps {
  active: boolean;
  label: string;
  onClick: () => void;
  disabled: boolean;
}

function Status({ active, label, onClick, disabled }: StatusToggleProps) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={active}
        aria-label={`Estado de ${label}`}
        disabled={disabled}
        onClick={onClick}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:opacity-50 ${active ? 'bg-amber-600' : 'bg-gray-600'}`}
      >
        <span className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${active ? 'translate-x-6' : 'translate-x-1'}`} />
      </button>
      <span className={active ? 'text-emerald-400' : 'text-gray-400'}>{active ? 'Activo' : 'Inactivo'}</span>
    </div>
  );
}

function Edit({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className={CONFIG_SECONDARY_BTN} aria-label={`Editar ${label}`} onClick={onClick}>
      <Pencil size={14} />
      Editar
    </button>
  );
}

interface StatusMutators {
  envases: KeyedMutator<Envase[]>;
  cervezas: KeyedMutator<Cerveza[]>;
  alertas: KeyedMutator<AlertaConfig[]>;
}

const applyStatusChange = async (target: StatusTarget, mutators: StatusMutators): Promise<void> => {
  const activo = !target.row.activo;
  if (target.tipo === 'envase') {
    const updated = await configApi.estadoEnvase(target.row.idEnvase, activo);
    await mutators.envases(rows => rows?.map(r => (r.idEnvase === updated.idEnvase ? updated : r)), { revalidate: false });
    await Promise.all([mutate('config/envases-activos'), mutate(BODEGA2_STOCK_KEY)]);
    return;
  }
  if (target.tipo === 'cerveza') {
    const updated = await configApi.estadoCerveza(target.row.idCerveza, activo);
    await mutators.cervezas(rows => rows?.map(r => (r.idCerveza === updated.idCerveza ? updated : r)), { revalidate: false });
    await mutate('config/cervezas-activas');
    return;
  }
  const updated = await configApi.estadoAlerta(target.row.clave, activo);
  await mutators.alertas(rows => rows?.map(r => (r.clave === updated.clave ? updated : r)), { revalidate: false });
  await mutate(ALERTAS_STOCK_KEY);
};

interface PermisosSectionProps {
  permisos?: PermisoItem[];
  cargos?: CargoPermisos[];
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  onNewCargo: () => void;
  onEditCargo: (cargo: CargoPermisos) => void;
}

function PermisosSection({
  permisos,
  cargos,
  isLoading,
  error,
  onRetry,
  onNewCargo,
  onEditCargo,
}: PermisosSectionProps) {
  const cols = permisos ?? [];
  return (
    <Section
      title="Permisos de usuarios"
      description="Vista general de permisos por cargo. Usa «Editar» para modificarlos y evitar cambios accidentales; las sesiones afectadas se recalculan automáticamente."
      icon={<ShieldCheck size={18} />}
      action={
        <button
          type="button"
          disabled={isLoading || Boolean(error) || cols.length === 0}
          onClick={onNewCargo}
          className={CONFIG_PRIMARY_BTN}
        >
          <Plus size={16} />
          Nuevo cargo
        </button>
      }
    >
      <Table title="Permisos por cargo" headers={['Cargo', ...cols.map(p => p.nombrePermiso), 'Editar']}>
        {cargos?.map(cargo => (
          <tr key={cargo.idTipoUsuario}>
            <th scope="row" className={`${CONFIG_CELL_CLASS} font-medium whitespace-nowrap`}>
              <div>
                <span className="text-white">{cargo.nombreTipo}</span>
                <span className="block text-[11px] text-gray-500 font-normal">
                  {cargo.usuariosCount} {cargo.usuariosCount === 1 ? 'usuario' : 'usuarios'}
                </span>
              </div>
            </th>
            {cols.map(permiso => {
              const checked = cargo.permisosIds.includes(permiso.idPermiso);
              return (
                <td key={permiso.idPermiso} className={CONFIG_CELL_CLASS}>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled
                    readOnly
                    aria-label={`${cargo.nombreTipo}: ${permiso.nombrePermiso}`}
                    title="Usa el botón Editar para modificar los permisos de este cargo"
                    className="w-4 h-4 accent-amber-500 cursor-not-allowed opacity-85"
                  />
                </td>
              );
            })}
            <td className={CONFIG_CELL_CLASS}>
              <button
                type="button"
                onClick={() => onEditCargo(cargo)}
                className={CONFIG_SECONDARY_BTN}
                aria-label={`Editar permisos de ${cargo.nombreTipo}`}
              >
                <Pencil size={14} />
                Editar
              </button>
            </td>
          </tr>
        ))}
      </Table>
      <State loading={isLoading} error={error} empty={!cargos?.length} retry={onRetry} />
    </Section>
  );
}

const refreshCatalog = async (kind: ConfigEditorTarget['tipo'], mutators: StatusMutators): Promise<void> => {
  try {
    if (kind === 'envase') await Promise.all([mutators.envases(), mutate('config/envases-activos'), mutate(BODEGA2_STOCK_KEY)]);
    if (kind === 'cerveza') await Promise.all([mutators.cervezas(), mutate(COLORES_CERVEZA_KEY), mutate('config/cervezas-activas')]);
    if (kind === 'alerta') await Promise.all([mutators.alertas(), mutate(ALERTAS_STOCK_KEY)]);
  } catch {
    notify.error('Los cambios se guardaron, pero falló la actualización de la lista. Usa Reintentar.');
  }
};

interface CatalogTableSectionProps<T> {
  title: string;
  description: string;
  icon: ReactNode;
  newLabel: string;
  headers: string[];
  rows?: T[];
  isLoading: boolean;
  error: unknown;
  savingStatus: boolean;
  getKey: (row: T) => string | number;
  getRowLabel: (row: T) => string;
  getActivo: (row: T) => boolean;
  renderCells: (row: T) => ReactNode;
  onRetry: () => void;
  onNew: () => void;
  onEdit: (row: T) => void;
  onToggleStatus: (row: T) => void;
  banner?: ReactNode;
}

function CatalogTableSection<T>({
  title,
  description,
  icon,
  newLabel,
  headers,
  rows,
  isLoading,
  error,
  savingStatus,
  getKey,
  getRowLabel,
  getActivo,
  renderCells,
  onRetry,
  onNew,
  onEdit,
  onToggleStatus,
  banner,
}: CatalogTableSectionProps<T>) {
  return (
    <Section
      title={title}
      description={description}
      icon={icon}
      action={<button className={CONFIG_PRIMARY_BTN} onClick={onNew}><Plus size={16} />{newLabel}</button>}
    >
      {banner}
      <Table title={title} headers={[...headers, 'Estado', 'Editar']}>
        {rows?.map(row => {
          const label = getRowLabel(row);
          return (
            <tr key={getKey(row)}>
              {renderCells(row)}
              <td className={CONFIG_CELL_CLASS}>
                <Status active={getActivo(row)} label={label} disabled={savingStatus} onClick={() => onToggleStatus(row)} />
              </td>
              <td className={CONFIG_CELL_CLASS}>
                <Edit label={label} onClick={() => onEdit(row)} />
              </td>
            </tr>
          );
        })}
      </Table>
      <State loading={isLoading} error={error} empty={!rows?.length} retry={onRetry} />
    </Section>
  );
}

const renderEnvaseCells = (row: Envase) => (
  <>
    <td className={CONFIG_CELL_CLASS}>{row.nombreEnvase}</td>
    <td className={CONFIG_CELL_CLASS}>{row.cantidadMaxima}</td>
  </>
);

const renderCervezaCells = (row: Cerveza) => (
  <>
    <td className={CONFIG_CELL_CLASS}>{row.nombreCerveza}</td>
    <td className={CONFIG_CELL_CLASS}>
      <span className="inline-flex items-center gap-2">
        <span className="w-4 h-4 rounded-full border border-white/30" style={{ backgroundColor: row.color }} />
        {getColorLabel(row)}
      </span>
    </td>
    <td className={CONFIG_CELL_CLASS}>{row.vidaUtil} días</td>
    <td className={CONFIG_CELL_CLASS}>{row.horasMaxFueraACamara} horas</td>
  </>
);

const renderAlertaCells = (row: AlertaConfig) => (
  <>
    <td className={CONFIG_CELL_CLASS}>{row.nombre}</td>
    <td className={CONFIG_CELL_CLASS}>{ALERTA_TIPOS[row.tipo]}</td>
    <td className={CONFIG_CELL_CLASS}>{formatAlertaAlcance(row)}</td>
    <td className={CONFIG_CELL_CLASS}><span className="text-amber-400">{formatAlertaUmbral(row)}</span></td>
  </>
);

function ConfigHeader() {
  return (
    <div>
      <div className="flex items-center gap-2.5 mb-1">
        <div className="w-9 h-9 rounded-lg bg-amber-600/20 border border-amber-500/40 flex items-center justify-center flex-shrink-0">
          <Settings size={20} className="text-amber-400" aria-hidden="true" />
        </div>
        <h2
          className="text-white text-xl sm:text-2xl font-semibold uppercase tracking-wider"
          style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}
        >
          Configuración
        </h2>
      </div>
      <p className="text-gray-400 text-sm">Permisos, catálogos y tipos de alertas del sistema</p>
    </div>
  );
}

interface ConfigDialogsProps {
  statusTarget: StatusTarget | null;
  savingStatus: boolean;
  statusError: string;
  editor: ConfigEditorTarget | null;
  cervezas?: Cerveza[];
  envases?: Envase[];
  onCloseStatus: () => void;
  onConfirmStatus: () => void;
  onCloseEditor: () => void;
  onSavedEditor: (tipo: ConfigEditorTarget['tipo']) => Promise<void>;
}

function ConfigDialogs({
  statusTarget,
  savingStatus,
  statusError,
  editor,
  cervezas,
  envases,
  onCloseStatus,
  onConfirmStatus,
  onCloseEditor,
  onSavedEditor,
}: ConfigDialogsProps) {
  return (
    <>
      {statusTarget && (
        <ConfigStatusDialog
          target={statusTarget}
          saving={savingStatus}
          error={statusError}
          onClose={onCloseStatus}
          onConfirm={onConfirmStatus}
        />
      )}
      {editor && (
        <ConfigEditorDialog
          editor={editor}
          cervezas={cervezas}
          envases={envases}
          onClose={onCloseEditor}
          onSaved={() => onSavedEditor(editor.tipo)}
        />
      )}
    </>
  );
}

export function ConfigView() {
  const permisosMatrix = useSWR('config/permisos', configApi.permisos);
  const envases = useSWR('config/envases', configApi.envases);
  const cervezas = useSWR('config/cervezas', configApi.cervezas);
  const alertas = useSWR('config/alertas', configApi.alertas);
  const [editor, setEditor] = useState<ConfigEditorTarget | null>(null);
  const [cargoModal, setCargoModal] = useState<{ open: true; cargo: CargoPermisos | null } | null>(null);
  const [statusTarget, setStatusTarget] = useState<StatusTarget | null>(null);
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusError, setStatusError] = useState('');

  const mutators: StatusMutators = {
    envases: envases.mutate,
    cervezas: cervezas.mutate,
    alertas: alertas.mutate,
  };

  const saved = async (kind: ConfigEditorTarget['tipo']) => {
    setEditor(null);
    await refreshCatalog(kind, mutators);
  };

  const handleCargoSaved = async () => {
    setCargoModal(null);
    await Promise.all([
      permisosMatrix.mutate(),
      mutate('/auth/me'),
      mutate('/pallets/permisos'),
      mutate('usuarios/cargos'),
    ]);
  };

  const openStatus = (target: StatusTarget) => {
    setStatusError('');
    setStatusTarget(target);
  };

  const confirmStatus = async () => {
    if (!statusTarget || savingStatus) return;
    setSavingStatus(true);
    setStatusError('');
    try {
      await applyStatusChange(statusTarget, mutators);
      notify.configuracion(getStatusToastTitle(statusTarget), getStatusTargetName(statusTarget));
      setStatusTarget(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo cambiar el estado.';
      setStatusError(message);
      notify.error(`Falló el cambio de estado: ${message}`);
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-7xl space-y-6">
      <ConfigHeader />
      <PermisosSection
        permisos={permisosMatrix.data?.permisos}
        cargos={permisosMatrix.data?.cargos}
        isLoading={permisosMatrix.isLoading}
        error={permisosMatrix.error}
        onRetry={() => void permisosMatrix.mutate()}
        onNewCargo={() => setCargoModal({ open: true, cargo: null })}
        onEditCargo={cargo => setCargoModal({ open: true, cargo })}
      />

      <CatalogTableSection
        title="Tipos de envase"
        description="Administra los envases registrados en la base de datos."
        icon={<Package size={18} />}
        newLabel="Nuevo envase"
        headers={['Envase', 'Máx. por pallet']}
        rows={envases.data}
        isLoading={envases.isLoading}
        error={envases.error}
        savingStatus={savingStatus}
        getKey={r => r.idEnvase}
        getRowLabel={r => r.nombreEnvase}
        getActivo={r => r.activo}
        renderCells={renderEnvaseCells}
        onRetry={() => void envases.mutate()}
        onNew={() => setEditor({ tipo: 'envase' })}
        onEdit={row => setEditor({ tipo: 'envase', row })}
        onToggleStatus={row => openStatus({ tipo: 'envase', row })}
      />

      <CatalogTableSection
        title="Tipos de cerveza"
        description="Vida útil y tiempo máximo fuera de cámara para cada cerveza."
        icon={<Beer size={18} />}
        newLabel="Nueva cerveza"
        headers={['Cerveza', 'Colores', 'Vida útil', 'Máx. fuera de cámara']}
        rows={cervezas.data}
        isLoading={cervezas.isLoading}
        error={cervezas.error}
        savingStatus={savingStatus}
        getKey={r => r.idCerveza}
        getRowLabel={r => r.nombreCerveza}
        getActivo={r => r.activo}
        renderCells={renderCervezaCells}
        onRetry={() => void cervezas.mutate()}
        onNew={() => setEditor({ tipo: 'cerveza' })}
        onEdit={row => setEditor({ tipo: 'cerveza', row })}
        onToggleStatus={row => openStatus({ tipo: 'cerveza', row })}
      />

      <CatalogTableSection
        title="Tipos de alertas"
        description="Configura alertas de stock mínimo o máximo por estilo, envase o ambos; se muestran automáticamente en Alertas y el Panel Principal."
        icon={<Bell size={18} />}
        newLabel="Nueva alerta de stock"
        headers={['Alerta', 'Tipo', 'Aplica a', 'Umbral']}
        rows={alertas.data}
        isLoading={alertas.isLoading}
        error={alertas.error}
        savingStatus={savingStatus}
        getKey={r => r.clave}
        getRowLabel={r => r.nombre}
        getActivo={r => r.activo}
        renderCells={renderAlertaCells}
        onRetry={() => void alertas.mutate()}
        onNew={() => setEditor({ tipo: 'alerta' })}
        onEdit={row => setEditor({ tipo: 'alerta', row })}
        onToggleStatus={row => openStatus({ tipo: 'alerta', row })}
        banner={
          <div className="px-4 py-3 bg-[#151515] border-b border-[#2a2a2a] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-gray-300">
            <span className="font-semibold text-amber-400">Reglas fijas activas:</span>
            <span>• <strong>Vencimiento (FEFO):</strong> Crítico ≤ 7 días · Preventivo ≤ 14 días</span>
            <span>• <strong>Orden FIFO y Patio:</strong> Pop-up al mover/despachar + límite fuera de frío por estilo</span>
          </div>
        }
      />

      <ConfigDialogs
        statusTarget={statusTarget}
        savingStatus={savingStatus}
        statusError={statusError}
        editor={editor}
        cervezas={cervezas.data}
        envases={envases.data}
        onCloseStatus={() => setStatusTarget(null)}
        onConfirmStatus={confirmStatus}
        onCloseEditor={() => setEditor(null)}
        onSavedEditor={saved}
      />

      {cargoModal && permisosMatrix.data && (
        <CargoPermisosDialog
          cargo={cargoModal.cargo}
          permisos={permisosMatrix.data.permisos}
          onClose={() => setCargoModal(null)}
          onSaved={handleCargoSaved}
        />
      )}
    </div>
  );
}
