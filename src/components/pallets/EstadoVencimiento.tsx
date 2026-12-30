import { AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { calcularVencimiento, formatearDiasRestantes } from '@/lib/vencimiento';

const estados = {
  critico: { label: 'CRÍTICO', bg: 'bg-red-500/20', border: 'border-red-500/40', text: 'text-red-400', bar: 'bg-red-500', icon: AlertTriangle },
  preventivo: { label: 'PREVENTIVO', bg: 'bg-amber-500/20', border: 'border-amber-500/40', text: 'text-amber-400', bar: 'bg-amber-500', icon: Clock },
  activo: { label: 'ÓPTIMO', bg: 'bg-emerald-500/20', border: 'border-emerald-500/40', text: 'text-emerald-400', bar: 'bg-emerald-500', icon: CheckCircle },
};

export function EstadoVencimiento({ fechaEnvasado, vencimiento }: { fechaEnvasado: string; vencimiento?: string }) {
  const calculo = calcularVencimiento(fechaEnvasado, vencimiento);
  if (!calculo) return <p role="alert" className="text-sm text-amber-400">No se pudo calcular el vencimiento de este pallet.</p>;
  const estado = estados[calculo.fifo];
  const Icon = estado.icon;
  return <div className={`${estado.bg} border ${estado.border} rounded-xl p-4`}>
    <div className="flex items-center justify-between gap-2 mb-2">
      <div className="flex items-center gap-2"><Icon size={16} className={estado.text} /><span className={`${estado.text} font-semibold text-sm`}>{estado.label}</span></div>
      <span className="text-white font-bold">{formatearDiasRestantes(calculo.diasRestantes)}</span>
    </div>
    <div className="w-full bg-black/30 rounded-full h-1.5"><div className={`h-1.5 rounded-full ${estado.bar}`} style={{ width: `${calculo.porcentajeConsumido}%` }} /></div>
    <div className="flex justify-between text-xs text-gray-500 mt-1"><span>{Math.round(calculo.porcentajeConsumido)}% consumido</span><span>Vida útil {calculo.vidaUtilDias} días</span></div>
  </div>;
}
