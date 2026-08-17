'use client';

import { X, MapPin, FileText, Calendar, Package, Truck, AlertTriangle, Clock, CheckCircle } from 'lucide-react';
import { useState } from 'react';
import { Pallet } from '@/lib/types';
import { calcularHorasRestantes, calcularEstadoFIFO } from '@/lib/fifo';
import { GRID_COLS, GRID_ROWS, ROW_LABELS, POSICIONES_BLOQUEADAS } from '@/lib/constants';
import { esPosicionValida } from '@/lib/apilado';

interface PalletDetailPanelProps {
  pallet: Pallet | null;
  pallets: Pallet[];
  onClose: () => void;
  onUpdate: (pallet: Pallet, nota: string) => void;
  onDespacho: (pallet: Pallet) => void;
  /** US: desde el dashboard solo se consulta — se oculta el mover de posición. */
  ocultarMover?: boolean;
}

const miniEstiloColor: Record<string, string> = {
  Lager: 'bg-blue-500/50', IPA: 'bg-green-500/50',
  Ámbar: 'bg-amber-500/50', Stout: 'bg-purple-500/50',
};

export function PalletDetailPanel({ pallet, pallets, onClose, onUpdate, onDespacho, ocultarMover = false }: PalletDetailPanelProps) {
  const [nota, setNota] = useState('');
  const [nuevaPosRow, setNuevaPosRow] = useState(pallet?.posicion.row ?? 0);
  const [nuevaPosCol, setNuevaPosCol] = useState(pallet?.posicion.col ?? 0);

  if (!pallet) return null;

  const fifoStatus = calcularEstadoFIFO(pallet);
  const horasRestantes = calcularHorasRestantes(pallet.fechaEnvasado, pallet.estilo);

  const fifoStatusConfig = {
    critico:    { label: 'CRÍTICO',    bg: 'bg-red-500/20',     border: 'border-red-500/40',     text: 'text-red-400',     icon: AlertTriangle },
    preventivo: { label: 'PREVENTIVO', bg: 'bg-amber-500/20',   border: 'border-amber-500/40',   text: 'text-amber-400',   icon: Clock },
    activo:     { label: 'ÓPTIMO',     bg: 'bg-emerald-500/20', border: 'border-emerald-500/40', text: 'text-emerald-400', icon: CheckCircle },
  };
  const fc = fifoStatusConfig[fifoStatus];
  const FifoIcon = fc.icon;

  const estadoColor = {
    'En Cámara': 'bg-blue-500/20 text-blue-400',
    'En Camión': 'bg-amber-500/20 text-amber-400',
    'Despachado': 'bg-gray-500/20 text-gray-400',
    'Entregado': 'bg-emerald-500/20 text-emerald-400',
    'Reservado': 'bg-purple-500/20 text-purple-400',
  }[pallet.estado] ?? '';

  const limiteHoras = { 'Lager': 24, 'IPA': 24, 'Ámbar': 72, 'Stout': 72 }[pallet.estilo] ?? 72;
  const progressPct = Math.min(100, ((limiteHoras - horasRestantes) / limiteHoras) * 100);

  const handleSave = () => {
    onUpdate({ ...pallet, posicion: { row: nuevaPosRow, col: nuevaPosCol } }, nota);
    setNota('');
  };

  return (
    <>
      {/* Backdrop — solo en móvil */}
      <div
        className="fixed inset-0 bg-black/50 z-40 sm:hidden"
        onClick={onClose}
      />

      {/* Panel:
          Móvil  → bottom-sheet: fijo abajo, ancho completo, altura hasta 90vh
          Desktop → panel derecho fijo: top-0 right-0, ancho 380px, alto 100vh
      */}
      <div className="
        fixed z-50 flex flex-col bg-[#1a1a1a] border-[#2a2a2a] shadow-2xl
        bottom-0 left-0 right-0 max-h-[90vh] rounded-t-2xl border-t border-l border-r
        sm:bottom-auto sm:left-auto sm:top-0 sm:right-0 sm:h-screen sm:w-[380px] sm:max-h-none sm:rounded-none sm:border-l sm:border-t-0 sm:border-r-0
      ">
        {/* Drag handle — solo visible en móvil */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-10 h-1 bg-[#3a3a3a] rounded-full" />
        </div>

        {/* Header */}
        <div className="px-5 py-4 border-b border-[#2a2a2a] flex items-center justify-between flex-shrink-0">
          <div>
            <h3 className="text-white font-semibold">Detalles del Lote</h3>
            <p className="text-gray-500 text-xs">{pallet.lote}</p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#2a2a2a] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="p-5 space-y-4">

            {/* FIFO status */}
            <div className={`${fc.bg} border ${fc.border} rounded-xl p-4`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <FifoIcon size={16} className={fc.text} />
                  <span className={`${fc.text} font-semibold text-sm`}>{fc.label}</span>
                </div>
                <span className="text-white font-bold">{Math.round(horasRestantes)}h restantes</span>
              </div>
              <div className="w-full bg-black/30 rounded-full h-1.5">
                <div
                  className={`h-1.5 rounded-full ${fifoStatus === 'critico' ? 'bg-red-500' : fifoStatus === 'preventivo' ? 'bg-amber-500' : 'bg-emerald-500'}`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Envasado</span>
                <span>Límite {limiteHoras}h</span>
              </div>
            </div>

            {/* Info */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Package className="text-amber-400" size={15} />
                <span className="text-gray-400 text-sm font-medium">Información del Lote</span>
              </div>
              <div className="bg-[#0f0f0f] rounded-xl p-4">
                <div className="grid grid-cols-2 gap-3">
                  <div><p className="text-gray-500 text-xs mb-0.5">ID Lote</p><p className="text-white font-semibold text-sm">{pallet.lote}</p></div>
                  <div><p className="text-gray-500 text-xs mb-0.5">Estilo</p><p className="text-white text-sm">{pallet.estilo}</p></div>
                  <div><p className="text-gray-500 text-xs mb-0.5">Cantidad</p><p className="text-white text-sm">{pallet.cantidad} cajas</p></div>
                  <div><p className="text-gray-500 text-xs mb-0.5">Estado</p><span className={`inline-block px-2 py-0.5 rounded text-xs ${estadoColor}`}>{pallet.estado}</span></div>
                </div>
                <div className="mt-3 flex items-center gap-2 border-t border-[#2a2a2a] pt-3">
                  <img
                    src={pallet.envase === 'Lata' ? '/lata.png' : '/barril.png'}
                    alt={pallet.envase}
                    className="w-6 h-6 object-contain"
                  />
                  <div>
                    <p className="text-gray-500 text-xs mb-0.5">Envase</p>
                    <p className="text-white text-sm">{pallet.envase}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Fecha */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="text-amber-400" size={15} />
                <span className="text-gray-400 text-sm font-medium">Fecha de Envasado</span>
              </div>
              <div className="bg-[#0f0f0f] rounded-xl p-4">
                <p className="text-white text-sm">
                  {new Date(pallet.fechaEnvasado).toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
                <p className="text-gray-500 text-xs mt-0.5">
                  {new Date(pallet.fechaEnvasado).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })} hrs
                </p>
              </div>
            </div>

            {/* Ubicación */}
            {!ocultarMover && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <MapPin className="text-amber-400" size={15} />
                <span className="text-gray-400 text-sm font-medium">Mover a otra posición</span>
              </div>
              <div className="bg-[#0f0f0f] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500">Actual: <span className="text-white font-semibold">{ROW_LABELS[pallet.posicion.row]}{pallet.posicion.col + 1}</span></span>
                  <span className="text-gray-500">Destino: <span className="text-amber-400 font-semibold">{ROW_LABELS[nuevaPosRow]}{nuevaPosCol + 1}</span></span>
                </div>

                {/* H7 — mini-mapa tocable: el operario toca la celda destino con guantes,
                    sin tipear coordenadas numéricas. */}
                <p className="text-amber-300/80 text-[11px]">Toca la celda destino en el mapa</p>
                <div className="flex justify-center">
                  <div>
                    <div className="flex gap-0.5 mb-0.5 pl-4">
                      {Array.from({ length: GRID_COLS }, (_, c) => (
                        <div key={c} className="w-8 text-center text-[9px] text-gray-600">{c + 1}</div>
                      ))}
                    </div>
                    {Array.from({ length: GRID_ROWS }, (_, row) => (
                      <div key={row} className="flex gap-0.5 mb-0.5">
                        <div className="w-4 flex items-center justify-center text-[9px] text-gray-600">{ROW_LABELS[row]}</div>
                        {Array.from({ length: GRID_COLS }, (_, col) => {
                          const isBloqueada = POSICIONES_BLOQUEADAS.some(p => p.row === row && p.col === col);
                          const zonaValida = esPosicionValida(row, col, pallet.envase);
                          if (isBloqueada) {
                            return <div key={col} className="w-8 h-8 rounded flex items-center justify-center bg-[#0a0a0a] border border-[#1a1a1a]" />;
                          }
                          const ocupante = pallets.find(p => p.posicion.row === row && p.posicion.col === col);
                          const ocupadaOtro = !!ocupante && ocupante.id !== pallet.id;
                          const isDestino = nuevaPosRow === row && nuevaPosCol === col;
                          const isActual = pallet.posicion.row === row && pallet.posicion.col === col;
                          const cellClass = `w-8 h-8 rounded flex items-center justify-center transition-colors ${
                            isDestino
                              ? 'bg-amber-500/30 border-2 border-amber-400'
                              : ocupadaOtro
                              ? `${miniEstiloColor[ocupante.estilo]} border border-white/10`
                              : isActual
                              ? 'bg-[#1a1a1a] border border-white/40'
                              : !zonaValida
                              ? 'bg-[#0a0a0a] border border-dashed border-[#1a1a1a]'
                              : 'bg-[#1a1a1a] border border-dashed border-amber-500/40 hover:bg-amber-500/15 cursor-pointer'
                          }`;
                          return ocupadaOtro || !zonaValida ? (
                            <div key={col} className={cellClass} title={ocupadaOtro ? `Ocupada · ${ocupante.lote}` : 'Zona no válida'} />
                          ) : (
                            <button
                              key={col}
                              type="button"
                              onClick={() => { setNuevaPosRow(row); setNuevaPosCol(col); }}
                              className={cellClass}
                            >
                              {isDestino && <MapPin size={10} className="text-amber-300" />}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                    <div className="mt-2 flex gap-3 text-[9px] text-gray-600 pl-4">
                      <div className="flex items-center gap-1"><div className="w-3 h-3 bg-amber-500/30 border border-amber-400 rounded-sm" />Destino</div>
                      <div className="flex items-center gap-1"><div className="w-3 h-3 bg-[#1a1a1a] border border-white/40 rounded-sm" />Actual</div>
                      <div className="flex items-center gap-1"><div className="w-3 h-3 bg-blue-500/50 border border-white/10 rounded-sm" />Ocupada</div>
                    </div>
                  </div>
                </div>

                {/* Alternativa por selección (A–E / 1–5), consistente con el resto de la app (H4) */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-gray-500 text-xs mb-1 block">Fila</label>
                    <select
                      value={nuevaPosRow}
                      onChange={(e) => setNuevaPosRow(Number(e.target.value))}
                      className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-3 text-white focus:border-amber-500 focus:outline-none text-sm"
                    >
                      {ROW_LABELS.map((label, i) => (
                        <option key={label} value={i}>Fila {label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-gray-500 text-xs mb-1 block">Columna</label>
                    <select
                      value={nuevaPosCol}
                      onChange={(e) => setNuevaPosCol(Number(e.target.value))}
                      className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-3 text-white focus:border-amber-500 focus:outline-none text-sm"
                    >
                      {Array.from({ length: GRID_COLS }, (_, i) => {
                        const valid = esPosicionValida(nuevaPosRow, i, pallet.envase);
                        return (
                          <option key={i} value={i} disabled={!valid}>
                            Columna {i + 1}{!valid ? ' (no disponible)' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>
              </div>
            </div>
            )}

            {/* Notas previas */}
            {pallet.notasCalidad && pallet.notasCalidad.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="text-amber-400" size={15} />
                  <span className="text-gray-400 text-sm font-medium">Historial de Notas</span>
                </div>
                <div className="space-y-2">
                  {pallet.notasCalidad.map((n, i) => (
                    <div key={i} className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-lg p-3 text-sm text-gray-300">{n}</div>
                  ))}
                </div>
              </div>
            )}

            {/* Nueva nota */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <FileText className="text-amber-400" size={15} />
                <label className="text-gray-400 text-sm font-medium">Nueva Nota de Calidad</label>
              </div>
              <textarea
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                placeholder="Temperatura, estado etiquetado, observaciones…"
                className="w-full h-20 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-3 text-white placeholder-gray-600 resize-none focus:border-amber-500 focus:outline-none text-sm"
              />
            </div>

          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-[#2a2a2a] space-y-2 flex-shrink-0">
          <button
            onClick={() => onDespacho(pallet)}
            className="w-full py-3 border border-amber-600/50 text-amber-400 rounded-xl hover:bg-amber-600/10 transition-colors font-medium flex items-center justify-center gap-2"
          >
            <Truck size={16} />
            Registrar Despacho
          </button>
          {!ocultarMover && (
            <button
              onClick={handleSave}
              className="w-full bg-amber-600 hover:bg-amber-700 text-white py-3 rounded-xl transition-colors font-semibold"
            >
              Guardar Cambios
            </button>
          )}
        </div>
      </div>
    </>
  );
}
