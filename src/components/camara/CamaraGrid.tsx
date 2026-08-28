'use client';

import { AlertTriangle, Clock } from 'lucide-react';
import { FIFOStatus, Pallet } from '@/lib/types';
import { calcularEstadoFIFO, estiloColors } from '@/lib/fifo';
import { GRID_COLS, GRID_ROWS, ROW_LABELS, MAX_NIVELES, CAMARA_CAPACIDAD, LATAS_COL_MIN, LATAS_COL_MAX, LATAS_ROW_MAX, BARRILES_COL_MIN, BARRILES_COL_MAX, MULTI_USO_ROW, MULTI_USO_COL_MIN, MULTI_USO_COL_MAX, POSICIONES_BLOQUEADAS, POSICION_LABELS, EXTRA_ZONE_LABEL, maxNivelesPara } from '@/lib/constants';
import { puedeApilar, esPosicionValida } from '@/lib/apilado';

const estiloBgColor: Record<Pallet['estilo'], string> = {
  Lager: 'bg-blue-500/10',
  IPA: 'bg-green-500/10',
  Ámbar: 'bg-amber-500/10',
  Stout: 'bg-purple-500/10',
};

const estiloDotColor: Record<Pallet['estilo'], string> = {
  Lager: 'bg-blue-400',
  IPA: 'bg-green-400',
  Ámbar: 'bg-amber-400',
  Stout: 'bg-purple-400',
};

const estiloRing: Record<Pallet['estilo'], string> = {
  Lager: 'ring-blue-400',
  IPA: 'ring-green-400',
  Ámbar: 'ring-amber-400',
  Stout: 'ring-purple-400',
};

type Zona = 'barriles' | 'latas' | 'multiuso';

const getZona = (row: number, col: number): Zona => {
  if (row === MULTI_USO_ROW && col >= MULTI_USO_COL_MIN && col <= MULTI_USO_COL_MAX) return 'multiuso';
  if (col >= LATAS_COL_MIN && col <= LATAS_COL_MAX && row <= LATAS_ROW_MAX) return 'latas';
  return 'barriles';
};

const zonaStyles: Record<Zona, { cellBg: string; border: string; label: string }> = {
  barriles: { cellBg: 'bg-blue-500/[0.03]', border: 'border-white/30 border-dashed', label: 'Zona Barriles' },
  latas: { cellBg: 'bg-green-500/[0.03]', border: 'border-white/30 border-dashed', label: 'Zona Latas' },
  multiuso: { cellBg: 'bg-amber-500/[0.03]', border: 'border-white/30 border-dashed', label: 'Zona Extra' },
};

const estiloRgb: Record<Pallet['estilo'], { bg: string; border: string }> = {
  Lager: { bg: 'rgba(59,130,246,0.12)', border: '#60a5fa' },
  IPA: { bg: 'rgba(34,197,94,0.12)', border: '#4ade80' },
  'Ámbar': { bg: 'rgba(245,158,11,0.12)', border: '#fbbf24' },
  Stout: { bg: 'rgba(168,85,247,0.12)', border: '#c084fc' },
};

const createDragImage = (pallet: Pallet): HTMLElement => {
  const W = 64, H = 72;
  const el = document.createElement('div');
  el.style.cssText = `position:fixed;top:-9999px;left:-9999px;width:${W}px;height:${H}px;border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,0.5);`;
  const c = estiloRgb[pallet.estilo];
  el.style.background = c.bg;
  el.style.border = `2px solid ${c.border}`;

  const label = document.createElement('span');
  label.textContent = `${ROW_LABELS[pallet.posicion.row]}${pallet.posicion.col + 1} · N${pallet.posicion.nivel ?? 1}`;
  label.style.cssText = `position:absolute;top:2px;left:3px;font-size:8px;font-weight:700;color:${c.border};z-index:2;`;
  el.appendChild(label);

  const img = document.createElement('img');
  img.src = pallet.envase === 'Lata' ? '/lata.png' : '/barril.png';
  img.style.cssText = 'width:44px;height:44px;object-contain;opacity:0.95;margin-top:4px;';
  el.appendChild(img);

  document.body.appendChild(el);
  return el;
};

interface CamaraGridProps {
  pallets: Pallet[];
  onPalletClick: (pallet: Pallet) => void;
  selectedPallet?: Pallet | null;
  showFIFOIndicator?: boolean;
  showLabels?: boolean;
  suggestedPosition?: { row: number; col: number } | null;
  temperatura?: number;
  modoReorganizar?: boolean;
  onEmptyCellClick?: (row: number, col: number) => void;
  alertasGrandes?: boolean;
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
  const getStackAt = (row: number, col: number) =>
    pallets
      .filter(p => p.estado === 'En Cámara' && p.posicion.row === row && p.posicion.col === col)
      .sort((a, b) => (a.posicion.nivel ?? 1) - (b.posicion.nivel ?? 1));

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

  const renderCell = (realRow: number, realCol: number) => {
    const stack = getStackAt(realRow, realCol);
    const isSuggested = suggestedPosition?.row === realRow && suggestedPosition?.col === realCol;
    const zona = getZona(realRow, realCol);
    const zStyles = zonaStyles[zona];
    const zonaColLabel = zona === 'barriles' ? realCol - BARRILES_COL_MIN + 1
      : zona === 'latas' ? realCol - LATAS_COL_MIN + 1
      : realCol - MULTI_USO_COL_MIN + 1;
    const cellRowLabel = zona === 'multiuso' ? EXTRA_ZONE_LABEL : ROW_LABELS[realRow];

    const isBloqueada = POSICIONES_BLOQUEADAS.some(p => p.row === realRow && p.col === realCol);
    if (isBloqueada) {
      const label = POSICION_LABELS[`${realRow}-${realCol}`] ?? `${ROW_LABELS[realRow]}${realCol + 1}`;
      return (
        <div key={`blocked-${realRow}-${realCol}`} className="min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center bg-[#0a0a0a] border border-[#1a1a1a]">
          <span className="text-[9px] text-gray-700 font-medium text-center leading-tight px-1">{label}</span>
        </div>
      );
    }

    const nivelMaxPosicion = maxNivelesPara(realRow, realCol);
    const palletEnMano = modoReorganizar && !!selectedPallet;
    const destinoValido = palletEnMano ? esPosicionValida(realRow, realCol, selectedPallet!.envase) : true;
    const hayEspacio = stack.length < nivelMaxPosicion && (!palletEnMano || (puedeApilar(stack, selectedPallet!, realRow, realCol) && destinoValido));

    const esGhostTarget = modoReorganizar && !!draggingPallet && !!dragPreviewDestino &&
      dragPreviewDestino.row === realRow && dragPreviewDestino.col === realCol &&
      !stack.some(p => p.id === draggingPallet!.id) && puedeApilar(stack, draggingPallet!, realRow, realCol) &&
      esPosicionValida(realRow, realCol, draggingPallet!.envase);
    const ghostNivel = esGhostTarget
      ? Math.min(dragPreviewDestino!.nivel, stack.length + 1)
      : 0;
    const displayStack = esGhostTarget
      ? [...stack, { ...draggingPallet!, posicion: { ...draggingPallet!.posicion, row: realRow, col: realCol, nivel: ghostNivel } }]
          .sort((a, b) => (a.posicion.nivel ?? 1) - (b.posicion.nivel ?? 1))
      : stack;

    const calcNivel = (e: React.DragEvent, stackLen: number) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const frac = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
      const nivelMax = Math.min(stackLen + 1, nivelMaxPosicion);
      if (draggingPallet?.envase === 'Lata') return nivelMax;
      const zonaNivel = Math.min(Math.floor(frac * nivelMax), nivelMax - 1);
      return nivelMax - zonaNivel;
    };
    const dropHandlers = modoReorganizar && onCellDrop ? {
      onDragOver: (e: React.DragEvent) => { e.preventDefault(); onCellDragOver?.(realRow, realCol, calcNivel(e, stack.length)); },
      onDragLeave: () => onCellDragLeave?.(),
      onDrop: (e: React.DragEvent) => { e.preventDefault(); onCellDrop(realRow, realCol, calcNivel(e, stack.length)); onCellDragLeave?.(); },
    } : {};

    if (stack.length === 0) {
      const cellClass = `min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center transition-all ${zStyles.cellBg} ${
        isSuggested
          ? 'bg-amber-500/20 border-2 border-amber-400 animate-pulse'
          : esGhostTarget
          ? 'bg-amber-500/20 border-2 border-amber-400'
          : modoReorganizar
          ? 'border border-dashed border-amber-500/50 hover:bg-amber-500/15 cursor-pointer'
          : 'border-2 border-white'
      }`;
      const content = esGhostTarget ? (
        <img draggable={false} src={draggingPallet!.envase === 'Lata' ? '/lata.png' : '/barril.png'} alt="" className="w-full h-full object-contain p-[18%] opacity-40" />
      ) : isSuggested ? (
        <span className="text-amber-400 text-[9px] font-bold">AQUÍ</span>
      ) : (
        <div className="flex flex-col items-center justify-center gap-0.5">
          <span className={`text-[10px] ${modoReorganizar ? 'text-amber-500/70' : 'text-gray-700'}`}>{cellRowLabel}{zonaColLabel}</span>
          {zona === 'barriles' && <img draggable={false} src="/barril.png" alt="" className="w-[50%] h-[50%] object-contain opacity-10" />}
          {zona === 'latas' && <img draggable={false} src="/lata.png" alt="" className="w-[40%] h-[40%] object-contain opacity-10" />}
        </div>
      );
      return modoReorganizar && onEmptyCellClick ? (
        <button key={`empty-${realRow}-${realCol}`} onClick={() => onEmptyCellClick(realRow, realCol)} className={cellClass} {...dropHandlers}>
          {content}
        </button>
      ) : (
        <div key={`empty-${realRow}-${realCol}`} className={cellClass} {...dropHandlers}>
          {content}
        </div>
      );
    }

    const palletTope = displayStack[displayStack.length - 1];
    const isSelected = !!selectedPallet && stack.some(p => p.id === selectedPallet.id);
    const estado = peorEstado(stack);
    const estaApilado = displayStack.length > 1;

    const handleClick = () => {
      if (modoReorganizar && onEmptyCellClick && palletEnMano && hayEspacio) {
        onEmptyCellClick(realRow, realCol);
        return;
      }
      onPalletClick(palletTope);
    };

    const handleNivelClick = (p: Pallet) => {
      if (modoReorganizar && onEmptyCellClick && palletEnMano && hayEspacio) {
        onEmptyCellClick(realRow, realCol);
        return;
      }
      onPalletClick(p);
    };

    const cellClassName = `relative min-w-0 min-h-0 overflow-hidden border-2 rounded-lg ${estaApilado ? 'p-[3px]' : 'p-1.5'} flex flex-col items-center justify-center transition-all hover:scale-105 active:scale-95 ${
      !estaApilado && isSelected
        ? 'bg-black border-white ring-2 ring-white ring-offset-1 ring-offset-[#1a1a1a] scale-105'
        : estaApilado
        ? 'border-2 border-white'
        : `border-2 border-white ring-2 ring-inset ${estiloRing[palletTope.estilo]} ${estiloBgColor[palletTope.estilo]}`
    } ${
      modoReorganizar && hayEspacio ? 'outline outline-1 outline-offset-1 outline-amber-500/50' : ''
    }`;

    return estaApilado ? (
      <div key={`cell-${realRow}-${realCol}`} className={cellClassName} {...dropHandlers}>
        <div className="relative z-[1] w-full h-full min-w-0 min-h-0 flex flex-col-reverse gap-[3px]">
          {displayStack.map((p, i) => {
            if (esGhostTarget && p.id === draggingPallet!.id) {
              return (
                <div key={`ghost-${p.id}`} className="relative flex-1 min-h-0 min-w-0 rounded-[4px] border-2 border-dashed border-amber-400 bg-amber-500/10 opacity-70 flex items-center justify-center overflow-hidden">
                  <span className="absolute top-0.5 left-0.5 z-10 px-1 rounded-sm text-[10px] font-bold leading-tight bg-amber-400 text-black">N{p.posicion.nivel}</span>
                   <img draggable={false} src={p.envase === 'Lata' ? '/lata.png' : '/barril.png'} alt="" className={`object-contain ${p.envase === 'Lata' ? 'w-[55%] h-[55%]' : 'w-[75%] h-[75%]'} opacity-50`} />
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
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', p.id);
                  e.dataTransfer.effectAllowed = 'move';
                  onPalletDragStart?.(p);
                  const ghost = createDragImage(p);
                  e.dataTransfer.setDragImage(ghost, 32, 36);
                  requestAnimationFrame(() => ghost.remove());
                }}
                onDragEnd={() => onCellDragLeave?.()}
                className={`relative flex-1 min-h-0 min-w-0 rounded-[4px] border flex flex-col items-center justify-center overflow-hidden transition-all hover:scale-[1.03] active:scale-95 ${
                  nivelSeleccionado ? 'bg-black border-white ring-2 ring-white ring-offset-1 ring-offset-[#1a1a1a]' : `${estiloColors[p.estilo]} ${i % 2 === 1 ? 'bg-white/[0.04]' : ''}`
                } ${estaArrastrandose ? 'opacity-40' : ''}`}
              >
                <span className={`absolute top-0.5 left-0.5 z-10 px-1 rounded-sm text-[10px] font-bold leading-tight ${estiloDotColor[p.estilo]} text-black`}>N{p.posicion.nivel ?? i + 1}</span>
                 <img draggable={false} src={p.envase === 'Lata' ? '/lata.png' : '/barril.png'} alt={p.envase === 'Lata' ? 'Lata de cerveza' : 'Barril de cerveza'} className={`${p.envase === 'Lata' ? 'w-[40%] h-[40%]' : 'w-[55%] h-[55%]'}`} />
                <span className="text-[9px] text-gray-400 font-semibold leading-none truncate max-w-full px-0.5">{p.lote}</span>
                {showFIFOIndicator && estadoNivel === 'critico' && <AlertTriangle size={14} className="absolute top-0.5 right-0.5 z-10 text-[#EF4444]" />}
                {showFIFOIndicator && estadoNivel === 'preventivo' && <Clock size={14} className="absolute top-0.5 right-0.5 z-10 text-[#F97316]" />}
              </button>
            );
          })}
        </div>
      </div>
    ) : (
      <button
        key={`cell-${realRow}-${realCol}`}
        onClick={handleClick}
        draggable={modoReorganizar}
        onDragStart={(e) => {
          e.dataTransfer.setData('text/plain', palletTope.id);
          e.dataTransfer.effectAllowed = 'move';
          onPalletDragStart?.(palletTope);
          const ghost = createDragImage(palletTope);
          e.dataTransfer.setDragImage(ghost, 32, 36);
          requestAnimationFrame(() => ghost.remove());
        }}
        onDragEnd={() => onCellDragLeave?.()}
        className={`${cellClassName} ${draggingPallet?.id === palletTope.id ? 'opacity-40' : ''}`}
        {...dropHandlers}
      >
        {showFIFOIndicator && estado !== 'activo' && (
          <div className="absolute top-1 right-1 z-10">
            {estado === 'critico' && <AlertTriangle size={alertasGrandes ? 16 : 14} className="text-[#EF4444]" />}
            {estado === 'preventivo' && <Clock size={alertasGrandes ? 16 : 14} className="text-[#F97316]" />}
          </div>
        )}
        <div className="relative z-[1] w-full h-full min-w-0 min-h-0 flex flex-col items-center justify-center gap-0.5">
          <img draggable={false} src={palletTope.envase === 'Lata' ? '/lata.png' : '/barril.png'} alt={palletTope.envase === 'Lata' ? 'Lata de cerveza' : 'Barril de cerveza'}
            className={`${alertasGrandes ? (palletTope.envase === 'Lata' ? 'w-[55%] h-[55%]' : 'w-[65%] h-[65%]') : (palletTope.envase === 'Lata' ? 'w-[45%] h-[45%]' : 'w-[55%] h-[55%]')}`} />
          <span className="text-[10px] text-gray-400 font-semibold leading-none truncate max-w-full px-0.5">{palletTope.lote}</span>
        </div>
      </button>
    );
  };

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

      <div className="flex flex-col lg:flex-row gap-3 lg:gap-4 items-stretch">

        {/* ═══ IZQUIERDA: Zona Latas + Zona Extra ═══ */}
        <div className="flex flex-col gap-3 flex-1 min-w-0">

          {/* Zona Latas — 3×3, alto proporcional a 2 filas de barriles */}
          <div className={`rounded-xl border-2 p-3 flex-[2] min-h-0 flex flex-col ${zonaStyles.latas.border} ${zonaStyles.latas.cellBg}`}>
            {showLabels && <p className="text-green-400/70 text-[10px] font-semibold mb-2 uppercase tracking-wider">Zona Latas</p>}
            <div className="flex gap-2 flex-1 min-h-0">
              {showLabels && (
                <div className="flex flex-col gap-2">
                  {['A', 'B', 'C'].map(label => (
                    <div key={label} className="flex items-center justify-center text-gray-500 text-xs font-medium flex-1">{label}</div>
                  ))}
                </div>
              )}
              <div className="flex-1 min-w-0">
                {showLabels && (
                  <div className="grid grid-cols-3 mb-1 gap-1">
                    {[1, 2, 3].map(n => <div key={n} className="text-center text-gray-500 text-xs font-medium">{n}</div>)}
                  </div>
                )}
                <div className="grid grid-cols-3 grid-rows-[repeat(3,1fr)] gap-2 flex-1 min-h-0" style={{ height: 'calc(100% - 20px)' }}>
                  {[0, 1, 2].map(row => [0, 1, 2].map(col => renderCell(row, col)))}
                </div>
              </div>
            </div>
          </div>

          {/* Zona Extra — 1×3, alto proporcional a 1 fila de barriles */}
          <div className={`rounded-xl border-2 p-3 flex-[1] min-h-0 flex flex-col ${zonaStyles.multiuso.border} ${zonaStyles.multiuso.cellBg}`}>
            {showLabels && <p className="text-amber-400/70 text-[10px] font-semibold mb-2 uppercase tracking-wider">Zona Extra</p>}
            <div className="flex gap-2 flex-1 min-h-0">
              {showLabels && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-center text-gray-500 text-xs font-medium flex-1">{EXTRA_ZONE_LABEL}</div>
                </div>
              )}
              <div className="flex-1 min-w-0">
                {showLabels && (
                  <div className="grid grid-cols-3 mb-1 gap-1">
                    {[1, 2, 3].map(n => <div key={n} className="text-center text-gray-500 text-xs font-medium">{n}</div>)}
                  </div>
                )}
                <div className="grid grid-cols-3 gap-2 flex-1 min-h-0" style={{ height: 'calc(100% - 20px)' }}>
                  {[0, 1, 2].map(col => renderCell(3, col))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ═══ DERECHA: Zona Barriles ═══ */}
        <div className={`rounded-xl border-2 p-3 flex-1 min-w-0 flex flex-col ${zonaStyles.barriles.border} ${zonaStyles.barriles.cellBg}`}>
          {showLabels && <p className="text-blue-400/70 text-[10px] font-semibold mb-2 uppercase tracking-wider">Zona Barriles</p>}
          <div className="flex gap-2 flex-1 min-h-0">
            {showLabels && (
              <div className="flex flex-col gap-2">
                {['A', 'B', 'C'].map(label => (
                  <div key={label} className="flex items-center justify-center text-gray-500 text-xs font-medium flex-1">{label}</div>
                ))}
              </div>
            )}
            <div className="flex-1 min-w-0">
              {showLabels && (
                <div className="grid grid-cols-3 mb-1 gap-1">
                  {[1, 2, 3].map(n => <div key={n} className="text-center text-gray-500 text-xs font-medium">{n}</div>)}
                </div>
              )}
              <div className="grid grid-cols-3 grid-rows-[repeat(3,1fr)] gap-2 flex-1 min-h-0" style={{ height: 'calc(100% - 20px)' }}>
                {[0, 1, 2].map(row => [3, 4, 5].map(col => renderCell(row, col)))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Leyenda */}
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

      {/* Leyenda de zonas */}
      <div className="mt-3 pt-3 border-t border-[#2a2a2a] flex flex-wrap gap-x-5 gap-y-2">
        <div className="flex items-center gap-1.5">
          <div className="w-3.5 h-3.5 rounded-sm bg-blue-500/10 border border-blue-500/30" />
          <span className="text-gray-400 text-xs">Barriles (A-C, col 4-6)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3.5 h-3.5 rounded-sm bg-green-500/10 border border-green-500/30" />
          <span className="text-gray-400 text-xs">Latas (A-C, col 1-3)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3.5 h-3.5 rounded-sm bg-amber-500/10 border border-amber-500/30 border-dashed" />
          <span className="text-gray-400 text-xs">Extra ({EXTRA_ZONE_LABEL}, col 1-3)</span>
        </div>
      </div>
    </div>
  );
}
