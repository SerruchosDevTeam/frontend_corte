import { MAX_NIVELES, LATAS_COL_MIN, LATAS_COL_MAX, LATAS_ROW_MAX, BARRILES_COL_MIN, BARRILES_COL_MAX, EXTRA_COL, EXTRA_ROW_MIN, EXTRA_ROW_MAX, EXTRA_INFERIOR_ROW, EXTRA_INFERIOR_COL_MIN, EXTRA_INFERIOR_COL_MAX, POSICIONES_BLOQUEADAS, POSICION_SOLO_LATAS, maxNivelesPara } from './constants';
import { Pallet, Posicion, TipoEnvase } from './types';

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
  const max = (row !== undefined && col !== undefined) ? maxNivelesPara(row, col) : MAX_NIVELES;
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
  if (POSICIONES_BLOQUEADAS.some(p => p.row === row && p.col === col)) return false;

  // Zona extra vertical: ambos envases pueden ocupar sus cuatro posiciones.
  if (col === EXTRA_COL && row >= EXTRA_ROW_MIN && row <= EXTRA_ROW_MAX) return true;

  // Conserva la zona extra original bajo latas; D2 sigue siendo solo para latas.
  const esExtraInferior = row === EXTRA_INFERIOR_ROW && col >= EXTRA_INFERIOR_COL_MIN && col <= EXTRA_INFERIOR_COL_MAX;
  if (esExtraInferior) {
    if (POSICION_SOLO_LATAS.some(pos => pos.row === row && pos.col === col)) return envase === 'Lata';
    return true;
  }

  // Zona Latas: cols 0-2, filas A-C
  if (envase === 'Lata') {
    return col >= LATAS_COL_MIN && col <= LATAS_COL_MAX && row <= LATAS_ROW_MAX;
  }

  // Zona Barriles: cols 4-5, filas A-C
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
