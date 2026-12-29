import { COLORES_CERVEZA, colorPredeterminado } from '@/lib/colores-cerveza';
import { configApi, type AlertaConfig, type Cerveza, type Envase } from '@/lib/config-api';

export const CONFIG_PRIMARY_BTN =
  'inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium disabled:opacity-40';
export const CONFIG_SECONDARY_BTN =
  'inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#363636] text-gray-300 hover:bg-[#292929] text-sm disabled:opacity-40 disabled:cursor-not-allowed';
export const CONFIG_INPUT_CLASS =
  'mt-2 w-full bg-[#111111] border border-[#363636] rounded-lg px-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-amber-600';
export const CONFIG_CELL_CLASS = 'px-4 py-3.5 text-sm text-gray-300';

export const ALERTA_TIPOS: Record<AlertaConfig['tipo'], string> = {
  STOCK_MINIMO: 'Stock mínimo',
  STOCK_MAXIMO: 'Stock máximo',
  VENCIMIENTO: 'Vencimiento',
  ORDEN: 'FEFO / Orden',
};

export const ALERTA_STOCK_TIPOS: Record<'STOCK_MINIMO' | 'STOCK_MAXIMO', string> = {
  STOCK_MINIMO: 'Stock mínimo (avisa si hay muy poco)',
  STOCK_MAXIMO: 'Stock máximo (avisa si hay demasiado)',
};

export const PERMISOS_COLS = [
  'Consultar inventario',
  'Ver cámara y alertas',
  'Ingresos y despachos',
  'Administrar usuarios',
  'Configuración',
];

export const CARGOS_ROWS = [
  'Jefe de Planta',
  'Ayudante',
  'Encargado de calidad',
  'Personal de reparto',
];

export type StatusTarget =
  | { tipo: 'envase'; row: Envase }
  | { tipo: 'cerveza'; row: Cerveza }
  | { tipo: 'alerta'; row: AlertaConfig };

export type ConfigEditorTarget =
  | { tipo: 'envase'; row?: Envase }
  | { tipo: 'cerveza'; row?: Cerveza }
  | { tipo: 'alerta'; row?: AlertaConfig };

export interface EditorFormState {
  nombre: string;
  color: string;
  activo: boolean;
  maximo: string;
  vidaUtil: string;
  horas: string;
  tipo: AlertaConfig['tipo'];
  valor: string;
  orden: AlertaConfig['orden'];
  idCerveza: string;
  idEnvase: string;
}

const ENTITY_LABELS: Record<StatusTarget['tipo'], string> = {
  envase: 'Envase',
  cerveza: 'Cerveza',
  alerta: 'Alerta',
};

const ENTITY_ARTICLES: Record<StatusTarget['tipo'], string> = {
  envase: 'el envase',
  cerveza: 'la cerveza',
  alerta: 'la alerta',
};

const getGenderSuffix = (target: { tipo: StatusTarget['tipo'] }): string =>
  target.tipo === 'envase' ? 'o' : 'a';

export const getStatusTargetName = (target: StatusTarget): string => {
  if (target.tipo === 'envase') return target.row.nombreEnvase;
  if (target.tipo === 'cerveza') return target.row.nombreCerveza;
  return target.row.nombre;
};

export const getStatusToastTitle = (target: StatusTarget): string => {
  const nextActivo = !target.row.activo;
  const action = nextActivo ? 'activad' : 'desactivad';
  return `${ENTITY_LABELS[target.tipo]} ${action}${getGenderSuffix(target)}`;
};

export const getSaveToastTitle = (editor: ConfigEditorTarget): string => {
  const action = editor.row ? 'actualizad' : 'cread';
  return `${ENTITY_LABELS[editor.tipo]} ${action}${getGenderSuffix(editor)}`;
};

export const getEditorTitle = (editor: ConfigEditorTarget): string => {
  if (editor.row) return `Editar ${editor.tipo}`;
  const prefix = editor.tipo === 'envase' ? 'Nuevo' : 'Nueva';
  return `${prefix} ${editor.tipo}`;
};

export const getStatusDialogCopy = (target: StatusTarget) => {
  const isDeactivating = target.row.activo;
  const verb = isDeactivating ? 'desactivar' : 'activar';
  const name = getStatusTargetName(target);
  const title = `¿Seguro de ${verb} ${ENTITY_ARTICLES[target.tipo]} ${name}?`;
  const description = target.tipo === 'alerta'
    ? `La alerta quedará ${isDeactivating ? 'inactiva y dejará de evaluarse' : 'activa y se evaluará automáticamente'} en la vista de Alertas y el Panel Principal.`
    : `El tipo de ${target.tipo} quedará ${isDeactivating ? 'inactivo' : 'activo'} en el catálogo. Sus datos y los registros existentes se conservarán. Podrás cambiar su estado nuevamente cuando lo necesites.`;
  return { title, description };
};

export const formatAlertaAlcance = (row: Pick<AlertaConfig, 'tipo' | 'nombreCerveza' | 'nombreEnvase'>): string => {
  if (row.tipo === 'VENCIMIENTO' || row.tipo === 'ORDEN') return 'Regla fija del sistema';
  if (row.nombreCerveza && row.nombreEnvase) return `${row.nombreCerveza} · ${row.nombreEnvase}`;
  if (row.nombreCerveza) return `${row.nombreCerveza} · Todos los envases`;
  if (row.nombreEnvase) return `Todos los estilos · ${row.nombreEnvase}`;
  return 'Todo el inventario';
};

export const formatAlertaUmbral = (row: AlertaConfig): string => {
  if (row.tipo === 'ORDEN') {
    return row.orden === 'FEFO' ? 'FEFO · Primero en vencer' : 'FIFO · Primero en ingresar';
  }
  if (row.valor === null) return 'Sin configurar';
  if (row.tipo === 'VENCIMIENTO') return `${row.valor} ${row.valor === 1 ? 'día antes' : 'días antes'}`;
  return `${row.valor} ${row.valor === 1 ? 'pallet' : 'pallets'}`;
};

export const getColorLabel = (cerveza: Cerveza): string =>
  COLORES_CERVEZA.find(c => c.color === cerveza.color)?.nombre ?? cerveza.color;

export const getColorOptions = (state: EditorFormState) => {
  const exists = COLORES_CERVEZA.some(c => c.color === state.color);
  return exists ? COLORES_CERVEZA : [...COLORES_CERVEZA, { nombre: state.color, color: state.color }];
};

const envaseInitialState = (base: EditorFormState, row?: Envase): EditorFormState => ({
  ...base,
  nombre: row ? row.nombreEnvase : '',
  maximo: row ? String(row.cantidadMaxima) : '',
});

const cervezaInitialState = (base: EditorFormState, row?: Cerveza): EditorFormState => {
  if (!row) return { ...base, color: colorPredeterminado('') };
  return {
    ...base,
    nombre: row.nombreCerveza,
    color: row.color || colorPredeterminado(row.nombreCerveza),
    vidaUtil: String(row.vidaUtil),
    horas: String(row.horasMaxFueraACamara),
  };
};

const alertaInitialState = (base: EditorFormState, row?: AlertaConfig): EditorFormState => {
  if (!row) return base;
  return {
    ...base,
    nombre: row.nombre,
    tipo: row.tipo,
    valor: row.valor === null ? '' : String(row.valor),
    orden: row.orden,
    idCerveza: row.idCerveza != null ? String(row.idCerveza) : '',
    idEnvase: row.idEnvase != null ? String(row.idEnvase) : '',
  };
};

export const getInitialEditorState = (editor: ConfigEditorTarget): EditorFormState => {
  const base: EditorFormState = {
    nombre: '',
    color: COLORES_CERVEZA[0].color,
    activo: editor.row ? editor.row.activo : true,
    maximo: '',
    vidaUtil: '',
    horas: '',
    tipo: 'STOCK_MINIMO',
    valor: '',
    orden: 'FEFO',
    idCerveza: '',
    idEnvase: '',
  };

  if (editor.tipo === 'envase') return envaseInitialState(base, editor.row);
  if (editor.tipo === 'cerveza') return cervezaInitialState(base, editor.row);
  return alertaInitialState(base, editor.row);
};

export const persistEditorChanges = async (
  editor: ConfigEditorTarget,
  form: EditorFormState,
): Promise<void> => {
  const trimmedName = form.nombre.trim();
  if (editor.tipo === 'envase') {
    await configApi.guardarEnvase(
      { nombreEnvase: trimmedName, cantidadMaxima: Number(form.maximo), activo: form.activo },
      editor.row?.idEnvase,
    );
    return;
  }
  if (editor.tipo === 'cerveza') {
    await configApi.guardarCerveza(
      {
        nombreCerveza: trimmedName,
        color: form.color,
        activo: form.activo,
        vidaUtil: Number(form.vidaUtil),
        horasMaxFueraACamara: Number(form.horas),
      },
      editor.row?.idCerveza,
    );
    return;
  }
  const valor = form.tipo === 'ORDEN' ? null : Number(form.valor);
  const esStock = form.tipo === 'STOCK_MINIMO' || form.tipo === 'STOCK_MAXIMO';
  await configApi.guardarAlerta(
    {
      nombre: trimmedName,
      activo: form.activo,
      tipo: form.tipo,
      valor,
      orden: form.orden,
      idCerveza: esStock && form.idCerveza ? Number(form.idCerveza) : null,
      idEnvase: esStock && form.idEnvase ? Number(form.idEnvase) : null,
    },
    editor.row?.clave,
  );
};
