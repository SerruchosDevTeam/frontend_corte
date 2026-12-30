'use client';

import type React from 'react';
import { useRef, useState } from 'react';
import { Camera, CheckCircle, ImagePlus, Minus, Plus, Trash2 } from 'lucide-react';
import type { Cerveza } from '@/lib/config-api';
import { Pallet } from '@/lib/types';
import {
  CANTIDAD_MAX,
  CANTIDAD_MIN,
  FOTOS_MAX,
  parseCantidadInput,
} from './nuevoIngresoHelpers';

interface StepHeadingProps {
  step: number;
  title: string;
  subtitle?: string;
  rightContent?: React.ReactNode;
}

export function StepHeading({ step, title, subtitle, rightContent }: StepHeadingProps) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs flex items-center justify-center font-bold">
        {step}
      </span>
      <span className="text-white font-medium text-sm">{title}</span>
      {subtitle && <span className="text-gray-600 text-xs">{subtitle}</span>}
      {rightContent && <div className="ml-auto">{rightContent}</div>}
    </div>
  );
}

interface CatalogStatusProps {
  isLoading: boolean;
  hasError: boolean;
  isEmpty: boolean;
  onRetry: () => void;
}

function CatalogStatus({ isLoading, hasError, isEmpty, onRetry }: CatalogStatusProps) {
  if (isLoading) {
    return <p className="text-gray-400 text-sm">Cargando cervezas activas…</p>;
  }
  if (hasError) {
    return (
      <p role="alert" className="text-red-400 text-sm">
        No se pudieron cargar las cervezas activas.{' '}
        <button onClick={onRetry} className="underline">Reintentar</button>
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

interface EstiloStepProps {
  cervezasActivas: Cerveza[];
  estilo: string | null;
  isLoading: boolean;
  hasError: boolean;
  onRetry: () => void;
  onSelect: (cerveza: Cerveza) => void;
  color: (nombre: string) => string;
  rgb: (nombre: string) => { bg: string; border: string };
}

interface OddCardCheck {
  index: number;
  total: number;
}

const getEstiloCardSpan = ({ index, total }: OddCardCheck): string => {
  const isOddLast = total % 2 === 1 && index === total - 1;
  return isOddLast ? 'col-span-2 w-[calc(50%_-_0.375rem)] justify-self-center' : '';
};

export function EstiloStep({
  cervezasActivas,
  estilo,
  isLoading,
  hasError,
  onRetry,
  onSelect,
  color,
  rgb,
}: EstiloStepProps) {
  return (
    <>
      <div>
        <StepHeading step={1} title="¿Qué estilo vas a ingresar?" />
        <div className="grid grid-cols-2 gap-3">
          {cervezasActivas.map((cerveza, index) => {
            const nombre = cerveza.nombreCerveza;
            const isSelected = estilo === nombre;
            const spanClass = getEstiloCardSpan({ index, total: cervezasActivas.length });
            const stateClass = isSelected
              ? 'border-white ring-2 ring-white ring-offset-2 ring-offset-[#1a1a1a] scale-[1.03] -translate-y-1 shadow-lg shadow-white/10'
              : 'hover:brightness-110 hover:scale-[1.01]';

            return (
              <button
                key={cerveza.idCerveza}
                onClick={() => onSelect(cerveza)}
                style={{ backgroundColor: rgb(nombre).bg, borderColor: isSelected ? '#ffffff' : color(nombre) }}
                className={`${spanClass} border-2 rounded-xl p-3.5 text-left transition-all duration-200 ease-out ${stateClass}`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-white font-semibold text-sm">{nombre}</span>
                  {isSelected && <CheckCircle size={14} className="text-white" />}
                </div>
                <p className="text-gray-400 text-xs leading-tight">
                  Máx. {cerveza.horasMaxFueraACamara}h fuera de cámara desde el envasado
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <CatalogStatus
        isLoading={isLoading}
        hasError={hasError}
        isEmpty={cervezasActivas.length === 0}
        onRetry={onRetry}
      />
    </>
  );
}

interface EnvaseStepProps {
  envase: 'Barril' | 'Lata' | null;
  onSelect: (envase: 'Barril' | 'Lata') => void;
}

const ENVASE_OPTIONS: ReadonlyArray<'Lata' | 'Barril'> = ['Lata', 'Barril'];

export function EnvaseStep({ envase, onSelect }: EnvaseStepProps) {
  return (
    <div>
      <StepHeading step={2} title="¿Qué tipo de envase vas a ingresar?" />
      <div className="grid grid-cols-2 gap-3">
        {ENVASE_OPTIONS.map(tipo => {
          const isSelected = envase === tipo;
          const cardClass = isSelected
            ? 'border-white bg-amber-500/15 ring-1 ring-amber-400 scale-[1.05] -translate-y-1 shadow-lg shadow-black/30'
            : 'border-[#2a2a2a] bg-[#0f0f0f] hover:border-[#3a3a3a] hover:scale-[1.01]';

          return (
            <button
              key={tipo}
              type="button"
              onClick={() => onSelect(tipo)}
              className={`border-2 rounded-xl py-4 flex flex-col items-center justify-center gap-2 transition-all duration-200 ease-out ${cardClass}`}
            >
              <img
                src={tipo === 'Barril' ? '/barril-euro.webp' : '/lata.webp'}
                alt={tipo}
                width={48}
                height={48}
                loading="lazy"
                decoding="async"
                className="object-contain transition-all duration-200 w-9 h-9"
              />
              <span className={`text-sm font-medium ${isSelected ? 'text-amber-300' : 'text-gray-300'}`}>
                {tipo}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface LoteNoticeProps {
  loteExistente: Pallet;
  cervezaNoCoincide: boolean;
}

function LoteNotice({ loteExistente, cervezaNoCoincide }: LoteNoticeProps) {
  if (cervezaNoCoincide) {
    return (
      <p className="mt-2 text-xs text-red-400">
        Este lote ya existe con cerveza {loteExistente.estilo}. Selecciona esa cerveza para añadir otro pallet.
      </p>
    );
  }
  const fechaFormateada = new Date(loteExistente.fechaEnvasado).toLocaleDateString('es-CL', { timeZone: 'UTC' });
  return (
    <p className="mt-2 text-xs text-emerald-400">
      Se añadirá otro pallet al lote existente. La cerveza y la fecha de envasado ({fechaFormateada}) se conservan; el envase puede ser diferente.
    </p>
  );
}

interface DatosLoteStepProps {
  envase: 'Barril' | 'Lata';
  lote: string;
  onLoteChange: (value: string) => void;
  loteExistente?: Pallet;
  cervezaNoCoincide: boolean;
  cantidad: number | '';
  cantidadMax?: number;
  cantidadInvalida: boolean;
  onCantidadChange: (value: number | '') => void;
}

export function DatosLoteStep({
  envase,
  lote,
  onLoteChange,
  loteExistente,
  cervezaNoCoincide,
  cantidad,
  cantidadMax = CANTIDAD_MAX,
  cantidadInvalida,
  onCantidadChange,
}: DatosLoteStepProps) {
  const unidad = envase === 'Barril' ? 'barriles' : 'cajas';
  const cantidadLabel = envase === 'Barril' ? 'Número de barriles' : 'Cantidad (cajas)';
  const numericCantidad = Number(cantidad);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const parsed = parseCantidadInput(e.target.value, cantidadMax);
    if (parsed !== null) onCantidadChange(parsed);
  };

  return (
    <div>
      <StepHeading step={3} title="Datos del lote" />
      <div className="space-y-3">
        <div>
          <label htmlFor="ingreso-lote" className="text-gray-400 text-xs mb-1.5 block">ID de Lote</label>
          <input
            id="ingreso-lote"
            value={lote}
            onChange={(e) => onLoteChange(e.target.value)}
            className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-4 py-3.5 text-white focus:border-amber-500 focus:outline-none text-sm"
          />
          {loteExistente && <LoteNotice loteExistente={loteExistente} cervezaNoCoincide={cervezaNoCoincide} />}
        </div>

        <div>
          <label className="text-gray-400 text-xs mb-1.5 block" htmlFor="ingreso-cantidad">
            {cantidadLabel}
          </label>
          <div className="flex items-center gap-3">
            <button
              aria-label="Disminuir cantidad"
              onClick={() => onCantidadChange(Math.max(CANTIDAD_MIN, numericCantidad - 1))}
              disabled={numericCantidad <= CANTIDAD_MIN}
              className="w-14 h-14 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl flex items-center justify-center text-white hover:bg-[#252525] active:bg-[#303030] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Minus size={18} />
            </button>
            <input
              id="ingreso-cantidad"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={cantidad}
              onChange={handleInputChange}
              className={`min-w-0 w-full flex-1 text-center text-2xl font-bold bg-[#0f0f0f] border rounded-xl py-3 ${
                cantidadInvalida ? 'text-red-400 border-red-500/50' : 'text-white border-[#2a2a2a]'
              }`}
            />
            <button
              aria-label="Aumentar cantidad"
              onClick={() => onCantidadChange(Math.min(cantidadMax, numericCantidad + 1))}
              disabled={numericCantidad >= cantidadMax}
              className="w-14 h-14 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl flex items-center justify-center text-white hover:bg-[#252525] active:bg-[#303030] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Plus size={18} />
            </button>
          </div>
          {cantidadInvalida ? (
            <p className="text-red-400 text-xs mt-1.5">
              La cantidad debe estar entre {CANTIDAD_MIN} y {cantidadMax} {unidad} por pallet.
            </p>
          ) : (
            <p className="text-gray-600 text-xs mt-1.5">Máx. {cantidadMax} {unidad} por pallet.</p>
          )}
        </div>
      </div>
    </div>
  );
}

interface FotosPalletStepProps {
  fotos: File[];
  onAddFotos: (files: FileList | File[]) => void;
  onRemoveFoto: (index: number) => void;
}

function FotoPreviewGrid({ fotos, onRemove }: { fotos: File[]; onRemove: (index: number) => void }) {
  if (fotos.length === 0) return null;

  return (
    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-3">
      {fotos.map((foto, i) => (
        <div key={`${foto.name}-${i}`} className="relative group aspect-square rounded-xl overflow-hidden border border-[#2a2a2a]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={URL.createObjectURL(foto)}
            alt={`Foto ${i + 1}`}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={() => onRemove(i)}
            className="absolute top-1 right-1 w-6 h-6 bg-black/70 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-red-400 hover:text-red-300"
          >
            <Trash2 size={12} />
          </button>
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent p-1">
            <p className="text-white text-[8px] truncate text-center">{foto.name}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

interface FotoDropzoneProps {
  isDragging: boolean;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onDrop: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: (e: React.DragEvent) => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

function FotoDropzone({
  isDragging,
  fileInputRef,
  onDrop,
  onDragOver,
  onDragLeave,
  onFileChange,
}: FotoDropzoneProps) {
  const dropzoneClass = isDragging
    ? 'border-amber-400 bg-amber-500/10'
    : 'border-[#2a2a2a] hover:border-amber-600/50 hover:bg-[#0f0f0f]';
  const iconBgClass = isDragging ? 'bg-amber-600/20' : 'bg-[#252525]';
  const titleClass = isDragging ? 'text-amber-400' : 'text-gray-300';

  return (
    <div
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onClick={() => fileInputRef.current?.click()}
      className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${dropzoneClass}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={onFileChange}
      />
      <div className="flex flex-col items-center gap-2">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${iconBgClass}`}>
          {isDragging
            ? <ImagePlus size={22} className="text-amber-400" />
            : <Camera size={22} className="text-gray-400" />}
        </div>
        <div>
          <p className={`text-sm font-medium ${titleClass}`}>
            {isDragging ? 'Soltar fotos aquí' : 'Adjuntar fotos'}
          </p>
          <p className="text-gray-600 text-xs mt-0.5">
            Arrastrá o tocá para sacar foto · Máx. {FOTOS_MAX} imágenes
          </p>
        </div>
      </div>
    </div>
  );
}

export function FotosPalletStep({ fotos, onAddFotos, onRemoveFoto }: FotosPalletStepProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length) onAddFotos(e.dataTransfer.files);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) onAddFotos(e.target.files);
    e.target.value = '';
  };

  const counter = fotos.length > 0 ? <span className="text-gray-400 text-xs">{fotos.length}/{FOTOS_MAX}</span> : null;

  return (
    <div>
      <StepHeading step={4} title="Fotos del pallet" subtitle="(opcional)" rightContent={counter} />
      <FotoPreviewGrid fotos={fotos} onRemove={onRemoveFoto} />
      {fotos.length < FOTOS_MAX && (
        <FotoDropzone
          isDragging={isDragging}
          fileInputRef={fileInputRef}
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
          onFileChange={handleFileChange}
        />
      )}
    </div>
  );
}
