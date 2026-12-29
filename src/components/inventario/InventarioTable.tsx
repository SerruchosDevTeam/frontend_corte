'use client';

import { useMemo, useState } from 'react';
import { Boxes, RefreshCw } from 'lucide-react';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { useInventory } from '@/hooks/useInventory';
import { useApp } from '@/components/layout/AppProvider';
import type { CompleteInventoryRow, InventoryWarehouse, InventoryWarehouseType } from '@/lib/account-inventory-api';
import {
  DEFAULT_INVENTORY_FILTERS,
  filterInventory,
  hasInventoryFilters,
  inventoryContainerType,
  validateInventoryFilters,
  type EnrichedInventoryRow,
  type InventoryFilters,
} from '@/lib/inventory-filters';
import { InventarioFiltersPanel, InventarioSummaryBar } from './InventarioFiltersPanel';
import { InventarioResultsBody } from './InventarioResults';

const EMPTY_ROWS: CompleteInventoryRow[] = [];
const EMPTY_WAREHOUSES: InventoryWarehouse[] = [];

const LOCATION_LABELS: Record<InventoryWarehouseType, string> = {
  CAMARA_FRIO_1: 'Cámara principal',
  PATIO: 'Patio',
  CAMARA_FRIO_2: 'Bodega 2',
};

const WAREHOUSE_ORDER: ReadonlyArray<InventoryWarehouseType> = ['CAMARA_FRIO_1', 'PATIO', 'CAMARA_FRIO_2'];

const buildSummaryItems = (rows: CompleteInventoryRow[]) => [
  { label: 'Total pallets', value: rows.length },
  ...WAREHOUSE_ORDER.map(type => ({
    label: LOCATION_LABELS[type],
    value: rows.filter(row => row.tipoBodega === type).length,
  })),
  { label: 'Cantidad total', value: rows.reduce((sum, row) => sum + row.cantidad, 0) },
];

const getMissingLocationLabels = (warehouses: InventoryWarehouse[] | undefined): string[] => {
  if (!warehouses) return [];
  return WAREHOUSE_ORDER
    .filter(type => !warehouses.some(w => w.tipo === type))
    .map(type => LOCATION_LABELS[type]);
};

interface StatusMessageInput {
  hasData: boolean;
  invalidFilters: boolean;
  filtered: EnrichedInventoryRow[];
  totalRows: number;
}

const formatInventoryStatus = ({ hasData, invalidFilters, filtered, totalRows }: StatusMessageInput): string => {
  if (invalidFilters) return 'Corrige los filtros para consultar los resultados.';
  if (!hasData) return 'Esperando inventario…';
  const totalQty = filtered.reduce((sum, row) => sum + row.cantidad, 0);
  return `${filtered.length} de ${totalRows} pallets · Cantidad en resultados: ${totalQty}`;
};

interface InventoryHeaderProps {
  isValidating: boolean;
  canRefresh: boolean;
  onRefresh: () => void;
}

function InventoryHeader({ isValidating, canRefresh, onRefresh }: InventoryHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-3 mb-5">
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-9 h-9 rounded-lg bg-amber-600/20 border border-amber-500/40 flex items-center justify-center flex-shrink-0">
            <Boxes size={20} className="text-amber-400" aria-hidden="true" />
          </div>
          <h2
            className="text-white text-xl sm:text-2xl font-semibold uppercase tracking-wider"
            style={{ fontFamily: "'Playfair Display', Didot, Georgia, serif" }}
          >
            Inventario
          </h2>
        </div>
        <p className="text-gray-400 text-sm">Cámara principal, Patio y Bodega 2</p>
      </div>
      <button
        onClick={onRefresh}
        disabled={isValidating || !canRefresh}
        className="flex items-center gap-2 p-3 rounded-xl border border-[#3a3a3a] text-gray-300 hover:text-white disabled:opacity-40"
        aria-label="Actualizar inventario"
      >
        <RefreshCw size={17} className={isValidating ? 'animate-spin' : ''} />
        <span className="hidden sm:inline text-sm">Actualizar</span>
      </button>
    </div>
  );
}

interface InventoryAlertsProps {
  error: unknown;
  hasData: boolean;
  isValidating: boolean;
  missingLabels: string[];
  onRefresh: () => void;
}

function InventoryAlerts({ error, hasData, isValidating, missingLabels, onRefresh }: InventoryAlertsProps) {
  const errorMessage = error instanceof Error ? error.message : 'No se pudo cargar el inventario.';
  return (
    <>
      {error ? (
        <div role="alert" className="m-4 sm:mx-8 p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 text-sm">
          <p>{errorMessage}</p>
          {hasData && <p className="mt-1">Se muestran los últimos datos disponibles.</p>}
          <button onClick={onRefresh} disabled={isValidating} className="mt-2 underline disabled:opacity-40">Reintentar</button>
        </div>
      ) : null}
      {missingLabels.length > 0 && (
        <p role="status" className="m-4 sm:mx-8 p-3 text-sm text-amber-300 border border-amber-500/30 rounded-xl">
          Ubicaciones pendientes de configurar: {missingLabels.join(', ')}.
        </p>
      )}
    </>
  );
}

export function InventarioTable() {
  const { badge } = useColoresCerveza();
  const { pallets: cameraPallets, verEnCamara, despacharPallet, sessionReady, isLoggedIn } = useApp();
  const canQuery = sessionReady && isLoggedIn;
  const { data, error, isLoading, isValidating, mutate } = useInventory(canQuery);
  const [filters, setFilters] = useState<InventoryFilters>({ ...DEFAULT_INVENTORY_FILTERS });
  const [showAdvanced, setShowAdvanced] = useState(false);

  const rows = data?.rows ?? EMPTY_ROWS;
  const warehouses = data?.warehouses ?? EMPTY_WAREHOUSES;
  const errors = validateInventoryFilters(filters);
  const invalidFilters = Object.keys(errors).length > 0;
  const activeFilters = hasInventoryFilters(filters);
  const loading = !sessionReady || isLoading;
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Santiago' }).format(new Date());

  const filtered = useMemo(() => filterInventory(rows, filters), [rows, filters, today]);
  const styles = useMemo(() => Array.from(new Set(rows.map(row => row.cerveza))).sort(), [rows]);
  const containers = useMemo(() => Array.from(new Set(rows.map(row => inventoryContainerType(row.envase)))).sort(), [rows]);
  const states = useMemo(() => Array.from(new Set(rows.map(row => row.estado))).sort(), [rows]);
  const cameraById = useMemo(() => new Map(cameraPallets.map(p => [Number(p.id), p])), [cameraPallets]);
  const summary = useMemo(() => buildSummaryItems(rows), [rows]);
  const missingLabels = getMissingLocationLabels(data?.warehouses);

  const update = <K extends keyof InventoryFilters>(key: K, value: InventoryFilters[K]) => {
    setFilters(current => ({ ...current, [key]: value }));
  };
  const reset = () => setFilters({ ...DEFAULT_INVENTORY_FILTERS });
  const refresh = () => { void mutate().catch(() => undefined); };
  const hasData = Boolean(data);

  const statusText = formatInventoryStatus({ hasData, invalidFilters, filtered, totalRows: rows.length });

  return (
    <div className="h-full flex flex-col overflow-y-auto">
      <div className="px-4 sm:px-8 pt-5 sm:pt-8 pb-4 border-b border-[#2a2a2a] flex-shrink-0">
        <InventoryHeader isValidating={isValidating} canRefresh={canQuery} onRefresh={refresh} />
        <InventarioSummaryBar items={summary} ready={hasData} />

        <InventarioFiltersPanel
          disabled={!hasData}
          filters={filters}
          errors={errors}
          activeFilters={activeFilters}
          showAdvanced={showAdvanced}
          warehouses={warehouses}
          styles={styles}
          containers={containers}
          states={states}
          onToggleAdvanced={() => setShowAdvanced(current => !current)}
          onUpdate={update}
          onReset={reset}
        />

        <p role="status" aria-live="polite" className="text-gray-400 text-sm mt-3">
          {statusText}
        </p>
      </div>

      <div className="flex-1 min-h-[240px] overflow-auto" aria-busy={isValidating}>
        <InventoryAlerts
          error={error}
          hasData={hasData}
          isValidating={isValidating}
          missingLabels={missingLabels}
          onRefresh={refresh}
        />

        <InventarioResultsBody
          hasData={hasData}
          loading={loading}
          invalidFilters={invalidFilters}
          totalRows={rows.length}
          activeFilters={activeFilters}
          filtered={filtered}
          cameraById={cameraById}
          badge={badge}
          onVerEnCamara={verEnCamara}
          onDespachar={despacharPallet}
          onReset={reset}
        />
      </div>
    </div>
  );
}
