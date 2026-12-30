import {
  BARRILES_COL_MAX,
  BARRILES_COL_MIN,
  EXTRA_COL,
  EXTRA_INFERIOR_COL_MAX,
  EXTRA_INFERIOR_COL_MIN,
  EXTRA_INFERIOR_ROW,
  EXTRA_ROW_MAX,
  EXTRA_ROW_MIN,
  LATAS_COL_MAX,
  LATAS_COL_MIN,
  LATAS_ROW_MAX,
  MAX_NIVELES,
  POSICIONES_BLOQUEADAS,
  POSICION_SOLO_LATAS,
  maxNivelesPara,
} from './constants';
import { Pallet, Posicion, TipoEnvase } from './types';
import { posicionVisibleCamara } from './posiciones-camara';

interface GridCoord {
  row: number;
  col: number;
}

const isBloqueadaCoord = (coord: GridCoord): boolean =>
  POSICIONES_BLOQUEADAS.some(p => p.row === coord.row && p.col === coord.col);

const isSoloLatasCoord = (coord: GridCoord): boolean =>
  POSICION_SOLO_LATAS.some(p => p.row === coord.row && p.col === coord.col);

const isExtraCentralCoord = (coord: GridCoord): boolean => {
  if (coord.col !== EXTRA_COL) return false;
  return coord.row >= EXTRA_ROW_MIN && coord.row <= EXTRA_ROW_MAX;
};

const isExtraInferiorCoord = (coord: GridCoord): boolean => {
  if (coord.row !== EXTRA_INFERIOR_ROW) return false;
  return coord.col >= EXTRA_INFERIOR_COL_MIN && coord.col <= EXTRA_INFERIOR_COL_MAX;
};

const isZonaLatasCoord = (coord: GridCoord): boolean => {
  if (coord.row > LATAS_ROW_MAX) return false;
  return coord.col >= LATAS_COL_MIN && coord.col <= LATAS_COL_MAX;
};

const isZonaBarrilesCoord = (coord: GridCoord): boolean => {
  if (coord.row > LATAS_ROW_MAX) return false;
  return coord.col >= BARRILES_COL_MIN && coord.col <= BARRILES_COL_MAX;
};

// Regla de apilado de la cámara:
// - Máximo MAX_NIVELES pallets por torre (con overrides por posición).
// - La Lata nunca se apila: solo puede estar en nivel 1, sin nada encima.
// - Un pallet de Lata no puede ir encima de un Barril.
// - Un Petainer nunca lleva pallets encima: siempre ocupa el nivel superior (DPO-012 / HU-05 CA-04).
export const esPetainer = (pallet: Pick<Pallet, 'envase'> & { envaseNombre?: string }): boolean =>
  pallet.envase === 'Petainer' || /petainer/i.test(pallet.envaseNombre ?? '');

export const puedeApilar = (
  stack: Pallet[],
  nuevo: Pick<Pallet, 'envase'> & { envaseNombre?: string },
  row?: number,
  col?: number,
): boolean => {
  const max = row !== undefined && col !== undefined ? maxNivelesPara(row, col) : MAX_NIVELES;
  if (nuevo.envase === 'Lata' && stack.length > 0) return false;
  if (stack.length >= max) return false;
  if (stack.some(p => p.envase === 'Lata')) return false;
  if (stack.some(esPetainer)) return false;
  return true;
};

// Valida si una posición es válida para un tipo de envase:
// - Posición no bloqueada (D1, D5, D6).
// - Zona Extra central (columna 4, filas A-D): acepta latas y barriles.
// - Zona Extra original (fila D, columnas 2-3): conserva compatibilidad anterior.
// - Lata en columnas 1-3, filas A-C.
// - Barril en columnas 5-6, filas A-C.
export const esPosicionValida = (row: number, col: number, envase: TipoEnvase): boolean => {
  const coord: GridCoord = { row, col };
  if (isBloqueadaCoord(coord)) return false;
  if (isExtraCentralCoord(coord)) return true;
  if (isExtraInferiorCoord(coord)) {
    return isSoloLatasCoord(coord) ? envase === 'Lata' : true;
  }
  return envase === 'Lata' ? isZonaLatasCoord(coord) : isZonaBarrilesCoord(coord);
};

/**
 * Devuelve un mensaje claro explicando por qué `nuevo` no puede ubicarse en `(row, col)`,
 * o `null` si el movimiento cumple todas las reglas físicas y de zona.
 */
export const motivoMovimientoInvalido = (
  stack: Pallet[],
  nuevo: Pick<Pallet, 'envase'> & { envaseNombre?: string },
  row: number,
  col: number,
): string | null => {
  const coord: GridCoord = { row, col };
  const { fila, columna } = posicionVisibleCamara(coord);
  const pos = `${fila}${columna}`;

  if (isBloqueadaCoord(coord)) {
    return `La posición ${pos} está bloqueada (Estante de Lúpulos) y no permite ubicar pallets.`;
  }
  if (!esPosicionValida(row, col, nuevo.envase)) {
    if (nuevo.envase === 'Lata') {
      return `Un pallet de latas no puede ubicarse en ${pos}. Solo se permite en Zona Latas (A1–C3) o Zona Extra (A4–D4, D2–D3).`;
    }
    return `Un pallet de ${esPetainer(nuevo) ? 'Petainer' : 'barriles'} no puede ubicarse en ${pos}. Solo se permite en Zona Barriles (A5–C6), Zona Extra central (A4–D4) o D3 auxiliar.`;
  }
  if (nuevo.envase === 'Lata' && stack.length > 0) {
    return `Las latas no se pueden apilar: en ${pos} ya hay otro pallet y las latas solo pueden ir en nivel 1.`;
  }
  const max = maxNivelesPara(row, col);
  if (stack.length >= max) {
    return `La posición ${pos} ya está llena (${stack.length}/${max} ${max === 1 ? 'nivel máximo' : 'niveles máximos'}).`;
  }
  if (stack.some(p => p.envase === 'Lata')) {
    return `No se puede apilar encima de un pallet de latas en ${pos}.`;
  }
  if (stack.some(esPetainer)) {
    return `No se puede apilar encima de un Petainer en ${pos}: el Petainer siempre debe quedar en el nivel superior (sin peso encima).`;
  }
  return null;
};

// Inserta un pallet en una celda en un nivel dado: los pallets en ese nivel o
// superior se desplazan un nivel hacia arriba (ingresar en nivel 1 → el resto sube).
export const insertarEnCelda = (pallets: Pallet[], row: number, col: number, nivel: number): Pallet[] =>
  pallets.map(p => {
    const nivelActual = p.posicion.nivel ?? 1;
    const debeSubir = p.posicion.row === row && p.posicion.col === col && nivelActual >= nivel;
    return debeSubir ? { ...p, posicion: { ...p.posicion, nivel: nivelActual + 1 } } : p;
  });

// Compacta los niveles de una celda desde 1 (sin huecos ni duplicados)
// tras sacar un pallet: el que estaba en nivel 2 pasa a nivel 1, etc.
export const compactarCelda = (pallets: Pallet[], row: number, col: number): Pallet[] => {
  const nuevosNiveles = new Map(
    pallets
      .filter(p => p.posicion.row === row && p.posicion.col === col)
      .sort((a, b) => (a.posicion.nivel ?? 1) - (b.posicion.nivel ?? 1))
      .map((p, i) => [p.id, i + 1] as const),
  );
  return pallets.map(p => {
    const nivel = nuevosNiveles.get(p.id);
    return nivel !== undefined ? { ...p, posicion: { ...p.posicion, nivel } } : p;
  });
};

// Mueve un pallet: compacta la celda de origen y desplaza la de destino.
export const aplicarMovimiento = (pallets: Pallet[], palletId: string, destino: Posicion): Pallet[] => {
  const idx = pallets.findIndex(p => p.id === palletId);
  if (idx === -1) return pallets;
  const old = pallets[idx];
  const { row: orow, col: ocol } = old.posicion;
  const { row, col, nivel = 1 } = destino;
  let next = pallets.filter(p => p.id !== palletId);
  next = compactarCelda(next, orow, ocol);
  next = insertarEnCelda(next, row, col, nivel);
  next.splice(idx, 0, { ...old, posicion: destino });
  return next;
};

// Resultado neto de reorganizar: solo los pallets cuya posición final difiere de la
// inicial, incluidos los que cambiaron de nivel al compactarse o insertarse otro.
export const movimientosNetos = (base: Pallet[], proyectado: Pallet[]): Pallet[] =>
  proyectado.filter(p => {
    const inicial = base.find(b => b.id === p.id);
    if (!inicial) return false;
    const { row, col, nivel = 1 } = inicial.posicion;
    return p.posicion.row !== row || p.posicion.col !== col || (p.posicion.nivel ?? 1) !== nivel;
  });

// Red de seguridad: recompacta todas las celdas (idempotente) para que nunca
// haya niveles duplicados ni huecos en los datos persistidos.
export const compactarTodasLasCeldas = (pallets: Pallet[]): Pallet[] => {
  const celdas = new Set(pallets.map(p => `${p.posicion.row}-${p.posicion.col}`));
  let next = pallets;
  for (const key of celdas) {
    const [row, col] = key.split('-').map(Number);
    next = compactarCelda(next, row, col);
  }
  return next;
};
