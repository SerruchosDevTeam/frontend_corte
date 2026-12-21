'use client';

import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { Calendar, FileText, Truck, X } from 'lucide-react';
import { requestData } from '@/lib/api';
import { Pallet } from '@/lib/types';
import { describirPosicionCamara } from '@/lib/posiciones-camara';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { EstadoVencimiento } from './EstadoVencimiento';
import { PalletInfoCard } from './PalletInfoCard';
import { HistorialPallet } from './HistorialPallet';

interface PalletDetailPanelProps {
  pallet: Pallet | null;
  onClose: () => void;
  onUpdate: (pallet: Pallet, nota: string) => Promise<void>;
  onDespacho: (pallet: Pallet) => void;
  pallets?: Pallet[];
  onSelectPallet?: (pallet: Pallet) => void;
}

const ESTADO_COLORS: Record<string, string> = {
  'En Cámara': 'bg-blue-500/20 text-blue-400',
  'En Camión': 'bg-amber-500/20 text-amber-400',
  'Despachado': 'bg-gray-500/20 text-gray-400',
  'Entregado': 'bg-emerald-500/20 text-emerald-400',
  'Reservado': 'bg-purple-500/20 text-purple-400',
};

const formatUtcDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('es-CL', { timeZone: 'UTC' });

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-gray-500 text-xs mb-1">{label}</p>
      <p className="text-white">{value}</p>
    </div>
  );
}

interface PalletNotasListProps {
  notas: string[];
  loading: boolean;
  hasError: boolean;
}

function PalletNotasList({ notas, loading, hasError }: PalletNotasListProps) {
  if (loading) return <p className="text-gray-400 text-sm">Cargando notas…</p>;
  if (hasError) return <p role="alert" className="text-red-400 text-sm">No se pudo cargar el historial de notas.</p>;
  if (notas.length === 0) {
    return <p className="bg-[#0f0f0f] rounded-xl p-4 text-sm text-gray-400">Este pallet no tiene notas de calidad registradas.</p>;
  }
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <FileText className="text-amber-400" size={15} />
        <span className="text-gray-400 text-sm font-medium">Historial de notas de calidad</span>
      </div>
      <div className="space-y-2">
        {notas.map((n, i) => (
          <div key={i} className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-lg p-3 text-sm text-gray-300">{n}</div>
        ))}
      </div>
    </div>
  );
}

interface PalletDetailFooterProps {
  editandoNota: boolean;
  guardandoNota: boolean;
  notaVacia: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSaveNota: () => void;
  onDespacho: () => void;
}

function PalletDetailFooter({
  editandoNota,
  guardandoNota,
  notaVacia,
  onStartEdit,
  onCancelEdit,
  onSaveNota,
  onDespacho,
}: PalletDetailFooterProps) {
  return (
    <div className="px-5 py-4 border-t border-[#2a2a2a] space-y-2 flex-shrink-0">
      {editandoNota ? (
        <div className="flex gap-2">
          <button disabled={guardandoNota} onClick={onCancelEdit} className="flex-1 py-3 border border-[#363636] text-gray-300 rounded-xl disabled:opacity-40">
            Cancelar
          </button>
          <button disabled={guardandoNota || notaVacia} onClick={onSaveNota} className="flex-1 py-3 bg-amber-600 text-white rounded-xl disabled:opacity-40">
            {guardandoNota ? 'Guardando…' : 'Guardar nueva nota'}
          </button>
        </div>
      ) : (
        <button onClick={onStartEdit} className="w-full py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-medium flex items-center justify-center gap-2">
          <FileText size={16} />
          Agregar nota de calidad
        </button>
      )}
      <button
        disabled={guardandoNota}
        onClick={onDespacho}
        className="w-full py-3 border border-amber-600/50 text-amber-400 rounded-xl hover:bg-amber-600/10 transition-colors font-medium flex items-center justify-center gap-2"
      >
        <Truck size={16} />
        Registrar Despacho
      </button>
    </div>
  );
}

interface PalletDetailBodyProps {
  pallet: Pallet;
  badgeStyle: React.CSSProperties;
  notas: string[];
  cargandoNotas: boolean;
  hasErrorHistorial: boolean;
  editandoNota: boolean;
  guardandoNota: boolean;
  nota: string;
  errorNota: string;
  onNotaChange: (value: string) => void;
  onSelectRelated?: (id: string) => void;
}

function PalletDetailBody({
  pallet,
  badgeStyle,
  notas,
  cargandoNotas,
  hasErrorHistorial,
  editandoNota,
  guardandoNota,
  nota,
  errorNota,
  onNotaChange,
  onSelectRelated,
}: PalletDetailBodyProps) {
  const estadoColor = ESTADO_COLORS[pallet.estado] ?? '';
  const unidad = pallet.envase === 'Barril' ? 'barriles' : 'cajas';
  const posicionCamara = pallet.estado === 'En Cámara' ? describirPosicionCamara(pallet.posicion) : undefined;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-5 space-y-4">
        <EstadoVencimiento fechaEnvasado={pallet.fechaEnvasado} vencimiento={pallet.fechaVencimiento} />

        <PalletInfoCard
          id={Number(pallet.id)}
          lote={pallet.lote}
          cerveza={pallet.estilo}
          cervezaStyle={badgeStyle}
          envase={pallet.envase}
          cantidad={`${pallet.cantidad} ${unidad}`}
          estado={pallet.estado}
          estadoStyle={estadoColor}
          posicionCamara={posicionCamara}
        />

        <div>
          <div className="flex items-center gap-2 mb-2">
            <Calendar className="text-amber-400" size={15} />
            <span className="text-gray-400 text-sm font-medium">Fechas</span>
          </div>
          <div className="bg-[#0f0f0f] rounded-xl p-4 grid grid-cols-2 gap-4 text-sm">
            <Field label="Envasado" value={formatUtcDate(pallet.fechaEnvasado)} />
            {pallet.fechaVencimiento && <Field label="Vencimiento" value={formatUtcDate(pallet.fechaVencimiento)} />}
          </div>
        </div>

        <PalletNotasList notas={notas} loading={cargandoNotas} hasError={hasErrorHistorial} />
        <HistorialPallet idPallet={pallet.id} envase={pallet.envase} onSelectPallet={onSelectRelated} />

        {editandoNota && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <FileText className="text-amber-400" size={15} />
              <label htmlFor="detalle-nota-calidad" className="text-gray-400 text-sm font-medium">Nueva Nota de Calidad</label>
            </div>
            <textarea
              id="detalle-nota-calidad"
              autoFocus
              maxLength={1000}
              disabled={guardandoNota}
              value={nota}
              onChange={e => onNotaChange(e.target.value)}
              placeholder="Temperatura, estado etiquetado, observaciones…"
              className="w-full h-20 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-3 text-white placeholder-gray-600 resize-none focus:border-amber-500 focus:outline-none text-sm"
            />
          </div>
        )}
        {errorNota && <p role="alert" className="text-red-400 text-sm">{errorNota}</p>}
      </div>
    </div>
  );
}

const buildRelatedSelector = (pallets: Pallet[], onSelectPallet?: (pallet: Pallet) => void) => {
  if (!onSelectPallet) return undefined;
  return (id: string) => {
    const otro = pallets.find(p => p.id === id);
    if (otro) onSelectPallet(otro);
  };
};

const formatNoteError = (error: unknown): string =>
  (error instanceof Error ? error.message : 'No se pudo guardar la nota. Inténtalo nuevamente.');

export function PalletDetailPanel({
  pallet,
  onClose,
  onUpdate,
  onDespacho,
  pallets = [],
  onSelectPallet,
}: PalletDetailPanelProps) {
  const { badge } = useColoresCerveza();
  const [nota, setNota] = useState('');
  const [editandoNota, setEditandoNota] = useState(false);
  const [guardandoNota, setGuardandoNota] = useState(false);
  const [errorNota, setErrorNota] = useState('');
  const { data: notas = [], error: errorHistorial, isLoading: cargandoNotas } = useSWR<string[]>(
    pallet ? `/pallets/${pallet.id}/notas` : null,
    requestData,
  );

  useEffect(() => {
    setNota('');
    setEditandoNota(false);
    setErrorNota('');
  }, [pallet?.id]);

  const guardarNota = async () => {
    const trimmed = nota.trim();
    if (!pallet || !trimmed) return;
    if (guardandoNota) return;
    setGuardandoNota(true);
    setErrorNota('');
    try {
      await onUpdate(pallet, trimmed);
      setNota('');
      setEditandoNota(false);
    } catch (error) {
      setErrorNota(formatNoteError(error));
    } finally {
      setGuardandoNota(false);
    }
  };

  if (!pallet) return null;

  const selectRelated = buildRelatedSelector(pallets, onSelectPallet);

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} />

      <div className="fixed z-50 flex flex-col bg-[#1a1a1a] border-[#2a2a2a] shadow-2xl bottom-0 left-0 right-0 max-h-[90vh] rounded-t-2xl border-t border-l border-r lg:bottom-auto lg:left-auto lg:top-0 lg:right-0 lg:h-screen lg:w-[380px] lg:max-h-none lg:rounded-none lg:border-l lg:border-t-0 lg:border-r-0">
        <div className="flex justify-center pt-3 pb-1 lg:hidden">
          <div className="w-10 h-1 bg-[#3a3a3a] rounded-full" />
        </div>

        <div className="px-5 py-4 border-b border-[#2a2a2a] flex items-center justify-between flex-shrink-0">
          <div>
            <h3 className="text-white font-semibold">Detalles del pallet #{pallet.id}</h3>
            <p className="text-gray-500 text-xs">Lote {pallet.lote}</p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#2a2a2a] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <PalletDetailBody
          pallet={pallet}
          badgeStyle={badge(pallet.estilo)}
          notas={notas}
          cargandoNotas={cargandoNotas}
          hasErrorHistorial={Boolean(errorHistorial)}
          editandoNota={editandoNota}
          guardandoNota={guardandoNota}
          nota={nota}
          errorNota={errorNota}
          onNotaChange={setNota}
          onSelectRelated={selectRelated}
        />

        <PalletDetailFooter
          editandoNota={editandoNota}
          guardandoNota={guardandoNota}
          notaVacia={!nota.trim()}
          onStartEdit={() => setEditandoNota(true)}
          onCancelEdit={() => { setNota(''); setErrorNota(''); setEditandoNota(false); }}
          onSaveNota={guardarNota}
          onDespacho={() => onDespacho(pallet)}
        />
      </div>
    </>
  );
}
