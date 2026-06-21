import { Thermometer } from 'lucide-react';

export type TempStatus = 'normal' | 'warning' | 'critical';

// Umbrales tomados de Configuración: rango operativo 1.0–4.0°C, alerta sobre 5.0°C.
export const getTempStatus = (temp: number): TempStatus => {
  if (temp > 5.0 || temp < 1.0) return 'critical';
  if (temp > 4.0) return 'warning';
  return 'normal';
};

interface TemperaturaIndicatorProps {
  temp: number;
  size?: 'sm' | 'lg';
}

// Indicador de temperatura de cámara (H1 — Visibilidad del estado).
// Texto ≥16px/bold con alto contraste y tinte dinámico ámbar/rojo al acercarse a los límites.
export function TemperaturaIndicator({ temp, size = 'lg' }: TemperaturaIndicatorProps) {
  const status = getTempStatus(temp);

  const cfg = {
    normal:   { container: 'bg-emerald-500/15 border-emerald-400/50', dot: 'bg-emerald-400', text: 'text-emerald-200', label: 'Normal' },
    warning:  { container: 'bg-amber-500/25 border-amber-400/70',     dot: 'bg-amber-400',   text: 'text-amber-100',   label: 'Atención' },
    critical: { container: 'bg-red-500/30 border-red-400/80',         dot: 'bg-red-400',     text: 'text-red-100',     label: 'Fuera de rango' },
  }[status];

  const textSize = size === 'lg' ? 'text-base sm:text-lg' : 'text-sm';
  const iconSize = size === 'lg' ? 18 : 14;

  return (
    <div className={`flex items-center gap-2 px-3 py-2 border rounded-lg ${cfg.container}`}>
      <div className={`w-2.5 h-2.5 rounded-full ${cfg.dot} ${status === 'critical' ? 'animate-ping' : 'animate-pulse'}`} />
      <Thermometer size={iconSize} className={cfg.text} />
      <span className={`${cfg.text} ${textSize} font-bold tabular-nums`}>{temp.toFixed(1)}°C</span>
      <span className={`${cfg.text} ${textSize} font-bold`}>· {cfg.label}</span>
    </div>
  );
}
