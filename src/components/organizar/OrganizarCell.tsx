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
      className="min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center bg-[#0a0a0a] border border-[#1a1a1a] select-none"
    >
      <span className="text-[9px] text-gray-600 font-medium text-center leading-tight px-1">
        Estante de Lúpulos
      </span>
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
  const zonaBg =
    tipo === 'barriles'
      ? 'bg-blue-500/[0.03]'
      : tipo === 'latas'
        ? 'bg-green-500/[0.03]'
        : 'bg-amber-500/[0.03]';
  const emptyBorder = esDestino
    ? 'bg-amber-500/20 border-2 border-amber-400 animate-pulse'
    : esOrigen
      ? 'bg-red-500/10 border-2 border-dashed border-red-400'
      : `${zonaBg} border-2 border-white/25`;

  return (
    <div
      aria-label={`Posición ${codigo}, vacía, máximo ${max} niveles${esOrigen ? ', origen del paso' : ''}${esDestino ? ', destino del paso' : ''}`}
      className={`relative min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center transition-all ${emptyBorder}`}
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
        <div className="flex flex-col items-center justify-center gap-0.5">
          <span className="text-[10px] text-gray-600 font-medium">{codigo}</span>
          {tipo === 'barriles' && (
            <img draggable={false} src="/barril-euro.svg" alt="" className="w-10 h-12 object-contain opacity-15 scale-[1.2]" />
          )}
          {tipo === 'latas' && (
            <img draggable={false} src="/lata.svg" alt="" className="w-8 h-11 object-contain opacity-15" />
          )}
          {codigo === 'D2' && <span className="text-[9px] text-gray-600 leading-none">Especiales</span>}
          {codigo === 'D3' && <span className="text-[9px] text-gray-600 leading-none">Auxiliar</span>}
        </div>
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
  const borderColor = esDestino ? '#fbbf24' : esOrigen ? '#f87171' : '#ffffff';
  const ringClass = seleccionado
    ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-[#1a1a1a] z-10'
    : movido
      ? 'ring-2 ring-white ring-offset-1 ring-offset-[#1a1a1a] z-10'
      : '';

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Posición ${codigo}, nivel 1, ${pallet.estilo} ${pallet.envaseNombre}, lote ${pallet.lote}${esOrigen ? ', origen del paso' : ''}${esDestino ? ', destino del paso' : ''}`}
      style={{
        backgroundColor: seleccionado ? '#000000' : styleRgb.bg,
        borderColor,
        boxShadow: `inset 0 0 0 2px ${styleRgb.border}${esDestino ? ', 0 0 14px rgba(251,191,36,0.32)' : ''}`,
      }}
      className={`relative min-w-0 min-h-0 overflow-hidden rounded-lg border-2 ${esOrigen && !esDestino ? 'border-dashed' : ''} p-1.5 flex flex-col items-center justify-center transition-all hover:scale-[1.03] hover:z-10 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 ${ringClass}`}
    >
      <StepBadgeOverlay esOrigen={esOrigen} esDestino={esDestino} nivelDestino={nivelDestino} />
      <div className="relative z-[1] w-full h-full min-w-0 min-h-0 flex flex-col items-center justify-center gap-0.5">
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

function StackedCell(props: OrganizarCellProps & { max: number }) {
  const { codigo, torre, max, esOrigen, esDestino, nivelDestino, palletMovidoId, selectedPalletId, color, rgb, onSelect } = props;
  const compacto4 = torre.length >= 4;
  const outerStyle: React.CSSProperties = {
    borderColor: esDestino ? '#fbbf24' : esOrigen ? '#f87171' : '#ffffff',
    ...(esDestino && { boxShadow: '0 0 14px rgba(251,191,36,0.3)' }),
  };

  return (
    <div
      aria-label={`Posición ${codigo}, ${torre.length} de ${max} niveles${esOrigen ? ', origen del paso' : ''}${esDestino ? ', destino del paso' : ''}`}
      style={outerStyle}
      className={`relative min-w-0 min-h-0 rounded-lg border-2 ${esOrigen && !esDestino ? 'border-dashed' : ''} p-[3px] bg-[#1a1a1a] flex flex-col items-center justify-center transition-all`}
    >
      <StepBadgeOverlay esOrigen={esOrigen} esDestino={esDestino} nivelDestino={nivelDestino} />
      <div className="relative z-[1] w-full h-full min-w-0 min-h-0 flex flex-col-reverse gap-[3px]">
        {torre.map((p, idx) => {
          const nivel = idx + 1;
          const c = rgb(p.estilo);
          const movido = palletMovidoId === p.id;
          const seleccionado = selectedPalletId === p.id;
          const ringClass = seleccionado
            ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-[#1a1a1a] z-10'
            : movido
              ? 'ring-2 ring-white ring-offset-1 ring-offset-[#1a1a1a] z-10'
              : '';

          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelect(p, codigo, nivel)}
              aria-label={`Posición ${codigo}, nivel ${nivel}, ${p.estilo} ${p.envaseNombre}, lote ${p.lote}`}
              style={{ backgroundColor: seleccionado ? '#000000' : c.bg, borderColor: c.border }}
              className={`relative flex-1 min-h-0 min-w-0 overflow-hidden rounded-[4px] border transition-all hover:scale-[1.03] hover:z-10 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 ${
                compacto4 ? 'flex items-center justify-center pl-5 pr-1 gap-1' : 'flex flex-col items-center justify-center'
              } ${ringClass}`}
            >
              <span
                style={{ backgroundColor: color(p.estilo) }}
                className="absolute top-0.5 left-0.5 z-10 px-1 rounded-sm text-[9px] font-bold leading-tight text-black"
              >
                N{nivel}
              </span>
              <img
                draggable={false}
                src={envaseIcon(p.envaseNombre, 'svg')}
                alt={p.envaseNombre}
                className={`object-contain shrink-0 min-h-0 ${compacto4 ? iconClassStackCompact(p) : iconClassStackTall(p)}`}
              />
              <span
                className={`${
                  compacto4 ? 'text-[10px] font-bold text-gray-100' : 'text-[9px] font-semibold text-gray-200'
                } leading-none truncate max-w-full px-0.5`}
              >
                {p.lote}
              </span>
            </button>
          );
        })}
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
