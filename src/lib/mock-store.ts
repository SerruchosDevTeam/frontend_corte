import { ActivityEntry, ConfigFIFO, CreatePalletDTO, Pallet, UpdatePalletDTO } from './types';
import { DEFAULT_CONFIG, TEMP_ALERTA, USUARIO_ACTUAL } from './constants';
import { initialActividad, initialPallets } from './mock-data';
import { aplicarMovimiento, insertarEnCelda, compactarTodasLasCeldas } from './apilado';

// Store en memoria para las API routes de desarrollo.
// Simula el backend Express mientras no exista; en producción el frontend
// apunta directo a NEXT_PUBLIC_API_URL y estas rutas no se usan.
// Se cuelga de globalThis para sobrevivir al HMR de Next.js en dev.

interface MockStore {
  pallets: Pallet[];
  actividad: ActivityEntry[];
  config: ConfigFIFO;
  temperatura: number;
}

const globalStore = globalThis as unknown as { __mockStore?: MockStore };

if (!globalStore.__mockStore) {
  globalStore.__mockStore = {
    pallets: [...initialPallets],
    actividad: [...initialActividad],
    config: DEFAULT_CONFIG,
    temperatura: 2.1,
  };
}

const store = globalStore.__mockStore;

const newId = () => Date.now().toString();

const prependActividad = (entry: Omit<ActivityEntry, 'id' | 'fechaHora' | 'usuario'> & { idSuffix?: string }) => {
  store.actividad.unshift({
    id: newId() + (entry.idSuffix ?? ''),
    tipo: entry.tipo,
    lote: entry.lote,
    estilo: entry.estilo,
    descripcion: entry.descripcion,
    cantidad: entry.cantidad,
    fechaHora: new Date().toISOString(),
    usuario: USUARIO_ACTUAL,
  });
};

export const mockStore = {
  // ─── Pallets ──────────────────────────────────────────────────────────────
  listPallets: (): Pallet[] => {
    store.pallets = compactarTodasLasCeldas(store.pallets);
    return store.pallets;
  },

  createPallet: (data: CreatePalletDTO): Pallet => {
    const pallet: Pallet = { ...data, id: newId() };
    const { row, col, nivel = 1 } = data.posicion;
    // Ingresar en un nivel ocupado desplaza hacia arriba los pallets de la misma celda:
    // el que estaba en nivel 1 pasa a 2, el de 2 a 3, etc.
    store.pallets = insertarEnCelda(store.pallets, row, col, nivel);
    store.pallets.push(pallet);
    prependActividad({
      tipo: 'Ingreso',
      lote: data.lote,
      estilo: data.estilo,
      descripcion: `Ingreso a Fila ${data.posicion.row + 1}, Col ${data.posicion.col + 1}. ${data.cantidad} cajas.${data.notasCalidad?.length ? ' Nota: ' + data.notasCalidad[0] : ''}`,
      cantidad: data.cantidad,
    });
    return pallet;
  },

  updatePallet: (id: string, data: UpdatePalletDTO): Pallet | null => {
    const index = store.pallets.findIndex(p => p.id === id);
    if (index === -1) return null;
    const old = store.pallets[index];
    const nota = data.nota?.trim() ?? '';
    const notasCalidad = nota ? [...(old.notasCalidad ?? []), nota] : old.notasCalidad;
    const destino = data.posicion ?? old.posicion;
    const updated: Pallet = { ...old, posicion: destino, notasCalidad };
    const seMovio = data.posicion &&
      (old.posicion.row !== destino.row || old.posicion.col !== destino.col || (old.posicion.nivel ?? 1) !== (destino.nivel ?? 1));
    // Al mover: la celda de origen se compacta (el que estaba en nivel 2 pasa a 1)
    // y la de destino se desplaza si el pallet entra en un nivel ocupado.
    if (seMovio) {
      store.pallets = aplicarMovimiento(store.pallets, id, destino).map(p => p.id === id ? updated : p);
    } else {
      store.pallets[index] = updated;
    }

    if (nota) {
      prependActividad({ tipo: 'Nota', lote: old.lote, estilo: old.estilo, descripcion: nota });
    }
    if (data.posicion && (old.posicion.row !== data.posicion.row || old.posicion.col !== data.posicion.col)) {
      prependActividad({
        tipo: 'Movimiento',
        lote: old.lote,
        estilo: old.estilo,
        descripcion: `Movido de Fila ${old.posicion.row + 1}-Col ${old.posicion.col + 1} a Fila ${data.posicion.row + 1}-Col ${data.posicion.col + 1}.`,
        idSuffix: '_mov',
      });
    }
    return updated;
  },

  despacharPallet: (id: string, destino?: string): Pallet | null => {
    const index = store.pallets.findIndex(p => p.id === id);
    if (index === -1) return null;
    const pallet = store.pallets[index];
    store.pallets[index] = { ...pallet, estado: 'En Camión' };
    prependActividad({
      tipo: 'Despacho',
      lote: pallet.lote,
      estilo: pallet.estilo,
      descripcion: `Despacho desde Fila ${pallet.posicion.row + 1}, Col ${pallet.posicion.col + 1}. ${pallet.cantidad} cajas.${destino ? ` Destino: ${destino}.` : ''}`,
      cantidad: pallet.cantidad,
    });
    return store.pallets[index];
  },

  // ─── Actividad ────────────────────────────────────────────────────────────
  listActividad: (): ActivityEntry[] => store.actividad,

  createActividad: (entry: Omit<ActivityEntry, 'id' | 'fechaHora'>): ActivityEntry => {
    const nueva: ActivityEntry = { ...entry, id: newId(), fechaHora: new Date().toISOString() };
    store.actividad.unshift(nueva);
    return nueva;
  },

  // ─── Config ───────────────────────────────────────────────────────────────
  getConfig: (): ConfigFIFO => store.config,
  updateConfig: (config: ConfigFIFO): ConfigFIFO => {
    store.config = config;
    return store.config;
  },

  // ─── Temperatura ──────────────────────────────────────────────────────────
  // Deriva suave simulada (como en el wireframe) para observar el cambio de
  // estado del indicador H1 durante el testing.
  getTemperatura: (): number => {
    const next = store.temperatura + (Math.random() - 0.5) * 0.4;
    store.temperatura = Math.round(Math.max(0.5, Math.min(TEMP_ALERTA + 1, next)) * 10) / 10;
    return store.temperatura;
  },
};
