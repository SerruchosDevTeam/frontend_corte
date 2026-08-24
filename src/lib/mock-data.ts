import { ActivityEntry, Pallet } from './types';

// Datos mock del wireframe — se usan como fallback en el cliente (SWR fallbackData)
// y como estado inicial del store en memoria de las API routes.

const h = (hours: number) => new Date(Date.now() - hours * 3600000).toISOString();
const m = (mins: number) => new Date(Date.now() - mins * 60000).toISOString();

export const initialPallets: Pallet[] = [
  // ── Barriles (columnas 4-6, indices 3-5) ──
  { id: '1',  lote: '26-001', estilo: 'Lager', envase: 'Barril', fechaEnvasado: h(22),   posicion: { row: 0, col: 3, nivel: 1 }, estado: 'En Cámara', cantidad: 48, notasCalidad: ['Control temp. OK — 2.1°C al ingreso'] },
  { id: '2',  lote: '26-002', estilo: 'Lager', envase: 'Barril', fechaEnvasado: h(19.5), posicion: { row: 0, col: 4, nivel: 1 }, estado: 'En Cámara', cantidad: 48 },
  { id: '2b', lote: '26-003', estilo: 'IPA',   envase: 'Barril', fechaEnvasado: h(18.5), posicion: { row: 0, col: 4, nivel: 2 }, estado: 'En Cámara', cantidad: 48 },
  { id: '2c', lote: '26-004', estilo: 'Ámbar', envase: 'Barril', fechaEnvasado: h(17.5), posicion: { row: 0, col: 4, nivel: 3 }, estado: 'En Cámara', cantidad: 48 },
  { id: '3',  lote: '26-005', estilo: 'Lager', envase: 'Barril', fechaEnvasado: h(14),   posicion: { row: 0, col: 5, nivel: 1 }, estado: 'En Cámara', cantidad: 48 },
  { id: '3b', lote: '26-006', estilo: 'Ámbar', envase: 'Barril', fechaEnvasado: h(13),   posicion: { row: 0, col: 5, nivel: 2 }, estado: 'En Cámara', cantidad: 48 },
  { id: '3c', lote: '26-007', estilo: 'Stout', envase: 'Barril', fechaEnvasado: h(12),   posicion: { row: 0, col: 5, nivel: 3 }, estado: 'En Cámara', cantidad: 48 },
  { id: '3d', lote: '26-008', estilo: 'Lager', envase: 'Barril', fechaEnvasado: h(11),   posicion: { row: 0, col: 5, nivel: 4 }, estado: 'En Cámara', cantidad: 48 },
  { id: '5',  lote: '26-009', estilo: 'Ámbar', envase: 'Barril', fechaEnvasado: h(67),   posicion: { row: 0, col: 3 }, estado: 'En Cámara', cantidad: 40 },
  { id: '8',  lote: '26-010', estilo: 'Lager', envase: 'Barril', fechaEnvasado: h(4),    posicion: { row: 1, col: 3 }, estado: 'En Camión', cantidad: 48 },
  { id: '9',  lote: '26-011', estilo: 'Stout', envase: 'Barril', fechaEnvasado: h(62),   posicion: { row: 1, col: 4 }, estado: 'En Cámara', cantidad: 32 },
  { id: '11', lote: '26-012', estilo: 'Ámbar', envase: 'Barril', fechaEnvasado: h(15),   posicion: { row: 1, col: 5 }, estado: 'En Cámara', cantidad: 40 },
  { id: '13', lote: '26-013', estilo: 'Stout', envase: 'Barril', fechaEnvasado: h(28),   posicion: { row: 2, col: 3 }, estado: 'En Cámara', cantidad: 32 },
  { id: '16', lote: '26-014', estilo: 'Lager', envase: 'Barril', fechaEnvasado: h(2),    posicion: { row: 2, col: 4 }, estado: 'En Cámara', cantidad: 48 },
  { id: '18', lote: '26-015', estilo: 'IPA',   envase: 'Barril', fechaEnvasado: h(5),    posicion: { row: 2, col: 5 }, estado: 'En Cámara', cantidad: 36 },

  // ── Latas (columnas 1-3, indices 0-2) — nivel 1, sin apilar ──
  { id: '4',  lote: '26-016', estilo: 'IPA',   envase: 'Lata',   fechaEnvasado: h(13),   posicion: { row: 0, col: 0, nivel: 1 }, estado: 'En Cámara', cantidad: 36 },
  { id: '6',  lote: '26-017', estilo: 'Stout', envase: 'Lata',   fechaEnvasado: h(48),   posicion: { row: 0, col: 1 }, estado: 'En Cámara', cantidad: 32 },
  { id: '7',  lote: '26-018', estilo: 'Ámbar', envase: 'Lata',   fechaEnvasado: h(63),   posicion: { row: 0, col: 2 }, estado: 'En Cámara', cantidad: 40 },
  { id: '10', lote: '26-019', estilo: 'IPA',   envase: 'Lata',   fechaEnvasado: h(6),    posicion: { row: 1, col: 0 }, estado: 'En Cámara', cantidad: 36 },
  { id: '12', lote: '26-020', estilo: 'Lager', envase: 'Lata',   fechaEnvasado: h(3),    posicion: { row: 1, col: 1 }, estado: 'En Cámara', cantidad: 48 },
  { id: '14', lote: '26-021', estilo: 'IPA',   envase: 'Lata',   fechaEnvasado: h(10),   posicion: { row: 1, col: 2 }, estado: 'En Camión', cantidad: 36 },
  { id: '15', lote: '26-022', estilo: 'Ámbar', envase: 'Lata',   fechaEnvasado: h(44),   posicion: { row: 2, col: 0 }, estado: 'En Cámara', cantidad: 40 },
  { id: '17', lote: '26-023', estilo: 'Stout', envase: 'Lata',   fechaEnvasado: h(55),   posicion: { row: 2, col: 1 }, estado: 'En Cámara', cantidad: 32 },
];

export const initialActividad: ActivityEntry[] = [
  { id: 'a1', tipo: 'Ingreso',    lote: '26-014', estilo: 'Lager', fechaHora: m(120), descripcion: 'Ingreso desde línea de envasado. Posición D5 asignada por sistema FIFO.', usuario: 'Yanet C.',    cantidad: 48 },
  { id: 'a2', tipo: 'Ingreso',    lote: '26-015', estilo: 'IPA',   fechaHora: m(300), descripcion: 'Ingreso de nuevo lote. Posición C6. Temperatura 2.0°C al ingreso.',      usuario: 'Jefe Planta', cantidad: 36 },
  { id: 'a3', tipo: 'Despacho',   lote: '26-010', estilo: 'Lager', fechaHora: m(180), descripcion: 'Despacho a Camión Norte. 48 cajas. Pedido Distribuidora Sur.',             usuario: 'Yanet C.',    cantidad: 48 },
  { id: 'a4', tipo: 'Nota',       lote: '26-017', estilo: 'Stout', fechaHora: m(240), descripcion: 'Control de temperatura: 2.1°C. Etiquetado correcto. Sin anomalías.',      usuario: 'Yanet C.' },
  { id: 'a5', tipo: 'Movimiento', lote: '26-012', estilo: 'Ámbar', fechaHora: m(360), descripcion: 'Movido de posición C5 a B6 por reorganización FIFO. Sin daños.',          usuario: 'Jefe Planta' },
  { id: 'a6', tipo: 'Ingreso',    lote: '26-023', estilo: 'Stout', fechaHora: m(420), descripcion: 'Ingreso desde línea 2. Posición C1. Lote con 32 cajas.',                  usuario: 'Jefe Planta', cantidad: 32 },
  { id: 'a7', tipo: 'Despacho',   lote: '26-021', estilo: 'IPA',   fechaHora: m(480), descripcion: 'Despacho a Camión Este. 36 cajas. Pedido Cliente A (urgente FIFO).',      usuario: 'Yanet C.',    cantidad: 36 },
  { id: 'a8', tipo: 'Ingreso',    lote: '26-009', estilo: 'Ámbar', fechaHora: m(660), descripcion: 'Ingreso lote Ámbar. Posición A4. Temperatura revisada OK.',               usuario: 'Yanet C.',    cantidad: 40 },
];
