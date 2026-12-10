// Ícono de línea blanca por tipo de envase. Lata y Petainer son altos; el barril es ancho.
const normaliza = (nombre: string) => nombre.toLowerCase();

export function envaseIcon(nombre: string, formato: 'webp' | 'svg' = 'webp'): string {
  const n = normaliza(nombre);
  const base = n.includes('petainer') ? 'petainer' : n.includes('lata') ? 'lata' : n.includes('euro') ? 'barril-euro' : n.includes('slim') ? 'barril-slim' : 'barril';
  return `/${base}.${formato}`;
}

/** Los íconos verticales (lata, Petainer, Euro, Slim) usan un recuadro más angosto que el barril genérico. */
export const envaseEsAlto = (nombre: string): boolean => /lata|petainer|euro|slim/.test(normaliza(nombre));

type PalletConEnvase = { envase: string; envaseNombre?: string };

/** Ícono de un pallet de la Cámara: usa el nombre real si el backend lo envía y, si no, el grupo. */
export const palletIcon = (pallet: PalletConEnvase, formato: 'webp' | 'svg' = 'svg'): string =>
  envaseIcon(pallet.envaseNombre ?? pallet.envase, formato);

/** Texto alternativo del ícono de un pallet de la Cámara. */
export const palletIconAlt = (pallet: PalletConEnvase): string =>
  pallet.envase === 'Lata' ? 'Lata de cerveza' : pallet.envase === 'Petainer' ? 'Petainer de cerveza' : 'Barril de cerveza';
