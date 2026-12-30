'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePallets } from '@/hooks/usePallets';
import { BusquedaLote } from './BusquedaLote';
import { usePalletPermissions } from '@/hooks/usePalletPermissions';
import { LayoutGrid, ListOrdered, Move, Undo2, X } from 'lucide-react';
import { CamaraGrid } from './CamaraGrid';
import { ConfirmarDescarte } from './ConfirmarDescarte';
import { ConfirmarReorganizacion } from './ConfirmarReorganizacion';
import { useReorganizarCamara } from './useReorganizarCamara';
import { useApp } from '@/components/layout/AppProvider';
import { BotonTraspasos } from '@/components/traspasos/BotonTraspasos';
import { AlertaFIFODialog } from '@/components/pallets/AlertaFIFODialog';
import { MovimientoBloqueadoDialog } from './MovimientoBloqueadoDialog';

export function CamaraView() {
  const { pallets, selectedPallet, selectPallet, reorganizarPallets, logout } = useApp();
  const permissions = usePalletPermissions();
  const {
    modoReorganizar, movingPallet, previewDestino, moves, saving, saveError,
    confirmOpen, discardOpen, fifoWarning, blockedWarning, movementSummary, projectedEnCamara, toggleReorganizar,
    abrirConfirmacion, confirmarCambios, cancelarConfirmacion,
    abrirDescarte, cancelarDescarte, descartarCambios,
    confirmarMovimientoFifo, cancelarMovimientoFifo, cerrarAvisoBloqueado,
    applyDrop, handlePalletClick, setMovingPallet, handleCellDragOver, handleCellDragLeave,
  } = useReorganizarCamara(pallets, selectPallet, reorganizarPallets, logout);
  const { isLoading, error, mutate } = usePallets();
  const [loteBuscado, setLoteBuscado] = useState('');
  const [busquedaRevision, setBusquedaRevision] = useState(0);

  return (
    <div className="p-3 sm:p-5 lg:p-6">
      <div className="flex flex-col gap-2.5 mb-3 sm:flex-row sm:items-center sm:justify-between sm:mb-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-9 h-9 rounded-lg bg-amber-600/20 border border-amber-500/40 flex items-center justify-center flex-shrink-0">
              <LayoutGrid size={20} className="text-amber-400" aria-hidden="true" />
            </div>
            <h2 className="text-white text-xl sm:text-2xl font-semibold uppercase tracking-wider" style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}>Vista de Cámara</h2>
          </div>
          <p className="text-gray-400 text-sm">
            {modoReorganizar
              ? movingPallet
                ? `Moviendo ${movingPallet.lote} — arrastra a la celda destino · puntero arriba = nivel superior, abajo = inferior`
                : moves.length > 0
                ? `Moviendo pallets · ${moves.length} cambio${moves.length !== 1 ? 's' : ''} pendiente${moves.length !== 1 ? 's' : ''} · toca un pallet para moverlo`
                : 'Modo mover pallets — arrastra (o toca) el pallet que quieres mover'
              : 'Distribución en tiempo real · Toca un pallet para ver detalles'}
          </p>
        </div>
        {/* En celular los botones se apilan: Guardar va antes que Descartar y con más separación, para no tocar el equivocado. */}
        <div className="flex items-center gap-4 sm:gap-2 flex-wrap">
            {!modoReorganizar && (
              <>
                <Link
                  href="/organizar"
                  className="flex-1 sm:flex-none min-h-12 px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-500 text-white border border-amber-500"
                >
                  <ListOrdered size={16} />
                  Organizar cámara
                </Link>
                <BotonTraspasos origenInicial="CAMARA_FRIO_1" className="flex-1 sm:flex-none" />
              </>
            )}
            {permissions.reorganizar && (
              <>
              <button
                onClick={toggleReorganizar}
                className={`flex-1 sm:flex-none min-h-12 px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 ${
                  modoReorganizar
                    ? 'bg-[#3a3a3a] text-white border border-[#4a4a4a]'
                    : 'bg-blue-600 hover:bg-blue-700 text-white border border-blue-600'
                }`}
              >
              {modoReorganizar ? <X size={16} /> : <Move size={16} />}
              {modoReorganizar ? 'Salir de Mover pallets' : 'Mover pallets'}
              </button>
              {modoReorganizar && (
                <button
                  type="button"
                  onClick={abrirDescarte}
                  disabled={moves.length === 0 || saving}
                  className="order-3 sm:order-none flex-1 sm:flex-none min-h-12 px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 border border-red-500/50 text-red-400 hover:bg-red-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Undo2 size={16} />
                  Descartar cambios
                </button>
              )}
              {modoReorganizar && (
                <button
                  type="button"
                  onClick={abrirConfirmacion}
                  disabled={moves.length === 0 || saving}
                  className="flex-1 sm:flex-none min-h-12 px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Move size={16} />
                  Guardar cambios
                </button>
              )}
              </>
          )}
        </div>
      </div>

      {moves.length > 0 && (
        <div className="mb-4 flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-2.5 text-sm text-amber-300">
          <Move size={14} />
          {moves.length} movimiento{moves.length !== 1 ? 's' : ''} pendiente{moves.length !== 1 ? 's' : ''} de guardar
        </div>
      )}
      <BusquedaLote
         pallets={projectedEnCamara}
         lote={loteBuscado}
         onBuscar={lote => { setLoteBuscado(lote); setBusquedaRevision(r => r + 1); }}
         isLoading={isLoading}
         error={error}
         onRetry={() => { void mutate().catch(() => undefined); }}
       />
      <CamaraGrid
        pallets={projectedEnCamara}
        onPalletClick={handlePalletClick}
        selectedPallet={modoReorganizar ? movingPallet : selectedPallet}
        showLabels
        showZoneNames
        modoReorganizar={modoReorganizar}
        onEmptyCellClick={applyDrop}
        alertasGrandes
        draggingPallet={modoReorganizar ? movingPallet : null}
        dragPreviewDestino={previewDestino}
        onPalletDragStart={setMovingPallet}
        onCellDragOver={handleCellDragOver}
        onCellDragLeave={handleCellDragLeave}
        onCellDrop={applyDrop}
        loteResaltado={!isLoading && !error && !modoReorganizar ? loteBuscado : ''}
        busquedaRevision={busquedaRevision}
      />

      {confirmOpen && (
        <ConfirmarReorganizacion
          movementSummary={movementSummary}
          saveError={saveError}
          saving={saving}
          onCancelar={cancelarConfirmacion}
          onAceptar={confirmarCambios}
        />
      )}

      {discardOpen && (
        <ConfirmarDescarte
          totalCambios={moves.length}
          onCancelar={cancelarDescarte}
          onDescartar={descartarCambios}
        />
      )}

      {fifoWarning && (
        <AlertaFIFODialog
          pallet={fifoWarning.move}
          lotesMasAntiguos={fifoWarning.lotes}
          titulo="Movimiento fuera de orden FIFO"
          subtitulo={`El lote ${fifoWarning.move.lote} quedaría sobre uno que debería salir antes`}
          intro="En la celda destino hay pallets que vencen antes (FEFO) y quedarían bloqueados debajo:"
          confirmLabel="Mover de todos modos"
          onCancel={cancelarMovimientoFifo}
          onConfirm={confirmarMovimientoFifo}
        />
      )}

      {blockedWarning && (
        <MovimientoBloqueadoDialog
          pallet={blockedWarning.pallet}
          destinoLabel={blockedWarning.destinoLabel}
          motivo={blockedWarning.motivo}
          onClose={cerrarAvisoBloqueado}
        />
      )}
    </div>
  );
}
