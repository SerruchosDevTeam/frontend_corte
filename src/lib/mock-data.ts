import { ActivityEntry, Pallet } from './types';

// Datos mock del wireframe — se usan como fallback en el cliente (SWR fallbackData)
// y como estado inicial del store en memoria de las API routes.

const h = (hours: number) => new Date(Date.now() - hours * 3600000).toISOString();
const m = (mins: number) => new Date(Date.now() - mins * 60000).toISOString();

export const initialPallets: Pallet[] = [
  { id: '1',  lote: 'L-2406-001', estilo: 'Lager', fechaEnvasado: h(22),   posicion: { row: 0, col: 0 }, estado: 'En Cámara', cantidad: 48, notasCalidad: ['Control temp. OK — 2.1°C al ingreso'] },
  { id: '2',  lote: 'I-2406-012', estilo: 'IPA',   fechaEnvasado: h(19.5), posicion: { row: 0, col: 1 }, estado: 'En Cámara', cantidad: 36 },
  { id: '3',  lote: 'L-2406-002', estilo: 'Lager', fechaEnvasado: h(14),   posicion: { row: 0, col: 2 }, estado: 'En Cámara', cantidad: 48 },
  { id: '4',  lote: 'I-2406-013', estilo: 'IPA',   fechaEnvasado: h(13),   posicion: { row: 1, col: 0 }, estado: 'En Cámara', cantidad: 36 },
  { id: '5',  lote: 'A-2406-008', estilo: 'Ámbar', fechaEnvasado: h(67),   posicion: { row: 0, col: 3 }, estado: 'En Cámara', cantidad: 40 },
  { id: '6',  lote: 'S-2406-003', estilo: 'Stout', fechaEnvasado: h(48),   posicion: { row: 0, col: 4 }, estado: 'En Cámara', cantidad: 32 },
  { id: '7',  lote: 'A-2406-009', estilo: 'Ámbar', fechaEnvasado: h(63),   posicion: { row: 1, col: 1 }, estado: 'En Cámara', cantidad: 40 },
  { id: '8',  lote: 'L-2406-003', estilo: 'Lager', fechaEnvasado: h(4),    posicion: { row: 1, col: 2 }, estado: 'En Camión', cantidad: 48 },
  { id: '9',  lote: 'S-2406-004', estilo: 'Stout', fechaEnvasado: h(62),   posicion: { row: 1, col: 3 }, estado: 'En Cámara', cantidad: 32 },
  { id: '10', lote: 'I-2406-014', estilo: 'IPA',   fechaEnvasado: h(6),    posicion: { row: 2, col: 0 }, estado: 'En Cámara', cantidad: 36 },
  { id: '11', lote: 'A-2406-010', estilo: 'Ámbar', fechaEnvasado: h(15),   posicion: { row: 2, col: 1 }, estado: 'En Cámara', cantidad: 40 },
  { id: '12', lote: 'L-2406-004', estilo: 'Lager', fechaEnvasado: h(3),    posicion: { row: 2, col: 2 }, estado: 'En Cámara', cantidad: 48 },
  { id: '13', lote: 'S-2406-005', estilo: 'Stout', fechaEnvasado: h(28),   posicion: { row: 2, col: 3 }, estado: 'En Cámara', cantidad: 32 },
  { id: '14', lote: 'I-2406-015', estilo: 'IPA',   fechaEnvasado: h(10),   posicion: { row: 3, col: 0 }, estado: 'En Camión', cantidad: 36 },
  { id: '15', lote: 'A-2406-011', estilo: 'Ámbar', fechaEnvasado: h(44),   posicion: { row: 3, col: 1 }, estado: 'En Cámara', cantidad: 40 },
  { id: '16', lote: 'L-2406-005', estilo: 'Lager', fechaEnvasado: h(2),    posicion: { row: 3, col: 2 }, estado: 'En Cámara', cantidad: 48 },
  { id: '17', lote: 'S-2406-006', estilo: 'Stout', fechaEnvasado: h(55),   posicion: { row: 4, col: 0 }, estado: 'En Cámara', cantidad: 32 },
  { id: '18', lote: 'I-2406-016', estilo: 'IPA',   fechaEnvasado: h(5),    posicion: { row: 4, col: 1 }, estado: 'En Cámara', cantidad: 36 },
];

export const initialActividad: ActivityEntry[] = [
  { id: 'a1', tipo: 'Ingreso',    lote: 'L-2406-005', estilo: 'Lager', fechaHora: m(120), descripcion: 'Ingreso desde línea de envasado. Posición D3 asignada por sistema FIFO.', usuario: 'Yanet C.',    cantidad: 48 },
  { id: 'a2', tipo: 'Ingreso',    lote: 'I-2406-016', estilo: 'IPA',   fechaHora: m(300), descripcion: 'Ingreso de nuevo lote. Posición E2. Temperatura 2.0°C al ingreso.',      usuario: 'Jefe Planta', cantidad: 36 },
  { id: 'a3', tipo: 'Despacho',   lote: 'L-2406-003', estilo: 'Lager', fechaHora: m(180), descripcion: 'Despacho a Camión Norte. 48 cajas. Pedido Distribuidora Sur.',             usuario: 'Yanet C.',    cantidad: 48 },
  { id: 'a4', tipo: 'Nota',       lote: 'S-2406-003', estilo: 'Stout', fechaHora: m(240), descripcion: 'Control de temperatura: 2.1°C. Etiquetado correcto. Sin anomalías.',      usuario: 'Yanet C.' },
  { id: 'a5', tipo: 'Movimiento', lote: 'A-2406-010', estilo: 'Ámbar', fechaHora: m(360), descripcion: 'Movido de posición C2 a D2 por reorganización FIFO. Sin daños.',          usuario: 'Jefe Planta' },
  { id: 'a6', tipo: 'Ingreso',    lote: 'S-2406-006', estilo: 'Stout', fechaHora: m(420), descripcion: 'Ingreso desde línea 2. Posición E1. Lote con 32 cajas.',                  usuario: 'Jefe Planta', cantidad: 32 },
  { id: 'a7', tipo: 'Despacho',   lote: 'I-2406-015', estilo: 'IPA',   fechaHora: m(480), descripcion: 'Despacho a Camión Este. 36 cajas. Pedido Cliente A (urgente FIFO).',      usuario: 'Yanet C.',    cantidad: 36 },
  { id: 'a8', tipo: 'Ingreso',    lote: 'A-2406-008', estilo: 'Ámbar', fechaHora: m(660), descripcion: 'Ingreso lote Ámbar. Posición A4. Temperatura revisada OK.',               usuario: 'Yanet C.',    cantidad: 40 },
];
