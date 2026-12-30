'use client';

import { useCallback, useRef, useState } from 'react';
import useSWR from 'swr';
import { Package, X } from 'lucide-react';
import { configApi, type Cerveza } from '@/lib/config-api';
import { Pallet } from '@/lib/types';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { esPosicionValida, puedeApilar } from '@/lib/apilado';
import { useApp } from '@/components/layout/AppProvider';
import {
  FOTOS_MAX,
  Pos2D,
  calcularConfigNivel,
  esCantidadInvalida,
  esPosicionDisponible,
  findLoteMatch,
  generarLote,
  getCantidadInicial,
  getStackEnCamara,
  puedeConfirmarIngreso,
  sugerirUbicacion,
} from './nuevoIngresoHelpers';
import { DatosLoteStep, EnvaseStep, EstiloStep, FotosPalletStep } from './NuevoIngresoSteps';
import { UbicacionStep } from './NuevoIngresoUbicacionStep';

interface NuevoIngresoModalProps {
  pallets: Pallet[];
  onClose: () => void;
  onConfirm: (pallet: Omit<Pallet, 'id'>) => Promise<void>;
}

function ModalHeader({ onClose }: { onClose: () => void }) {
  return (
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
  );
}

interface ModalFooterProps {
  canSubmit: boolean;
  isSubmitting: boolean;
  submitError: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

function ModalFooter({ canSubmit, isSubmitting, submitError, onClose, onConfirm }: ModalFooterProps) {
  return (
    <>
      {submitError && <p className="px-5 pb-2 text-sm text-red-400">{submitError}</p>}
      <div className="px-5 py-4 border-t border-[#2a2a2a] flex gap-3 flex-shrink-0">
        <button
          onClick={onClose}
          className="flex-1 py-3.5 border border-[#2a2a2a] text-gray-400 rounded-xl hover:bg-[#252525] hover:text-white transition-colors font-medium"
        >
          Cancelar
        </button>
        <button
          onClick={onConfirm}
          disabled={!canSubmit}
          className="flex-[2] py-3.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Guardando...' : 'Confirmar Ingreso'}
        </button>
      </div>
    </>
  );
}

export function NuevoIngresoModal({ pallets, onClose, onConfirm }: NuevoIngresoModalProps) {
  const { color, rgb } = useColoresCerveza();
  const { currentRole } = useApp();
  const catalogo = useSWR('config/cervezas-activas', configApi.cervezasActivas, { refreshInterval: 30000 });
  const envasesCatalogo = useSWR('config/envases-activos', configApi.envasesActivos, {
    refreshInterval: 30000,
    revalidateOnMount: true,
  });
  const cervezasActivas = (catalogo.data ?? []).filter(cerveza => cerveza.activo);
  const envasesActivos = (envasesCatalogo.data ?? []).filter(item => item.activo);

  const [estilo, setEstilo] = useState<string | null>(null);
  const [envase, setEnvase] = useState<'Barril' | 'Lata' | null>(null);
  const [lote, setLote] = useState('');
  const [cantidad, setCantidad] = useState<number | ''>(48);
  const [nota, setNota] = useState('');
  const [fotos, setFotos] = useState<File[]>([]);
  const [posicionManual, setPosicionManual] = useState<Pos2D | null>(null);
  const [eligiendoUbicacion, setEligiendoUbicacion] = useState(false);
  const [nivelElegido, setNivelElegido] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const seleccionAnterior = useRef<{ posicion: Pos2D | null; nivel: number | null }>({ posicion: null, nivel: null });

  const envaseMatch = envase
    ? envasesActivos.find(item => item.nombreEnvase.toLowerCase().includes(envase.toLowerCase()))
    : undefined;
  const cantidadMax = envaseMatch?.cantidadMaxima ?? 60;
  const cervezaSeleccionada = cervezasActivas.find(c => c.nombreCerveza === estilo);
  const { loteExistente, cervezaNoCoincide } = findLoteMatch({ pallets, lote, estilo });
  const sugerencia = cervezaSeleccionada && estilo && envase ? sugerirUbicacion({ estilo, envase, pallets }) : null;
  const posicionFinal = posicionManual ?? sugerencia;
  const stackFinal = posicionFinal ? getStackEnCamara(pallets, posicionFinal) : [];
  const { nivelEfectivo, opcionesNivel } = calcularConfigNivel({ envase, posicion: posicionFinal, stack: stackFinal, nivelElegido });
  const cantidadInvalida = esCantidadInvalida(cantidad, cantidadMax);
  const posicionDisponible = esPosicionDisponible({ envase, posicion: posicionFinal, stack: stackFinal });

  const canSubmit = puedeConfirmarIngreso({
    hasCerveza: Boolean(cervezaSeleccionada),
    hasEstilo: Boolean(estilo),
    hasEnvase: Boolean(envase),
    hasPosicion: Boolean(posicionFinal),
    posicionDisponible,
    cantidadInvalida,
    cervezaNoCoincide,
    eligiendoUbicacion,
    lote,
    isSubmitting,
  });

  const handleSelectEstilo = (cerveza: Cerveza) => {
    setEstilo(cerveza.nombreCerveza);
    setEnvase(null);
    setLote(generarLote());
    setCantidad(getCantidadInicial(cerveza.nombreCerveza));
    setPosicionManual(null);
    setEligiendoUbicacion(false);
    setNivelElegido(null);
  };

  const handleSelectEnvase = (nextEnvase: 'Barril' | 'Lata') => {
    setEnvase(nextEnvase);
    const match = envasesActivos.find(item => item.nombreEnvase.toLowerCase().includes(nextEnvase.toLowerCase()));
    if (match && typeof cantidad === 'number' && cantidad > match.cantidadMaxima) {
      setCantidad(match.cantidadMaxima);
    }
    setPosicionManual(null);
    setEligiendoUbicacion(false);
    setNivelElegido(null);
  };

  const agregarFotos = useCallback((archivos: FileList | File[]) => {
    const nuevas = Array.from(archivos).filter(f => f.type.startsWith('image/'));
    setFotos(prev => [...prev, ...nuevas.slice(0, FOTOS_MAX - prev.length)]);
  }, []);

  const eliminarFoto = useCallback((index: number) => {
    setFotos(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleSelectCelda = (row: number, col: number) => {
    if (!envase || !esPosicionValida(row, col, envase)) return;
    const stack = getStackEnCamara(pallets, { row, col });
    if (!puedeApilar(stack, { envase }, row, col)) return;
    setPosicionManual({ row, col });
    setNivelElegido(null);
  };

  const handleStartSelecting = () => {
    seleccionAnterior.current = { posicion: posicionManual, nivel: nivelElegido };
    setEligiendoUbicacion(true);
  };

  const handleCancelSelecting = () => {
    setPosicionManual(seleccionAnterior.current.posicion);
    setNivelElegido(seleccionAnterior.current.nivel);
    setEligiendoUbicacion(false);
  };

  const handleConfirm = async () => {
    if (!canSubmit || !posicionFinal) return;
    if (!estilo || !envase) return;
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
      setSubmitError(error instanceof Error ? error.message : 'No se pudo registrar el ingreso');
    } finally {
      setIsSubmitting(false);
    }
  };

  const showDetalles = Boolean(cervezaSeleccionada && estilo && envase);

  return (
    <div
      className="fixed inset-0 bg-black/75 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] w-full sm:max-w-[640px] shadow-2xl flex flex-col max-h-[92vh] rounded-t-2xl sm:rounded-2xl border-t sm:border">
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-10 h-1 bg-[#3a3a3a] rounded-full" />
        </div>

        <ModalHeader onClose={onClose} />

        <div className="overflow-y-auto flex-1 px-5 py-5 space-y-5">
          <EstiloStep
            cervezasActivas={cervezasActivas}
            estilo={estilo}
            isLoading={catalogo.isLoading}
            hasError={Boolean(catalogo.error)}
            onRetry={() => void catalogo.mutate()}
            onSelect={handleSelectEstilo}
            color={color}
            rgb={rgb}
          />

          {cervezaSeleccionada && estilo && (
            <EnvaseStep envase={envase} onSelect={handleSelectEnvase} />
          )}

          {showDetalles && estilo && envase && (
            <>
              <DatosLoteStep
                envase={envase}
                lote={lote}
                onLoteChange={setLote}
                loteExistente={loteExistente}
                cervezaNoCoincide={cervezaNoCoincide}
                cantidad={cantidad}
                cantidadMax={cantidadMax}
                cantidadInvalida={cantidadInvalida}
                onCantidadChange={setCantidad}
              />

              <FotosPalletStep fotos={fotos} onAddFotos={agregarFotos} onRemoveFoto={eliminarFoto} />

              <UbicacionStep
                pallets={pallets}
                estilo={estilo}
                envase={envase}
                posicionFinal={posicionFinal}
                posicionManual={posicionManual}
                posicionDisponible={posicionDisponible}
                eligiendoUbicacion={eligiendoUbicacion}
                stackFinalCount={stackFinal.length}
                nivelEfectivo={nivelEfectivo}
                opcionesNivel={opcionesNivel}
                isJefePlanta={currentRole === 'JEFE_PLANTA'}
                onSelectCelda={handleSelectCelda}
                onSelectNivel={setNivelElegido}
                onStartSelecting={handleStartSelecting}
                onCancelSelecting={handleCancelSelecting}
                onConfirmSelecting={() => setEligiendoUbicacion(false)}
                onResetToSuggested={() => { setPosicionManual(null); setNivelElegido(null); }}
              />

              <div>
                <label className="text-gray-400 text-sm block mb-2">
                  Nota de calidad <span className="text-gray-600">(opcional)</span>
                </label>
                <textarea
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  placeholder="Temperatura al ingreso, observaciones del lote…"
                  className="w-full h-20 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-3 text-white placeholder-gray-600 resize-none focus:border-amber-500 focus:outline-none text-sm"
                />
              </div>
            </>
          )}
        </div>

        <ModalFooter
          canSubmit={canSubmit}
          isSubmitting={isSubmitting}
          submitError={submitError}
          onClose={onClose}
          onConfirm={handleConfirm}
        />
      </div>
    </div>
  );
}
