import { useState } from 'react';
import { X, CheckCircle, Minus, Plus, ArrowRight, Package } from 'lucide-react';
import { Pallet, estiloColors } from './CamaraGrid';

interface NuevoIngresoModalProps {
  pallets: Pallet[];
  onClose: () => void;
  onConfirm: (pallet: Omit<Pallet, 'id'>) => void;
}

const GRID_ROWS = 5;
const GRID_COLS = 5;

const estiloConfig = {
  Lager:  { label: 'Delicada · Máx 24h fuera', prefix: 'L', defaultCantidad: 48, mini: 'bg-blue-500/50' },
  IPA:    { label: 'Delicada · Máx 24h fuera', prefix: 'I', defaultCantidad: 36, mini: 'bg-green-500/50' },
  Ámbar:  { label: 'Robusta · Máx 72h fuera',  prefix: 'A', defaultCantidad: 40, mini: 'bg-amber-500/50' },
  Stout:  { label: 'Robusta · Máx 72h fuera',  prefix: 'S', defaultCantidad: 32, mini: 'bg-purple-500/50' },
} as const;

const sugerirUbicacion = (estilo: string, pallets: Pallet[]): { row: number; col: number } | null => {
  const ocupadas = new Set(pallets.map(p => `${p.posicion.row},${p.posicion.col}`));
  const candidates: Array<{ row: number; col: number; score: number }> = [];
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      if (ocupadas.has(`${row},${col}`)) continue;
      let score = 0;
      for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
        const nr = row + dr, nc = col + dc;
        if (nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < GRID_COLS) {
          const neighbor = pallets.find(p => p.posicion.row === nr && p.posicion.col === nc);
          if (neighbor?.estilo === estilo) score += 10;
        }
      }
      score += (GRID_ROWS - 1 - row) * 3;
      score += (2 - Math.abs(col - 2));
      candidates.push({ row, col, score });
    }
  }
  if (!candidates.length) return null;
  return candidates.sort((a, b) => b.score - a.score)[0];
};

const generarLote = (prefix: string): string => {
  const now = new Date();
  const seq = String(Math.floor(Math.random() * 900 + 100));
  return `${prefix}-${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}-${seq}`;
};

const ROW_LABELS = ['A', 'B', 'C', 'D', 'E'];

export function NuevoIngresoModal({ pallets, onClose, onConfirm }: NuevoIngresoModalProps) {
  const [estilo, setEstilo] = useState<keyof typeof estiloConfig | null>(null);
  const [lote, setLote] = useState('');
  const [cantidad, setCantidad] = useState(48);
  const [nota, setNota] = useState('');

  const sugerencia = estilo ? sugerirUbicacion(estilo, pallets) : null;

  const handleSelectEstilo = (e: keyof typeof estiloConfig) => {
    setEstilo(e);
    setLote(generarLote(estiloConfig[e].prefix));
    setCantidad(estiloConfig[e].defaultCantidad);
  };

  const handleConfirm = () => {
    if (!estilo || !sugerencia) return;
    onConfirm({
      lote, estilo,
      fechaEnvasado: new Date().toISOString(),
      posicion: sugerencia,
      estado: 'En Cámara',
      cantidad,
      notasCalidad: nota.trim() ? [nota.trim()] : [],
    });
    onClose();
  };

  const miniEstiloColor: Record<string, string> = {
    Lager: 'bg-blue-500/50', IPA: 'bg-green-500/50',
    Ámbar: 'bg-amber-500/50', Stout: 'bg-purple-500/50',
  };

  return (
    /* Móvil: bottom-sheet desde abajo. Desktop: centrado */
    <div
      className="fixed inset-0 bg-black/75 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] w-full sm:max-w-[640px] shadow-2xl flex flex-col
        max-h-[92vh] rounded-t-2xl sm:rounded-2xl border-t sm:border
      ">
        {/* Drag handle móvil */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-10 h-1 bg-[#3a3a3a] rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a2a2a] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-amber-600/20 rounded-xl flex items-center justify-center">
              <Package className="text-amber-400" size={18} />
            </div>
            <div>
              <h2 className="text-white font-semibold">Registrar Ingreso</h2>
              <p className="text-gray-400 text-xs">Nuevo pallet a la cámara de frío</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#2a2a2a] transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-5 space-y-5">

          {/* PASO 1: Estilo */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs flex items-center justify-center font-bold">1</span>
              <span className="text-white font-medium text-sm">¿Qué estilo vas a ingresar?</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {(Object.keys(estiloConfig) as Array<keyof typeof estiloConfig>).map((e) => {
                const cfg = estiloConfig[e];
                const isSelected = estilo === e;
                const colorClass = estiloColors[e];
                return (
                  <button
                    key={e}
                    onClick={() => handleSelectEstilo(e)}
                    className={`border-2 rounded-xl p-3.5 text-left transition-all ${colorClass} ${
                      isSelected ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-[#1a1a1a]' : 'hover:brightness-110'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-white font-semibold text-sm">{e}</span>
                      {isSelected && <CheckCircle size={14} className="text-amber-400" />}
                    </div>
                    <p className="text-gray-400 text-xs leading-tight">{cfg.label}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {estilo && (
            <>
              {/* PASO 2: Datos */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs flex items-center justify-center font-bold">2</span>
                  <span className="text-white font-medium text-sm">Datos del lote</span>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="text-gray-400 text-xs mb-1.5 block">ID de Lote</label>
                    <input
                      value={lote}
                      onChange={(e) => setLote(e.target.value)}
                      className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-4 py-3.5 text-white focus:border-amber-500 focus:outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-gray-400 text-xs mb-1.5 block">Cantidad (cajas)</label>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setCantidad(q => Math.max(1, q - 1))}
                        className="w-14 h-14 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl flex items-center justify-center text-white hover:bg-[#252525] active:bg-[#303030] transition-colors"
                      >
                        <Minus size={18} />
                      </button>
                      <span className="flex-1 text-center text-white text-2xl font-bold bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl py-3">{cantidad}</span>
                      <button
                        onClick={() => setCantidad(q => q + 1)}
                        className="w-14 h-14 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl flex items-center justify-center text-white hover:bg-[#252525] active:bg-[#303030] transition-colors"
                      >
                        <Plus size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* PASO 3: Sugerencia */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs flex items-center justify-center font-bold">3</span>
                  <span className="text-white font-medium text-sm">Ubicación sugerida</span>
                  {sugerencia && (
                    <span className="ml-auto flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs rounded-full">
                      <CheckCircle size={10} />
                      0 a mover
                    </span>
                  )}
                </div>

                {sugerencia ? (
                  <div className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-4">
                    {/* Mini grid */}
                    <div className="flex justify-center mb-4">
                      <div>
                        <div className="flex gap-0.5 mb-0.5 pl-4">
                          {Array.from({ length: GRID_COLS }, (_, c) => (
                            <div key={c} className="w-8 text-center text-[9px] text-gray-600">{c + 1}</div>
                          ))}
                        </div>
                        {Array.from({ length: GRID_ROWS }, (_, row) => (
                          <div key={row} className="flex gap-0.5 mb-0.5">
                            <div className="w-4 flex items-center justify-center text-[9px] text-gray-600">{ROW_LABELS[row]}</div>
                            {Array.from({ length: GRID_COLS }, (_, col) => {
                              const p = pallets.find(p => p.posicion.row === row && p.posicion.col === col);
                              const isSugg = sugerencia.row === row && sugerencia.col === col;
                              const isSameEstilo = p?.estilo === estilo;
                              return (
                                <div
                                  key={col}
                                  className={`w-8 h-8 rounded flex items-center justify-center ${
                                    isSugg
                                      ? 'bg-amber-500/30 border-2 border-amber-400 animate-pulse'
                                      : p
                                      ? `${miniEstiloColor[p.estilo]} border border-white/10 ${isSameEstilo ? 'ring-1 ring-amber-400/50' : ''}`
                                      : 'bg-[#1a1a1a] border border-dashed border-[#2a2a2a]'
                                  }`}
                                >
                                  {isSugg && <ArrowRight size={10} className="text-amber-300" />}
                                </div>
                              );
                            })}
                          </div>
                        ))}
                        <div className="mt-2 flex gap-3 text-[9px] text-gray-600 pl-4">
                          <div className="flex items-center gap-1"><div className="w-3 h-3 bg-amber-500/30 border border-amber-400 rounded-sm" />Sugerido</div>
                          <div className="flex items-center gap-1"><div className="w-3 h-3 bg-blue-500/50 border border-white/10 rounded-sm" />Ocupado</div>
                        </div>
                      </div>
                    </div>

                    {/* Detalle de sugerencia */}
                    <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg px-4 py-3 mb-3">
                      <p className="text-amber-400 font-semibold">Fila {ROW_LABELS[sugerencia.row]} · Posición {sugerencia.col + 1}</p>
                      <p className="text-gray-400 text-xs mt-0.5">Mejor posición disponible para {estilo}</p>
                    </div>
                    <ul className="space-y-1.5 text-xs text-gray-400">
                      <li className="flex items-center gap-2"><CheckCircle size={11} className="text-emerald-400 shrink-0" />Sin necesidad de mover otros pallets</li>
                      <li className="flex items-center gap-2"><CheckCircle size={11} className="text-emerald-400 shrink-0" />Agrupa con otros pallets {estilo}</li>
                      <li className="flex items-center gap-2"><CheckCircle size={11} className="text-emerald-400 shrink-0" />Compatible con flujo FIFO</li>
                    </ul>
                  </div>
                ) : (
                  <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-center">
                    <p className="text-red-400 font-medium">Cámara llena</p>
                    <p className="text-gray-400 text-sm mt-1">Registra un despacho primero.</p>
                  </div>
                )}
              </div>

              {/* Nota opcional */}
              <div>
                <label className="text-gray-400 text-sm block mb-2">Nota de calidad <span className="text-gray-600">(opcional)</span></label>
                <textarea
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  placeholder="Temperatura al ingreso, observaciones del lote…"
                  className="w-full h-20 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-3 text-white placeholder-gray-600 resize-none focus:border-amber-500 focus:outline-none text-sm"
                />
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-[#2a2a2a] flex gap-3 flex-shrink-0">
          <button
            onClick={onClose}
            className="flex-1 py-3.5 border border-[#2a2a2a] text-gray-400 rounded-xl hover:bg-[#252525] hover:text-white transition-colors font-medium"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={!estilo || !sugerencia}
            className="flex-[2] py-3.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Confirmar Ingreso
          </button>
        </div>
      </div>
    </div>
  );
}
