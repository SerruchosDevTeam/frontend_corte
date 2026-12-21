'use client';

import type React from 'react';
import { Boxes, CheckCircle, Package } from 'lucide-react';
import type { Cerveza, Envase } from '@/lib/config-api';
import { envaseEsAlto, envaseIcon } from '@/lib/envase-icon';
import { IngresoNumeroControl } from './IngresoNumeroControl';
import { esEnvaseLata, sanitizeLoteInput } from './patioIngresoHelpers';

export function PatioPasoHeading({ numero, children }: { numero: number; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs flex items-center justify-center font-bold">
        {numero}
      </span>
      <span className="text-white font-medium text-sm">{children}</span>
    </div>
  );
}

interface TipoIngresoStepProps {
  tipoIngreso: 'uno' | 'varios' | null;
  onSelect: (tipo: 'uno' | 'varios') => void;
}

const TIPO_OPTIONS: ReadonlyArray<'uno' | 'varios'> = ['uno', 'varios'];

export function TipoIngresoStep({ tipoIngreso, onSelect }: TipoIngresoStepProps) {
  return (
    <div>
      <PatioPasoHeading numero={1}>¿Se ingresará un pallet o varios pallets de un lote?</PatioPasoHeading>
      <div className="grid grid-cols-2 gap-3">
        {TIPO_OPTIONS.map(tipo => {
          const active = tipoIngreso === tipo;
          const cardClass = active
            ? 'border-white bg-amber-500/15 ring-1 ring-amber-400 scale-[1.05] -translate-y-1 shadow-lg shadow-black/30'
            : 'border-[#2a2a2a] bg-[#0f0f0f] hover:border-[#3a3a3a] hover:scale-[1.01]';

          return (
            <button
              key={tipo}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(tipo)}
              className={`border-2 rounded-xl py-4 flex flex-col items-center justify-center gap-2 transition-all duration-200 ease-out ${cardClass}`}
            >
              {tipo === 'uno' ? <Package size={28} className="text-gray-300" /> : <Boxes size={28} className="text-gray-300" />}
              <span className={`text-sm font-medium ${active ? 'text-amber-300' : 'text-gray-300'}`}>
                {tipo === 'uno' ? 'Un pallet' : 'Varios pallets'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface PatioCatalogMessageProps {
  isLoading: boolean;
  hasError: boolean;
  isEmpty: boolean;
  onRetry: () => void;
}

function PatioCatalogMessage({ isLoading, hasError, isEmpty, onRetry }: PatioCatalogMessageProps) {
  if (isLoading) return <p className="text-gray-400 text-sm">Cargando cervezas activas…</p>;
  if (hasError) {
    return (
      <p role="alert" className="text-red-400 text-sm">
        No se pudieron cargar las cervezas activas.{' '}
        <button type="button" onClick={onRetry} className="underline">Reintentar</button>
      </p>
    );
  }
  if (isEmpty) {
    return (
      <p className="text-gray-400 text-sm">
        No hay cervezas activas. Activa una en Configuración para registrar el ingreso.
      </p>
    );
  }
  return null;
}

interface EstiloPatioStepProps {
  paso: number;
  cervezasActivas: Cerveza[];
  estilo: string | null;
  isLoading: boolean;
  hasError: boolean;
  onRetry: () => void;
  onSelect: (cerveza: Cerveza) => void;
  color: (nombre: string) => string;
  rgb: (nombre: string) => { bg: string; border: string };
}

const getOddSpanClass = (pos: { index: number; total: number }): string =>
  (pos.total % 2 === 1 && pos.index === pos.total - 1
    ? 'col-span-2 w-[calc(50%_-_0.375rem)] justify-self-center'
    : '');

export function EstiloPatioStep({
  paso,
  cervezasActivas,
  estilo,
  isLoading,
  hasError,
  onRetry,
  onSelect,
  color,
  rgb,
}: EstiloPatioStepProps) {
  return (
    <>
      <div>
        <PatioPasoHeading numero={paso}>¿Qué estilo vas a ingresar?</PatioPasoHeading>
        <div className="grid grid-cols-2 gap-3">
          {cervezasActivas.map((cerveza, index) => {
            const nombre = cerveza.nombreCerveza;
            const selected = estilo === nombre;
            const spanClass = getOddSpanClass({ index, total: cervezasActivas.length });
            const stateClass = selected
              ? 'border-white ring-2 ring-white ring-offset-2 ring-offset-[#1a1a1a] scale-[1.03] -translate-y-1 shadow-lg shadow-white/10'
              : 'hover:brightness-110 hover:scale-[1.01]';

            return (
              <button
                key={cerveza.idCerveza}
                type="button"
                onClick={() => onSelect(cerveza)}
                style={{ backgroundColor: rgb(nombre).bg, borderColor: selected ? '#ffffff' : color(nombre) }}
                className={`${spanClass} border-2 rounded-xl p-3.5 text-left transition-all duration-200 ease-out ${stateClass}`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-white font-semibold text-sm">{nombre}</span>
                  {selected && <CheckCircle size={14} className="text-white" />}
                </div>
                <p className="text-gray-400 text-xs leading-tight">
                  Máx. {cerveza.horasMaxFueraACamara}h fuera de cámara desde el envasado
                </p>
              </button>
            );
          })}
        </div>
      </div>
      <PatioCatalogMessage
        isLoading={isLoading}
        hasError={hasError}
        isEmpty={cervezasActivas.length === 0}
        onRetry={onRetry}
      />
    </>
  );
}

interface EnvasePatioStepProps {
  paso: number;
  envasesActivos: Envase[];
  idEnvase: number | null;
  isLoading: boolean;
  hasError: boolean;
  onRetry: () => void;
  onSelect: (envase: Envase) => void;
}

export function EnvasePatioStep({
  paso,
  envasesActivos,
  idEnvase,
  isLoading,
  hasError,
  onRetry,
  onSelect,
}: EnvasePatioStepProps) {
  return (
    <div>
      <PatioPasoHeading numero={paso}>¿Qué tipo de envase vas a ingresar?</PatioPasoHeading>
      {isLoading && <p className="text-gray-400 text-sm">Cargando envases activos…</p>}
      {hasError && (
        <p role="alert" className="text-red-400 text-sm">
          No se pudieron cargar los envases activos.{' '}
          <button type="button" onClick={onRetry} className="underline">Reintentar</button>
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        {envasesActivos.map(item => {
          const selected = idEnvase === item.idEnvase;
          const cardClass = selected
            ? 'border-white bg-amber-500/15 ring-1 ring-amber-400 scale-[1.05] -translate-y-1 shadow-lg shadow-black/30'
            : 'border-[#2a2a2a] bg-[#0f0f0f] hover:border-[#3a3a3a] hover:scale-[1.01]';
          const iconSize = envaseEsAlto(item.nombreEnvase) ? 'w-9 h-9' : 'w-12 h-12';

          return (
            <button
              key={item.idEnvase}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(item)}
              className={`border-2 rounded-xl py-4 flex flex-col items-center justify-center gap-2 transition-all duration-200 ease-out ${cardClass}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={envaseIcon(item.nombreEnvase)} alt="" className={`object-contain ${iconSize}`} />
              <span className={`text-sm font-medium ${selected ? 'text-amber-300' : 'text-gray-300'}`}>
                {item.nombreEnvase}
              </span>
              <span className="text-xs text-gray-500">Máx. {item.cantidadMaxima} por pallet</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface DatosLotePatioStepProps {
  paso: number;
  prefijoLote: string;
  sufijoLote: string;
  onLoteChange: (nextLote: string) => void;
  hoy: string;
  fechaEnvasado: string;
  fechaValida: boolean;
  onFechaChange: (value: string) => void;
  envase: Envase;
  cantidad: number | '';
  cantidadMax: number;
  onCantidadChange: (value: number | '') => void;
}

export function DatosLotePatioStep({
  paso,
  prefijoLote,
  sufijoLote,
  onLoteChange,
  hoy,
  fechaEnvasado,
  fechaValida,
  onFechaChange,
  envase,
  cantidad,
  cantidadMax,
  onCantidadChange,
}: DatosLotePatioStepProps) {
  const isLata = esEnvaseLata(envase);
  const unidad = isLata ? 'cajas' : 'barriles';

  const handleLoteInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = sanitizeLoteInput({ raw: event.target.value, prefijo: prefijoLote });
    if (next !== null) onLoteChange(next);
  };

  return (
    <div>
      <PatioPasoHeading numero={paso}>Datos del lote</PatioPasoHeading>
      <div className="space-y-3">
        <div>
          <label htmlFor="patio-ingreso-lote" className="text-gray-400 text-xs mb-1.5 block">ID de Lote</label>
          <div className="flex items-center w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl focus-within:border-amber-500">
            <span aria-hidden="true" className="pl-4 py-3.5 text-white text-sm select-none">{prefijoLote}</span>
            <input
              id="patio-ingreso-lote"
              inputMode="numeric"
              autoComplete="off"
              pattern="[0-9]{3}"
              aria-describedby="patio-ingreso-lote-ayuda"
              value={sufijoLote}
              onChange={handleLoteInput}
              className="min-w-0 flex-1 bg-transparent py-3.5 pr-4 text-white focus:outline-none text-sm"
            />
          </div>
          <p id="patio-ingreso-lote-ayuda" className="mt-1.5 text-xs text-gray-500">
            Formato: {prefijoLote}001 a {prefijoLote}999. Puedes reutilizar un lote de este año que ya esté en Patio o Cámara si tiene la misma cerveza; el envase puede ser distinto y se conservará la fecha de envasado.
          </p>
        </div>

        <div>
          <label htmlFor="patio-ingreso-fecha" className="text-gray-400 text-xs mb-1.5 block">Fecha de envasado</label>
          <input
            id="patio-ingreso-fecha"
            type="date"
            required
            max={hoy}
            value={fechaEnvasado}
            onChange={event => onFechaChange(event.target.value)}
            aria-invalid={!fechaValida}
            className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-4 py-3.5 text-white focus:border-amber-500 focus:outline-none text-sm"
          />
          <p className={`mt-1.5 text-xs ${fechaValida ? 'text-gray-500' : 'text-red-400'}`}>
            {fechaValida
              ? 'Puede ser hoy o una fecha anterior; el vencimiento se calcula desde ella.'
              : 'La fecha de envasado no puede estar vacía ni ser futura.'}
          </p>
        </div>

        <IngresoNumeroControl
          id="patio-ingreso-cantidad"
          label={`Cantidad (${unidad})`}
          value={cantidad}
          onChange={onCantidadChange}
          max={cantidadMax}
          help={`La cantidad debe estar entre 1 y ${cantidadMax} ${unidad} por pallet para ${envase.nombreEnvase}.`}
        />
      </div>
    </div>
  );
}
