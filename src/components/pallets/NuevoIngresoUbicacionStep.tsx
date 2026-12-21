'use client';

import { CheckCircle, MapPin } from 'lucide-react';
import { MAX_NIVELES } from '@/lib/constants';
import { Pallet } from '@/lib/types';
import { UbicacionIngresoGrid } from '@/components/camara/UbicacionIngresoGrid';
import { describirPosicionCamara } from '@/lib/posiciones-camara';
import { Pos2D } from './nuevoIngresoHelpers';
import { StepHeading } from './NuevoIngresoSteps';

interface NivelSelectorProps {
  stackCount: number;
  opcionesNivel: number[];
  nivelEfectivo: number;
  onSelectNivel: (nivel: number) => void;
}

function NivelSelector({ stackCount, opcionesNivel, nivelEfectivo, onSelectNivel }: NivelSelectorProps) {
  const pluralSuffix = stackCount !== 1 ? 's' : '';
  return (
    <div className="mb-4">
      <p className="text-gray-400 text-xs mb-1.5">
        Nivel de apilado
        {stackCount > 0 && (
          <span className="text-gray-600"> · torre con {stackCount} pallet{pluralSuffix}</span>
        )}
      </p>
      <div className="flex gap-2">
        {opcionesNivel.map(n => {
          const activeClass = nivelEfectivo === n
            ? 'border-amber-400 bg-amber-500/15 text-amber-300'
            : 'border-[#2a2a2a] text-gray-400 hover:border-[#3a3a3a]';
          return (
            <button
              key={n}
              type="button"
              onClick={() => onSelectNivel(n)}
              className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${activeClass}`}
            >
              Nivel {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface ManualLocationActionsProps {
  isJefePlanta: boolean;
  eligiendoUbicacion: boolean;
  hasPosicionManual: boolean;
  posicionDisponible: boolean;
  onStartSelecting: () => void;
  onCancelSelecting: () => void;
  onConfirmSelecting: () => void;
  onResetToSuggested: () => void;
}

function ManualLocationActions({
  isJefePlanta,
  eligiendoUbicacion,
  hasPosicionManual,
  posicionDisponible,
  onStartSelecting,
  onCancelSelecting,
  onConfirmSelecting,
  onResetToSuggested,
}: ManualLocationActionsProps) {
  if (eligiendoUbicacion) {
    return (
      <div className="flex gap-2 mb-3">
        <button type="button" onClick={onCancelSelecting} className="flex-1 py-2 border border-[#363636] text-gray-300 rounded-lg text-sm">
          Cancelar selección
        </button>
        <button type="button" disabled={!posicionDisponible} onClick={onConfirmSelecting} className="flex-1 py-2 bg-amber-600 text-white rounded-lg text-sm disabled:opacity-40">
          Confirmar ubicación escogida
        </button>
      </div>
    );
  }

  return (
    <>
      {isJefePlanta && (
        <button
          type="button"
          onClick={onStartSelecting}
          className="w-full mb-3 py-2.5 border border-amber-600/50 text-amber-400 rounded-lg text-sm font-medium hover:bg-amber-600/10 transition-colors flex items-center justify-center gap-2"
        >
          <MapPin size={14} />
          Elegir otra ubicación
        </button>
      )}
      {hasPosicionManual && (
        <button
          type="button"
          onClick={onResetToSuggested}
          className="w-full mb-3 py-2 text-gray-400 text-xs hover:text-white transition-colors"
        >
          Volver a la sugerencia del sistema
        </button>
      )}
    </>
  );
}

interface SugerenciaBenefitsProps {
  estilo: string;
  envase: 'Barril' | 'Lata';
  nivelEfectivo: number;
}

function SugerenciaBenefits({ estilo, envase, nivelEfectivo }: SugerenciaBenefitsProps) {
  return (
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
  );
}

export interface UbicacionStepProps {
  pallets: Pallet[];
  estilo: string;
  envase: 'Barril' | 'Lata';
  posicionFinal: Pos2D | null;
  posicionManual: Pos2D | null;
  posicionDisponible: boolean;
  eligiendoUbicacion: boolean;
  stackFinalCount: number;
  nivelEfectivo: number;
  opcionesNivel: number[];
  isJefePlanta: boolean;
  onSelectCelda: (row: number, col: number) => void;
  onSelectNivel: (nivel: number) => void;
  onStartSelecting: () => void;
  onCancelSelecting: () => void;
  onConfirmSelecting: () => void;
  onResetToSuggested: () => void;
}

export function UbicacionStep({
  pallets,
  estilo,
  envase,
  posicionFinal,
  posicionManual,
  posicionDisponible,
  eligiendoUbicacion,
  stackFinalCount,
  nivelEfectivo,
  opcionesNivel,
  isJefePlanta,
  onSelectCelda,
  onSelectNivel,
  onStartSelecting,
  onCancelSelecting,
  onConfirmSelecting,
  onResetToSuggested,
}: UbicacionStepProps) {
  const zeroMoveBadge = posicionFinal ? (
    <span className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs rounded-full">
      <CheckCircle size={10} />
      0 a mover
    </span>
  ) : null;

  const summaryText = posicionManual
    ? `Ubicación elegida manualmente para ${estilo}`
    : `Mejor posición disponible para ${estilo}`;

  return (
    <div>
      <StepHeading
        step={5}
        title={posicionManual ? 'Ubicación elegida' : 'Ubicación sugerida'}
        rightContent={zeroMoveBadge}
      />

      {posicionFinal ? (
        <div className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-4">
          {eligiendoUbicacion && (
            <p className="text-amber-300 text-xs mb-3 text-center">Toca una celda libre para ubicar el pallet</p>
          )}

          <UbicacionIngresoGrid
            pallets={pallets}
            envase={envase}
            posicion={posicionFinal}
            nivel={nivelEfectivo}
            editable={eligiendoUbicacion}
            manual={Boolean(posicionManual)}
            onSelect={onSelectCelda}
          />

          {envase !== 'Lata' && (
            <NivelSelector
              stackCount={stackFinalCount}
              opcionesNivel={opcionesNivel}
              nivelEfectivo={nivelEfectivo}
              onSelectNivel={onSelectNivel}
            />
          )}

          <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg px-4 py-3 mb-3">
            <p className="text-amber-400 font-semibold">
              {describirPosicionCamara({ ...posicionFinal, nivel: nivelEfectivo })}
            </p>
            <p className="text-gray-400 text-xs mt-0.5">
              {summaryText}
              {nivelEfectivo > 1 && ' (apilado)'}
            </p>
          </div>

          <ManualLocationActions
            isJefePlanta={isJefePlanta}
            eligiendoUbicacion={eligiendoUbicacion}
            hasPosicionManual={Boolean(posicionManual)}
            posicionDisponible={posicionDisponible}
            onStartSelecting={onStartSelecting}
            onCancelSelecting={onCancelSelecting}
            onConfirmSelecting={onConfirmSelecting}
            onResetToSuggested={onResetToSuggested}
          />

          {!posicionManual && (
            <SugerenciaBenefits estilo={estilo} envase={envase} nivelEfectivo={nivelEfectivo} />
          )}
        </div>
      ) : (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-center">
          <p className="text-red-400 font-medium">Cámara llena</p>
          <p className="text-gray-400 text-sm mt-1">Registra un despacho primero.</p>
        </div>
      )}
    </div>
  );
}
