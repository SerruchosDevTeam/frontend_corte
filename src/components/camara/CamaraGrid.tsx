'use client';

import { AlertTriangle, Clock } from 'lucide-react';
import { FIFOStatus, Pallet } from '@/lib/types';
import { calcularEstadoFIFO, estiloColors } from '@/lib/fifo';
import { GRID_COLS, GRID_ROWS, ROW_LABELS, MAX_NIVELES, CAMARA_CAPACIDAD, POSICIONES_BLOQUEADAS } from '@/lib/constants';
import { puedeApilar, esPosicionValida } from '@/lib/apilado';

// Solo el fondo del estilo, sin borde — para mantener el color de fondo al seleccionar
// y solo cambiar los bordes a blanco (US: selección al estilo NuevoIngreso).
const estiloBgColor: Record<Pallet['estilo'], string> = {
  Lager: 'bg-blue-500/10',
  IPA: 'bg-green-500/10',
  Ámbar: 'bg-amber-500/10',
  Stout: 'bg-purple-500/10',
};

// Color sólido del estilo, para los rótulos de nivel (N1, N2…) de los pallets apilados.
const estiloDotColor: Record<Pallet['estilo'], string> = {
  Lager: 'bg-blue-400',
  IPA: 'bg-green-400',
  Ámbar: 'bg-amber-400',
  Stout: 'bg-purple-400',
};

interface CamaraGridProps {
  pallets: Pallet[];
  onPalletClick: (pallet: Pallet) => void;
  selectedPallet?: Pallet | null;
  showFIFOIndicator?: boolean;
  showLabels?: boolean;
  suggestedPosition?: { row: number; col: number } | null;
  temperatura?: number;
  /** US-R9: modo reorganizar — las celdas con espacio libre (vacías o con nivel disponible) se vuelven destinos tocables. */
  modoReorganizar?: boolean;
  onEmptyCellClick?: (row: number, col: number) => void;
  /** Vista de cámara en pantalla completa: agranda los símbolos de alerta/preventivo por pallet. */
  alertasGrandes?: boolean;
  /** US: drag & drop — pallet que se arrastra y celda bajo el cursor (preview "cómo quedaría").
      El nivel se elige con la altura del puntero dentro de la celda (arriba = tope, abajo = base). */
  draggingPallet?: Pallet | null;
  dragPreviewDestino?: { row: number; col: number; nivel: number } | null;
  onPalletDragStart?: (pallet: Pallet) => void;
  onCellDragOver?: (row: number, col: number, nivel: number) => void;
  onCellDragLeave?: () => void;
  onCellDrop?: (row: number, col: number, nivel: number) => void;
}

export function CamaraGrid({
  pallets,
  onPalletClick,
  selectedPallet,
  showFIFOIndicator = true,
  showLabels = false,
  suggestedPosition,
  temperatura = 2.1,
  modoReorganizar = false,
  onEmptyCellClick,
  alertasGrandes = false,
  draggingPallet = null,
  dragPreviewDestino = null,
  onPalletDragStart,
  onCellDragOver,
  onCellDragLeave,
  onCellDrop,
}: CamaraGridProps) {
  // Todos los pallets EN CÁMARA de una celda (puede haber hasta MAX_NIVELES), ordenados
  // de nivel 1 (base) hacia arriba. Los despachados (En Camión) ya no están en la cámara.
  const getStackAt = (row: number, col: number) =>
    pallets
      .filter(p => p.estado === 'En Cámara' && p.posicion.row === row && p.posicion.col === col)
      .sort((a, b) => (a.posicion.nivel ?? 1) - (b.posicion.nivel ?? 1));

  // Peor estado FIFO entre todos los niveles de la celda, para mostrar la alerta
  // aunque el nivel crítico no sea el visible
  const peorEstado = (stack: Pallet[]): FIFOStatus =>
    stack.reduce<FIFOStatus>((peor, p) => {
      const s = calcularEstadoFIFO(p);
      if (peor === 'critico' || s === 'critico') return 'critico';
      if (peor === 'preventivo' || s === 'preventivo') return 'preventivo';
      return 'activo';
    }, 'activo');

  const enCamara = pallets.filter(p => p.estado === 'En Cámara');
  const celdasOcupadas = new Set(enCamara.map(p => `${p.posicion.row}-${p.posicion.col}`)).size;
  const hayApilados = enCamara.length > celdasOcupadas;

  return (
    <div className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-white font-semibold mb-0.5">Distribución de Cámara de Frío</h3>
          <p className="text-gray-400 text-sm">
            Vista en tiempo real · {enCamara.length}/{CAMARA_CAPACIDAD} pallets
            {hayApilados && ` · ${celdasOcupadas} posiciones ocupadas`}
          </p>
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

        <div className="flex-1 min-w-0">
          {showLabels && (
            <div className="grid mb-1" style={{ gridTemplateColumns: `repeat(${GRID_COLS}, 1fr)`, gap: '8px' }}>
              {Array.from({ length: GRID_COLS }, (_, i) => (
                <div key={i} className="text-center text-gray-500 text-xs font-medium">{i + 1}</div>
              ))}
            </div>
          )}

          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))` }}>
            {Array.from({ length: GRID_ROWS * GRID_COLS }, (_, index) => {
              const row = Math.floor(index / GRID_COLS);
              const col = index % GRID_COLS;
              const stack = getStackAt(row, col);
              const isSuggested = suggestedPosition?.row === row && suggestedPosition?.col === col;
              // En modo reorganizar: si ya hay un pallet en mano y la celda tiene espacio → es destino.
              // Si no hay pallet en mano → se toma el pallet (suelto o apilado) para moverlo.
              const palletEnMano = modoReorganizar && !!selectedPallet;
              const destinoValido = palletEnMano ? esPosicionValida(row, col, selectedPallet!.envase) : true;
              const hayEspacio = stack.length < MAX_NIVELES && (!palletEnMano || (puedeApilar(stack, selectedPallet!) && destinoValido));

              // Drag & drop: el pallet arrastrado se previsualiza (fantasma ámbar) en la celda bajo el cursor,
              // respetando la regla de apilado (Lata arriba del todo, máx. MAX_NIVELES).
              const esGhostTarget = modoReorganizar && !!draggingPallet && !!dragPreviewDestino &&
                dragPreviewDestino.row === row && dragPreviewDestino.col === col &&
                !stack.some(p => p.id === draggingPallet!.id) && puedeApilar(stack, draggingPallet!) &&
                esPosicionValida(row, col, draggingPallet!.envase);
              const ghostNivel = esGhostTarget
                ? Math.min(dragPreviewDestino!.nivel, stack.length + 1)
                : 0;
              const displayStack = esGhostTarget
                ? [...stack, { ...draggingPallet!, posicion: { ...draggingPallet!.posicion, row, col, nivel: ghostNivel } }]
                    .sort((a, b) => (a.posicion.nivel ?? 1) - (b.posicion.nivel ?? 1))
                : stack;

              // Nivel según la altura del puntero dentro de la celda: arriba = tope, abajo = base.
              // Bandas iguales (mitad/tercio/cuarto de la celda por nivel).
              const calcNivel = (e: React.DragEvent, stackLen: number) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const frac = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
                const nivelMax = Math.min(stackLen + 1, MAX_NIVELES);
                if (draggingPallet?.envase === 'Lata') return nivelMax; // la Lata siempre en el tope
                const zona = Math.min(Math.floor(frac * nivelMax), nivelMax - 1);
                return nivelMax - zona;
              };
              const dropHandlers = modoReorganizar && onCellDrop ? {
                onDragOver: (e: React.DragEvent) => { e.preventDefault(); onCellDragOver?.(row, col, calcNivel(e, stack.length)); },
                onDragLeave: () => onCellDragLeave?.(),
                onDrop: (e: React.DragEvent) => { e.preventDefault(); onCellDrop(row, col, calcNivel(e, stack.length)); onCellDragLeave?.(); },
              } : {};

              const isBloqueada = POSICIONES_BLOQUEADAS.some(p => p.row === row && p.col === col);

              if (isBloqueada) {
                return (
                  <div key={`blocked-${row}-${col}`} className="aspect-square min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center bg-[#0a0a0a] border border-[#1a1a1a]">
                    <span className="text-[9px] text-gray-700 font-medium">{ROW_LABELS[row]}{col + 1}</span>
                  </div>
                );
              }

              if (stack.length === 0) {
                const cellClass = `aspect-square min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center transition-all ${
                  isSuggested
                    ? 'bg-amber-500/20 border-2 border-amber-400 animate-pulse'
                    : esGhostTarget
                    ? 'bg-amber-500/20 border-2 border-amber-400'
                    : modoReorganizar
                    ? 'bg-[#0f0f0f] border border-dashed border-amber-500/50 hover:bg-amber-500/15 cursor-pointer'
                    : 'bg-[#0f0f0f] border border-dashed border-[#2a2a2a]'
                }`;
                const content = esGhostTarget ? (
                  <img
                    src={draggingPallet!.envase === 'Lata' ? '/lata.png' : '/barril.png'}
                    alt=""
                    className="w-full h-full object-contain p-[18%] opacity-40"
                  />
                ) : isSuggested ? (
                  <span className="text-amber-400 text-[9px] font-bold">AQUÍ</span>
                ) : (
                  <span className={`text-[10px] ${modoReorganizar ? 'text-amber-500/70' : 'text-gray-700'}`}>{ROW_LABELS[row]}{col + 1}</span>
                );
                return modoReorganizar && onEmptyCellClick ? (
                  <button key={`empty-${row}-${col}`} onClick={() => onEmptyCellClick(row, col)} className={cellClass} {...dropHandlers}>
                    {content}
                  </button>
                ) : (
                  <div key={`empty-${row}-${col}`} className={cellClass} {...dropHandlers}>
                    {content}
                  </div>
                );
              }

              // Pallet visible de la celda: el del nivel más alto ocupado
              const palletTope = displayStack[displayStack.length - 1];
              const isSelected = !!selectedPallet && stack.some(p => p.id === selectedPallet.id);
              const estado = peorEstado(stack);
              const estaApilado = displayStack.length > 1;

              const handleClick = () => {
                if (modoReorganizar && onEmptyCellClick && palletEnMano && hayEspacio) {
                  onEmptyCellClick(row, col);
                  return;
                }
                onPalletClick(palletTope);
              };

              // Cada pallet de la pila es independiente: apretarlo abre el detalle de ESE lote.
              const handleNivelClick = (p: Pallet) => {
                if (modoReorganizar && onEmptyCellClick && palletEnMano && hayEspacio) {
                  onEmptyCellClick(row, col);
                  return;
                }
                onPalletClick(p);
              };

              const cellClassName = `relative aspect-square min-w-0 min-h-0 overflow-hidden border-2 rounded-lg ${estaApilado ? 'p-[3px]' : 'p-1.5'} flex flex-col items-center justify-center transition-all hover:scale-105 active:scale-95 ${
                !estaApilado && isSelected
                  ? `${estiloBgColor[palletTope.estilo]} border-white ring-2 ring-white ring-offset-1 ring-offset-[#1a1a1a] scale-105`
                  : estaApilado
                  ? `border-[#2a2a2a]`
                  : estiloColors[palletTope.estilo]
              } ${
                modoReorganizar && hayEspacio ? 'outline outline-1 outline-offset-1 outline-amber-500/50' : ''
              }`;

              return estaApilado ? (
                <div key={`cell-${row}-${col}`} className={cellClassName} {...dropHandlers}>
                  {/* Celda con pallets apilados: cada nivel es su propia "mini-celda" con el borde
                      de su estilo y de su estado FIFO (nivel 1/base abajo, más alto arriba).
                      Cada nivel es un botón independiente: solo el pallet seleccionado muestra
                      borde blanco, y el rótulo del nivel va en la esquina del propio pallet. */}
                  <div className="relative z-[1] w-full h-full min-w-0 min-h-0 flex flex-col-reverse gap-[3px]">
                    {displayStack.map((p, i) => {
                      // Fantasma del pallet arrastrado: se muestra solo, sin clic.
                      if (esGhostTarget && p.id === draggingPallet!.id) {
                        return (
                          <div key={`ghost-${p.id}`} className="relative flex-1 min-h-0 min-w-0 rounded-[4px] border-2 border-dashed border-amber-400 bg-amber-500/10 opacity-70 flex items-center justify-center overflow-hidden">
                            <span className="absolute top-0.5 left-0.5 z-10 px-1 rounded-sm text-[10px] font-bold leading-tight bg-amber-400 text-black">
                              N{p.posicion.nivel}
                            </span>
                            <img
                              src={p.envase === 'Lata' ? '/lata.png' : '/barril.png'}
                              alt=""
                              className={`object-contain ${p.envase === 'Lata' ? 'w-[55%] h-[55%]' : 'w-[75%] h-[75%]'} opacity-50`}
                            />
                          </div>
                        );
                      }
                      const estadoNivel = calcularEstadoFIFO(p);
                      const nivelSeleccionado = selectedPallet?.id === p.id;
                      const estaArrastrandose = draggingPallet?.id === p.id;
                      return (
                        <button
                          key={p.id}
                          onClick={() => handleNivelClick(p)}
                          draggable={modoReorganizar}
                          onDragStart={(e) => { e.dataTransfer.setData('text/plain', p.id); e.dataTransfer.effectAllowed = 'move'; onPalletDragStart?.(p); }}
                          onDragEnd={() => onCellDragLeave?.()}
                          className={`relative flex-1 min-h-0 min-w-0 rounded-[4px] border flex items-center justify-center overflow-hidden transition-all hover:scale-[1.03] active:scale-95 ${
                            nivelSeleccionado
                              ? 'border-white ring-2 ring-white ring-offset-1 ring-offset-[#1a1a1a]'
                              : estiloColors[p.estilo]
                          } ${estaArrastrandose ? 'opacity-40' : ''}`}
                        >
                          <span className={`absolute top-0.5 left-0.5 z-10 px-1 rounded-sm text-[10px] font-bold leading-tight ${estiloDotColor[p.estilo]} text-black`}>
                            N{p.posicion.nivel ?? i + 1}
                          </span>
                          <img
                            src={p.envase === 'Lata' ? '/lata.png' : '/barril.png'}
                            alt={p.envase === 'Lata' ? 'Lata de cerveza' : 'Barril de cerveza'}
                            className={`object-contain ${p.envase === 'Lata' ? 'w-[55%] h-[55%]' : 'w-[75%] h-[75%]'}`}
                          />
                          {showFIFOIndicator && estadoNivel === 'critico' && (
                            <AlertTriangle size={alertasGrandes ? 14 : 10} className="absolute top-0.5 right-0.5 text-[#EF4444]" />
                          )}
                          {showFIFOIndicator && estadoNivel === 'preventivo' && (
                            <Clock size={alertasGrandes ? 14 : 10} className="absolute top-0.5 right-0.5 text-[#F97316]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <button
                  key={`cell-${row}-${col}`}
                  onClick={handleClick}
                  draggable={modoReorganizar}
                  onDragStart={(e) => { e.dataTransfer.setData('text/plain', palletTope.id); e.dataTransfer.effectAllowed = 'move'; onPalletDragStart?.(palletTope); }}
                  onDragEnd={() => onCellDragLeave?.()}
                  className={`${cellClassName} ${draggingPallet?.id === palletTope.id ? 'opacity-40' : ''}`}
                  {...dropHandlers}
                >
                  {showFIFOIndicator && estado === 'critico' && (
                    <div className="absolute inset-0 rounded-lg bg-red-500/10 pointer-events-none" />
                  )}
                  {showFIFOIndicator && estado !== 'activo' && (
                    <div className="absolute top-1 right-1 z-10">
                      {estado === 'critico' && (
                        <div className={`bg-[#2E1212] rounded-full ${alertasGrandes ? 'p-1' : 'p-1'}`}>
                          <AlertTriangle size={alertasGrandes ? 18 : 14} className="text-[#EF4444]" />
                        </div>
                      )}
                      {estado === 'preventivo' && (
                        <div className={`bg-[#2E1E0A] rounded-full ${alertasGrandes ? 'p-1' : 'p-1'}`}>
                          <Clock size={alertasGrandes ? 18 : 14} className="text-[#F97316]" />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Celda con un solo pallet: ícono centrado, color de estilo en el borde de toda la celda. */}
                  <div className="relative z-[1] w-full h-full min-w-0 min-h-0 flex flex-col items-center justify-center">
                    <img
                      src={palletTope.envase === 'Lata' ? '/lata.png' : '/barril.png'}
                      alt={palletTope.envase === 'Lata' ? 'Lata de cerveza' : 'Barril de cerveza'}
                      className={`w-full h-full object-contain ${alertasGrandes
                        ? palletTope.envase === 'Lata' ? 'p-[12%]' : 'p-[4%]'
                        : palletTope.envase === 'Lata' ? 'p-[22%]' : 'p-[12%]'
                      }`}
                    />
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