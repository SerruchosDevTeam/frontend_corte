export const COLORES_CERVEZA = [
  { nombre: 'Azul', color: '#60a5fa' }, { nombre: 'Verde', color: '#4ade80' },
  { nombre: 'Ámbar', color: '#fbbf24' }, { nombre: 'Violeta', color: '#c084fc' },
  { nombre: 'Cian', color: '#22d3ee' }, { nombre: 'Rosa', color: '#fb7185' },
  { nombre: 'Naranja', color: '#fb923c' }, { nombre: 'Lima', color: '#a3e635' },
  { nombre: 'Índigo', color: '#818cf8' }, { nombre: 'Rojo', color: '#f87171' },
  { nombre: 'Turquesa', color: '#2dd4bf' }, { nombre: 'Gris', color: '#94a3b8' },
];
export const normalizarCerveza = (nombre: string) => nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const defaults: Record<string, string> = { lager: '#60a5fa', ipa: '#4ade80', ambar: '#fbbf24', stout: '#c084fc' };
export function colorPredeterminado(nombre: string) {
  const key = normalizarCerveza(nombre);
  return defaults[key] ?? COLORES_CERVEZA[4 + Array.from(key).reduce((sum, c) => sum + c.charCodeAt(0), 0) % 5].color;
}
export function fondoCerveza(color: string) {
  const original: Record<string, string> = { '#60a5fa': '#1d2532', '#4ade80': '#1b2b21', '#fbbf24': '#302719', '#c084fc': '#282032' };
  return original[color.toLowerCase()] ?? '#' + [1, 3, 5].map(i => Math.round(26 * .85 + parseInt(color.slice(i, i + 2), 16) * .15).toString(16).padStart(2, '0')).join('');
}
