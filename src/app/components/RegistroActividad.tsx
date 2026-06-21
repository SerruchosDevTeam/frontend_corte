import { useState } from 'react';
import { Package, Truck, ArrowRightLeft, FileText, Clock, CheckCircle, AlertTriangle, ChevronDown } from 'lucide-react';
import { Pallet, calcularEstadoFIFO, calcularHorasRestantes } from './CamaraGrid';

export interface ActivityEntry {
  id: string;
  tipo: 'Ingreso' | 'Despacho' | 'Movimiento' | 'Nota';
  lote: string;
  estilo: string;
  fechaHora: string;
  descripcion: string;
  usuario: string;
  cantidad?: number;
}

interface RegistroActividadProps {
  pallets: Pallet[];
  actividad: ActivityEntry[];
  onNuevoIngreso: () => void;
  onDespacho: (pallet: Pallet) => void;
}

type FilterTipo = 'todos' | ActivityEntry['tipo'];

const tipoConfig: Record<ActivityEntry['tipo'], { icon: typeof Package; color: string; bg: string }> = {
  Ingreso:    { icon: Package,        color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
  Despacho:   { icon: Truck,          color: 'text-amber-400',   bg: 'bg-amber-500/10 border-amber-500/20'   },
  Movimiento: { icon: ArrowRightLeft, color: 'text-blue-400',    bg: 'bg-blue-500/10 border-blue-500/20'     },
  Nota:       { icon: FileText,       color: 'text-purple-400',  bg: 'bg-purple-500/10 border-purple-500/20' },
};

const formatRelative = (iso: string): string => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `Hace ${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Hace ${hrs}h`;
  return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' });
};

const ROW_LABELS = ['A', 'B', 'C', 'D', 'E'];

export function RegistroActividad({ pallets, actividad, onNuevoIngreso, onDespacho }: RegistroActividadProps) {
  const [filter, setFilter] = useState<FilterTipo>('todos');
  const [despachoMode, setDespachoMode] = useState(false);
  const [palletDespacho, setPalletDespacho] = useState<Pallet | null>(null);

  const filtered = filter === 'todos' ? actividad : actividad.filter(a => a.tipo === filter);

  const palletsParaDespacho = pallets
    .filter(p => p.estado === 'En Cámara' || p.estado === 'Reservado')
    .map(p => ({ ...p, fifo: calcularEstadoFIFO(p), horas: calcularHorasRestantes(p.fechaEnvasado, p.estilo) }))
    .sort((a, b) => a.horas - b.horas);

  const handleConfirmDespacho = () => {
    if (!palletDespacho) return;
    onDespacho(palletDespacho);
    setPalletDespacho(null);
    setDespachoMode(false);
  };

  const tabs: { id: FilterTipo; label: string }[] = [
    { id: 'todos', label: 'Todos' },
    { id: 'Ingreso', label: 'Ingresos' },
    { id: 'Despacho', label: 'Despachos' },
    { id: 'Movimiento', label: 'Movimientos' },
    { id: 'Nota', label: 'Notas' },
  ];

  const countToday = (tipo: FilterTipo) => {
    const today = new Date().toDateString();
    const list = tipo === 'todos' ? actividad : actividad.filter(a => a.tipo === tipo);
    return list.filter(a => new Date(a.fechaHora).toDateString() === today).length;
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-4 sm:px-8 pt-5 sm:pt-8 pb-4 border-b border-[#2a2a2a] flex-shrink-0">
        <div className="mb-5">
          <h2 className="text-white text-xl sm:text-2xl font-semibold mb-1">Ingresos y Despachos</h2>
          <p className="text-gray-400 text-sm">Registro de movimientos de la cámara de frío</p>
        </div>

        {/* Action CTAs — apilados en móvil */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <button
            onClick={onNuevoIngreso}
            className="flex-1 py-4 bg-amber-600/15 border-2 border-amber-600/40 hover:bg-amber-600/25 hover:border-amber-500 rounded-xl transition-all flex items-center justify-center gap-3"
          >
            <div className="w-10 h-10 bg-amber-600 rounded-lg flex items-center justify-center shrink-0">
              <Package size={20} className="text-white" />
            </div>
            <div className="text-left">
              <p className="text-amber-400 font-semibold">Registrar Ingreso</p>
              <p className="text-gray-500 text-xs">Nuevo pallet a la cámara</p>
            </div>
          </button>

          <button
            onClick={() => { setDespachoMode(!despachoMode); setPalletDespacho(null); }}
            className={`flex-1 py-4 rounded-xl transition-all flex items-center justify-center gap-3 border-2 ${
              despachoMode
                ? 'bg-blue-600/15 border-blue-600/50'
                : 'bg-[#1a1a1a] border-[#2a2a2a] hover:bg-[#252525] hover:border-[#3a3a3a]'
            }`}
          >
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${despachoMode ? 'bg-blue-600' : 'bg-[#2a2a2a]'}`}>
              <Truck size={20} className="text-white" />
            </div>
            <div className="text-left">
              <p className={`font-semibold ${despachoMode ? 'text-blue-400' : 'text-gray-300'}`}>Registrar Despacho</p>
              <p className="text-gray-500 text-xs">Seleccionar pallet</p>
            </div>
          </button>
        </div>

        {/* Despacho selector */}
        {despachoMode && (
          <div className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-4 mb-4">
            <p className="text-white font-medium mb-3 flex items-center gap-2 text-sm">
              <ChevronDown size={15} className="text-amber-400" />
              Seleccionar pallet <span className="text-gray-500 font-normal">(por urgencia FIFO)</span>
            </p>
            <div className="space-y-2 max-h-52 overflow-y-auto">
              {palletsParaDespacho.map(p => {
                const isSelected = palletDespacho?.id === p.id;
                const fifoCfg = {
                  critico:    { badge: 'bg-red-500 text-white',    icon: AlertTriangle, iconColor: 'text-red-400' },
                  preventivo: { badge: 'bg-amber-500 text-black',  icon: Clock,         iconColor: 'text-amber-400' },
                  activo:     { badge: 'bg-emerald-600 text-white', icon: CheckCircle,   iconColor: 'text-emerald-400' },
                }[p.fifo];
                const FifoIcon = fifoCfg.icon;
                return (
                  <button
                    key={p.id}
                    onClick={() => setPalletDespacho(isSelected ? null : p)}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${
                      isSelected ? 'border-amber-500/60 bg-amber-500/10' : 'border-[#2a2a2a] hover:border-[#3a3a3a] hover:bg-[#1a1a1a]'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${isSelected ? 'border-amber-400 bg-amber-400' : 'border-[#3a3a3a]'}`}>
                      {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-[#1a1a1a]" />}
                    </div>
                    <FifoIcon size={13} className={`${fifoCfg.iconColor} shrink-0`} />
                    <span className="text-white font-medium text-sm truncate">{p.lote}</span>
                    <span className="text-gray-400 text-xs shrink-0">{p.estilo}</span>
                    <span className="text-gray-500 text-xs shrink-0">{ROW_LABELS[p.posicion.row]}{p.posicion.col + 1}</span>
                    <span className={`ml-auto px-2 py-0.5 rounded text-xs font-bold shrink-0 ${fifoCfg.badge}`}>
                      {Math.round(p.horas)}h
                    </span>
                  </button>
                );
              })}
            </div>
            {palletDespacho && (
              <div className="flex gap-3 mt-3 pt-3 border-t border-[#2a2a2a]">
                <button
                  onClick={() => { setPalletDespacho(null); setDespachoMode(false); }}
                  className="flex-1 py-3 border border-[#2a2a2a] text-gray-400 rounded-xl text-sm hover:bg-[#1a1a1a] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirmDespacho}
                  className="flex-[2] py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <Truck size={14} />
                  Despachar {palletDespacho.lote}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Summary diario */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500">
          <span>Hoy:</span>
          <span className="text-emerald-400">{countToday('Ingreso')} ingresos</span>
          <span>·</span>
          <span className="text-amber-400">{countToday('Despacho')} despachos</span>
          <span>·</span>
          <span className="text-blue-400">{countToday('Movimiento')} movimientos</span>
        </div>
      </div>

      {/* Tabs + lista */}
      <div className="flex flex-col flex-1 min-h-0">
        <div className="px-4 sm:px-8 py-3 border-b border-[#2a2a2a] flex-shrink-0 overflow-x-auto">
          <div className="flex gap-1 bg-[#0f0f0f] p-1 rounded-xl w-fit">
            {tabs.map(t => (
              <button
                key={t.id}
                onClick={() => setFilter(t.id)}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  filter === t.id ? 'bg-[#2a2a2a] text-white' : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4 space-y-2">
          {filtered.map((entry, idx) => {
            const cfg = tipoConfig[entry.tipo];
            const Icon = cfg.icon;
            const isFirst = idx === 0 || new Date(filtered[idx - 1].fechaHora).toDateString() !== new Date(entry.fechaHora).toDateString();
            return (
              <div key={entry.id}>
                {isFirst && (
                  <div className="flex items-center gap-3 my-3">
                    <div className="h-px flex-1 bg-[#2a2a2a]" />
                    <span className="text-gray-600 text-xs shrink-0">
                      {new Date(entry.fechaHora).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })}
                    </span>
                    <div className="h-px flex-1 bg-[#2a2a2a]" />
                  </div>
                )}
                <div className={`flex items-start gap-3 p-4 rounded-xl border ${cfg.bg}`}>
                  <div className="w-9 h-9 rounded-lg bg-[#1a1a1a] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon size={16} className={cfg.color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded text-xs font-bold border ${cfg.bg} ${cfg.color}`}>{entry.tipo.toUpperCase()}</span>
                      <span className="text-white font-semibold text-sm">{entry.lote}</span>
                      <span className="text-gray-400 text-xs">{entry.estilo}</span>
                      {entry.cantidad && <span className="text-gray-500 text-xs">· {entry.cantidad} cj.</span>}
                    </div>
                    <p className="text-gray-300 text-sm leading-snug">{entry.descripcion}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-gray-500 text-xs">{formatRelative(entry.fechaHora)}</p>
                    <p className="text-gray-600 text-xs mt-0.5">{entry.usuario}</p>
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <FileText size={36} className="mx-auto mb-3 text-gray-600" />
              <p className="text-sm">Sin registros para este filtro</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
