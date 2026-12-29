'use client';

import { useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Pallet } from '@/lib/types';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { lotesCoincidentes } from '@/lib/busqueda-lote';


interface BusquedaLoteProps {
  pallets: Pallet[];
  lote: string;
  onBuscar: (lote: string) => void;
  isLoading: boolean;
  error?: Error;
  onRetry: () => void;
}

export function BusquedaLote({ pallets, lote, onBuscar, isLoading, error, onRetry }: BusquedaLoteProps) {
  const [entrada, setEntrada] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const [sinResultados, setSinResultados] = useState(false);
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false);
  const lotes = useMemo(() => Array.from(new Set(pallets.map(p => p.lote))).sort(), [pallets]);
  const sugerencias = lotes.filter(codigo => codigo.toLowerCase().includes(entrada.trim().toLowerCase()));
  const { badge } = useColoresCerveza();
  const encontrados = lotesCoincidentes(lotes, lote);
  const palletsEncontrados = pallets.filter(p => encontrados.includes(p.lote));
  const total = palletsEncontrados.length;
  const estilosLote = Array.from(new Set(palletsEncontrados.map(p => p.estilo)));
  const disabled = isLoading || !!error;

  const buscar = (valor: string) => {
    const codigo = valor.trim();
    if (!codigo || disabled) return;
    setEntrada(codigo);
    inputRef.current?.blur();
    setMostrarSugerencias(false);
    onBuscar(codigo);
    setSinResultados(!lotesCoincidentes(lotes, codigo).length);
  };

  return (
    <section aria-label="Búsqueda por lote" className="mb-3 rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] px-3.5 py-2.5">
      <form onSubmit={e => { e.preventDefault(); buscar(entrada); }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setMostrarSugerencias(false); }} className="flex flex-wrap items-center gap-2.5">
        <label htmlFor="buscar-lote" className="text-xs font-medium text-gray-300 shrink-0">Buscar lote:</label>
        <div className="relative flex-1 min-w-[180px] max-w-md">
          <input ref={inputRef} id="buscar-lote" value={entrada} disabled={disabled} autoComplete="off" placeholder="Ej.: 26-245"
            onChange={e => { setEntrada(e.target.value); setMostrarSugerencias(true); }}
            onFocus={() => setMostrarSugerencias(true)}
            onKeyDown={e => { if (e.key === 'Escape') setMostrarSugerencias(false); }}
            aria-describedby="resultado-busqueda-lote"
            className="w-full rounded-lg border border-[#444] bg-[#111] px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400 disabled:opacity-50" />
          {!disabled && mostrarSugerencias && entrada.trim() && sugerencias.length > 0 && (
            <ul aria-label="Lotes sugeridos" className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-[#444] bg-[#1a1a1a] shadow-xl">
              {sugerencias.map(codigo => (
                <li key={codigo}><button type="button" onMouseDown={e => e.preventDefault()} onClick={() => buscar(codigo)}
                  onFocus={() => setMostrarSugerencias(true)}
                  className="w-full px-3 py-2 text-left text-sm text-white hover:bg-[#333] focus:bg-[#333]">{codigo}</button></li>
              ))}
            </ul>
          )}
        </div>
        <button type="submit" disabled={disabled || !entrada.trim()} className="btn-golden flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold text-white disabled:opacity-50"><Search size={15} />Buscar</button>
        <button type="button" disabled={!entrada && !lote} onClick={() => { setEntrada(''); onBuscar(''); setMostrarSugerencias(false); setSinResultados(false); }}
          className="flex items-center gap-1.5 rounded-lg border border-[#444] px-3 py-1.5 text-sm text-gray-300 disabled:opacity-50"><X size={15} />Limpiar</button>
        <p id="resultado-busqueda-lote" role="status" className="text-xs text-gray-400 lg:ml-auto">
          {disabled ? (isLoading ? 'Cargando cámara…' : 'La búsqueda no está disponible hasta cargar los datos.')
            : sinResultados ? <span className="text-amber-400">No hay pallets con «{lote}» en esta cámara.</span>
            : lote ? <>
              {`${encontrados.length > 1 ? `${encontrados.length} lotes con «${lote}»` : `Lote ${encontrados[0] ?? lote}`}: ${total} pallet${total !== 1 ? 's' : ''} encontrado${total !== 1 ? 's' : ''}`}
              {estilosLote.map(estilo => (
                <span key={estilo} style={badge(estilo)} className="ml-2 inline-block rounded border px-1.5 py-0.5 text-xs font-semibold">{estilo}</span>
              ))}
            </>
            : 'Resalta un lote sin ocultar el resto.'}
        </p>
      </form>
      {error && <div role="alert" className="mt-2 text-xs text-red-400">
        <p>{error.message.includes('404') ? 'La cámara no está disponible o no está configurada.' : 'No se pudieron cargar los datos de la cámara. Intenta nuevamente.'}</p>
        <button type="button" onClick={onRetry} className="mt-1 underline text-white">Reintentar carga</button>
      </div>}
    </section>
  );
}
