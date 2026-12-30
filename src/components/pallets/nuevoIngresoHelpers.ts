import { normalizarCerveza } from '@/lib/colores-cerveza';
import { GRID_COLS, GRID_ROWS, MAX_NIVELES, maxNivelesPara } from '@/lib/constants';
import { esPosicionValida, puedeApilar } from '@/lib/apilado';
import { Pallet, TipoEnvase } from '@/lib/types';

export const CANTIDAD_MIN = 1;
export const CANTIDAD_MAX = 60;
export const FOTOS_MAX = 5;

export interface Pos2D {
  row: number;
  col: number;
}

export interface SugerenciaInput {
  estilo: string;
  envase: TipoEnvase;
  pallets: Pallet[];
}

export interface PosicionDisponibleInput {
  envase: TipoEnvase | null;
  posicion: Pos2D | null;
  stack: Pallet[];
}

export interface NivelConfigInput {
  envase: TipoEnvase | null;
  posicion: Pos2D | null;
  stack: Pallet[];
  nivelElegido: number | null;
}

export interface NivelConfig {
  nivelMax: number;
  nivelEfectivo: number;
  opcionesNivel: number[];
}

export interface ConfirmValidationInput {
  hasCerveza: boolean;
  hasEstilo: boolean;
  hasEnvase: boolean;
  hasPosicion: boolean;
  posicionDisponible: boolean;
  cantidadInvalida: boolean;
  cervezaNoCoincide: boolean;
  eligiendoUbicacion: boolean;
  lote: string;
  isSubmitting: boolean;
}

export interface LoteMatchInput {
  pallets: Pallet[];
  lote: string;
  estilo: string | null;
}

const CANTIDADES_INICIALES: Record<string, number> = {
  lager: 48,
  ipa: 36,
  ambar: 40,
  stout: 32,
};

const NEIGHBOR_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

const isWithinGrid = (pos: Pos2D): boolean =>
  pos.row >= 0 && pos.row < GRID_ROWS && pos.col >= 0 && pos.col < GRID_COLS;

export const getStackEnCamara = (pallets: Pallet[], pos: Pos2D): Pallet[] =>
  pallets.filter(
    p => p.estado === 'En Cámara' && p.posicion.row === pos.row && p.posicion.col === pos.col,
  );

const hasMatchingNeighbor = (pallets: Pallet[], pos: Pos2D, estilo: string): boolean => {
  if (!isWithinGrid(pos)) return false;
  const neighbor = pallets.find(p => p.posicion.row === pos.row && p.posicion.col === pos.col);
  return neighbor?.estilo === estilo;
};

const scoreNeighbors = (input: SugerenciaInput, pos: Pos2D): number =>
  NEIGHBOR_OFFSETS.reduce((total, [dr, dc]) => {
    const neighborPos: Pos2D = { row: pos.row + dr, col: pos.col + dc };
    return hasMatchingNeighbor(input.pallets, neighborPos, input.estilo) ? total + 10 : total;
  }, 0);

const scoreCandidate = (input: SugerenciaInput, pos: Pos2D): number | null => {
  if (!esPosicionValida(pos.row, pos.col, input.envase)) return null;
  const stack = getStackEnCamara(input.pallets, pos);
  if (!puedeApilar(stack, { envase: input.envase }, pos.row, pos.col)) return null;

  const emptyBonus = stack.length === 0 ? 20 : 0;
  const neighborBonus = scoreNeighbors(input, pos);
  const rowScore = (GRID_ROWS - 1 - pos.row) * 3;
  const colScore = 2 - Math.abs(pos.col - 2);
  return emptyBonus + neighborBonus + rowScore + colScore;
};

const listAllGridPositions = (): Pos2D[] => {
  const positions: Pos2D[] = [];
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      positions.push({ row, col });
    }
  }
  return positions;
};

export const sugerirUbicacion = (input: SugerenciaInput): Pos2D | null => {
  let best: { pos: Pos2D; score: number } | null = null;

  for (const pos of listAllGridPositions()) {
    const score = scoreCandidate(input, pos);
    if (score === null) continue;
    if (!best || score > best.score) {
      best = { pos, score };
    }
  }

  return best ? best.pos : null;
};

export const generarLote = (): string => {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(2);
  const seq = String(Math.floor(Math.random() * 900 + 100));
  return `${yy}-${seq}`;
};

export const getCantidadInicial = (nombreCerveza: string): number =>
  CANTIDADES_INICIALES[normalizarCerveza(nombreCerveza)] ?? 48;

export const esCantidadInvalida = (cantidad: number | '', max = CANTIDAD_MAX): boolean => {
  if (cantidad === '' || !Number.isInteger(cantidad)) return true;
  return cantidad < CANTIDAD_MIN || cantidad > max;
};

export const parseCantidadInput = (raw: string, max = CANTIDAD_MAX): number | '' | null => {
  if (!/^\d*$/.test(raw)) return null;
  if (raw === '') return '';
  const parsed = Number(raw);
  return parsed <= max ? parsed : null;
};

export const esPosicionDisponible = ({ envase, posicion, stack }: PosicionDisponibleInput): boolean => {
  if (!envase || !posicion) return false;
  if (!esPosicionValida(posicion.row, posicion.col, envase)) return false;
  return puedeApilar(stack, { envase }, posicion.row, posicion.col);
};

export const calcularConfigNivel = ({ envase, posicion, stack, nivelElegido }: NivelConfigInput): NivelConfig => {
  if (envase === 'Lata') {
    return { nivelMax: 1, nivelEfectivo: 1, opcionesNivel: [1] };
  }
  const limitePosicion = posicion ? maxNivelesPara(posicion.row, posicion.col) : MAX_NIVELES;
  const nivelMax = Math.min(stack.length + 1, limitePosicion);
  const nivelEfectivo = Math.min(nivelElegido ?? nivelMax, nivelMax);
  const opcionesNivel = Array.from({ length: nivelMax }, (_, i) => i + 1);
  return { nivelMax, nivelEfectivo, opcionesNivel };
};

export const findLoteMatch = ({ pallets, lote, estilo }: LoteMatchInput) => {
  const normalizedLote = lote.trim().toLocaleLowerCase('es-CL');
  const loteExistente = pallets.find(p => p.lote.toLocaleLowerCase('es-CL') === normalizedLote);
  const cervezaNoCoincide = Boolean(
    loteExistente && estilo && normalizarCerveza(loteExistente.estilo) !== normalizarCerveza(estilo),
  );
  return { loteExistente, cervezaNoCoincide };
};

const hasRequiredSelections = (v: ConfirmValidationInput): boolean =>
  v.hasCerveza && v.hasEstilo && v.hasEnvase && v.hasPosicion;

const hasBlockingErrors = (v: ConfirmValidationInput): boolean =>
  !v.posicionDisponible || v.cantidadInvalida || v.cervezaNoCoincide || v.eligiendoUbicacion;

export const puedeConfirmarIngreso = (v: ConfirmValidationInput): boolean => {
  if (!hasRequiredSelections(v)) return false;
  if (hasBlockingErrors(v)) return false;
  return Boolean(v.lote.trim()) && !v.isSubmitting;
};
