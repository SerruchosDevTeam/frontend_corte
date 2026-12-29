'use client';

import type React from 'react';
import { envaseIcon } from '@/lib/envase-icon';
import type { PalletMotor } from '@/lib/organizacion-api';
import type { ColorPalette } from '@/components/camara/camaraGridHelpers';
import {
  iconClassSingle,
  iconClassStackCompact,
  iconClassStackTall,
  MAX_NIVELES_CAMARA,
} from './organizarHelpers';

export type ZonaMapa = 'latas' | 'inferior' | 'central' | 'barriles';

export interface OrganizarCellProps {
  codigo: string;
  tipo: ZonaMapa;
  torre: PalletMotor[];
  esOrigen: boolean;
  esDestino: boolean;
  nivelDestino?: number | null;
  palletMovidoId?: number | null;
  selectedPalletId?: number | null;
  modoElegirDestino?: boolean;
  nivelElegible?: number | null;
  color: (estilo: string) => string;
  rgb: (estilo: string) => ColorPalette;
  onSelect: (pallet: PalletMotor, celda: string, nivel: number) => void;
  onElegirDestino?: (celda: string) => void;
}

const ZONA_BG: Record<ZonaMapa, string> = {
  barriles: 'bg-blue-500/[0.03]',
  latas: 'bg-green-500/[0.03]',
  inferior: 'bg-amber-500/[0.03]',
  central: 'bg-amber-500/[0.03]',
};

const SPECIAL_CELL_LABELS: Record<string, string> = {
  D2: 'Especiales',
  D3: 'Auxiliar',
};

function stepAriaSuffix(flags: { esOrigen: boolean; esDestino: boolean }): string {
  const parts: string[] = [];
  if (flags.esOrigen) parts.push(', origen del paso');
  if (flags.esDestino) parts.push(', destino del paso');
  return parts.join('');
}

function getBorderColor(flags: { esOrigen: boolean; esDestino: boolean }): string {
  if (flags.esDestino) return '#fbbf24';
  if (flags.esOrigen) return '#f87171';
  return '#ffffff';
}

function getRingClass(flags: { seleccionado: boolean; movido: boolean }): string {
  if (flags.seleccionado) return 'ring-2 ring-amber-400 ring-offset-1 ring-offset-[#1a1a1a] z-10';
  if (flags.movido) return 'ring-2 ring-white ring-offset-1 ring-offset-[#1a1a1a] z-10';
  return '';
}

function getEmptyBorderClass(tipo: ZonaMapa, flags: { esOrigen: boolean; esDestino: boolean }): string {
  if (flags.esDestino) return 'bg-amber-500/20 border-2 border-amber-400 animate-pulse';
  if (flags.esOrigen) return 'bg-red-500/10 border-2 border-dashed border-red-400';
  return `${ZONA_BG[tipo]} border-2 border-white/25`;
}

function StepBadgeOverlay({
  esOrigen,
  esDestino,
  nivelDestino,
}: {
  esOrigen: boolean;
  esDestino: boolean;
  nivelDestino?: number | null;
}) {
  if (esDestino) {
    return (
      <span className="pointer-events-none absolute top-1 right-1 z-20 px-1.5 py-0.5 rounded bg-amber-400 text-black text-[9px] font-extrabold uppercase tracking-wide shadow leading-none">
        {nivelDestino ? `AQUÍ N${nivelDestino}` : 'AQUÍ'}
      </span>
    );
  }
  if (esOrigen) {
    return (
      <span className="pointer-events-none absolute top-1 right-1 z-20 px-1.5 py-0.5 rounded bg-red-500 text-white text-[9px] font-extrabold uppercase tracking-wide shadow leading-none">
        SALE
      </span>
    );
  }
  return null;
}

function BlockedCell() {
  return (
    <div
      aria-label="Posición D1 bloqueada: Estante de Lúpulos"
      className="w-full h-full min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center bg-[#0a0a0a] border border-[#1a1a1a] select-none"
    >
      <span className="text-[9px] text-gray-600 font-medium text-center leading-tight px-1">
        Estante de Lúpulos
      </span>
    </div>
  );
}

function EmptyCellPlaceholder({ codigo, tipo }: { codigo: string; tipo: ZonaMapa }) {
  const extraLabel = SPECIAL_CELL_LABELS[codigo];
  return (
    <div className="w-full h-full min-w-0 min-h-0 flex flex-col items-center justify-center gap-0.5 p-1 select-none pointer-events-none">
      <span className="text-[10px] text-gray-600 font-medium leading-none shrink-0">{codigo}</span>
      {tipo === 'barriles' && (
        <img draggable={false} src="/barril-euro.svg" alt="" className="w-7 h-9 max-w-[55%] max-h-[55%] object-contain shrink-0 opacity-15" />
      )}
      {tipo === 'latas' && (
        <img draggable={false} src="/lata.svg" alt="" className="w-6 h-9 max-w-[50%] max-h-[55%] object-contain shrink-0 opacity-15" />
      )}
      {extraLabel && <span className="text-[9px] text-gray-600 leading-none shrink-0">{extraLabel}</span>}
    </div>
  );
}

function EmptyCell({
  codigo,
  tipo,
  max,
  esOrigen,
  esDestino,
  nivelDestino,
  modoElegirDestino,
  nivelElegible,
  onElegirDestino,
}: {
  codigo: string;
  tipo: ZonaMapa;
  max: number;
  esOrigen: boolean;
  esDestino: boolean;
  nivelDestino?: number | null;
  modoElegirDestino?: boolean;
  nivelElegible?: number | null;
  onElegirDestino?: (celda: string) => void;
}) {
  const flags = { esOrigen, esDestino };
  const esElegible = Boolean(modoElegirDestino && nivelElegible);
  const atenuada = Boolean(modoElegirDestino && !nivelElegible);
  const emptyBorder = esElegible
    ? esDestino
      ? 'bg-amber-500/25 border-2 border-amber-400 hover:bg-amber-500/35 cursor-pointer'
      : 'bg-cyan-500/15 border-2 border-dashed border-cyan-400 hover:bg-cyan-500/25 hover:border-solid cursor-pointer'
    : getEmptyBorderClass(tipo, flags);
  const ariaLabel = esElegible
    ? `Elegir posición ${codigo}, nivel ${nivelElegible}${esDestino ? ' (sugerida)' : ''}`
    : `Posición ${codigo}, vacía, máximo ${max} niveles${stepAriaSuffix(flags)}`;

  const inner = (
    <>
      {esOrigen && !esDestino && !esElegible && <StepBadgeOverlay esOrigen esDestino={false} />}
      {esElegible ? (
        <div className="flex flex-col items-center justify-center text-center px-1">
          <span className={`text-[10px] font-extrabold tracking-wide uppercase ${esDestino ? 'text-amber-300' : 'text-cyan-300'}`}>
            {esDestino ? `SUG. N${nivelElegible}` : `PONER N${nivelElegible}`}
          </span>
          <span className={`text-[10px] font-semibold mt-0.5 ${esDestino ? 'text-amber-200/90' : 'text-cyan-200/90'}`}>{codigo}</span>
        </div>
      ) : esDestino ? (
        <div className="flex flex-col items-center justify-center text-center px-1">
          <span className="text-amber-300 text-[10px] font-extrabold tracking-wide uppercase">
            {nivelDestino ? `AQUÍ N${nivelDestino}` : 'AQUÍ'}
          </span>
          <span className="text-[10px] text-amber-200/80 font-medium mt-0.5">{codigo}</span>
        </div>
      ) : (
        <EmptyCellPlaceholder codigo={codigo} tipo={tipo} />
      )}
    </>
  );

  if (esElegible && onElegirDestino) {
    return (
      <button
        type="button"
        onClick={() => onElegirDestino(codigo)}
        aria-label={ariaLabel}
        className={`relative w-full h-full min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center transition-all hover:scale-[1.03] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 ${emptyBorder}`}
      >
        {inner}
      </button>
    );
  }

  return (
    <div
      aria-label={ariaLabel}
      className={`relative w-full h-full min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center transition-all ${emptyBorder} ${atenuada ? 'opacity-30 pointer-events-none' : ''}`}
    >
      {inner}
    </div>
  );
}

function SinglePalletCell({
  codigo,
  pallet,
  esOrigen,
  esDestino,
  nivelDestino,
  movido,
  seleccionado,
  modoElegirDestino,
  nivelElegible,
  styleRgb,
  onSelect,
  onElegirDestino,
}: {
  codigo: string;
  pallet: PalletMotor;
  esOrigen: boolean;
  esDestino: boolean;
  nivelDestino?: number | null;
  movido: boolean;
  seleccionado: boolean;
  modoElegirDestino?: boolean;
  nivelElegible?: number | null;
  styleRgb: ColorPalette;
  onSelect: () => void;
  onElegirDestino?: (celda: string) => void;
}) {
  const flags = { esOrigen, esDestino };
  const esElegible = Boolean(modoElegirDestino && nivelElegible);
  const atenuada = Boolean(modoElegirDestino && !nivelElegible && !esOrigen);
  const borderColor = esElegible ? (esDestino ? '#fbbf24' : '#22d3ee') : getBorderColor(flags);
  const ringClass = esElegible
    ? 'ring-2 ring-cyan-400/80 ring-offset-1 ring-offset-[#1a1a1a] z-10'
    : getRingClass({ seleccionado, movido });
  const dashedClass = esOrigen && !esDestino && !esElegible ? 'border-dashed' : '';
  const glow = esElegible
    ? ', 0 0 14px rgba(34,211,238,0.35)'
    : esDestino
      ? ', 0 0 14px rgba(251,191,36,0.32)'
      : '';
  const ariaLabel = esElegible
    ? `Apilar en ${codigo}, nivel ${nivelElegible} sobre lote ${pallet.lote}${esDestino ? ' (sugerida)' : ''}`
    : `Posición ${codigo}, nivel 1, ${pallet.estilo} ${pallet.envaseNombre}, lote ${pallet.lote}${stepAriaSuffix(flags)}`;

  return (
    <button
      type="button"
      onClick={() => {
        if (esElegible && onElegirDestino) onElegirDestino(codigo);
        else if (!modoElegirDestino) onSelect();
      }}
      disabled={atenuada}
      aria-label={ariaLabel}
      style={{
        backgroundColor: seleccionado ? '#000000' : styleRgb.bg,
        borderColor,
        boxShadow: `inset 0 0 0 2px ${styleRgb.border}${glow}`,
      }}
      className={`relative w-full h-full min-w-0 min-h-0 overflow-hidden rounded-lg border-2 ${dashedClass} p-1 flex flex-col items-center justify-center transition-all ${atenuada ? 'opacity-30 cursor-not-allowed' : 'hover:scale-[1.03] hover:z-10 active:scale-95'} focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 ${ringClass}`}
    >
      {esElegible ? (
        <span className={`pointer-events-none absolute top-1 right-1 z-20 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wide shadow leading-none ${esDestino ? 'bg-amber-400 text-black' : 'bg-cyan-400 text-black'}`}>
          {esDestino ? `SUG. N${nivelElegible}` : `PONER N${nivelElegible}`}
        </span>
      ) : (
        <StepBadgeOverlay esOrigen={esOrigen} esDestino={esDestino} nivelDestino={nivelDestino} />
      )}
      <div className="relative z-[1] w-full h-full min-w-0 min-h-0 overflow-hidden flex flex-col items-center justify-center gap-0.5">
        <img
          draggable={false}
          src={envaseIcon(pallet.envaseNombre, 'svg')}
          alt={pallet.envaseNombre}
          className={`object-contain shrink-0 min-h-0 ${iconClassSingle(pallet)}`}
        />
        <span className="text-[10px] sm:text-[11px] text-gray-200 font-semibold leading-none truncate max-w-full px-0.5 mt-0.5">
          {pallet.lote}
        </span>
      </div>
    </button>
  );
}

interface StackPalletButtonProps {
  pallet: PalletMotor;
  codigo: string;
  nivel: number;
  compacto: boolean;
  movido: boolean;
  seleccionado: boolean;
  colorEstilo: string;
  styleRgb: ColorPalette;
  onSelect: () => void;
}

function StackPalletButton({
  pallet,
  codigo,
  nivel,
  compacto,
  movido,
  seleccionado,
  colorEstilo,
  styleRgb,
  onSelect,
}: StackPalletButtonProps) {
  const ringClass = getRingClass({ seleccionado, movido });
  const layoutClass = compacto
    ? 'flex items-center justify-center pl-6 pr-1 gap-1.5'
    : 'flex flex-col items-center justify-center';
  const iconClass = compacto ? iconClassStackCompact(pallet) : iconClassStackTall(pallet);
  const textClass = compacto ? 'text-[10.5px] font-bold text-gray-100' : 'text-[10px] font-semibold text-gray-200';

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Posición ${codigo}, nivel ${nivel}, ${pallet.estilo} ${pallet.envaseNombre}, lote ${pallet.lote}`}
      style={{ backgroundColor: seleccionado ? '#000000' : styleRgb.bg, borderColor: styleRgb.border }}
      className={`relative w-full h-full min-h-0 min-w-0 overflow-hidden rounded-[4px] border transition-all hover:scale-[1.02] hover:z-10 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 ${layoutClass} ${ringClass}`}
    >
      <span
        style={{ backgroundColor: colorEstilo }}
        className="absolute top-0.5 left-0.5 z-10 px-1 rounded-sm text-[10px] font-bold leading-tight text-black"
      >
        N{nivel}
      </span>
      <img
        draggable={false}
        src={envaseIcon(pallet.envaseNombre, 'svg')}
        alt={pallet.envaseNombre}
        className={`object-contain shrink-0 min-h-0 ${iconClass}`}
      />
      <span className={`${textClass} leading-none truncate max-w-full px-0.5`}>
        {pallet.lote}
      </span>
    </button>
  );
}

function StackedCell(props: OrganizarCellProps & { max: number }) {
  const {
    codigo,
    tipo,
    torre,
    max,
    esOrigen,
    esDestino,
    nivelDestino,
    palletMovidoId,
    selectedPalletId,
    modoElegirDestino,
    nivelElegible,
    color,
    rgb,
    onSelect,
    onElegirDestino,
  } = props;
  const flags = { esOrigen, esDestino };
  const compacto = torre.length >= 3 || (torre.length === 2 && tipo !== 'barriles');
  const esElegible = Boolean(modoElegirDestino && nivelElegible);
  const atenuada = Boolean(modoElegirDestino && !nivelElegible && !esOrigen);
  const dashedClass = esOrigen && !esDestino && !esElegible ? 'border-dashed' : '';
  const outerStyle: React.CSSProperties = {
    borderColor: esElegible ? (esDestino ? '#fbbf24' : '#22d3ee') : getBorderColor(flags),
    ...(esElegible
      ? { boxShadow: '0 0 14px rgba(34,211,238,0.35)' }
      : esDestino
        ? { boxShadow: '0 0 14px rgba(251,191,36,0.3)' }
        : {}),
  };
  const nivelesDesc = torre.map((p, idx) => ({ pallet: p, nivel: idx + 1 })).reverse();

  return (
    <div
      aria-label={`Posición ${codigo}, ${torre.length} de ${max} niveles${stepAriaSuffix(flags)}`}
      style={outerStyle}
      className={`relative w-full h-full min-w-0 min-h-0 overflow-hidden rounded-lg border-2 ${dashedClass} p-[3px] bg-[#1a1a1a] transition-all ${esElegible ? 'ring-2 ring-cyan-400/80 ring-offset-1 ring-offset-[#1a1a1a] z-10' : ''} ${atenuada ? 'opacity-30 pointer-events-none' : ''}`}
    >
      {esElegible ? (
        <span className={`pointer-events-none absolute top-1 right-1 z-20 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wide shadow leading-none ${esDestino ? 'bg-amber-400 text-black' : 'bg-cyan-400 text-black'}`}>
          {esDestino ? `SUG. N${nivelElegible}` : `PONER N${nivelElegible}`}
        </span>
      ) : (
        <StepBadgeOverlay esOrigen={esOrigen} esDestino={esDestino} nivelDestino={nivelDestino} />
      )}
      <div
        className="relative z-[1] w-full h-full min-w-0 min-h-0 overflow-hidden grid gap-[3px]"
        style={{ gridTemplateRows: `repeat(${torre.length}, minmax(0, 1fr))` }}
      >
        {nivelesDesc.map(({ pallet: p, nivel }) => (
          <StackPalletButton
            key={p.id}
            pallet={p}
            codigo={codigo}
            nivel={nivel}
            compacto={compacto}
            movido={palletMovidoId === p.id}
            seleccionado={selectedPalletId === p.id}
            colorEstilo={color(p.estilo)}
            styleRgb={rgb(p.estilo)}
            onSelect={() => {
              if (esElegible && onElegirDestino) onElegirDestino(codigo);
              else if (!modoElegirDestino) onSelect(p, codigo, nivel);
            }}
          />
        ))}
      </div>
      {esElegible && onElegirDestino && (
        <button
          type="button"
          onClick={() => onElegirDestino(codigo)}
          aria-label={`Apilar en ${codigo}, nivel ${nivelElegible}`}
          className="absolute inset-0 z-15 bg-cyan-500/10 hover:bg-cyan-500/20 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300"
        />
      )}
    </div>
  );
}

export function OrganizarCell(props: OrganizarCellProps) {
  const {
    codigo,
    tipo,
    torre,
    esOrigen,
    esDestino,
    nivelDestino,
    palletMovidoId,
    selectedPalletId,
    modoElegirDestino,
    nivelElegible,
    rgb,
    onSelect,
    onElegirDestino,
  } = props;
  if (codigo === 'D1') return <BlockedCell />;

  const max = MAX_NIVELES_CAMARA[codigo] ?? 1;
  if (torre.length === 0) {
    return (
      <EmptyCell
        codigo={codigo}
        tipo={tipo}
        max={max}
        esOrigen={esOrigen}
        esDestino={esDestino}
        nivelDestino={nivelDestino}
        modoElegirDestino={modoElegirDestino}
        nivelElegible={nivelElegible}
        onElegirDestino={onElegirDestino}
      />
    );
  }
  if (torre.length === 1) {
    const p = torre[0];
    return (
      <SinglePalletCell
        codigo={codigo}
        pallet={p}
        esOrigen={esOrigen}
        esDestino={esDestino}
        nivelDestino={nivelDestino}
        movido={palletMovidoId === p.id}
        seleccionado={selectedPalletId === p.id}
        modoElegirDestino={modoElegirDestino}
        nivelElegible={nivelElegible}
        styleRgb={rgb(p.estilo)}
        onSelect={() => onSelect(p, codigo, 1)}
        onElegirDestino={onElegirDestino}
      />
    );
  }
  return <StackedCell {...props} max={max} />;
}
