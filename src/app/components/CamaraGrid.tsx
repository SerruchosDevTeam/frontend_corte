import { Beer, AlertTriangle, Clock } from 'lucide-react';

export interface Pallet {
  id: string;
  lote: string;
  estilo: 'Lager' | 'IPA' | 'Ámbar' | 'Stout';
  fechaEnvasado: string;
  posicion: { row: number; col: number };
  estado: 'En Cámara' | 'En Camión' | 'Entregado' | 'Reservado';
  cantidad: number;
  notasCalidad?: string[];
}

export type FIFOStatus = 'critico' | 'preventivo' | 'activo';

export const calcularHorasRestantes = (fechaEnvasado: string, estilo: string): number => {
  const limites: Record<string, number> = { 'Lager': 24, 'IPA': 24, 'Ámbar': 72, 'Stout': 72 };
  const horasTranscurridas = (Date.now() - new Date(fechaEnvasado).getTime()) / 3600000;
  return Math.max(0, (limites[estilo] ?? 72) - horasTranscurridas);
};

export const calcularEstadoFIFO = (pallet: Pallet): FIFOStatus => {
  const horas = calcularHorasRestantes(pallet.fechaEnvasado, pallet.estilo);
  if (horas < 6) return 'critico';
  if (horas < 12) return 'preventivo';
  return 'activo';
};

export const fifoLabel = (status: FIFOStatus): string =>
  ({ critico: 'CRÍTICO', preventivo: 'PREVENTIVO', activo: 'ÓPTIMO' })[status];

const GRID_ROWS = 5;
const GRID_COLS = 5;

const ROW_LABELS = ['A', 'B', 'C', 'D', 'E'];

export const estiloColors: Record<string, string> = {
  'Lager': 'border-blue-400 bg-blue-500/10',
  'IPA': 'border-green-400 bg-green-500/10',
  'Ámbar': 'border-amber-400 bg-amber-500/10',
  'Stout': 'border-purple-400 bg-purple-500/10',
};

interface CamaraGridProps {
  pallets: Pallet[];
  onPalletClick: (pallet: Pallet) => void;
  selectedPallet?: Pallet | null;
  showFIFOIndicator?: boolean;
  showLabels?: boolean;
  suggestedPosition?: { row: number; col: number } | null;
}

export function CamaraGrid({
  pallets,
  onPalletClick,
  selectedPallet,
  showFIFOIndicator = true,
  showLabels = false,
  suggestedPosition,
}: CamaraGridProps) {
  const getPalletAt = (row: number, col: number) =>
    pallets.find(p => p.posicion.row === row && p.posicion.col === col);

  const getFIFOBorderClass = (status: FIFOStatus) => {
    if (status === 'critico') return 'ring-2 ring-[#EF4444]';
    if (status === 'preventivo') return 'ring-[1.5px] ring-[#FF9500]';
    return '';
  };

  return (
    <div className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-white font-semibold mb-0.5">Distribución de Cámara de Frío</h3>
          <p className="text-gray-400 text-sm">Vista en tiempo real · {pallets.filter(p => p.estado === 'En Cámara').length}/25 posiciones ocupadas</p>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 rounded-lg">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-blue-300 text-xs font-medium">2.1°C</span>
        </div>
      </div>

      <div className="flex gap-2">
        {showLabels && (
          <div className="flex flex-col gap-2 pt-6">
            {ROW_LABELS.map(label => (
              <div key={label} className="flex items-center justify-center text-gray-500 text-xs font-medium" style={{ height: 'calc((100% - 32px) / 5)' }}>
                {label}
              </div>
            ))}
          </div>
        )}

        <div className="flex-1">
          {showLabels && (
            <div className="grid mb-1" style={{ gridTemplateColumns: `repeat(${GRID_COLS}, 1fr)`, gap: '8px' }}>
              {Array.from({ length: GRID_COLS }, (_, i) => (
                <div key={i} className="text-center text-gray-500 text-xs font-medium">{i + 1}</div>
              ))}
            </div>
          )}

          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${GRID_COLS}, 1fr)` }}>
            {Array.from({ length: GRID_ROWS * GRID_COLS }, (_, index) => {
              const row = Math.floor(index / GRID_COLS);
              const col = index % GRID_COLS;
              const pallet = getPalletAt(row, col);
              const isSelected = selectedPallet?.id === pallet?.id;
              const isSuggested = suggestedPosition?.row === row && suggestedPosition?.col === col;

              if (!pallet) {
                return (
                  <div
                    key={`empty-${row}-${col}`}
                    className={`aspect-square rounded-lg flex items-center justify-center transition-all ${
                      isSuggested
                        ? 'bg-amber-500/20 border-2 border-amber-400 animate-pulse'
                        : 'bg-[#0f0f0f] border border-dashed border-[#2a2a2a]'
                    }`}
                  >
                    {isSuggested ? (
                      <span className="text-amber-400 text-[9px] font-bold">AQUÍ</span>
                    ) : (
                      <span className="text-gray-700 text-[10px]">{ROW_LABELS[row]}{col + 1}</span>
                    )}
                  </div>
                );
              }

              const fifoStatus = calcularEstadoFIFO(pallet);

              return (
                <button
                  key={pallet.id}
                  onClick={() => onPalletClick(pallet)}
                  className={`relative aspect-square border-2 rounded-lg p-1.5 flex flex-col items-center justify-center transition-all hover:scale-105 active:scale-95 ${
                    estiloColors[pallet.estilo]
                  } ${isSelected ? 'ring-2 ring-white ring-offset-1 ring-offset-[#1a1a1a]' : showFIFOIndicator ? getFIFOBorderClass(fifoStatus) : ''}`}
                >
                  {showFIFOIndicator && fifoStatus === 'critico' && (
                    <div className="absolute inset-0 rounded-lg bg-red-500/10 pointer-events-none" />
                  )}
                  {showFIFOIndicator && fifoStatus !== 'activo' && (
                    <div className="absolute top-1 right-1 z-10">
                      {fifoStatus === 'critico' && (
                        <div className="bg-[#2E1212] rounded-full p-0.5">
                          <AlertTriangle size={10} className="text-[#EF4444]" />
                        </div>
                      )}
                      {fifoStatus === 'preventivo' && (
                        <div className="bg-[#2E1E0A] rounded-full p-0.5">
                          <Clock size={10} className="text-[#F97316]" />
                        </div>
                      )}
                    </div>
                  )}
                  <div className="relative z-[1] flex flex-col items-center justify-center">
                    <Beer size={16} className="text-white mb-0.5" />
                    <span className="text-white text-[10px] font-semibold leading-tight">{pallet.lote.split('-').slice(0,2).join('-')}</span>
                    <span className="text-gray-300 text-[9px]">{pallet.estilo}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
        {[
          { estilo: 'Lager', color: 'border-blue-400 bg-blue-500/10' },
          { estilo: 'IPA', color: 'border-green-400 bg-green-500/10' },
          { estilo: 'Ámbar', color: 'border-amber-400 bg-amber-500/10' },
          { estilo: 'Stout', color: 'border-purple-400 bg-purple-500/10' },
        ].map(({ estilo, color }) => (
          <div key={estilo} className="flex items-center gap-1.5">
            <div className={`w-3.5 h-3.5 border-2 rounded-sm ${color}`} />
            <span className="text-gray-400 text-xs">{estilo}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5 ml-2">
          <AlertTriangle size={12} className="text-red-400" />
          <span className="text-gray-400 text-xs">Crítico</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock size={12} className="text-orange-400" />
          <span className="text-gray-400 text-xs">Preventivo</span>
        </div>
      </div>
    </div>
  );
}
