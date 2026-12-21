'use client';
import {useEffect, useMemo, useRef} from 'react'

import { useColoresCerveza } from '@/hooks/useColoresCerveza';


import { AlertTriangle, Check, Clock } from 'lucide-react';
import { FIFOStatus, Pallet } from '@/lib/types';
import { calcularEstadoFIFO } from '@/lib/fifo';
import { lotesCoincidentes } from '@/lib/busqueda-lote';
import { PalletFIFOIndicator } from './PalletFIFOIndicator';
import { ROW_LABELS, CAMARA_CAPACIDAD, LATAS_COL_MIN, LATAS_COL_MAX, LATAS_ROW_MAX, EXTRA_COL, EXTRA_ROW_MAX, EXTRA_INFERIOR_ROW, EXTRA_INFERIOR_COL_MAX, POSICIONES_BLOQUEADAS, POSICION_LABELS, EXTRA_ZONE_LABEL, maxNivelesPara } from '@/lib/constants';
import { puedeApilar, esPosicionValida } from '@/lib/apilado';
import { palletIcon, palletIconAlt } from '@/lib/envase-icon';
import { posicionVisibleCamara } from '@/lib/posiciones-camara';


type Zona = 'barriles' | 'latas' | 'multiuso';

const getZona = (row: number, col: number): Zona => {
  if ((col === EXTRA_COL && row <= EXTRA_ROW_MAX) || (row === EXTRA_INFERIOR_ROW && col <= EXTRA_INFERIOR_COL_MAX)) return 'multiuso';
  if (col >= LATAS_COL_MIN && col <= LATAS_COL_MAX && row <= LATAS_ROW_MAX) return 'latas';
  return 'barriles';
};

const zonaStyles: Record<Zona, { cellBg: string; border: string; label: string }> = {
  barriles: { cellBg: 'bg-blue-500/[0.03]', border: 'border-white/30 border-dashed', label: 'Zona Barriles' },
  latas: { cellBg: 'bg-green-500/[0.03]', border: 'border-white/30 border-dashed', label: 'Zona Latas' },
  multiuso: { cellBg: 'bg-amber-500/[0.03]', border: 'border-white/30 border-dashed', label: 'Zona Extra' },
};


const createDragImage = (pallet: Pallet, c: { bg: string; border: string }): HTMLElement => {
  const W = 64, H = 72;
  const el = document.createElement('div');
  el.style.cssText = `position:fixed;top:-9999px;left:-9999px;width:${W}px;height:${H}px;border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,0.5);`;
  el.style.background = c.bg;
  el.style.border = `2px solid ${c.border}`;

  const label = document.createElement('span');
  const posicion = posicionVisibleCamara(pallet.posicion);
  label.textContent = `${posicion.fila}${posicion.columna} · N${pallet.posicion.nivel ?? 1}`;
  label.style.cssText = `position:absolute;top:2px;left:3px;font-size:8px;font-weight:700;color:${c.border};z-index:2;`;
  el.appendChild(label);

  const img = document.createElement('img');
  img.src = palletIcon(pallet);
  img.style.cssText = 'width:44px;height:44px;object-fit:contain;opacity:0.95;margin-top:4px;';
  el.appendChild(img);

  document.body.appendChild(el);
  return el;
};

interface CamaraGridProps {
  pallets: Pallet[];
  loteResaltado?: string;
  busquedaRevision?: number;
  onPalletClick: (pallet: Pallet) => void;
  selectedPallet?: Pallet | null;
  /** Selección múltiple de pallets en el mapa (p. ej. asistente de traspasos). */
  selectedPalletIds?: string[];
  /** Muestra la grilla más compacta para encajar dentro de un modal/asistente. */
  compacto?: boolean;
  /** Atenúa celdas no compatibles cuando se elige destino para `selectedPallet`. */
  resaltarDisponibles?: boolean;
  showFIFOIndicator?: boolean;
  showLabels?: boolean;
  showZoneNames?: boolean;
  showEntrance?: boolean;
  suggestedPosition?: { row: number; col: number } | null;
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
  loteResaltado = '',
  busquedaRevision = 0,
  onPalletClick,
  selectedPallet,
  selectedPalletIds = [],
  compacto = false,
  resaltarDisponibles = false,
  showFIFOIndicator = true,
  showLabels = false,
  showZoneNames = false,
  showEntrance = false,
  suggestedPosition,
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
  const gridRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!loteResaltado) return;
    // Espera a que se dibuje la grilla antes de medir.
    const frame = requestAnimationFrame(() => {
      const coincidencias = Array.from(gridRef.current?.querySelectorAll<HTMLElement>('[data-lote-coincidente="true"]') ?? []);
      const contenedor = gridRef.current?.closest('main');
      if (!coincidencias.length || !contenedor) return;
      const rects = coincidencias.map(elemento => elemento.getBoundingClientRect());
      const top = Math.min(...rects.map(rect => rect.top));
      const bottom = Math.max(...rects.map(rect => rect.bottom));
      const vista = contenedor.getBoundingClientRect();
      const primera = rects[0];
      // Centrar el conjunto si cabe; en pantallas pequeñas priorizar la primera coincidencia.
      const centro = bottom - top <= contenedor.clientHeight - 48 ? (top + bottom) / 2 : (primera.top + primera.bottom) / 2;
      contenedor.scrollBy({
        top: centro - vista.top - contenedor.clientHeight / 2,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [loteResaltado, busquedaRevision]);   // se repite al buscar de nuevo aunque sea el mismo lote
  const { color, rgb, estilos } = useColoresCerveza();
  const enCamara = useMemo(() => pallets.filter(p => p.estado === 'En Cámara'), [pallets]);
  const stacks = useMemo(() => {
    const cells = new Map<string, Pallet[]>();
    for (const p of enCamara) { const key = `${p.posicion.row}:${p.posicion.col}`; const stack = cells.get(key) ?? []; stack.push(p); cells.set(key, stack); }
    for (const stack of cells.values()) stack.sort((a, b) => (a.posicion.nivel ?? 1) - (b.posicion.nivel ?? 1));
    return cells;
  }, [enCamara]);
  const estados = new Map(enCamara.map(p => [p.id, calcularEstadoFIFO(p)]));
  const getStackAt = (row: number, col: number) => stacks.get(`${row}:${col}`) ?? [];
  const lotesResaltados = lotesCoincidentes(pallets.map(p => p.lote), loteResaltado);

  const peorEstado = (stack: Pallet[]): FIFOStatus =>
    stack.reduce<FIFOStatus>((peor, p) => {
      const s = estados.get(p.id);
      if (peor === 'critico' || s === 'critico') return 'critico';
      if (peor === 'preventivo' || s === 'preventivo') return 'preventivo';
      return 'activo';
    }, 'activo');

  const celdasOcupadas = new Set(enCamara.map(p => `${p.posicion.row}-${p.posicion.col}`)).size;
  const hayApilados = enCamara.length > celdasOcupadas;
  const zonaLayout = showZoneNames
    ? '@[540px]:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_minmax(0,2fr)] @[540px]:gap-2 @[900px]:gap-4 @[540px]:[--camara-zone-row:minmax(0,1fr)]'
    : '@[640px]:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_minmax(0,2fr)] @[640px]:gap-4 @[640px]:[--camara-zone-row:minmax(0,1fr)]';
  // El contenido de las torres no debe aumentar la altura común de las zonas.
  const zonaHeight = showZoneNames ? '@[540px]:[contain:size]' : '@[640px]:[contain:size]';

  const renderCell = (realRow: number, realCol: number) => {
    const stack = getStackAt(realRow, realCol);
    const isSuggested = suggestedPosition?.row === realRow && suggestedPosition?.col === realCol;
    const zona = getZona(realRow, realCol);
    const zStyles = zonaStyles[zona];
    const { fila: cellRowLabel, columna: zonaColLabel } = posicionVisibleCamara({ row: realRow, col: realCol });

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
    const bloqueadoPorPetainer = palletEnMano && stack.some(p => p.envase === 'Petainer');
    const hayEspacio = stack.length < nivelMaxPosicion && !bloqueadoPorPetainer && (!palletEnMano || (puedeApilar(stack, selectedPallet!, realRow, realCol) && destinoValido));
    const celdaIncompatible = resaltarDisponibles && palletEnMano && !hayEspacio;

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
          : celdaIncompatible
          ? 'border border-[#242424] opacity-25 cursor-not-allowed'
          : modoReorganizar
          ? 'border border-dashed border-amber-500/50 hover:bg-amber-500/15 cursor-pointer'
          : 'border-2 border-white'
      }`;
      const content = esGhostTarget ? (
        <img draggable={false} src={palletIcon(draggingPallet!)} alt="" className="w-full h-full object-contain p-[18%] opacity-40" />
      ) : isSuggested ? (
        <span className="text-amber-400 text-[9px] font-bold">AQUÍ</span>
      ) : (
        <div className="flex flex-col items-center justify-center gap-0.5">
          <span className={`text-[10px] ${modoReorganizar ? 'text-amber-500/70' : 'text-gray-700'}`}>{cellRowLabel}{zonaColLabel}</span>
          {zona === 'barriles' && <img draggable={false} src="/barril-euro.svg" alt="" className="w-9 h-12 object-contain opacity-10" />}
          {zona === 'latas' && <img draggable={false} src="/lata.svg" alt="" className="w-8 h-12 object-contain opacity-10" />}
        </div>
      );
      return modoReorganizar && onEmptyCellClick && !celdaIncompatible ? (
        <button key={`empty-${realRow}-${realCol}`} type="button" onClick={() => onEmptyCellClick(realRow, realCol)} className={cellClass} {...dropHandlers}>
          {content}
        </button>
      ) : (
        <div key={`empty-${realRow}-${realCol}`} className={cellClass} {...dropHandlers}>
          {content}
        </div>
      );
    }

    const palletTope = displayStack[displayStack.length - 1];
    const estaApilado = displayStack.length > 1;
    const isMultiSelected = (id: string) => selectedPalletIds.includes(id);
    const isSelected = (!!selectedPallet && stack.some(p => p.id === selectedPallet.id)) || (!estaApilado && isMultiSelected(palletTope.id));
    const estado = peorEstado(stack);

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

    const cellClassName = `relative min-w-0 min-h-0 border-2 rounded-lg ${estaApilado ? 'p-[3px]' : 'p-1.5'} flex flex-col items-center justify-center transition-all hover:scale-105 active:scale-95 ${
      !estaApilado && isSelected
        ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-[#1a1a1a] scale-[1.03]'
        : ''
    } ${
      modoReorganizar && hayEspacio ? 'outline outline-1 outline-offset-1 outline-amber-500/50' : ''
    } ${
      celdaIncompatible ? 'opacity-30' : ''
    }`;
    const topeCoincide = !!palletTope && lotesResaltados.includes(palletTope.lote);
    // Con búsqueda activa se atenúa lo que no coincide; el fondo sigue mostrando el estilo.
    const atenuado = (coincide: boolean) => (loteResaltado && !coincide ? 'opacity-35' : '');

    return estaApilado ? (
      <div key={`cell-${realRow}-${realCol}`} className={`${cellClassName} bg-[#1a1a1a]`} style={{ borderColor: '#ffffff' }} {...dropHandlers}>
        <div className="relative z-[1] w-full h-full min-w-0 min-h-0 flex flex-col-reverse gap-[3px]">
          {displayStack.map((p, i) => {
            if (esGhostTarget && p.id === draggingPallet!.id) {
              return (
                <div key={`ghost-${p.id}`} className="relative flex-1 min-h-0 min-w-0 rounded-[4px] border-2 border-dashed border-amber-400 bg-amber-500/10 opacity-70 flex items-center justify-center overflow-hidden">
                  <span className="absolute top-0.5 left-0.5 z-10 px-1 rounded-sm text-[10px] font-bold leading-tight bg-amber-400 text-black">N{p.posicion.nivel}</span>
                   <img draggable={false} src={palletIcon(p)} alt="" className={`object-contain ${p.envase === 'Lata' ? 'w-[55%] h-[55%]' : 'w-[75%] h-[75%]'} opacity-50`} />
                </div>
              );
            }
            const estadoNivel = estados.get(p.id) ?? null;
            const nivelSeleccionado = selectedPallet?.id === p.id || isMultiSelected(p.id);
            const marcadoMulti = isMultiSelected(p.id);
            const estaArrastrandose = draggingPallet?.id === p.id;
            const coincideLote = lotesResaltados.includes(p.lote);
            return (
              <button
                type="button"
                key={coincideLote ? `${p.id}-${busquedaRevision}` : p.id}
                aria-label={`Pallet ${p.id}, lote ${p.lote}, ${p.estilo}, nivel ${p.posicion.nivel ?? i + 1}${coincideLote ? ', coincide con la búsqueda' : ''}${marcadoMulti ? ', seleccionado' : ''}`}
                data-lote-coincidente={coincideLote || undefined}
                style={{ backgroundColor: nivelSeleccionado ? '#000000' : rgb(p.estilo).bg, borderColor: marcadoMulti ? '#f59e0b' : rgb(p.estilo).border, ...(coincideLote && { outline: '3px solid #22d3ee', outlineOffset: '2px', boxShadow: '0 0 14px #22d3ee66' }) }}
                onClick={() => handleNivelClick(p)}
                draggable={modoReorganizar}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', p.id);
                  e.dataTransfer.effectAllowed = 'move';
                  onPalletDragStart?.(p);
                  const ghost = createDragImage(p, rgb(p.estilo));
                  e.dataTransfer.setDragImage(ghost, 32, 36);
                  requestAnimationFrame(() => ghost.remove());
                }}
                onDragEnd={() => onCellDragLeave?.()}
                className={`relative flex-1 min-h-0 min-w-0 rounded-[4px] border flex flex-col items-center justify-center transition-all hover:scale-[1.03] hover:z-10 active:scale-95 ${
                  coincideLote ? 'z-10 lote-pulso' : marcadoMulti ? 'z-10 ring-2 ring-amber-400 ring-offset-1 ring-offset-[#1a1a1a]' : nivelSeleccionado ? 'ring-2 ring-white ring-offset-1 ring-offset-[#1a1a1a]' : ''
                } ${estaArrastrandose ? 'opacity-40' : atenuado(coincideLote)}`}
              >
                {(coincideLote || marcadoMulti) && <span aria-hidden="true" className={`absolute bottom-0.5 right-0.5 rounded-full p-0.5 ${marcadoMulti ? 'bg-amber-400 text-black' : 'bg-cyan-200 text-cyan-950'}`}><Check size={12} strokeWidth={3} /></span>}
                <span style={{ backgroundColor: color(p.estilo) }} className={`absolute top-0.5 left-0.5 z-10 px-1 rounded-sm text-[10px] font-bold leading-tight text-black`}>N{p.posicion.nivel ?? i + 1}</span>
                 <img draggable={false} src={palletIcon(p)} alt={palletIconAlt(p)} className={`object-contain shrink-0 min-h-0 ${p.envase === 'Lata' ? 'w-[40%] h-[40%]' : 'w-[55%] h-[55%]'}`} />
                <span className={`text-[9px] ${coincideLote ? 'text-white' : 'text-gray-400'} font-semibold leading-none truncate max-w-full px-0.5`}>{p.lote}</span>
                {showFIFOIndicator && <PalletFIFOIndicator estado={estadoNivel} />}
              </button>
            );
          })}
        </div>
      </div>
    ) : (
      <button
        type="button"
        key={topeCoincide ? `cell-${realRow}-${realCol}-${busquedaRevision}` : `cell-${realRow}-${realCol}`}
        aria-label={`Pallet ${palletTope.id}, lote ${palletTope.lote}, ${palletTope.estilo}${topeCoincide ? ', coincide con la búsqueda' : ''}${isMultiSelected(palletTope.id) ? ', seleccionado' : ''}`}
        data-lote-coincidente={topeCoincide || undefined}
        style={{ backgroundColor: isSelected ? '#000000' : rgb(palletTope.estilo).bg, borderColor: isMultiSelected(palletTope.id) ? '#f59e0b' : '#ffffff', boxShadow: `inset 0 0 0 2px ${rgb(palletTope.estilo).border}${topeCoincide ? ', 0 0 18px #22d3ee66' : ''}`, ...(topeCoincide && { outline: '3px solid #22d3ee', outlineOffset: '3px' }) }}
        onClick={handleClick}
        draggable={modoReorganizar}
        onDragStart={(e) => {
          e.dataTransfer.setData('text/plain', palletTope.id);
          e.dataTransfer.effectAllowed = 'move';
          onPalletDragStart?.(palletTope);
          const ghost = createDragImage(palletTope, rgb(palletTope.estilo));
          e.dataTransfer.setDragImage(ghost, 32, 36);
          requestAnimationFrame(() => ghost.remove());
        }}
        onDragEnd={() => onCellDragLeave?.()}
        className={`${cellClassName} ${topeCoincide ? 'z-10 lote-pulso' : ''} ${draggingPallet?.id === palletTope.id ? 'opacity-40' : atenuado(topeCoincide)}`}
        {...dropHandlers}
      >
        {showFIFOIndicator && <PalletFIFOIndicator estado={estado} grande={alertasGrandes} />}
        {(topeCoincide || isMultiSelected(palletTope.id)) && <span aria-hidden="true" className={`absolute bottom-1 right-1 z-10 rounded-full p-1 ${isMultiSelected(palletTope.id) ? 'bg-amber-400 text-black' : 'bg-cyan-200 text-cyan-950'}`}><Check size={14} strokeWidth={3} /></span>}
        <div className="relative z-[1] w-full h-full min-w-0 min-h-0 flex flex-col items-center justify-center gap-0.5">
          <img draggable={false} src={palletIcon(palletTope)} alt={palletIconAlt(palletTope)}
            className={`object-contain shrink-0 min-h-0 max-w-[96px] max-h-[112px] ${alertasGrandes ? (palletTope.envase === 'Lata' ? 'w-[55%] h-[55%]' : 'w-[65%] h-[65%]') : (palletTope.envase === 'Lata' ? 'w-[45%] h-[45%]' : 'w-[55%] h-[55%]')}`} />
          <span className={`text-[10px] ${topeCoincide ? 'text-white' : 'text-gray-400'} font-semibold leading-none truncate max-w-full px-0.5`}>{palletTope.lote}</span>
        </div>
      </button>
    );
  };

  return (
    <div
      ref={gridRef}
      className={`@container bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] ${compacto ? 'p-3' : 'p-5'}`}
      style={{ '--camara-cell-height': compacto ? 'clamp(102px, 12cqw, 146px)' : 'clamp(144px, 18cqw, 205px)' } as React.CSSProperties}
    >
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-white font-semibold mb-0.5">Distribución de Cámara de Frío</h3>
          <p className="text-gray-400 text-sm">
            Vista en tiempo real · {enCamara.length}/{CAMARA_CAPACIDAD} pallets
            {hayApilados && ` · ${celdasOcupadas} posiciones ocupadas`}
          </p>
        </div>
      </div>

      {/* Latas + Extra inferior determinan la altura común, independiente del apilado. */}
      <div
        className={`grid grid-cols-1 gap-3 items-stretch max-w-[1350px] [--camara-zone-row:var(--camara-cell-height)] ${zonaLayout}`}
      >
        {/* La zona de latas conserva debajo la zona extra original. */}
        <div className="min-w-0 max-w-[650px] flex flex-col gap-3">
          <div className={`min-h-0 rounded-xl border-2 p-3 flex flex-col ${zonaStyles.latas.border} ${zonaStyles.latas.cellBg}`}>
            {showZoneNames && <p className="text-green-400/70 text-[10px] font-semibold mb-2 uppercase tracking-wider">{zonaStyles.latas.label}</p>}
            <div className="flex gap-2 flex-1 min-h-0">
              {showLabels && <div className="flex flex-col gap-2 pt-5">{['A', 'B', 'C'].map(label => <div key={label} className="flex items-center justify-center text-gray-500 text-xs font-medium flex-1">{label}</div>)}</div>}
              <div className="flex-1 min-w-0 flex flex-col">
                {showLabels && <div className="grid grid-cols-3 mb-1 gap-1">{[1, 2, 3].map(n => <div key={n} className="text-center text-gray-500 text-xs font-medium">{n}</div>)}</div>}
                <div className="grid grid-cols-3 gap-2" style={{ gridTemplateRows: 'repeat(3, var(--camara-cell-height))' }}>
                  {[0, 1, 2].map(row => [0, 1, 2].map(col => renderCell(row, col)))}
                </div>
              </div>
            </div>
          </div>

          <div className={`min-h-0 rounded-xl border-2 p-3 flex flex-col ${zonaStyles.multiuso.border} ${zonaStyles.multiuso.cellBg}`}>
            {showZoneNames && <p className="text-amber-400/70 text-[10px] font-semibold mb-2 uppercase tracking-wider">Zona Extra inferior</p>}
            <div className="flex gap-2 items-stretch">
              {showLabels && <div className="flex items-center justify-center text-gray-500 text-xs font-medium">A</div>}
              <div className="flex-1 min-w-0 flex flex-col">
                {showLabels && <div className="grid grid-cols-3 mb-1 gap-1">{[1, 2, 3].map(n => <div key={n} className="text-center text-gray-500 text-xs font-medium">{n}</div>)}</div>}
                <div className="grid grid-cols-3 gap-2" style={{ gridTemplateRows: 'var(--camara-cell-height)' }}>
                  {[0, 1, 2].map(col => renderCell(EXTRA_INFERIOR_ROW, col))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Nueva zona central: 1 columna × 4 filas, con la altura de la zona Barriles. */}
        <div className={`min-w-0 min-h-0 max-w-[220px] rounded-xl border-2 p-3 flex flex-col ${zonaHeight} ${zonaStyles.multiuso.border} ${zonaStyles.multiuso.cellBg}`}>
          {showZoneNames && <p className="text-amber-400/70 text-[10px] font-semibold mb-2 uppercase tracking-wider">Zona Extra central</p>}
          {showLabels && <div className="text-center text-gray-500 text-xs font-medium mb-1">{EXTRA_ZONE_LABEL}</div>}
          <div className="grid flex-1 min-h-0 gap-2" style={{ gridTemplateRows: 'repeat(4, var(--camara-zone-row))' }}>
            {[0, 1, 2, 3].map(row => renderCell(row, EXTRA_COL))}
          </div>
        </div>

        {/* Zona Barriles: dos columnas por tres filas. */}
        <div className={`min-w-0 min-h-0 max-w-[440px] rounded-xl border-2 p-3 flex flex-col ${zonaHeight} ${zonaStyles.barriles.border} ${zonaStyles.barriles.cellBg}`}>
          {showZoneNames && <p className="text-blue-400/70 text-[10px] font-semibold mb-2 uppercase tracking-wider">{zonaStyles.barriles.label}</p>}
          <div className="flex gap-2 flex-1 min-h-0">
            {showLabels && <div className="flex flex-col gap-2 pt-5">{['A', 'B', 'C'].map(label => <div key={label} className="flex items-center justify-center text-gray-500 text-xs font-medium flex-1">{label}</div>)}</div>}
            <div className="flex-1 min-w-0 min-h-0 flex flex-col">
              {showLabels && <div className="grid grid-cols-2 mb-1 gap-1">{[1, 2].map(n => <div key={n} className="text-center text-gray-500 text-xs font-medium">{n}</div>)}</div>}
              <div className="grid flex-1 min-h-0 grid-cols-2 gap-2" style={{ gridTemplateRows: 'repeat(3, var(--camara-zone-row))' }}>
                {[0, 1, 2].map(row => [4, 5].map(col => renderCell(row, col)))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showEntrance && (
        <div className="flex justify-center mt-1" role="img" aria-label="Puerta de la cámara de frío">
          <svg viewBox="0 0 240 44" className="w-[30%] h-auto text-gray-300" fill="none" stroke="currentColor" strokeWidth="2">
            <title>Puerta de la cámara de frío</title>
            <path d="M4 4h16v36h100M236 4h-16v36H120" />
            <path d="M20 40V6M220 40V6" strokeWidth="3" />
            <path d="M20 6Q120 6 120 40M220 6Q120 6 120 40" strokeDasharray="4 4" opacity="0.65" />
          </svg>
        </div>
      )}

      {/* Leyenda: símbolos, cervezas y zonas en filas separadas. */}
      <div className="mt-7 pt-4 border-t border-[#2a2a2a] flex flex-wrap gap-x-5 gap-y-2">
        <div className="flex items-center gap-1.5">
          <Clock size={12} className="text-orange-400" />
          <span className="text-gray-400 text-xs">Preventivo</span>
        </div>
        <div className="flex items-center gap-1.5">
          <AlertTriangle size={12} className="text-red-400" />
          <span className="text-gray-400 text-xs">Crítico</span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
        {Array.from(new Set([...estilos, ...pallets.map(p => p.estilo)])).map(estilo => (
          <div key={estilo} className="flex items-center gap-1.5">
            <div className="w-3.5 h-3.5 border-2 rounded-sm" style={{ backgroundColor: rgb(estilo).bg, borderColor: rgb(estilo).border }} />
            <span className="text-gray-400 text-xs">{estilo}</span>
          </div>
        ))}
      </div>

      {/* Leyenda de zonas */}
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
        <div className="flex items-center gap-1.5">
          <div className="w-3.5 h-3.5 rounded-sm bg-blue-500/10 border border-blue-500/30" />
          <span className="text-gray-400 text-xs">Barriles (A-C, col 1-2)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3.5 h-3.5 rounded-sm bg-green-500/10 border border-green-500/30" />
          <span className="text-gray-400 text-xs">Latas (A-C, col 1-3)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3.5 h-3.5 rounded-sm bg-amber-500/10 border border-amber-500/30 border-dashed" />
          <span className="text-gray-400 text-xs">Zona Extra central (A{EXTRA_ZONE_LABEL}-D{EXTRA_ZONE_LABEL}) · inferior (A1-A3)</span>
        </div>
      </div>
    </div>
  );
}
