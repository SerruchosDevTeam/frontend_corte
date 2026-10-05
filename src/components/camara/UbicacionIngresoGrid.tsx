'use client';

import { useColoresCerveza } from '@/hooks/useColoresCerveza';

import type { Pallet, Posicion, TipoEnvase } from '@/lib/types';
import { EXTRA_ZONE_LABEL, MULTI_USO_ROW, POSICIONES_BLOQUEADAS, maxNivelesPara } from '@/lib/constants';
import { esPosicionValida, puedeApilar } from '@/lib/apilado';
import { useParametros } from '@/hooks/useParametros';
import { describirPosicionCamara } from '@/lib/posiciones-camara';

interface UbicacionIngresoGridProps {
  pallets: Pallet[];
  envase: TipoEnvase;
  posicion: Posicion;
  nivel: number;
  editable: boolean;
  manual: boolean;
  onSelect: (row: number, col: number) => void;
}


export function UbicacionIngresoGrid({ pallets, envase, posicion, nivel, editable, manual, onSelect }: UbicacionIngresoGridProps) {
  const { color } = useColoresCerveza();
  const { parametros: { maxNivelesTorre } } = useParametros();
  const renderCell = (row: number, col: number) => {
    const bloqueada = POSICIONES_BLOQUEADAS.some(p => p.row === row && p.col === col);
    const label = describirPosicionCamara({ row, col });
    if (bloqueada) return (
      <div key={`${row}-${col}`} title={`${label} · Estante de Lúpulos`} className="w-11 h-11 rounded bg-black flex flex-col items-center justify-center text-gray-500">
        <span className="text-[10px]">A1</span><span className="text-[7px]">Lúpulos</span>
      </div>
    );
    const stack = pallets.filter(p => p.estado === 'En Cámara' && p.posicion.row === row && p.posicion.col === col);
    const compatible = esPosicionValida(row, col, envase);
    const disponible = compatible && puedeApilar(stack, { envase }, row, col, maxNivelesTorre);
    const elegida = posicion.row === row && posicion.col === col;
    const niveles = envase === 'Lata' ? 1 : Math.min(stack.length + 1, maxNivelesPara(row, col, maxNivelesTorre));
    const content = (
      <>
        <div className="absolute inset-0 flex flex-col-reverse gap-px p-0.5">
          {Array.from({ length: niveles }, (_, i) => {
            const ocupante = stack.find(p => (p.posicion.nivel ?? 1) === i + 1);
            return <div key={i} style={ocupante ? { backgroundColor: `${color(ocupante.estilo)}80` } : undefined} className={`flex-1 min-h-0 rounded-[2px] ${ocupante ? '' : elegida && nivel === i + 1 ? 'border border-dashed border-amber-400 bg-amber-500/30' : 'bg-black/20'}`} />;
          })}
        </div>
        {elegida && <span className="relative z-10 text-[8px] font-bold text-amber-300">AQUÍ</span>}
      </>
    );
    const className = `relative w-11 h-11 rounded flex items-center justify-center overflow-hidden border ${elegida ? 'border-amber-400 bg-amber-500/20 ring-1 ring-amber-400' : disponible ? 'border-dashed border-white/40 bg-[#1a1a1a]' : 'border-white/20 bg-[#0f0f0f]'} ${!compatible ? 'opacity-40' : ''}`;
    return editable && disponible ? (
      <button key={`${row}-${col}`} type="button" aria-label={`Elegir ${label}`} title={label} className={`${className} hover:bg-amber-500/15`} onClick={() => onSelect(row, col)}>{content}</button>
    ) : <div key={`${row}-${col}`} title={`${label}${!compatible ? ' · No admite este envase' : ''}`} className={className}>{content}</div>;
  };

  const principal = envase === 'Lata'
    ? { nombre: 'Zona Latas', cols: [0, 1, 2], classes: 'border-green-500/30 bg-green-500/5', text: 'text-green-400' }
    : { nombre: 'Zona Barriles', cols: [3, 4, 5], classes: 'border-blue-500/30 bg-blue-500/5', text: 'text-blue-400' };

  const extraDisponible = [0, 1, 2].some(col => esPosicionValida(MULTI_USO_ROW, col, envase) && puedeApilar(pallets.filter(p => p.estado === 'En Cámara' && p.posicion.row === MULTI_USO_ROW && p.posicion.col === col), { envase }, MULTI_USO_ROW, col, maxNivelesTorre));
  const extra = { nombre: 'Zona Extra', cols: [0, 1, 2], rows: [MULTI_USO_ROW], classes: 'border-amber-500/30 bg-amber-500/5', text: 'text-amber-400' };
  const zonaPrincipal = { ...principal, rows: [0, 1, 2] };
  const zonas = envase === 'Lata' ? [zonaPrincipal, ...(extraDisponible ? [extra] : [])] : [...(extraDisponible ? [extra] : []), zonaPrincipal];
  return (
    <div className="mb-4">
      <div className={`flex justify-center gap-3 ${envase === 'Lata' ? 'flex-col items-center' : 'flex-wrap items-end'}`}>
        {zonas.map(zona => (
          <div key={zona.nombre} className={`rounded-xl border p-3 ${zona.classes}`}>
            <p className={`text-[10px] font-semibold mb-2 uppercase tracking-wider ${zona.text}`}>{zona.nombre}</p>
            <div className="grid grid-cols-[16px_repeat(3,44px)] gap-2 items-center">
              <span />{[1, 2, 3].map(n => <span key={n} className="text-center text-[10px] text-gray-400">{n}</span>)}
              {zona.rows.map(row => (
                <div key={row} className="contents">
                  <span className="text-xs text-gray-400">{row === MULTI_USO_ROW ? EXTRA_ZONE_LABEL : ['A', 'B', 'C'][row]}</span>
                  {zona.cols.map(col => renderCell(row, col))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-3 text-[9px] text-gray-400">
        <span>{manual ? 'Elegido' : 'Sugerido'}: amarillo</span><span>Ocupado: color de cerveza</span><span>Con espacio: borde discontinuo</span>{extraDisponible && <span>A1 Extra: estante bloqueado</span>}
      </div>
    </div>
  );
}
