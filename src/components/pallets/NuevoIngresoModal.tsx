'use client';

import useSWR from 'swr';
import { configApi, type Cerveza } from '@/lib/config-api';
import { normalizarCerveza } from '@/lib/colores-cerveza';
import { useState, useRef, useCallback } from 'react';
import { X, CheckCircle, Minus, Plus, ArrowRight, Package, MapPin, Camera, ImagePlus, Trash2 } from 'lucide-react';
import { Pallet, TipoEnvase } from '@/lib/types';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { GRID_COLS, GRID_ROWS, MAX_NIVELES, maxNivelesPara } from '@/lib/constants';
import { puedeApilar, esPosicionValida } from '@/lib/apilado';
import { useApp } from '@/components/layout/AppProvider';
import { UbicacionIngresoGrid } from '@/components/camara/UbicacionIngresoGrid';
import { describirPosicionCamara } from '@/lib/posiciones-camara';

interface NuevoIngresoModalProps {
  pallets: Pallet[];
  onClose: () => void;
  onConfirm: (pallet: Omit<Pallet, 'id'>) => Promise<void>;
  
}

const CANTIDAD_MIN = 1;
const CANTIDAD_MAX = 60;

const cantidadesIniciales: Record<string, number> = { lager: 48, ipa: 36, ambar: 40, stout: 32 };

const sugerirUbicacion = (estilo: string, envase: TipoEnvase, pallets: Pallet[]): { row: number; col: number } | null => {
  const candidates: Array<{ row: number; col: number; score: number }> = [];
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      if (!esPosicionValida(row, col, envase)) continue;
      const stack = pallets.filter(p => p.estado === 'En Cámara' && p.posicion.row === row && p.posicion.col === col);
      if (!puedeApilar(stack, { envase }, row, col)) continue;
      let score = 0;
      if (stack.length === 0) score += 20;
      for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
        const nr = row + dr, nc = col + dc;
        if (nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < GRID_COLS) {
          const neighbor = pallets.find(p => p.posicion.row === nr && p.posicion.col === nc);
          if (neighbor?.estilo === estilo) score += 10;
        }
      }
      score += (GRID_ROWS - 1 - row) * 3;
      score += (2 - Math.abs(col - 2));
      candidates.push({ row, col, score });
    }
  }
  if (!candidates.length) return null;
  return candidates.sort((a, b) => b.score - a.score)[0];
};

const generarLote = (): string => {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(2);
  const seq = String(Math.floor(Math.random() * 900 + 100));
  return `${yy}-${seq}`;
};

const FOTOS_MAX = 5;

export function NuevoIngresoModal({ pallets, onClose, onConfirm }: NuevoIngresoModalProps) {
  const { color, rgb } = useColoresCerveza();
  const { currentRole } = useApp();
  const catalogo = useSWR('config/cervezas-activas', configApi.cervezasActivas, { refreshInterval: 30000 });
  const cervezasActivas = (catalogo.data ?? []).filter(cerveza => cerveza.activo);
  const [estilo, setEstilo] = useState<string | null>(null);
  const [envase, setEnvase] = useState<'Barril' | 'Lata' | null>(null);
  const [lote, setLote] = useState('');
  const [cantidad, setCantidad] = useState<number | ''>(48);
  const [nota, setNota] = useState('');
  const [fotos, setFotos] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [posicionManual, setPosicionManual] = useState<{ row: number; col: number } | null>(null);
  const [eligiendoUbicacion, setEligiendoUbicacion] = useState(false);
  const [nivelElegido, setNivelElegido] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const cervezaSeleccionada = cervezasActivas.find(cerveza => cerveza.nombreCerveza === estilo);
  const loteExistente = pallets.find(p => p.lote.toLocaleLowerCase('es-CL') === lote.trim().toLocaleLowerCase('es-CL'));
  const cervezaNoCoincide = !!loteExistente && !!estilo && normalizarCerveza(loteExistente.estilo) !== normalizarCerveza(estilo);
  const seleccionAnterior = useRef<{ posicion: { row: number; col: number } | null; nivel: number | null }>({ posicion: null, nivel: null });
  const sugerencia = cervezaSeleccionada && estilo && envase ? sugerirUbicacion(estilo, envase, pallets) : null;
  const posicionFinal = posicionManual ?? sugerencia;
  const stackFinal = posicionFinal
    ? pallets.filter(p => p.estado === 'En Cámara' && p.posicion.row === posicionFinal.row && p.posicion.col === posicionFinal.col)
    : [];
  const nivelMax = envase === 'Lata' ? 1 : Math.min(stackFinal.length + 1, posicionFinal ? maxNivelesPara(posicionFinal.row, posicionFinal.col) : MAX_NIVELES);
  const nivelEfectivo = envase === 'Lata' ? 1 : Math.min(nivelElegido ?? nivelMax, nivelMax);
  const opcionesNivel = envase === 'Lata' ? [1] : Array.from({ length: nivelMax }, (_, i) => i + 1);

  const cantidadInvalida = cantidad === '' || !Number.isInteger(cantidad) || cantidad < CANTIDAD_MIN || cantidad > CANTIDAD_MAX;
  const posicionDisponible = !!envase && !!posicionFinal && esPosicionValida(posicionFinal.row, posicionFinal.col, envase) && puedeApilar(stackFinal, { envase }, posicionFinal.row, posicionFinal.col);
  const unidad = envase === 'Barril' ? 'barriles' : 'cajas';

  const handleSelectEstilo = (cerveza: Cerveza) => {
    setEstilo(cerveza.nombreCerveza);
    setEnvase(null);
    setLote(generarLote());
    setCantidad(cantidadesIniciales[normalizarCerveza(cerveza.nombreCerveza)] ?? 48);
    setPosicionManual(null);
    setEligiendoUbicacion(false);
    setNivelElegido(null);
  };

  const handleSelectEnvase = (e: 'Barril' | 'Lata') => {
    setEnvase(e);
    setPosicionManual(null);
    setEligiendoUbicacion(false);
    setNivelElegido(null);
  };

  const agregarFotos = useCallback((archivos: FileList | File[]) => {
    const nuevas = Array.from(archivos).filter(f => f.type.startsWith('image/'));
    setFotos(prev => {
      const disponible = FOTOS_MAX - prev.length;
      return [...prev, ...nuevas.slice(0, disponible)];
    });
  }, []);

  const eliminarFoto = useCallback((index: number) => {
    setFotos(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length) agregarFotos(e.dataTransfer.files);
  }, [agregarFotos]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleSelectCelda = (row: number, col: number) => {
    if (!envase || !esPosicionValida(row, col, envase)) return;
    const stack = pallets.filter(p => p.estado === 'En Cámara' && p.posicion.row === row && p.posicion.col === col);
    if (!puedeApilar(stack, { envase }, row, col)) return;
    setPosicionManual({ row, col });
    setNivelElegido(null);
  };

const handleConfirm = async () => {
  if (!cervezaSeleccionada || !estilo || !envase || !posicionFinal || !posicionDisponible || cantidadInvalida || cervezaNoCoincide || eligiendoUbicacion || !lote.trim() || isSubmitting) return;

  setIsSubmitting(true);
  setSubmitError(null);

  try {
    await onConfirm({
      lote: lote.trim(),
      estilo,
      envase,
      fechaEnvasado: new Date().toISOString(),
      posicion: { ...posicionFinal, nivel: nivelEfectivo },
      estado: 'En Cámara',
      cantidad: Number(cantidad),
      notasCalidad: nota.trim() ? [nota.trim()] : [],
    });

    onClose();
  } catch (error) {
    setSubmitError(
      error instanceof Error ? error.message : 'No se pudo registrar el ingreso',
    );
  } finally {
    setIsSubmitting(false);
  }
};


  return (
    <div
      className="fixed inset-0 bg-black/75 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] w-full sm:max-w-[640px] shadow-2xl flex flex-col
        max-h-[92vh] rounded-t-2xl sm:rounded-2xl border-t sm:border
      ">
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-10 h-1 bg-[#3a3a3a] rounded-full" />
        </div>

        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a2a2a] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-amber-600/20 rounded-xl flex items-center justify-center">
              <Package className="text-amber-400" size={18} />
            </div>
            <div>
              <h2 className="text-white font-semibold">Registrar Ingreso</h2>
              <p className="text-gray-400 text-xs">Nuevo pallet a la cámara de frío</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#2a2a2a] transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-5 space-y-5">

          {/* PASO 1: Estilo de cerveza */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs flex items-center justify-center font-bold">1</span>
              <span className="text-white font-medium text-sm">¿Qué estilo vas a ingresar?</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {cervezasActivas.map((cerveza, index) => {
                const e = cerveza.nombreCerveza;
                const isSelected = estilo === e;
                return (
                  <button
                    key={cerveza.idCerveza}
                    onClick={() => handleSelectEstilo(cerveza)}
                    style={{ backgroundColor: rgb(e).bg, borderColor: isSelected ? "#ffffff" : color(e) }}
                    className={`${cervezasActivas.length % 2 === 1 && index === cervezasActivas.length - 1 ? 'col-span-2 w-[calc(50%_-_0.375rem)] justify-self-center' : ''} border-2 rounded-xl p-3.5 text-left transition-all duration-200 ease-out ${
                      isSelected
                        ? 'border-white ring-2 ring-white ring-offset-2 ring-offset-[#1a1a1a] scale-[1.03] -translate-y-1 shadow-lg shadow-white/10'
                        : 'hover:brightness-110 hover:scale-[1.01]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-white font-semibold text-sm">{e}</span>
                      {isSelected && <CheckCircle size={14} className="text-white" />}
                    </div>
                    <p className="text-gray-400 text-xs leading-tight">Máx. {cerveza.horasMaxFueraACamara}h fuera de cámara desde el envasado</p>
                  </button>
                );
              })}
            </div>
          </div>

          {catalogo.isLoading && <p className="text-gray-400 text-sm">Cargando cervezas activas…</p>}
          {catalogo.error && <p role="alert" className="text-red-400 text-sm">No se pudieron cargar las cervezas activas. <button onClick={() => void catalogo.mutate()} className="underline">Reintentar</button></p>}
          {!catalogo.isLoading && !catalogo.error && cervezasActivas.length === 0 && <p className="text-gray-400 text-sm">No hay cervezas activas. Activa una en Configuración para registrar el ingreso.</p>}
          {cervezaSeleccionada && estilo && (
            <>
              {/* PASO 2: Tipo de envase */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs flex items-center justify-center font-bold">2</span>
                  <span className="text-white font-medium text-sm">¿Qué tipo de envase vas a ingresar?</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {(['Lata', 'Barril'] as const).map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => handleSelectEnvase(t)}
                      className={`border-2 rounded-xl py-4 flex flex-col items-center justify-center gap-2 transition-all duration-200 ease-out ${
                        envase === t
                          ? 'border-white bg-amber-500/15 ring-1 ring-amber-400 scale-[1.05] -translate-y-1 shadow-lg shadow-black/30'
                          : 'border-[#2a2a2a] bg-[#0f0f0f] hover:border-[#3a3a3a] hover:scale-[1.01]'
                      }`}
                    >
                      <img
                        src={t === 'Barril' ? '/barril.png' : '/lata.png'}
                        alt={t}
                        className={`object-contain transition-all duration-200 ${
                          t === 'Barril' ? 'w-12 h-12' : 'w-9 h-9'
                        }`}
                      />
                      <span
                        className={`text-sm font-medium ${
                          envase === t ? 'text-amber-300' : 'text-gray-300'
                        }`}
                      >
                        {t}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {envase && (
                <>
                  {/* PASO 3: Datos del lote */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs flex items-center justify-center font-bold">3</span>
                      <span className="text-white font-medium text-sm">Datos del lote</span>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <label htmlFor="ingreso-lote" className="text-gray-400 text-xs mb-1.5 block">ID de Lote</label>
                        <input
                          id="ingreso-lote"
                          value={lote}
                          onChange={(e) => setLote(e.target.value)}
                          className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-4 py-3.5 text-white focus:border-amber-500 focus:outline-none text-sm"
                        />
                        {loteExistente && <p className={`mt-2 text-xs ${cervezaNoCoincide ? 'text-red-400' : 'text-emerald-400'}`}>
                          {cervezaNoCoincide
                            ? `Este lote ya existe con cerveza ${loteExistente.estilo}. Selecciona esa cerveza para añadir otro pallet.`
                            : `Se añadirá otro pallet al lote existente. La cerveza y la fecha de envasado (${new Date(loteExistente.fechaEnvasado).toLocaleDateString('es-CL', { timeZone: 'UTC' })}) se conservan; el envase puede ser diferente.`}
                        </p>}
                      </div>
                      <div>
                        <label className="text-gray-400 text-xs mb-1.5 block" htmlFor="ingreso-cantidad">{envase === 'Barril' ? 'Número de barriles' : 'Cantidad (cajas)'}</label>
                        <div className="flex items-center gap-3">
                          <button
                            aria-label="Disminuir cantidad"
                        onClick={() => setCantidad(q => Math.max(CANTIDAD_MIN, Number(q) - 1))}
                            disabled={Number(cantidad) <= CANTIDAD_MIN}
                            className="w-14 h-14 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl flex items-center justify-center text-white hover:bg-[#252525] active:bg-[#303030] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Minus size={18} />
                          </button>
                          <input id="ingreso-cantidad" type="text" inputMode="numeric" pattern="[0-9]*" value={cantidad}
                            onChange={e => { const value = e.target.value; if (/^\d*$/.test(value) && (value === '' || Number(value) <= CANTIDAD_MAX)) setCantidad(value === '' ? '' : Number(value)); }}
                            className={`min-w-0 w-full flex-1 text-center text-2xl font-bold bg-[#0f0f0f] border rounded-xl py-3 ${
                            cantidadInvalida ? 'text-red-400 border-red-500/50' : 'text-white border-[#2a2a2a]'
                          }`} />
                          <button
                            aria-label="Aumentar cantidad"
                        onClick={() => setCantidad(q => Math.min(CANTIDAD_MAX, Number(q) + 1))}
                            disabled={Number(cantidad) >= CANTIDAD_MAX}
                            className="w-14 h-14 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl flex items-center justify-center text-white hover:bg-[#252525] active:bg-[#303030] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Plus size={18} />
                          </button>
                        </div>
                        {cantidadInvalida ? (
                          <p className="text-red-400 text-xs mt-1.5">
                            La cantidad debe estar entre {CANTIDAD_MIN} y {CANTIDAD_MAX} {unidad} por pallet.
                          </p>
                        ) : (
                          <p className="text-gray-600 text-xs mt-1.5">Máx. {CANTIDAD_MAX} {unidad} por pallet.</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* PASO 4: Fotos del pallet */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs flex items-center justify-center font-bold">4</span>
                      <span className="text-white font-medium text-sm">Fotos del pallet</span>
                      <span className="text-gray-600 text-xs">(opcional)</span>
                      {fotos.length > 0 && (
                        <span className="ml-auto text-gray-400 text-xs">{fotos.length}/{FOTOS_MAX}</span>
                      )}
                    </div>

                    {fotos.length > 0 && (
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
                              onClick={() => eliminarFoto(i)}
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
                    )}

                    {fotos.length < FOTOS_MAX && (
                      <div
                        onDrop={handleDrop}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onClick={() => fileInputRef.current?.click()}
                        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                          isDragging
                            ? 'border-amber-400 bg-amber-500/10'
                            : 'border-[#2a2a2a] hover:border-amber-600/50 hover:bg-[#0f0f0f]'
                        }`}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files) agregarFotos(e.target.files);
                            e.target.value = '';
                          }}
                        />
                        <div className="flex flex-col items-center gap-2">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${
                            isDragging ? 'bg-amber-600/20' : 'bg-[#252525]'
                          }`}>
                            {isDragging
                              ? <ImagePlus size={22} className="text-amber-400" />
                              : <Camera size={22} className="text-gray-400" />
                            }
                          </div>
                          <div>
                            <p className={`text-sm font-medium ${isDragging ? 'text-amber-400' : 'text-gray-300'}`}>
                              {isDragging ? 'Soltar fotos aquí' : 'Adjuntar fotos'}
                            </p>
                            <p className="text-gray-600 text-xs mt-0.5">
                              Arrastrá o tocá para sacar foto · Máx. {FOTOS_MAX} imágenes
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* PASO 5: Ubicación sugerida */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs flex items-center justify-center font-bold">5</span>
                      <span className="text-white font-medium text-sm">{posicionManual ? 'Ubicación elegida' : 'Ubicación sugerida'}</span>
                      {posicionFinal && (
                        <span className="ml-auto flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs rounded-full">
                          <CheckCircle size={10} />
                          0 a mover
                        </span>
                      )}
                    </div>

                    {posicionFinal ? (
                      <div className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-4">
                        {eligiendoUbicacion && (
                          <p className="text-amber-300 text-xs mb-3 text-center">Toca una celda libre para ubicar el pallet</p>
                        )}

                        <UbicacionIngresoGrid pallets={pallets} envase={envase} posicion={posicionFinal} nivel={nivelEfectivo} editable={eligiendoUbicacion} manual={!!posicionManual} onSelect={handleSelectCelda} />

                        {envase !== 'Lata' && (
                          <div className="mb-4">
                            <p className="text-gray-400 text-xs mb-1.5">
                              Nivel de apilado{stackFinal.length > 0 && (
                                <span className="text-gray-600"> · torre con {stackFinal.length} pallet{stackFinal.length !== 1 ? 's' : ''}</span>
                              )}
                            </p>
                            <div className="flex gap-2">
                              {opcionesNivel.map(n => (
                                <button
                                  key={n}
                                  type="button"
                                  onClick={() => setNivelElegido(n)}
                                  className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${
                                    nivelEfectivo === n
                                      ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                                      : 'border-[#2a2a2a] text-gray-400 hover:border-[#3a3a3a]'
                                  }`}
                                >
                                  Nivel {n}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg px-4 py-3 mb-3">
                          <p className="text-amber-400 font-semibold">{describirPosicionCamara({ ...posicionFinal, nivel: nivelEfectivo })}</p>
                          <p className="text-gray-400 text-xs mt-0.5">
                            {posicionManual ? `Ubicación elegida manualmente para ${estilo}` : `Mejor posición disponible para ${estilo}`}
                            {nivelEfectivo > 1 && ' (apilado)'}
                          </p>
                        </div>

                        {currentRole === 'JEFE_PLANTA' && !eligiendoUbicacion && (
                          <button
                            type="button"
                            onClick={() => { seleccionAnterior.current = { posicion: posicionManual, nivel: nivelElegido }; setEligiendoUbicacion(true); }}
                            className="w-full mb-3 py-2.5 border border-amber-600/50 text-amber-400 rounded-lg text-sm font-medium hover:bg-amber-600/10 transition-colors flex items-center justify-center gap-2"
                          >
                            <MapPin size={14} />
                            Elegir otra ubicación
                          </button>
                        )}
                        {eligiendoUbicacion && <div className="flex gap-2 mb-3">
                          <button type="button" onClick={() => { setPosicionManual(seleccionAnterior.current.posicion); setNivelElegido(seleccionAnterior.current.nivel); setEligiendoUbicacion(false); }} className="flex-1 py-2 border border-[#363636] text-gray-300 rounded-lg text-sm">Cancelar selección</button>
                          <button type="button" disabled={!posicionDisponible} onClick={() => setEligiendoUbicacion(false)} className="flex-1 py-2 bg-amber-600 text-white rounded-lg text-sm disabled:opacity-40">Confirmar ubicación escogida</button>
                        </div>}
                        {posicionManual && !eligiendoUbicacion && (
                          <button
                            type="button"
                            onClick={() => { setPosicionManual(null); setNivelElegido(null); }}
                            className="w-full mb-3 py-2 text-gray-400 text-xs hover:text-white transition-colors"
                          >
                            Volver a la sugerencia del sistema
                          </button>
                        )}

                        {!posicionManual && (
                          <ul className="space-y-1.5 text-xs text-gray-400">
                            <li className="flex items-center gap-2"><CheckCircle size={11} className="text-emerald-400 shrink-0" />Sin necesidad de mover otros pallets</li>
                            <li className="flex items-center gap-2"><CheckCircle size={11} className="text-emerald-400 shrink-0" />Agrupa con otros pallets {estilo}</li>
                            <li className="flex items-center gap-2"><CheckCircle size={11} className="text-emerald-400 shrink-0" />Compatible con flujo FIFO</li>
                            {nivelEfectivo > 1 && (
                              <li className="flex items-center gap-2"><CheckCircle size={11} className="text-emerald-400 shrink-0" />Apila en nivel {nivelEfectivo} de {MAX_NIVELES}</li>
                            )}
                            {envase === 'Lata' && (
                              <li className="flex items-center gap-2"><CheckCircle size={11} className="text-emerald-400 shrink-0" />La Lata no se apila, siempre nivel 1</li>
                            )}
                          </ul>
                        )}
                      </div>
                    ) : (
                      <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-center">
                        <p className="text-red-400 font-medium">Cámara llena</p>
                        <p className="text-gray-400 text-sm mt-1">Registra un despacho primero.</p>
                      </div>
                    )}
                  </div>

                  {/* Nota de calidad */}
                  <div>
                    <label className="text-gray-400 text-sm block mb-2">Nota de calidad <span className="text-gray-600">(opcional)</span></label>
                    <textarea
                      value={nota}
                      onChange={(e) => setNota(e.target.value)}
                      placeholder="Temperatura al ingreso, observaciones del lote…"
                      className="w-full h-20 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-3 text-white placeholder-gray-600 resize-none focus:border-amber-500 focus:outline-none text-sm"
                    />
                  </div>
                </>
              )}
            </>
          )}
        </div>
        {submitError && (
          <p className="px-5 pb-2 text-sm text-red-400">
            {submitError}
          </p>
        )}

        <div className="px-5 py-4 border-t border-[#2a2a2a] flex gap-3 flex-shrink-0">
          <button
            onClick={onClose}
            className="flex-1 py-3.5 border border-[#2a2a2a] text-gray-400 rounded-xl hover:bg-[#252525] hover:text-white transition-colors font-medium"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={!cervezaSeleccionada || !envase || !posicionDisponible || cantidadInvalida || cervezaNoCoincide || eligiendoUbicacion || !lote.trim() || isSubmitting}
            className="flex-[2] py-3.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Guardando...' : 'Confirmar Ingreso'}
          </button>
        </div>
      </div>
    </div>
  );
}
