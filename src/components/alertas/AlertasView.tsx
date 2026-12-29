'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle, RefreshCw, Settings } from 'lucide-react';
import useSWR, { useSWRConfig } from 'swr';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { locationInventory } from '@/lib/account-inventory-api';
import { ALERTAS_STOCK_KEY, configApi, type AlertaStockEvaluada } from '@/lib/config-api';
import { PALLETS_KEY, usePallets } from '@/hooks/usePallets';
import { ACTIVIDAD_KEY } from '@/hooks/useActividad';
import { DespacharVarios } from '@/components/pallets/DespacharVarios';
import { Pallet } from '@/lib/types';
import { calcularFueraDeFrio, calcularVencimiento } from '@/lib/vencimiento';
import { compararPrioridadSalida } from '@/lib/prioridad-salida';
import { useApp } from '@/components/layout/AppProvider';
import {
  AlertaCardActions,
  AlertaGroupSection,
  AlertaPalletCard,
  AlertaPatioCard,
  AlertaStockCard,
  AlertasHeader,
  type AlertFilterTab,
  type EnrichedAlertPallet,
  type EnrichedPatioAlert,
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
  stockByStatus: Record<'critico' | 'preventivo' | 'activo', AlertaStockEvaluada[]>;
  filtered: EnrichedAlertPallet[];
  filteredStock: AlertaStockEvaluada[];
  patioAlerts: EnrichedPatioAlert[];
  stockEvaluadas: AlertaStockEvaluada[];
  reglasStockActivas: number;
  canConfig: boolean;
  isLoading: boolean;
  hasError: boolean;
  onRetry: () => void;
  hasMissingExpiration: boolean;
  actions: AlertaCardActions;
}

function AlertasListBody({
  filter,
  byStatus,
  stockByStatus,
  filtered,
  filteredStock,
  patioAlerts,
  stockEvaluadas,
  reglasStockActivas,
  canConfig,
  isLoading,
  hasError,
  onRetry,
  hasMissingExpiration,
  actions,
}: AlertasListBodyProps) {
  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12 text-gray-400">
        <RefreshCw size={26} className="animate-spin text-amber-400 mb-3" />
        <p className="text-sm">Cargando alertas…</p>
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12 text-center">
        <AlertTriangle size={32} className="text-red-400 mb-3" />
        <p className="text-white font-semibold mb-1">No se pudieron cargar las alertas</p>
        <p className="text-gray-400 text-sm mb-4">Revisa tu conexión con el servidor e intenta nuevamente.</p>
        <button
          type="button"
          onClick={onRetry}
          className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold flex items-center gap-2"
        >
          <RefreshCw size={15} />
          Reintentar
        </button>
      </div>
    );
  }

  if (filter === 'fuera_frio') {
    return (
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4">
        {patioAlerts.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <CheckCircle size={36} className="mx-auto mb-3 text-emerald-500/70" />
            <p className="text-sm text-gray-300">No hay pallets fuera de frío en el Patio</p>
          </div>
        ) : (
          <div className="space-y-3">
            {patioAlerts.map(item => <AlertaPatioCard key={item.id} item={item} />)}
          </div>
        )}
      </div>
    );
  }

  if (filter === 'stock') {
    return (
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4">
        {stockEvaluadas.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <CheckCircle size={36} className="mx-auto mb-3 text-emerald-500/70" />
            <p className="text-sm text-gray-300">
              {reglasStockActivas > 0
                ? 'Todo el inventario está dentro de los límites de stock configurados'
                : 'No hay reglas activas de stock mínimo o máximo configuradas'}
            </p>
            {canConfig && (
              <Link
                href="/config"
                className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 rounded-lg border border-[#3a3a3a] text-xs text-amber-400 hover:bg-[#252525] transition-colors"
              >
                <Settings size={13} />
                Configurar alertas de stock
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            <AlertaGroupSection status="critico" items={[]} stockItems={stockByStatus.critico} actions={actions} />
            <AlertaGroupSection status="preventivo" items={[]} stockItems={stockByStatus.preventivo} actions={actions} />
            <AlertaGroupSection status="activo" items={[]} stockItems={stockByStatus.activo} actions={actions} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4">
      {hasMissingExpiration && (
        <p role="alert" className="mb-4 text-sm text-amber-400">
          No se pudo calcular el vencimiento de algunos pallets. Actualiza la página y comprueba sus fechas.
        </p>
      )}

      {filter === 'todos' ? (
        <div className="space-y-5">
          <AlertaGroupSection status="critico" items={byStatus.critico} stockItems={stockByStatus.critico} actions={actions} />
          <AlertaGroupSection status="preventivo" items={byStatus.preventivo} stockItems={stockByStatus.preventivo} actions={actions} />
          <AlertaGroupSection status="activo" items={byStatus.activo} stockItems={stockByStatus.activo} actions={actions} />
        </div>
      ) : (
        <div className="space-y-3">
          {filteredStock.map(item => <AlertaStockCard key={item.clave} item={item} />)}
          {filtered.map(pallet => <AlertaPalletCard key={pallet.id} pallet={pallet} actions={actions} />)}
        </div>
      )}

      {filtered.length === 0 && filteredStock.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <CheckCircle size={36} className="mx-auto mb-3 text-gray-600" />
          <p className="text-sm">No hay alertas ni pallets en este estado</p>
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
  key === PALLETS_KEY || key === ACTIVIDAD_KEY || key === '/pallets/lista' || key === ALERTAS_STOCK_KEY;

const groupAlertsByStatus = (enriched: EnrichedAlertPallet[]) => ({
  critico: enriched.filter(p => p.fifo === 'critico'),
  preventivo: enriched.filter(p => p.fifo === 'preventivo'),
  activo: enriched.filter(p => p.fifo === 'activo'),
});

export function AlertasView() {
  const { pallets, verEnCamara, despacharPallet, selectPallet, hasPermission } = useApp();
  const { isLoading, error, mutate: revalidatePallets } = usePallets();
  const { data: patioData, mutate: revalidatePatio } = useSWR(
    ['inventario-ubicacion', 'patio'],
    () => locationInventory('patio'),
  );
  const { data: stockData, mutate: revalidateStock } = useSWR(
    ALERTAS_STOCK_KEY,
    configApi.alertasStock,
    { refreshInterval: 30000, revalidateOnMount: true },
  );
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
  const stockEvaluadas = stockData?.evaluadas ?? stockData?.alertas ?? [];
  const stockByStatus = {
    critico: stockEvaluadas.filter(a => a.severidad === 'critico'),
    preventivo: stockEvaluadas.filter(a => a.severidad === 'preventivo'),
    activo: stockEvaluadas.filter(a => a.severidad === 'activo'),
  };
  const stockActivas = stockByStatus.critico.length + stockByStatus.preventivo.length;
  const filtered = filter === 'todos' ? enriched : (filter === 'fuera_frio' || filter === 'stock') ? [] : byStatus[filter];
  const filteredStock = filter === 'todos' ? stockEvaluadas : (filter === 'fuera_frio' || filter === 'stock') ? [] : stockByStatus[filter];
  const reglasStockActivas = stockData?.reglasActivas ?? 0;
  const patioAlerts: EnrichedPatioAlert[] = (patioData?.rows ?? [])
    .filter(row => row.estado === 'PATIO')
    .flatMap(row => {
      const calc = calcularFueraDeFrio(row.fechaIngreso, row.envase, row.horasMaxFuera);
      return calc ? [{ ...row, ...calc }] : [];
    })
    .sort((a, b) => a.horasRestantes - b.horasRestantes);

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
          total: enriched.length + stockEvaluadas.length,
          criticos: byStatus.critico.length + stockByStatus.critico.length,
          preventivos: byStatus.preventivo.length + stockByStatus.preventivo.length,
          optimos: byStatus.activo.length + stockByStatus.activo.length,
          fueraFrio: patioAlerts.length,
          stockTotal: stockEvaluadas.length,
          stockActivas,
        }}
        filter={filter}
        selecting={selecting}
        canSelect={palletsActivos.length > 0 && filter !== 'fuera_frio' && filter !== 'stock'}
        onStartSelecting={() => setSelecting(true)}
        onFilterChange={tab => {
          if ((tab === 'fuera_frio' || tab === 'stock') && selecting) cancelSelection();
          setFilter(tab);
        }}
      />

      <AlertasListBody
        filter={filter}
        byStatus={byStatus}
        stockByStatus={stockByStatus}
        filtered={filtered}
        filteredStock={filteredStock}
        patioAlerts={patioAlerts}
        stockEvaluadas={stockEvaluadas}
        reglasStockActivas={reglasStockActivas}
        canConfig={hasPermission('Configuración')}
        isLoading={isLoading && pallets.length === 0}
        hasError={Boolean(error) && pallets.length === 0}
        onRetry={() => {
          void revalidatePallets();
          void revalidatePatio();
          void revalidateStock();
        }}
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
