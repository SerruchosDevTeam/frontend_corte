'use client';

import { useState } from 'react';
import { CheckCircle } from 'lucide-react';
import { useSWRConfig } from 'swr';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { PALLETS_KEY } from '@/hooks/usePallets';
import { ACTIVIDAD_KEY } from '@/hooks/useActividad';
import { DespacharVarios } from '@/components/pallets/DespacharVarios';
import { Pallet } from '@/lib/types';
import { calcularVencimiento } from '@/lib/vencimiento';
import { compararPrioridadSalida } from '@/lib/prioridad-salida';
import { useApp } from '@/components/layout/AppProvider';
import {
  AlertaCardActions,
  AlertaGroupSection,
  AlertaPalletCard,
  AlertasHeader,
  type AlertFilterTab,
  type EnrichedAlertPallet,
} from './AlertasCard';

const enrichAndSortPallets = (palletsActivos: Pallet[]): EnrichedAlertPallet[] =>
  palletsActivos
    .flatMap(p => {
      const vencimiento = calcularVencimiento(p.fechaEnvasado, p.fechaVencimiento);
      return vencimiento ? [{ ...p, ...vencimiento }] : [];
    })
    .sort(compararPrioridadSalida);

interface AlertasListBodyProps {
  filter: AlertFilterTab;
  byStatus: Record<'critico' | 'preventivo' | 'activo', EnrichedAlertPallet[]>;
  filtered: EnrichedAlertPallet[];
  hasMissingExpiration: boolean;
  actions: AlertaCardActions;
}

function AlertasListBody({ filter, byStatus, filtered, hasMissingExpiration, actions }: AlertasListBodyProps) {
  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4">
      {hasMissingExpiration && (
        <p role="alert" className="mb-4 text-sm text-amber-400">
          No se pudo calcular el vencimiento de algunos pallets. Actualiza la página y comprueba sus fechas.
        </p>
      )}

      {filter === 'todos' ? (
        <div className="space-y-5">
          <AlertaGroupSection status="critico" items={byStatus.critico} actions={actions} />
          <AlertaGroupSection status="preventivo" items={byStatus.preventivo} actions={actions} />
          <AlertaGroupSection status="activo" items={byStatus.activo} actions={actions} />
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(pallet => <AlertaPalletCard key={pallet.id} pallet={pallet} actions={actions} />)}
        </div>
      )}

      {filtered.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <CheckCircle size={36} className="mx-auto mb-3 text-gray-600" />
          <p className="text-sm">No hay pallets en este estado</p>
        </div>
      )}
    </div>
  );
}

interface SelectionBarProps {
  selectedCount: number;
  onCancel: () => void;
  onDispatch: () => void;
}

function SelectionBar({ selectedCount, onCancel, onDispatch }: SelectionBarProps) {
  return (
    <div className="shrink-0 p-4 border-t border-[#2a2a2a] bg-[#1a1a1a] flex items-center justify-center gap-3">
      <button onClick={onCancel} className="px-6 py-3 rounded-xl text-gray-300 border border-[#3a3a3a] hover:bg-[#252525]">
        Cancelar
      </button>
      <button
        disabled={selectedCount === 0}
        onClick={onDispatch}
        className="px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-40"
      >
        Despachar {selectedCount}
      </button>
    </div>
  );
}

const isRelatedAlertKey = (key: unknown): boolean =>
  key === PALLETS_KEY || key === ACTIVIDAD_KEY || key === '/pallets/lista';

const groupAlertsByStatus = (enriched: EnrichedAlertPallet[]) => ({
  critico: enriched.filter(p => p.fifo === 'critico'),
  preventivo: enriched.filter(p => p.fifo === 'preventivo'),
  activo: enriched.filter(p => p.fifo === 'activo'),
});

export function AlertasView() {
  const { pallets, verEnCamara, despacharPallet, selectPallet } = useApp();
  const { mutate } = useSWRConfig();
  const [filter, setFilter] = useState<AlertFilterTab>('todos');
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmation, setConfirmation] = useState<Pallet[] | null>(null);

  const cancelSelection = () => {
    setSelecting(false);
    setSelectedIds([]);
    setConfirmation(null);
  };

  const toggleSelect = (id: string, checked: boolean) => {
    setSelectedIds(ids => (checked ? [...ids, id] : ids.filter(existing => existing !== id)));
  };

  const confirmDispatch = async (destino: string) => {
    if (!confirmation) return;
    const ids = confirmation.map(p => p.id);
    await api.pallets.despacharVarios(ids, destino);
    await mutate(PALLETS_KEY, (current: Pallet[] | undefined) => current?.filter(p => !ids.includes(p.id)), { revalidate: false });
    cancelSelection();
    toast.success(`${ids.length} pallets despachados`, { description: destino, duration: 3000 });
    void mutate(isRelatedAlertKey).catch(() => undefined);
  };

  const palletsActivos = pallets.filter(p => p.estado === 'En Cámara');
  const selected = palletsActivos.filter(p => selectedIds.includes(p.id));
  const enriched = enrichAndSortPallets(palletsActivos);
  const byStatus = groupAlertsByStatus(enriched);
  const filtered = filter === 'todos' ? enriched : byStatus[filter];

  const cardActions: AlertaCardActions = {
    selecting,
    selectedIds,
    onToggleSelect: toggleSelect,
    onSelectPallet: selectPallet,
    onVerEnCamara: verEnCamara,
    onDespachar: despacharPallet,
  };

  return (
    <div className="h-full flex flex-col">
      <AlertasHeader
        counts={{
          total: enriched.length,
          criticos: byStatus.critico.length,
          preventivos: byStatus.preventivo.length,
          optimos: byStatus.activo.length,
        }}
        filter={filter}
        selecting={selecting}
        canSelect={palletsActivos.length > 0}
        onStartSelecting={() => setSelecting(true)}
        onFilterChange={setFilter}
      />

      <AlertasListBody
        filter={filter}
        byStatus={byStatus}
        filtered={filtered}
        hasMissingExpiration={enriched.length < palletsActivos.length}
        actions={cardActions}
      />

      {selecting && (
        <SelectionBar
          selectedCount={selected.length}
          onCancel={cancelSelection}
          onDispatch={() => setConfirmation(selected)}
        />
      )}

      {confirmation && (
        <DespacharVarios selected={confirmation} pallets={pallets} onCancel={cancelSelection} onConfirm={confirmDispatch} />
      )}
    </div>
  );
}
