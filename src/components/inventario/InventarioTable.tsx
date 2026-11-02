'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { Search, MapPin, Truck, Eye, SlidersHorizontal, ChevronDown, X, RefreshCw, Loader2 } from 'lucide-react';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { useInventory } from '@/hooks/useInventory';
import { useApp } from '@/components/layout/AppProvider';
import type { CompleteInventoryRow, InventoryWarehouseType } from '@/lib/account-inventory-api';
import {
  DEFAULT_INVENTORY_FILTERS, filterInventory, hasInventoryFilters, inventoryContainerType,
  validateInventoryFilters, type EnrichedInventoryRow, type InventoryDateField, type InventoryFilters,
} from '@/lib/inventory-filters';
import { fifoLabel } from '@/lib/fifo';

const EMPTY_ROWS: CompleteInventoryRow[] = [];
const locationLabels: Record<InventoryWarehouseType, string> = { CAMARA_FRIO_1: 'Cámara principal', PATIO: 'Patio', CAMARA_FRIO_2: 'Bodega 2' };
const stateLabels: Record<string, string> = { PATIO: 'En patio', EN_CAMARA: 'En cámara', EN_CAMION: 'En camión', DESPACHADO: 'Despachado', ENTREGADO: 'Entregado', RESERVADO: 'Reservado' };
const dateLabels: Record<InventoryDateField, string> = { fechaEnvasado: 'Envasado', fechaIngreso: 'Ingreso', vencimiento: 'Vencimiento' };
const controlClass = 'w-full bg-[#0f0f0f] border border-[#3a3a3a] rounded-xl px-3 py-2.5 text-white text-sm focus:border-amber-500 focus:outline-none disabled:opacity-50 [color-scheme:dark]';
const formatDate = (value: string) => new Date(value.slice(0, 10) + 'T00:00:00Z').toLocaleDateString('es-CL', { timeZone: 'UTC' });

function FilterField({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return <div className="min-w-0">
    <label htmlFor={id} className="block text-gray-400 text-xs mb-1.5">{label}</label>
    {children}
    {error && <p id={id + '-error'} className="text-red-400 text-xs mt-1.5">{error}</p>}
  </div>;
}

function ExpirationBadge({ row }: { row: EnrichedInventoryRow }) {
  if (row.fifo === null || row.dias === null) return <span className="text-xs text-gray-400">Sin vencimiento</span>;
  const colors = {
    critico: 'bg-red-500/15 text-red-300 border-red-500/30',
    preventivo: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    activo: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  }[row.fifo];
  const label = row.dias < 0 ? 'Vencido hace ' + Math.abs(row.dias) + ' días' : row.dias === 0 ? 'Vence hoy' : fifoLabel(row.fifo) + ' · ' + row.dias + ' días';
  return <span className={'inline-block px-2 py-1 rounded border text-xs ' + colors}>{label}</span>;
}

export function InventarioTable() {
  const { badge } = useColoresCerveza();
  const { pallets: cameraPallets, verEnCamara, despacharPallet, sessionReady, isLoggedIn } = useApp();
  const { data, error, isLoading, isValidating, mutate } = useInventory(sessionReady && isLoggedIn);
  const [filters, setFilters] = useState<InventoryFilters>({ ...DEFAULT_INVENTORY_FILTERS });
  const [showAdvanced, setShowAdvanced] = useState(false);
  const rows = data?.rows ?? EMPTY_ROWS;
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
  const update = <K extends keyof InventoryFilters>(key: K, value: InventoryFilters[K]) => setFilters(current => ({ ...current, [key]: value }));
  const reset = () => setFilters({ ...DEFAULT_INVENTORY_FILTERS });
  const refresh = () => { void mutate().catch(() => undefined); };
  const inputProps = (key: keyof typeof errors) => ({
    id: 'inventory-' + key, 'aria-invalid': Boolean(errors[key]),
    'aria-describedby': errors[key] ? 'inventory-' + key + '-error' : undefined,
  });

  const summary = [
    { label: 'Total pallets', value: rows.length },
    ...(['CAMARA_FRIO_1', 'PATIO', 'CAMARA_FRIO_2'] as const).map(type => ({
      label: locationLabels[type], value: rows.filter(row => row.tipoBodega === type).length,
    })),
    { label: 'Cantidad total', value: rows.reduce((sum, row) => sum + row.cantidad, 0) },
  ];
  const missingLocations = data ? (Object.keys(locationLabels) as InventoryWarehouseType[])
    .filter(type => !data.warehouses.some(warehouse => warehouse.tipo === type)) : [];

  const actions = (row: CompleteInventoryRow) => {
    const pallet = cameraById.get(row.id);
    if (row.tipoBodega !== 'CAMARA_FRIO_1' || row.estado !== 'EN_CAMARA' || !pallet || pallet.estado !== 'En Cámara') return null;
    return <div className="flex items-center gap-2">
      <button onClick={() => verEnCamara(pallet)} title="Ver en Cámara" aria-label={'Ver pallet ' + row.id + ' en Cámara'}
        className="p-2.5 rounded-lg border border-[#3a3a3a] text-gray-300 hover:text-white hover:bg-[#2a2a2a]"><Eye size={16} /></button>
      <button onClick={() => despacharPallet(pallet)} title="Despachar" aria-label={'Despachar pallet ' + row.id}
        className="p-2.5 rounded-lg border border-amber-600/30 text-amber-400 hover:bg-amber-500/10"><Truck size={16} /></button>
    </div>;
  };

  return (
    <div className="h-full flex flex-col overflow-y-auto">
      <div className="px-4 sm:px-8 pt-5 sm:pt-8 pb-4 border-b border-[#2a2a2a] flex-shrink-0">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h2 className="text-white text-xl sm:text-2xl font-semibold mb-1 uppercase tracking-wider" style={{ fontFamily: "'Playfair Display', Didot, Georgia, serif" }}>Inventario</h2>
            <p className="text-gray-400 text-sm">Cámara principal, Patio y Bodega 2</p>
          </div>
          <button onClick={refresh} disabled={isValidating || !sessionReady || !isLoggedIn}
            className="flex items-center gap-2 p-3 rounded-xl border border-[#3a3a3a] text-gray-300 hover:text-white disabled:opacity-40" aria-label="Actualizar inventario">
            <RefreshCw size={17} className={isValidating ? 'animate-spin' : ''} /><span className="hidden sm:inline text-sm">Actualizar</span>
          </button>
        </div>

        <p className="text-xs text-gray-500 mb-2">Resumen de todas las ubicaciones</p>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-5">
          {summary.map(item => <div key={item.label} className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-3 sm:p-4">
            <p className="text-gray-500 text-xs mb-1">{item.label}</p>
            <p className="text-white text-xl sm:text-2xl font-bold">{data ? item.value : '—'}</p>
          </div>)}
        </div>

        <fieldset disabled={!data}>
          <legend className="sr-only">Filtros del inventario</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            <FilterField id="inventory-search" label="Buscar">
              <div className="relative"><Search size={15} className="absolute left-3 top-3.5 text-gray-500" />
                <input id="inventory-search" type="search" value={filters.search} onChange={e => update('search', e.target.value)} placeholder="Lote, pallet o cerveza…" className={controlClass + ' pl-9'} />
              </div>
            </FilterField>
            <FilterField id="inventory-warehouse" label="Bodega / almacén">
              <select id="inventory-warehouse" value={filters.warehouse} onChange={e => update('warehouse', e.target.value)} className={controlClass}>
                <option value="">Todas las bodegas</option>
                {data?.warehouses.map(warehouse => <option key={warehouse.idBodega} value={warehouse.idBodega}>{warehouse.nombre}</option>)}
              </select>
            </FilterField>
            <FilterField id="inventory-style" label="Cerveza">
              <select id="inventory-style" value={filters.style} onChange={e => update('style', e.target.value)} className={controlClass}>
                <option value="">Todas las cervezas</option>{styles.map(style => <option key={style}>{style}</option>)}
              </select>
            </FilterField>
            <FilterField id="inventory-container" label="Envase">
              <select id="inventory-container" value={filters.envase} onChange={e => update('envase', e.target.value)} className={controlClass}>
                <option value="">Todos los envases</option>{containers.map(container => <option key={container}>{container}</option>)}
              </select>
            </FilterField>
          </div>
          <div className="flex items-center flex-wrap gap-2 mt-3">
            <button onClick={() => setShowAdvanced(current => !current)} aria-expanded={showAdvanced} aria-controls="inventory-advanced"
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-sm text-gray-300 border border-[#3a3a3a] hover:text-amber-400">
              <SlidersHorizontal size={14} />Filtros avanzados<ChevronDown size={14} className={showAdvanced ? 'rotate-180' : ''} />
              {activeFilters && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" aria-label="Hay filtros activos" />}
            </button>
            <button onClick={reset} disabled={!activeFilters && filters.sortBy === 'vencimiento' && filters.dateField === 'fechaEnvasado'}
              className="flex items-center gap-1.5 px-3 py-2.5 text-gray-300 border border-[#3a3a3a] rounded-xl text-sm hover:text-white disabled:opacity-40">
              <X size={14} />Limpiar filtros
            </button>
            <div className="flex items-center gap-2 sm:ml-auto">
              <label htmlFor="inventory-sort" className="text-xs text-gray-400">Ordenar</label>
              <select id="inventory-sort" value={filters.sortBy} onChange={e => update('sortBy', e.target.value as InventoryFilters['sortBy'])} className={controlClass}>
                <option value="vencimiento">Por vencimiento</option><option value="fecha">Por {dateLabels[filters.dateField].toLowerCase()}</option>
                <option value="lote">Por lote</option><option value="cantidad">Mayor cantidad</option><option value="id">Por identificador</option>
              </select>
            </div>
          </div>

          {showAdvanced && <div id="inventory-advanced" className="mt-3 p-3 sm:p-4 rounded-xl bg-[#171717] border border-[#2a2a2a] grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            <FilterField id="inventory-palletId" label="Identificador exacto del pallet" error={errors.palletId}>
              <input {...inputProps('palletId')} type="number" min={1} step={1} value={filters.palletId} onChange={e => update('palletId', e.target.value)} placeholder="Ej. 123" className={controlClass} />
            </FilterField>
            <FilterField id="inventory-state" label="Estado">
              <select id="inventory-state" value={filters.state} onChange={e => update('state', e.target.value)} className={controlClass}>
                <option value="">Todos los estados</option>{states.map(state => <option key={state} value={state}>{stateLabels[state] ?? state}</option>)}
              </select>
            </FilterField>
            <FilterField id="inventory-fifo" label="Nivel de vencimiento">
              <select id="inventory-fifo" value={filters.fifo} onChange={e => update('fifo', e.target.value as InventoryFilters['fifo'])} className={controlClass}>
                <option value="">Todos los niveles</option><option value="critico">Crítico</option><option value="preventivo">Preventivo</option><option value="activo">Óptimo</option>
              </select>
            </FilterField>
            <FilterField id="inventory-date-field" label="Fecha para filtrar y ordenar">
              <select id="inventory-date-field" value={filters.dateField} onChange={e => update('dateField', e.target.value as InventoryDateField)} className={controlClass}>
                {Object.entries(dateLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </FilterField>
            <FilterField id="inventory-dateFrom" label="Desde (inclusive)" error={errors.dateFrom}>
              <input {...inputProps('dateFrom')} type="date" value={filters.dateFrom} onChange={e => update('dateFrom', e.target.value)} className={controlClass} />
            </FilterField>
            <FilterField id="inventory-dateTo" label="Hasta (inclusive)" error={errors.dateTo}>
              <input {...inputProps('dateTo')} type="date" value={filters.dateTo} onChange={e => update('dateTo', e.target.value)} className={controlClass} />
            </FilterField>
            <FilterField id="inventory-quantityFrom" label="Cantidad mínima" error={errors.quantityFrom}>
              <input {...inputProps('quantityFrom')} type="number" min={0} step={1} value={filters.quantityFrom} onChange={e => update('quantityFrom', e.target.value)} placeholder="Sin mínimo" className={controlClass} />
            </FilterField>
            <FilterField id="inventory-quantityTo" label="Cantidad máxima" error={errors.quantityTo}>
              <input {...inputProps('quantityTo')} type="number" min={0} step={1} value={filters.quantityTo} onChange={e => update('quantityTo', e.target.value)} placeholder="Sin máximo" className={controlClass} />
            </FilterField>
          </div>}
        </fieldset>
        {activeFilters && !showAdvanced && <p className="text-amber-300 text-xs mt-2">Hay filtros activos. Puedes revisarlos en Filtros avanzados o limpiarlos.</p>}
        <p role="status" aria-live="polite" className="text-gray-400 text-sm mt-3">
          {data && !invalidFilters ? filtered.length + ' de ' + rows.length + ' pallets · Cantidad en resultados: ' + filtered.reduce((sum, row) => sum + row.cantidad, 0) : invalidFilters ? 'Corrige los filtros para consultar los resultados.' : 'Esperando inventario…'}
        </p>
      </div>

      <div className="flex-1 min-h-[240px] overflow-auto" aria-busy={isValidating}>
        {error && <div role="alert" className="m-4 sm:mx-8 p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 text-sm">
          <p>{error instanceof Error ? error.message : 'No se pudo cargar el inventario.'}</p>
          {data && <p className="mt-1">Se muestran los últimos datos disponibles.</p>}
          <button onClick={refresh} disabled={isValidating} className="mt-2 underline disabled:opacity-40">Reintentar</button>
        </div>}
        {missingLocations.length > 0 && <p role="status" className="m-4 sm:mx-8 p-3 text-sm text-amber-300 border border-amber-500/30 rounded-xl">
          Ubicaciones pendientes de configurar: {missingLocations.map(type => locationLabels[type]).join(', ')}.
        </p>}
        {loading && !data ? <p role="status" className="flex justify-center items-center gap-2 p-12 text-gray-400"><Loader2 size={20} className="animate-spin" />Cargando inventario…</p>
          : data && invalidFilters ? <p role="alert" className="text-center p-12 text-amber-300">Revisa los rangos o el identificador indicados en Filtros avanzados.</p>
          : data && !filtered.length ? <div className="text-center p-12 text-gray-400"><Search size={36} className="mx-auto mb-3 text-gray-600" />
            <p>{!rows.length ? 'No hay pallets registrados en las ubicaciones configuradas.' : 'Sin resultados para estos filtros.'}</p>
            {activeFilters && <button onClick={reset} className="mt-3 text-amber-400 underline">Limpiar filtros</button>}
          </div>
          : data && <>
            <div className="sm:hidden p-4 space-y-3">
              {filtered.map(row => <article key={row.id} className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
                <div className="flex justify-between items-start gap-3 mb-3">
                  <div><p className="text-white font-semibold">#{row.id} · {row.lote}</p><span style={badge(row.cerveza)} className="inline-block px-2 py-0.5 rounded-lg border text-xs mt-1">{row.cerveza}</span></div>
                  <ExpirationBadge row={row} />
                </div>
                <p className="flex items-center gap-1.5 text-gray-300 text-sm mb-3"><MapPin size={13} />{row.bodega} · {row.posicion}</p>
                <dl className="grid grid-cols-2 gap-3 text-xs text-gray-300">
                  {[
                    ['Envase', row.envase], ['Cantidad', row.cantidad], ['Estado', stateLabels[row.estado] ?? row.estado],
                    ['Envasado', formatDate(row.fechaEnvasado)], ['Ingreso', formatDate(row.fechaIngreso)], ['Vencimiento', formatDate(row.vencimiento)],
                  ].map(([label, value]) => <div key={label}><dt className="text-gray-500 mb-1">{label}</dt><dd>{value}</dd></div>)}
                </dl>
                {!row.envaseActivo && <p className="text-xs text-gray-500 mt-2">Tipo de envase inactivo</p>}
                {row.tipoBodega === 'CAMARA_FRIO_1' && <div className="mt-3">{actions(row)}</div>}
              </article>)}
            </div>
            <table className="hidden sm:table w-full text-sm">
              <thead className="sticky top-0 bg-[#141414] border-b border-[#2a2a2a] z-10"><tr>
                {['Pallet', 'Lote / Cerveza', 'Envase', 'Bodega / Posición', 'Cantidad', 'Envasado', 'Ingreso', 'Vencimiento', 'Estado', 'Acciones'].map(label =>
                  <th key={label} scope="col" className="px-4 py-3 text-left text-xs text-gray-500 font-medium uppercase whitespace-nowrap">{label}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-[#1e1e1e]">
                {filtered.map(row => <tr key={row.id} className="hover:bg-[#1e1e1e] text-gray-300">
                  <td className="px-4 py-3.5 text-white font-semibold">#{row.id}</td>
                  <td className="px-4 py-3.5"><p className="text-white font-semibold mb-1.5">{row.lote}</p><span style={badge(row.cerveza)} className="px-2 py-0.5 rounded-lg border text-xs">{row.cerveza}</span></td>
                  <td className="px-4 py-3.5">{row.envase}{!row.envaseActivo && <span className="block text-xs text-gray-500">Tipo inactivo</span>}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap"><p>{row.bodega}</p><p className="text-xs text-gray-500 mt-1">{row.posicion}</p></td>
                  <td className="px-4 py-3.5">{row.cantidad}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap">{formatDate(row.fechaEnvasado)}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap">{formatDate(row.fechaIngreso)}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap"><p className="mb-1">{formatDate(row.vencimiento)}</p><ExpirationBadge row={row} /></td>
                  <td className="px-4 py-3.5 whitespace-nowrap">{stateLabels[row.estado] ?? row.estado}</td>
                  <td className="px-4 py-3.5">{actions(row)}</td>
                </tr>)}
              </tbody>
            </table>
          </>}
      </div>
    </div>
  );
}
