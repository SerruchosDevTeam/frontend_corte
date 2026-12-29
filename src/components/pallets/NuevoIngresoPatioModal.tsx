'use client';

import type React from 'react';
import { useRef, useState } from 'react';
import useSWR from 'swr';
import { toast } from 'sonner';
import { Package, X } from 'lucide-react';
import { configApi, type Cerveza, type Envase } from '@/lib/config-api';
import { createPatioIngreso, type InventoryRow } from '@/lib/account-inventory-api';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { IngresoNumeroControl } from './IngresoNumeroControl';
import { IngresoFotos } from './IngresoFotos';
import {
  PALLETS_MAX,
  anioLoteChile,
  formatPatioSavedMessage,
  generarLotePatio,
  getCantidadInicialPatio,
  getHoyChile,
  isFechaEnvasadoValida,
  isLotePatioValido,
  isPatioIngresoValido,
  shouldCloseOnBackdrop,
} from './patioIngresoHelpers';
import {
  DatosLotePatioStep,
  EnvasePatioStep,
  EstiloPatioStep,
  PatioPasoHeading,
  TipoIngresoStep,
} from './PatioIngresoSteps';

interface NuevoIngresoPatioModalProps {
  onClose: () => void;
  onSaved: (rows: InventoryRow[]) => void;
}

export function NuevoIngresoPatioModal({ onClose, onSaved }: NuevoIngresoPatioModalProps) {
  const { color, rgb } = useColoresCerveza();
  const catalogo = useSWR('config/cervezas-activas', configApi.cervezasActivas, { refreshInterval: 30000 });
  const envasesCatalogo = useSWR('config/envases-activos', configApi.envasesActivos, {
    refreshInterval: 30000,
    revalidateOnMount: true,
  });
  const cervezasActivas = (catalogo.data ?? []).filter(cerveza => cerveza.activo);
  const envasesActivos = envasesCatalogo.data ?? [];

  const [tipoIngreso, setTipoIngreso] = useState<'uno' | 'varios' | null>(null);
  const [estilo, setEstilo] = useState<string | null>(null);
  const [idEnvase, setIdEnvase] = useState<number | null>(null);
  const [lote, setLote] = useState('');
  const [cantidad, setCantidad] = useState<number | ''>(48);
  const [pallets, setPallets] = useState<number | ''>(2);
  const hoy = getHoyChile();
  const [fechaEnvasado, setFechaEnvasado] = useState(hoy);
  const [nota, setNota] = useState('');
  const [fotos, setFotos] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const pointerStartedOnBackdrop = useRef(false);
  const pointerEndedOnBackdrop = useRef(false);

  const envase = envasesActivos.find(item => item.idEnvase === idEnvase) ?? null;
  const cantidadMax = envase?.cantidadMaxima ?? 1;
  const cervezaSeleccionada = cervezasActivas.find(cerveza => cerveza.nombreCerveza === estilo);
  const pasoEstilo = tipoIngreso === 'varios' ? 3 : 2;
  const anioActual = anioLoteChile();
  const loteValido = isLotePatioValido(lote, anioActual);
  const fechaValida = isFechaEnvasadoValida(fechaEnvasado, hoy);

  const valido = isPatioIngresoValido({
    tipoIngreso,
    cervezaSeleccionada,
    envase,
    loteValido,
    fechaValida,
    cantidad,
    cantidadMax,
    pallets,
    nota,
  });

  const seleccionarEstilo = (cerveza: Cerveza) => {
    if (estilo === cerveza.nombreCerveza) return;
    if (estilo) {
      setIdEnvase(null);
      setLote(generarLotePatio());
      setNota('');
      setFotos([]);
    } else if (!lote) {
      setLote(generarLotePatio());
    }
    setCantidad(getCantidadInicialPatio(cerveza));
    setEstilo(cerveza.nombreCerveza);
  };

  const seleccionarEnvase = (item: Envase) => {
    setIdEnvase(item.idEnvase);
    if (typeof cantidad === 'number' && cantidad > item.cantidadMaxima) {
      setCantidad(item.cantidadMaxima);
    }
  };

  const confirmar = async () => {
    if (!valido || submitting) return;
    if (!cervezaSeleccionada || !envase) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const result = await createPatioIngreso({
        codigoLote: lote.trim(),
        idCerveza: cervezaSeleccionada.idCerveza,
        idEnvase: envase.idEnvase,
        cantidad: Number(cantidad),
        numeroPallets: tipoIngreso === 'uno' ? 1 : Number(pallets),
        fechaEnvasado: `${fechaEnvasado}T12:00:00.000Z`,
        notaCalidad: nota.trim(),
      });
      onSaved(result.rows);
      onClose();
      toast.success(formatPatioSavedMessage(result.rows));
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'No se pudo registrar el ingreso.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const canClose = shouldCloseOnBackdrop({
      startedOnBackdrop: pointerStartedOnBackdrop.current,
      endedOnBackdrop: pointerEndedOnBackdrop.current,
      isCurrentTarget: event.target === event.currentTarget,
      submitting,
    });
    pointerStartedOnBackdrop.current = false;
    pointerEndedOnBackdrop.current = false;
    if (canClose) onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-black/75 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onPointerDown={event => {
        pointerStartedOnBackdrop.current = event.target === event.currentTarget;
        pointerEndedOnBackdrop.current = false;
      }}
      onPointerUp={event => {
        pointerEndedOnBackdrop.current = event.target === event.currentTarget;
      }}
      onPointerCancel={() => {
        pointerStartedOnBackdrop.current = false;
        pointerEndedOnBackdrop.current = false;
      }}
      onClick={handleBackdropClick}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="patio-ingreso-title"
        className="bg-[#1a1a1a] border border-[#2a2a2a] w-full sm:max-w-[640px] shadow-2xl flex flex-col max-h-[92vh] rounded-t-2xl sm:rounded-2xl border-t sm:border"
      >
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-10 h-1 bg-[#3a3a3a] rounded-full" />
        </div>

        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a2a2a] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-amber-600/20 rounded-xl flex items-center justify-center">
              <Package className="text-amber-400" size={18} />
            </div>
            <div>
              <h2 id="patio-ingreso-title" className="text-white font-semibold">Registrar Ingreso</h2>
              <p className="text-gray-400 text-xs">Nuevo lotes en Patio</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#2a2a2a] disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-5 space-y-5">
          <TipoIngresoStep tipoIngreso={tipoIngreso} onSelect={setTipoIngreso} />

          {tipoIngreso === 'varios' && (
            <div>
              <PatioPasoHeading numero={2}>Cantidad de pallets en el lote</PatioPasoHeading>
              <IngresoNumeroControl
                id="patio-ingreso-pallets"
                label="Número de pallets"
                value={pallets}
                onChange={setPallets}
                min={2}
                max={PALLETS_MAX}
                help={`Ingresa entre 2 y ${PALLETS_MAX} pallets.`}
              />
            </div>
          )}

          {tipoIngreso && (
            <>
              <EstiloPatioStep
                paso={pasoEstilo}
                cervezasActivas={cervezasActivas}
                estilo={estilo}
                isLoading={catalogo.isLoading}
                hasError={Boolean(catalogo.error)}
                onRetry={() => void catalogo.mutate()}
                onSelect={seleccionarEstilo}
                color={color}
                rgb={rgb}
              />

              {cervezaSeleccionada && (
                <EnvasePatioStep
                  paso={pasoEstilo + 1}
                  envasesActivos={envasesActivos}
                  idEnvase={idEnvase}
                  isLoading={envasesCatalogo.isLoading}
                  hasError={Boolean(envasesCatalogo.error)}
                  onRetry={() => void envasesCatalogo.mutate()}
                  onSelect={seleccionarEnvase}
                />
              )}

              {envase && (
                <>
                  <DatosLotePatioStep
                    paso={pasoEstilo + 2}
                    anioActual={anioActual}
                    lote={lote}
                    loteValido={loteValido}
                    onLoteChange={setLote}
                    hoy={hoy}
                    fechaEnvasado={fechaEnvasado}
                    fechaValida={fechaValida}
                    onFechaChange={setFechaEnvasado}
                    envase={envase}
                    cantidad={cantidad}
                    cantidadMax={cantidadMax}
                    onCantidadChange={setCantidad}
                  />
                  <IngresoFotos fotos={fotos} onChange={setFotos} paso={pasoEstilo + 3} />
                  <div>
                    <PatioPasoHeading numero={pasoEstilo + 4}>Nota de calidad</PatioPasoHeading>
                    <label htmlFor="patio-ingreso-nota" className="text-gray-400 text-xs block mb-2">
                      Observaciones <span className="text-gray-600">(opcional, hasta 1000 caracteres)</span>
                    </label>
                    <textarea
                      id="patio-ingreso-nota"
                      maxLength={1000}
                      value={nota}
                      onChange={event => setNota(event.target.value)}
                      placeholder="Temperatura al ingreso, observaciones del lote…"
                      className="w-full h-20 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-3 text-white placeholder-gray-600 resize-none focus:border-amber-500 focus:outline-none text-sm"
                    />
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {submitError && <p role="alert" className="px-5 pb-2 text-sm text-red-400">{submitError}</p>}
        <div className="px-5 py-4 border-t border-[#2a2a2a] flex gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="flex-1 py-3.5 border border-[#2a2a2a] text-gray-400 rounded-xl hover:bg-[#252525] hover:text-white font-medium disabled:opacity-40"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void confirmar()}
            disabled={!valido || submitting}
            className="flex-[2] py-3.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {submitting ? 'Guardando…' : 'Confirmar ingresos'}
          </button>
        </div>
      </div>
    </div>
  );
}
