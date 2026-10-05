import { MAX_NIVELES, LATAS_COL_MIN, LATAS_COL_MAX, LATAS_ROW_MAX, BARRILES_COL_MIN, BARRILES_COL_MAX, MULTI_USO_ROW, MULTI_USO_COL_MIN, MULTI_USO_COL_MAX, POSICIONES_BLOQUEADAS, POSICION_SOLO_LATAS, maxNivelesPara } from './constants';
import { Pallet, Posicion, TipoEnvase } from './types';

// Regla de apilado de la cámara:
// - Máximo de pallets por torre: el configurado, con los techos físicos por posición.
// - La Lata nunca se apila: solo puede estar en nivel 1, sin nada encima.
// - Un pallet de Lata no puede ir encima de un Barril.
export const puedeApilar = (
  stack: Pallet[],
  nuevo: Pick<Pallet, 'envase'>,
  row?: number,
  col?: number,
  maxConfigurado = MAX_NIVELES,
): boolean => {
  const max = (row !== undefined && col !== undefined) ? maxNivelesPara(row, col, maxConfigurado) : Math.min(maxConfigurado, MAX_NIVELES);
  if (nuevo.envase === 'Lata' && stack.length > 0) return false;
  if (stack.length >= max) return false;
  return !stack.some(p => p.envase === 'Lata');
};

// Valida si una posición es válida para un tipo de envase:
// - Posición no bloqueada (D4, D5, D6).
// - Zona multi-uso (D1-D3): acepta ambos envases.
// - Lata solo en columnas 1-3, filas A-C.
// - Barril solo en columnas 4-6, filas A-C.
export const esPosicionValida = (row: number, col: number, envase: TipoEnvase): boolean => {
  if (POSICIONES_BLOQUEADAS.some(p => p.row === row && p.col === col)) return false;

  // Zona multi-uso (D1-D3): acepta ambos envases
  const esMultiUso = row === MULTI_USO_ROW && col >= MULTI_USO_COL_MIN && col <= MULTI_USO_COL_MAX;
  if (esMultiUso) {
    if (POSICION_SOLO_LATAS.some(p => p.row === row && p.col === col) && envase !== 'Lata') return false;
    return true;
  }

  // Zona Latas: cols 0-2, filas A-C
  if (envase === 'Lata') {
    return col >= LATAS_COL_MIN && col <= LATAS_COL_MAX && row <= LATAS_ROW_MAX;
  }

  // Zona Barriles: cols 3-5, filas A-C
  return col >= BARRILES_COL_MIN && col <= BARRILES_COL_MAX && row <= LATAS_ROW_MAX;
};

// Inserta un pallet en una celda en un nivel dado: los pallets en ese nivel o
// superior se desplazan un nivel hacia arriba (ingresar en nivel 1 → el resto sube).
export const insertarEnCelda = (pallets: Pallet[], row: number, col: number, nivel: number): Pallet[] =>
  pallets.map(p =>
    p.posicion.row === row && p.posicion.col === col && (p.posicion.nivel ?? 1) >= nivel
      ? { ...p, posicion: { ...p.posicion, nivel: (p.posicion.nivel ?? 1) + 1 } }
      : p
  );

// Compacta los niveles de una celda desde 1 (sin huecos ni duplicados)
// tras sacar un pallet: el que estaba en nivel 2 pasa a nivel 1, etc.
export const compactarCelda = (pallets: Pallet[], row: number, col: number): Pallet[] => {
  const nuevosNiveles = new Map(
    pallets
      .filter(p => p.posicion.row === row && p.posicion.col === col)
      .sort((a, b) => (a.posicion.nivel ?? 1) - (b.posicion.nivel ?? 1))
      .map((p, i) => [p.id, i + 1] as const)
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
