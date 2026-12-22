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
  color: (estilo: string) => string;
  rgb: (estilo: string) => ColorPalette;
  onSelect: (pallet: PalletMotor, celda: string, nivel: number) => void;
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
}: {
  codigo: string;
  tipo: ZonaMapa;
  max: number;
  esOrigen: boolean;
  esDestino: boolean;
  nivelDestino?: number | null;
}) {
  const flags = { esOrigen, esDestino };
  const emptyBorder = getEmptyBorderClass(tipo, flags);
  const ariaLabel = `Posición ${codigo}, vacía, máximo ${max} niveles${stepAriaSuffix(flags)}`;

  return (
    <div
      aria-label={ariaLabel}
      className={`relative w-full h-full min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center transition-all ${emptyBorder}`}
    >
      {esOrigen && !esDestino && <StepBadgeOverlay esOrigen esDestino={false} />}
      {esDestino ? (
        <div className="flex flex-col items-center justify-center text-center px-1">
          <span className="text-amber-300 text-[10px] font-extrabold tracking-wide uppercase">
            {nivelDestino ? `AQUÍ N${nivelDestino}` : 'AQUÍ'}
          </span>
          <span className="text-[10px] text-amber-200/80 font-medium mt-0.5">{codigo}</span>
        </div>
      ) : (
        <EmptyCellPlaceholder codigo={codigo} tipo={tipo} />
      )}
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
  styleRgb,
  onSelect,
}: {
  codigo: string;
  pallet: PalletMotor;
  esOrigen: boolean;
  esDestino: boolean;
  nivelDestino?: number | null;
  movido: boolean;
  seleccionado: boolean;
  styleRgb: ColorPalette;
  onSelect: () => void;
}) {
  const flags = { esOrigen, esDestino };
  const borderColor = getBorderColor(flags);
  const ringClass = getRingClass({ seleccionado, movido });
  const dashedClass = esOrigen && !esDestino ? 'border-dashed' : '';
  const glow = esDestino ? ', 0 0 14px rgba(251,191,36,0.32)' : '';
  const ariaLabel = `Posición ${codigo}, nivel 1, ${pallet.estilo} ${pallet.envaseNombre}, lote ${pallet.lote}${stepAriaSuffix(flags)}`;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={ariaLabel}
      style={{
        backgroundColor: seleccionado ? '#000000' : styleRgb.bg,
        borderColor,
        boxShadow: `inset 0 0 0 2px ${styleRgb.border}${glow}`,
      }}
      className={`relative w-full h-full min-w-0 min-h-0 overflow-hidden rounded-lg border-2 ${dashedClass} p-1.5 flex flex-col items-center justify-center transition-all hover:scale-[1.03] hover:z-10 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 ${ringClass}`}
    >
      <StepBadgeOverlay esOrigen={esOrigen} esDestino={esDestino} nivelDestino={nivelDestino} />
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
  const textClass = compacto ? 'text-[10px] font-bold text-gray-100' : 'text-[9px] font-semibold text-gray-200';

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
        className="absolute top-0.5 left-0.5 z-10 px-1 rounded-sm text-[9px] font-bold leading-tight text-black"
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
  const { codigo, torre, max, esOrigen, esDestino, nivelDestino, palletMovidoId, selectedPalletId, color, rgb, onSelect } = props;
  const flags = { esOrigen, esDestino };
  const compacto = torre.length >= 3;
  const dashedClass = esOrigen && !esDestino ? 'border-dashed' : '';
  const outerStyle: React.CSSProperties = {
    borderColor: getBorderColor(flags),
    ...(esDestino && { boxShadow: '0 0 14px rgba(251,191,36,0.3)' }),
  };
  const nivelesDesc = torre.map((p, idx) => ({ pallet: p, nivel: idx + 1 })).reverse();

  return (
    <div
      aria-label={`Posición ${codigo}, ${torre.length} de ${max} niveles${stepAriaSuffix(flags)}`}
      style={outerStyle}
      className={`relative w-full h-full min-w-0 min-h-0 overflow-hidden rounded-lg border-2 ${dashedClass} p-[3px] bg-[#1a1a1a] transition-all`}
    >
      <StepBadgeOverlay esOrigen={esOrigen} esDestino={esDestino} nivelDestino={nivelDestino} />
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
            onSelect={() => onSelect(p, codigo, nivel)}
          />
        ))}
      </div>
    </div>
  );
}

export function OrganizarCell(props: OrganizarCellProps) {
  const { codigo, tipo, torre, esOrigen, esDestino, nivelDestino, palletMovidoId, selectedPalletId, rgb, onSelect } = props;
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
        styleRgb={rgb(p.estilo)}
        onSelect={() => onSelect(p, codigo, 1)}
      />
    );
  }
  return <StackedCell {...props} max={max} />;
}
