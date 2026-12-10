// Ícono de línea blanca por tipo de envase. Lata y Petainer son altos; el barril es ancho.
const normaliza = (nombre: string) => nombre.toLowerCase();

export function envaseIcon(nombre: string, formato: 'webp' | 'svg' = 'webp'): string {
  const n = normaliza(nombre);
  const base = n.includes('petainer') ? 'petainer' : n.includes('lata') ? 'lata' : 'barril';
  return `/${base}.${formato}`;
}

/** Los envases altos (lata, Petainer) usan un recuadro más angosto que el barril. */
export const envaseEsAlto = (nombre: string): boolean => /lata|petainer/.test(normaliza(nombre));
