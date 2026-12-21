'use client';

import type { ReactNode } from 'react';
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import type { InventoryWarehouse } from '@/lib/account-inventory-api';
import type { InventoryDateField, InventoryFilterErrors, InventoryFilters } from '@/lib/inventory-filters';

export const INVENTORY_CONTROL_CLASS =
  'w-full bg-[#0f0f0f] border border-[#3a3a3a] rounded-xl px-3 py-2.5 text-white text-sm focus:border-amber-500 focus:outline-none disabled:opacity-50 [color-scheme:dark]';

export const INVENTORY_STATE_LABELS: Record<string, string> = {
  PATIO: 'En patio',
  EN_CAMARA: 'En cámara',
  EN_CAMION: 'En camión',
  DESPACHADO: 'Despachado',
  ENTREGADO: 'Entregado',
  RESERVADO: 'Reservado',
};

const DATE_LABELS: Record<InventoryDateField, string> = {
  fechaEnvasado: 'Envasado',
  fechaIngreso: 'Ingreso',
  vencimiento: 'Vencimiento',
};

interface FilterFieldProps {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}

function FilterField({ id, label, error, children }: FilterFieldProps) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-gray-400 text-xs mb-1.5">{label}</label>
      {children}
      {error && <p id={`${id}-error`} className="text-red-400 text-xs mt-1.5">{error}</p>}
    </div>
  );
}

interface SummaryItem {
  label: string;
  value: number;
}

export function InventarioSummaryBar({ items, ready }: { items: SummaryItem[]; ready: boolean }) {
  return (
    <>
      <p className="text-xs text-gray-500 mb-2">Resumen de todas las ubicaciones</p>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-5">
        {items.map(item => (
          <div key={item.label} className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-3 sm:p-4">
            <p className="text-gray-500 text-xs mb-1">{item.label}</p>
            <p className="text-white text-xl sm:text-2xl font-bold">{ready ? item.value : '—'}</p>
          </div>
        ))}
      </div>
    </>
  );
}

interface AdvancedFiltersProps {
  filters: InventoryFilters;
  errors: InventoryFilterErrors;
  states: string[];
  onUpdate: <K extends keyof InventoryFilters>(key: K, value: InventoryFilters[K]) => void;
}

const buildErrorInputProps = (key: keyof InventoryFilterErrors, errors: InventoryFilterErrors) => ({
  id: `inventory-${key}`,
  'aria-invalid': Boolean(errors[key]),
  'aria-describedby': errors[key] ? `inventory-${key}-error` : undefined,
});

function AdvancedFiltersGrid({ filters, errors, states, onUpdate }: AdvancedFiltersProps) {
  return (
    <div id="inventory-advanced" className="mt-3 p-3 sm:p-4 rounded-xl bg-[#171717] border border-[#2a2a2a] grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      <FilterField id="inventory-palletId" label="Identificador exacto del pallet" error={errors.palletId}>
        <input
          {...buildErrorInputProps('palletId', errors)}
          type="number"
          min={1}
          step={1}
          value={filters.palletId}
          onChange={e => onUpdate('palletId', e.target.value)}
          placeholder="Ej. 123"
          className={INVENTORY_CONTROL_CLASS}
        />
      </FilterField>
      <FilterField id="inventory-state" label="Estado">
        <select id="inventory-state" value={filters.state} onChange={e => onUpdate('state', e.target.value)} className={INVENTORY_CONTROL_CLASS}>
          <option value="">Todos los estados</option>
          {states.map(state => <option key={state} value={state}>{INVENTORY_STATE_LABELS[state] ?? state}</option>)}
        </select>
      </FilterField>
      <FilterField id="inventory-fifo" label="Nivel de vencimiento">
        <select id="inventory-fifo" value={filters.fifo} onChange={e => onUpdate('fifo', e.target.value as InventoryFilters['fifo'])} className={INVENTORY_CONTROL_CLASS}>
          <option value="">Todos los niveles</option>
          <option value="critico">Crítico</option>
          <option value="preventivo">Preventivo</option>
          <option value="activo">Óptimo</option>
        </select>
      </FilterField>
      <FilterField id="inventory-date-field" label="Fecha para filtrar y ordenar">
        <select id="inventory-date-field" value={filters.dateField} onChange={e => onUpdate('dateField', e.target.value as InventoryDateField)} className={INVENTORY_CONTROL_CLASS}>
          {Object.entries(DATE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </FilterField>
      <FilterField id="inventory-dateFrom" label="Desde (inclusive)" error={errors.dateFrom}>
        <input {...buildErrorInputProps('dateFrom', errors)} type="date" value={filters.dateFrom} onChange={e => onUpdate('dateFrom', e.target.value)} className={INVENTORY_CONTROL_CLASS} />
      </FilterField>
      <FilterField id="inventory-dateTo" label="Hasta (inclusive)" error={errors.dateTo}>
        <input {...buildErrorInputProps('dateTo', errors)} type="date" value={filters.dateTo} onChange={e => onUpdate('dateTo', e.target.value)} className={INVENTORY_CONTROL_CLASS} />
      </FilterField>
      <FilterField id="inventory-quantityFrom" label="Cantidad mínima" error={errors.quantityFrom}>
        <input {...buildErrorInputProps('quantityFrom', errors)} type="number" min={0} step={1} value={filters.quantityFrom} onChange={e => onUpdate('quantityFrom', e.target.value)} placeholder="Sin mínimo" className={INVENTORY_CONTROL_CLASS} />
      </FilterField>
      <FilterField id="inventory-quantityTo" label="Cantidad máxima" error={errors.quantityTo}>
        <input {...buildErrorInputProps('quantityTo', errors)} type="number" min={0} step={1} value={filters.quantityTo} onChange={e => onUpdate('quantityTo', e.target.value)} placeholder="Sin máximo" className={INVENTORY_CONTROL_CLASS} />
      </FilterField>
    </div>
  );
}

export interface InventarioFiltersPanelProps {
  disabled: boolean;
  filters: InventoryFilters;
  errors: InventoryFilterErrors;
  activeFilters: boolean;
  showAdvanced: boolean;
  warehouses: InventoryWarehouse[];
  styles: string[];
  containers: string[];
  states: string[];
  onToggleAdvanced: () => void;
  onUpdate: <K extends keyof InventoryFilters>(key: K, value: InventoryFilters[K]) => void;
  onReset: () => void;
}

const isResetDisabled = (filters: InventoryFilters, activeFilters: boolean): boolean => {
  if (activeFilters) return false;
  return filters.sortBy === 'vencimiento' && filters.dateField === 'fechaEnvasado';
};

export function InventarioFiltersPanel({
  disabled,
  filters,
  errors,
  activeFilters,
  showAdvanced,
  warehouses,
  styles,
  containers,
  states,
  onToggleAdvanced,
  onUpdate,
  onReset,
}: InventarioFiltersPanelProps) {
  return (
    <>
      <fieldset disabled={disabled}>
        <legend className="sr-only">Filtros del inventario</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <FilterField id="inventory-search" label="Buscar">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-3.5 text-gray-500" />
              <input
                id="inventory-search"
                type="search"
                value={filters.search}
                onChange={e => onUpdate('search', e.target.value)}
                placeholder="Lote, pallet o cerveza…"
                className={`${INVENTORY_CONTROL_CLASS} pl-9`}
              />
            </div>
          </FilterField>
          <FilterField id="inventory-warehouse" label="Bodega / almacén">
            <select id="inventory-warehouse" value={filters.warehouse} onChange={e => onUpdate('warehouse', e.target.value)} className={INVENTORY_CONTROL_CLASS}>
              <option value="">Todas las bodegas</option>
              {warehouses.map(warehouse => (
                <option key={warehouse.idBodega} value={warehouse.idBodega}>{warehouse.nombre}</option>
              ))}
            </select>
          </FilterField>
          <FilterField id="inventory-style" label="Cerveza">
            <select id="inventory-style" value={filters.style} onChange={e => onUpdate('style', e.target.value)} className={INVENTORY_CONTROL_CLASS}>
              <option value="">Todas las cervezas</option>
              {styles.map(style => <option key={style}>{style}</option>)}
            </select>
          </FilterField>
          <FilterField id="inventory-container" label="Envase">
            <select id="inventory-container" value={filters.envase} onChange={e => onUpdate('envase', e.target.value)} className={INVENTORY_CONTROL_CLASS}>
              <option value="">Todos los envases</option>
              {containers.map(container => <option key={container}>{container}</option>)}
            </select>
          </FilterField>
        </div>

        <div className="flex items-center flex-wrap gap-2 mt-3">
          <button
            onClick={onToggleAdvanced}
            aria-expanded={showAdvanced}
            aria-controls="inventory-advanced"
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-sm text-gray-300 border border-[#3a3a3a] hover:text-amber-400"
          >
            <SlidersHorizontal size={14} />
            Filtros avanzados
            <ChevronDown size={14} className={showAdvanced ? 'rotate-180' : ''} />
            {activeFilters && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" aria-label="Hay filtros activos" />}
          </button>
          <button
            onClick={onReset}
            disabled={isResetDisabled(filters, activeFilters)}
            className="flex items-center gap-1.5 px-3 py-2.5 text-gray-300 border border-[#3a3a3a] rounded-xl text-sm hover:text-white disabled:opacity-40"
          >
            <X size={14} />
            Limpiar filtros
          </button>
          <div className="flex items-center gap-2 sm:ml-auto">
            <label htmlFor="inventory-sort" className="text-xs text-gray-400">Ordenar</label>
            <select
              id="inventory-sort"
              value={filters.sortBy}
              onChange={e => onUpdate('sortBy', e.target.value as InventoryFilters['sortBy'])}
              className={INVENTORY_CONTROL_CLASS}
            >
              <option value="vencimiento">Por vencimiento</option>
              <option value="fecha">Por {DATE_LABELS[filters.dateField].toLowerCase()}</option>
              <option value="lote">Por lote</option>
              <option value="cantidad">Mayor cantidad</option>
              <option value="id">Por identificador</option>
            </select>
          </div>
        </div>

        {showAdvanced && (
          <AdvancedFiltersGrid filters={filters} errors={errors} states={states} onUpdate={onUpdate} />
        )}
      </fieldset>
      {activeFilters && !showAdvanced && (
        <p className="text-amber-300 text-xs mt-2">
          Hay filtros activos. Puedes revisarlos en Filtros avanzados o limpiarlos.
        </p>
      )}
    </>
  );
}
