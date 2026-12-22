'use client';

import type React from 'react';
import { Eye, Loader2, MapPin, Search, Truck } from 'lucide-react';
import type { CompleteInventoryRow } from '@/lib/account-inventory-api';
import type { EnrichedInventoryRow } from '@/lib/inventory-filters';
import type { Pallet } from '@/lib/types';
import { fifoLabel } from '@/lib/fifo';
import { INVENTORY_STATE_LABELS } from './InventarioFiltersPanel';

const FIFO_BADGE_COLORS = {
  critico: 'bg-red-500/15 text-red-300 border-red-500/30',
  preventivo: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  activo: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
};

const formatInventoryDate = (value: string): string =>
  new Date(`${value.slice(0, 10)}T00:00:00Z`).toLocaleDateString('es-CL', { timeZone: 'UTC' });

const formatExpirationLabel = (row: EnrichedInventoryRow): string => {
  if (row.dias === null || row.fifo === null) return 'Sin vencimiento';
  if (row.dias < 0) return `Vencido hace ${Math.abs(row.dias)} días`;
  if (row.dias === 0) return 'Vence hoy';
  return `${fifoLabel(row.fifo)} · ${row.dias} días`;
};

function ExpirationBadge({ row }: { row: EnrichedInventoryRow }) {
  if (row.fifo === null || row.dias === null) {
    return <span className="text-xs text-gray-400">Sin vencimiento</span>;
  }
  return (
    <span className={`inline-block px-2 py-1 rounded border text-xs ${FIFO_BADGE_COLORS[row.fifo]}`}>
      {formatExpirationLabel(row)}
    </span>
  );
}

interface RowActionsProps {
  row: CompleteInventoryRow;
  cameraById: Map<number, Pallet>;
  onVerEnCamara: (pallet: Pallet) => void;
  onDespachar: (pallet: Pallet) => void;
}

const getAvailableCameraPallet = (row: CompleteInventoryRow, cameraById: Map<number, Pallet>): Pallet | null => {
  if (row.tipoBodega !== 'CAMARA_FRIO_1' || row.estado !== 'EN_CAMARA') return null;
  const pallet = cameraById.get(row.id);
  return pallet && pallet.estado === 'En Cámara' ? pallet : null;
};

function RowActions({ row, cameraById, onVerEnCamara, onDespachar }: RowActionsProps) {
  const pallet = getAvailableCameraPallet(row, cameraById);
  if (!pallet) return null;

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => onVerEnCamara(pallet)}
        title="Ver en Cámara"
        aria-label={`Ver pallet ${row.id} en Cámara`}
        className="p-2.5 rounded-lg border border-[#3a3a3a] text-gray-300 hover:text-white hover:bg-[#2a2a2a]"
      >
        <Eye size={16} />
      </button>
      <button
        onClick={() => onDespachar(pallet)}
        title="Despachar"
        aria-label={`Despachar pallet ${row.id}`}
        className="p-2.5 rounded-lg border border-amber-600/30 text-amber-400 hover:bg-amber-500/10"
      >
        <Truck size={16} />
      </button>
    </div>
  );
}

interface ResultsListProps {
  filtered: EnrichedInventoryRow[];
  cameraById: Map<number, Pallet>;
  badge: (estilo: string) => React.CSSProperties;
  onVerEnCamara: (pallet: Pallet) => void;
  onDespachar: (pallet: Pallet) => void;
}

function MobileInventoryCards({ filtered, cameraById, badge, onVerEnCamara, onDespachar }: ResultsListProps) {
  return (
    <div className="sm:hidden p-4 space-y-3">
      {filtered.map(row => {
        const fields: Array<[string, string | number]> = [
          ['Envase', row.envase],
          ['Cantidad', row.cantidad],
          ['Estado', INVENTORY_STATE_LABELS[row.estado] ?? row.estado],
          ['Envasado', formatInventoryDate(row.fechaEnvasado)],
          ['Ingreso', formatInventoryDate(row.fechaIngreso)],
          ['Vencimiento', formatInventoryDate(row.vencimiento)],
        ];

        return (
          <article key={row.id} className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
            <div className="flex justify-between items-start gap-3 mb-3">
              <div>
                <p className="text-white font-semibold">#{row.id} · {row.lote}</p>
                <span style={badge(row.cerveza)} className="inline-block px-2 py-0.5 rounded-lg border text-xs mt-1">
                  {row.cerveza}
                </span>
              </div>
              <ExpirationBadge row={row} />
            </div>
            <p className="flex items-center gap-1.5 text-gray-300 text-sm mb-3">
              <MapPin size={13} />
              {row.bodega} · {row.posicion}
            </p>
            <dl className="grid grid-cols-2 gap-3 text-xs text-gray-300">
              {fields.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-gray-500 mb-1">{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            {!row.envaseActivo && <p className="text-xs text-gray-500 mt-2">Tipo de envase inactivo</p>}
            {row.tipoBodega === 'CAMARA_FRIO_1' && (
              <div className="mt-3">
                <RowActions row={row} cameraById={cameraById} onVerEnCamara={onVerEnCamara} onDespachar={onDespachar} />
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

const TABLE_HEADERS = [
  'Pallet', 'Lote / Cerveza', 'Envase', 'Bodega / Posición', 'Cantidad',
  'Envasado', 'Ingreso', 'Vencimiento', 'Estado', 'Acciones',
];

function DesktopInventoryTable({ filtered, cameraById, badge, onVerEnCamara, onDespachar }: ResultsListProps) {
  return (
    <table className="hidden sm:table w-full text-sm">
      <thead className="sticky top-0 bg-[#141414] border-b border-[#2a2a2a] z-10">
        <tr>
          {TABLE_HEADERS.map(label => (
            <th key={label} scope="col" className="px-4 py-3 text-left text-xs text-gray-500 font-medium uppercase whitespace-nowrap">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-[#1e1e1e]">
        {filtered.map(row => (
          <tr key={row.id} className="hover:bg-[#1e1e1e] text-gray-300">
            <td className="px-4 py-3.5 text-white font-semibold">#{row.id}</td>
            <td className="px-4 py-3.5">
              <p className="text-white font-semibold mb-1.5">{row.lote}</p>
              <span style={badge(row.cerveza)} className="px-2 py-0.5 rounded-lg border text-xs">{row.cerveza}</span>
            </td>
            <td className="px-4 py-3.5">
              {row.envase}
              {!row.envaseActivo && <span className="block text-xs text-gray-500">Tipo inactivo</span>}
            </td>
            <td className="px-4 py-3.5 whitespace-nowrap">
              <p>{row.bodega}</p>
              <p className="text-xs text-gray-500 mt-1">{row.posicion}</p>
            </td>
            <td className="px-4 py-3.5">{row.cantidad}</td>
            <td className="px-4 py-3.5 whitespace-nowrap">{formatInventoryDate(row.fechaEnvasado)}</td>
            <td className="px-4 py-3.5 whitespace-nowrap">{formatInventoryDate(row.fechaIngreso)}</td>
            <td className="px-4 py-3.5 whitespace-nowrap">
              <p className="mb-1">{formatInventoryDate(row.vencimiento)}</p>
              <ExpirationBadge row={row} />
            </td>
            <td className="px-4 py-3.5 whitespace-nowrap">{INVENTORY_STATE_LABELS[row.estado] ?? row.estado}</td>
            <td className="px-4 py-3.5">
              <RowActions row={row} cameraById={cameraById} onVerEnCamara={onVerEnCamara} onDespachar={onDespachar} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export interface InventarioResultsBodyProps extends ResultsListProps {
  hasData: boolean;
  loading: boolean;
  invalidFilters: boolean;
  totalRows: number;
  activeFilters: boolean;
  onReset: () => void;
}

export function InventarioResultsBody({
  hasData,
  loading,
  invalidFilters,
  totalRows,
  activeFilters,
  filtered,
  cameraById,
  badge,
  onVerEnCamara,
  onDespachar,
  onReset,
}: InventarioResultsBodyProps) {
  if (loading && !hasData) {
    return (
      <p role="status" className="flex justify-center items-center gap-2 p-12 text-gray-400">
        <Loader2 size={20} className="animate-spin" />
        Cargando inventario…
      </p>
    );
  }
  if (!hasData) return null;
  if (invalidFilters) {
    return (
      <p role="alert" className="text-center p-12 text-amber-300">
        Revisa los rangos o el identificador indicados en Filtros avanzados.
      </p>
    );
  }
  if (!filtered.length) {
    const emptyMsg = totalRows === 0
      ? 'No hay pallets registrados en las ubicaciones configuradas.'
      : 'Sin resultados para estos filtros.';
    return (
      <div className="text-center p-12 text-gray-400">
        <Search size={36} className="mx-auto mb-3 text-gray-600" />
        <p>{emptyMsg}</p>
        {activeFilters && <button onClick={onReset} className="mt-3 text-amber-400 underline">Limpiar filtros</button>}
      </div>
    );
  }

  return (
    <>
      <MobileInventoryCards filtered={filtered} cameraById={cameraById} badge={badge} onVerEnCamara={onVerEnCamara} onDespachar={onDespachar} />
      <DesktopInventoryTable filtered={filtered} cameraById={cameraById} badge={badge} onVerEnCamara={onVerEnCamara} onDespachar={onDespachar} />
    </>
  );
}
