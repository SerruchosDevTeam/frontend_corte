'use client';

import type React from 'react';
import { useCallback, useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { ArrowRight, Eye, Fence, Loader2, Plus, RefreshCw, Search, Warehouse } from 'lucide-react';
import { EditarPalletButton } from '@/components/pallets/EditarPalletButton';
import { EliminarPalletButton } from '@/components/pallets/EliminarPalletButton';
import { NuevoIngresoPatioModal } from '@/components/pallets/NuevoIngresoPatioModal';
import { BotonTraspasos } from '@/components/traspasos/BotonTraspasos';
import { TraspasosModal } from '@/components/traspasos/TraspasosModal';
import { locationInventory, type InventoryRow } from '@/lib/account-inventory-api';
import { ACTIVIDAD_KEY } from '@/hooks/useActividad';
import { useApp } from '@/components/layout/AppProvider';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { usePalletPermissions } from '@/hooks/usePalletPermissions';
import { calcularVencimiento } from '@/lib/vencimiento';
import { fifoLabel } from '@/lib/fifo';
import { envaseIcon } from '@/lib/envase-icon';
import { DetallePalletPatio } from './DetallePalletPatio';

type LocationKind = 'patio' | 'bodega-2';

const ESTADOS_LABEL: Record<string, string> = {
  PATIO: 'En patio',
  EN_CAMARA: 'En cámara',
  EN_CAMION: 'En camión',
  DESPACHADO: 'Despachado',
  ENTREGADO: 'Entregado',
  RESERVADO: 'Reservado',
};

const ESTADO_COLORES: Record<string, string> = {
  PATIO: 'bg-amber-500/20 text-amber-400',
  EN_CAMARA: 'bg-blue-500/20 text-blue-400',
  EN_CAMION: 'bg-amber-500/20 text-amber-400',
  RESERVADO: 'bg-purple-500/20 text-purple-400',
  DESPACHADO: 'bg-gray-500/20 text-gray-400',
  ENTREGADO: 'bg-gray-500/20 text-gray-400',
};

const FIFO_COLORES = {
  critico: 'bg-red-500/20 text-red-400 border-red-500/30',
  preventivo: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  activo: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
};

const PATIO_HEADERS = [
  'Pallet', 'Lote', 'Cerveza', 'Envase', 'Cantidad', 'Estado',
  'Envasado', 'Vencimiento', 'Editar', 'Detalles', 'Eliminar', 'Traslado',
];

const BODEGA2_HEADERS = [
  'Pallet', 'Lote', 'Cerveza', 'Envase', 'Cantidad', 'Ubicación', 'Estado', 'Vencimiento', 'Acciones',
];

const STICKY_ACTIONS_CLASS =
  'sticky right-0 bg-[#0f0f0f] group-hover:bg-[#1e1e1e] shadow-[-8px_0_8px_-8px_rgba(0,0,0,0.8)]';

const formatUtcDate = (row: { value?: string }): string =>
  (row.value ? new Date(row.value).toLocaleDateString('es-CL', { timeZone: 'UTC' }) : '—');

interface LocationFilterInput {
  rows: InventoryRow[];
  search: string;
  envase: string;
  sort: string;
}

const compareLocationRows = (a: InventoryRow, b: InventoryRow, criteria: LocationFilterInput): number => {
  if (criteria.sort === 'cantidad') return b.cantidad - a.cantidad;
  if (criteria.sort === 'fecha') return a.fechaIngreso.localeCompare(b.fechaIngreso);
  return a.lote.localeCompare(b.lote);
};

const filterLocationRows = (criteria: LocationFilterInput): InventoryRow[] => {
  const query = criteria.search.trim().toLowerCase();
  return criteria.rows
    .filter(row => {
      if (criteria.envase && row.envase !== criteria.envase) return false;
      const fields = [row.lote, row.envase, row.cerveza, String(row.id)];
      return fields.some(text => text.toLowerCase().includes(query));
    })
    .sort((a, b) => compareLocationRows(a, b, criteria));
};

interface UbicacionHeaderProps {
  title: string;
  isPatio: boolean;
  rows: InventoryRow[];
  isLoading: boolean;
  hasError: boolean;
  isValidating: boolean;
  canRegisterPatio: boolean;
  search: string;
  envase: string;
  sort: string;
  onSearchChange: (value: string) => void;
  onEnvaseChange: (value: string) => void;
  onSortChange: (value: string) => void;
  onOpenIngreso: () => void;
  onRefresh: () => void;
}

function UbicacionHeader({
  title,
  isPatio,
  rows,
  isLoading,
  hasError,
  isValidating,
  canRegisterPatio,
  search,
  envase,
  sort,
  onSearchChange,
  onEnvaseChange,
  onSortChange,
  onOpenIngreso,
  onRefresh,
}: UbicacionHeaderProps) {
  const summaryStats: Array<[string, number]> = [
    ['Pallets', rows.length],
    ['Tipos de envase', new Set(rows.map(row => row.envase)).size],
    ['Cantidad en ubicación', rows.reduce((sum, row) => sum + row.cantidad, 0)],
  ];
  const envaseOptions = Array.from(new Set(rows.map(row => row.envase))).sort();

  return (
    <div className="px-4 sm:px-8 pt-5 sm:pt-8 pb-4 border-b border-[#2a2a2a]">
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-600/20 border border-amber-500/40 flex items-center justify-center flex-shrink-0">
              {isPatio
                ? <Fence size={20} className="text-amber-400" aria-hidden="true" />
                : <Warehouse size={20} className="text-amber-400" aria-hidden="true" />}
            </div>
            <h1 className="text-white text-xl sm:text-2xl font-semibold uppercase tracking-wider" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
              {title}
            </h1>
          </div>
          <p className="text-gray-400 text-sm mt-1">Inventario y tipos de envase por ubicación</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {isPatio && <BotonTraspasos origenInicial="PATIO" />}
          {canRegisterPatio && (
            <button type="button" onClick={onOpenIngreso} className="flex items-center justify-center gap-2 min-h-12 px-4 py-2.5 text-white rounded-xl font-semibold text-sm transition-colors btn-golden">
              <Plus size={16} />
              Nuevo ingreso
            </button>
          )}
          <button onClick={onRefresh} disabled={isValidating} aria-label="Actualizar inventario" className="p-3 rounded-xl border border-[#2a2a2a] text-gray-400 hover:text-white disabled:opacity-40">
            <RefreshCw size={18} className={isValidating ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
        {summaryStats.map(([label, value]) => (
          <div key={label} className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-4">
            <p className="text-gray-500 text-xs mb-1">{label}</p>
            <p className="text-white text-2xl font-bold">{isLoading || hasError ? '—' : value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-4 text-gray-500" />
          <input
            aria-label="Buscar inventario"
            placeholder="Buscar lote, cerveza o envase…"
            value={search}
            onChange={e => onSearchChange(e.target.value)}
            className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl pl-9 pr-3 py-3 text-white text-sm focus:border-amber-500 focus:outline-none"
          />
        </div>
        <select aria-label="Filtrar por envase" value={envase} onChange={e => onEnvaseChange(e.target.value)} className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-3 py-3 text-white text-sm">
          <option value="">Todos los envases</option>
          {envaseOptions.map(value => <option key={value}>{value}</option>)}
        </select>
        <select aria-label="Ordenar inventario" value={sort} onChange={e => onSortChange(e.target.value)} className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-3 py-3 text-white text-sm">
          <option value="lote">Por lote</option>
          <option value="fecha">Por fecha</option>
          <option value="cantidad">Por cantidad</option>
        </select>
      </div>
    </div>
  );
}

interface VencimientoCellProps {
  row: InventoryRow;
  isPatio: boolean;
}

function VencimientoCell({ row, isPatio }: VencimientoCellProps) {
  if (isPatio) return <>{formatUtcDate({ value: row.vencimiento })}</>;
  const vencimiento = calcularVencimiento(row.fechaEnvasado, row.vencimiento);
  if (!vencimiento) return <>{formatUtcDate({ value: row.vencimiento })}</>;

  return (
    <div className="flex flex-col items-start gap-1">
      <span className={`px-2 py-0.5 rounded border text-xs font-medium ${FIFO_COLORES[vencimiento.fifo]}`}>
        {fifoLabel(vencimiento.fifo)} · {Math.max(0, vencimiento.diasRestantes)} días
      </span>
      <span className="text-xs text-gray-500">{formatUtcDate({ value: row.vencimiento })}</span>
    </div>
  );
}

interface RowActionsCellsProps {
  row: InventoryRow;
  isPatio: boolean;
  editar: boolean;
  traspasar: boolean;
  onOpenDetail: (id: number) => void;
  onOpenTraspaso: (id: number) => void;
}

function RowActionsCells({ row, isPatio, editar, traspasar, onOpenDetail, onOpenTraspaso }: RowActionsCellsProps) {
  if (!isPatio) {
    return (
      <td className={`px-3 py-2 pr-4 sm:pr-8 ${STICKY_ACTIONS_CLASS}`}>
        <div className="flex items-center justify-center gap-3">
          <button type="button" onClick={() => onOpenDetail(row.id)} title={`Ver detalles del pallet ${row.id}`} aria-label={`Ver detalles del pallet ${row.id}`} className="inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#2a2a2a] text-amber-400 hover:bg-amber-500/10 hover:border-amber-500/40 transition-colors">
            <Eye size={18} />
          </button>
        </div>
      </td>
    );
  }
  return (
    <>
      <td className="px-3 py-2">{editar && <EditarPalletButton id={row.id} compact />}</td>
      <td className="px-3 py-2">
        <button type="button" onClick={() => onOpenDetail(row.id)} title={`Ver detalles del pallet ${row.id}`} aria-label={`Ver detalles del pallet ${row.id}`} className="inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#2a2a2a] text-amber-400 hover:bg-amber-500/10">
          <Eye size={18} />
        </button>
      </td>
      <td className="px-3 py-2">{editar && <EliminarPalletButton id={row.id} lote={row.lote} />}</td>
      <td className="px-3 py-2 pr-4 sm:pr-8">
        {traspasar && (
          <button
            type="button"
            onClick={() => onOpenTraspaso(row.id)}
            title="Pasar a cámara de frío"
            aria-label={`Pasar pallet ${row.id} a cámara de frío`}
            className="inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#2a2a2a] text-blue-400 hover:bg-blue-500/10 hover:border-blue-500/40 transition-colors"
          >
            <ArrowRight size={18} />
          </button>
        )}
      </td>
    </>
  );
}

interface UbicacionRowProps {
  row: InventoryRow;
  isPatio: boolean;
  editar: boolean;
  traspasar: boolean;
  badgeStyle: React.CSSProperties;
  onOpenDetail: (id: number) => void;
  onOpenTraspaso: (id: number) => void;
}

function UbicacionRow({ row, isPatio, editar, traspasar, badgeStyle, onOpenDetail, onOpenTraspaso }: UbicacionRowProps) {
  const alignClass = isPatio ? 'text-center' : '';
  const envaseFlex = isPatio ? 'inline-flex justify-center' : 'flex';

  return (
    <tr className="hover:bg-[#1e1e1e] transition-colors group text-gray-300">
      <td className="px-4 py-3.5 pl-8">#{row.id}</td>
      <td className="px-4 py-3.5 text-white font-semibold whitespace-nowrap">{row.lote}</td>
      <td className="px-4 py-3.5">
        <span style={badgeStyle} className="inline-block px-2.5 py-1 rounded-lg border text-xs font-medium">
          {row.cerveza}
        </span>
      </td>
      <td className={`px-4 py-3.5 ${alignClass}`}>
        <span className={`${envaseFlex} items-center gap-1.5 whitespace-nowrap`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={envaseIcon(row.envase)} alt="" className="w-5 h-5 object-contain" />
          {row.envase}
        </span>
        {!row.envaseActivo && <span className="block text-xs text-gray-500 mt-1">Tipo inactivo</span>}
      </td>
      <td className={`px-4 py-3.5 ${alignClass}`}>{row.cantidad}</td>
      {!isPatio && (
        <td className="px-4 py-3.5 whitespace-nowrap">
          {row.bodega}
          <span className="block text-xs text-gray-500">{row.posicion}</span>
        </td>
      )}
      <td className="px-4 py-3.5 whitespace-nowrap">
        <span className={`inline-block px-2 py-0.5 rounded text-xs ${ESTADO_COLORES[row.estado] ?? 'bg-gray-500/20 text-gray-400'}`}>
          {ESTADOS_LABEL[row.estado] ?? row.estado}
        </span>
      </td>
      {isPatio && <td className="px-4 py-3.5">{formatUtcDate({ value: row.fechaEnvasado })}</td>}
      <td className="px-4 py-3.5 whitespace-nowrap">
        <VencimientoCell row={row} isPatio={isPatio} />
      </td>
      <RowActionsCells row={row} isPatio={isPatio} editar={editar} traspasar={traspasar} onOpenDetail={onOpenDetail} onOpenTraspaso={onOpenTraspaso} />
    </tr>
  );
}

interface EmptyMessageInput {
  configured: boolean | undefined;
  totalRows: number;
}

const getEmptyLocationMessage = ({ configured, totalRows }: EmptyMessageInput): string => {
  if (!configured) return 'Esta ubicación todavía no está configurada en la base de datos.';
  return totalRows > 0 ? 'Sin resultados para estos filtros.' : 'No hay pallets registrados en esta ubicación.';
};

interface UbicacionTableBodyProps {
  isPatio: boolean;
  isLoading: boolean;
  error: Error | undefined;
  configured: boolean | undefined;
  totalRows: number;
  filtered: InventoryRow[];
  headers: string[];
  editar: boolean;
  traspasar: boolean;
  badge: (cerveza: string) => React.CSSProperties;
  onOpenDetail: (id: number) => void;
  onOpenTraspaso: (id: number) => void;
}

function UbicacionTableBody({
  isPatio,
  isLoading,
  error,
  configured,
  totalRows,
  filtered,
  headers,
  editar,
  traspasar,
  badge,
  onOpenDetail,
  onOpenTraspaso,
}: UbicacionTableBodyProps) {
  if (error) {
    return <p role="alert" className="p-5 text-red-400 text-sm">{error.message} Usa actualizar para reintentar.</p>;
  }
  if (isLoading) {
    return (
      <p className="p-8 flex justify-center gap-2 text-gray-400">
        <Loader2 className="animate-spin" />
        Cargando inventario…
      </p>
    );
  }

  return (
    <div className="flex-1 overflow-auto">
      <table className={`w-full text-sm ${isPatio ? 'min-w-[1180px] text-center' : 'text-left'}`}>
        <thead className="sticky top-0 bg-[#141414] border-b border-[#2a2a2a] z-10">
          <tr>
            {headers.map(label => (
              <th
                key={label}
                scope="col"
                className={`px-4 py-3 text-xs text-gray-500 font-medium uppercase tracking-wider whitespace-nowrap first:pl-8 last:pr-8 ${isPatio ? 'text-center' : 'text-left'} ${label === 'Acciones' ? 'sticky right-0 bg-[#141414]' : ''}`}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1e1e1e]">
          {filtered.map(row => (
            <UbicacionRow
              key={row.id}
              row={row}
              isPatio={isPatio}
              editar={editar}
              traspasar={traspasar}
              badgeStyle={badge(row.cerveza)}
              onOpenDetail={onOpenDetail}
              onOpenTraspaso={onOpenTraspaso}
            />
          ))}
        </tbody>
      </table>
      {filtered.length === 0 && (
        <div className="text-center py-16 text-gray-500">
          <Search size={36} className="mx-auto mb-3" />
          <p>{getEmptyLocationMessage({ configured, totalRows })}</p>
        </div>
      )}
    </div>
  );
}

interface UbicacionOverlaysProps {
  location: LocationKind;
  canRegisterPatio: boolean;
  showPatioIngreso: boolean;
  detallePalletId: number | null;
  traspasoPalletId: number | null;
  onCloseIngreso: () => void;
  onSaved: (created: InventoryRow[]) => void;
  onCloseDetail: () => void;
  onCloseTraspaso: () => void;
}

function UbicacionOverlays({
  location,
  canRegisterPatio,
  showPatioIngreso,
  detallePalletId,
  traspasoPalletId,
  onCloseIngreso,
  onSaved,
  onCloseDetail,
  onCloseTraspaso,
}: UbicacionOverlaysProps) {
  return (
    <>
      {canRegisterPatio && showPatioIngreso && (
        <NuevoIngresoPatioModal onClose={onCloseIngreso} onSaved={onSaved} />
      )}
      {detallePalletId !== null && (
        <DetallePalletPatio key={`${location}-${detallePalletId}`} id={detallePalletId} location={location} onClose={onCloseDetail} />
      )}
      {traspasoPalletId !== null && (
        <TraspasosModal
          origenInicial="PATIO"
          destinoInicial="CAMARA_FRIO_1"
          palletInicialId={traspasoPalletId}
          onClose={onCloseTraspaso}
        />
      )}
    </>
  );
}

export function InventarioUbicacion({ location, title }: { location: LocationKind; title: string }) {
  const { mutate: globalMutate } = useSWRConfig();
  const { badge } = useColoresCerveza();
  const { isLoggedIn, sessionReady } = useApp();
  const { editar, ingresar, traspasar } = usePalletPermissions();
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    ['inventario-ubicacion', location],
    () => locationInventory(location),
    { refreshInterval: 30000 },
  );

  const [search, setSearch] = useState('');
  const [envase, setEnvase] = useState('');
  const [sort, setSort] = useState('lote');
  const [showPatioIngreso, setShowPatioIngreso] = useState(false);
  const [detallePalletId, setDetallePalletId] = useState<number | null>(null);
  const [traspasoPalletId, setTraspasoPalletId] = useState<number | null>(null);
  const cerrarDetalle = useCallback(() => setDetallePalletId(null), []);

  const isPatio = location === 'patio';
  // Respeta el permiso dinámico «Registrar ingresos».
  const canRegisterPatio = isPatio && sessionReady && isLoggedIn && ingresar;
  const rows = data?.rows ?? [];
  const filtered = filterLocationRows({ rows, search, envase, sort });
  const headers = isPatio ? PATIO_HEADERS : BODEGA2_HEADERS;

  const handleSaved = (created: InventoryRow[]) => {
    void mutate(current => ({ configured: current?.configured ?? true, rows: [...created, ...(current?.rows ?? [])] }), { revalidate: false });
    void globalMutate(ACTIVIDAD_KEY);
  };

  return (
    <div className="h-full flex flex-col">
      <UbicacionHeader
        title={title}
        isPatio={isPatio}
        rows={rows}
        isLoading={isLoading}
        hasError={Boolean(error)}
        isValidating={isValidating}
        canRegisterPatio={canRegisterPatio}
        search={search}
        envase={envase}
        sort={sort}
        onSearchChange={setSearch}
        onEnvaseChange={setEnvase}
        onSortChange={setSort}
        onOpenIngreso={() => setShowPatioIngreso(true)}
        onRefresh={() => void mutate()}
      />

      <UbicacionTableBody
        isPatio={isPatio}
        isLoading={isLoading}
        error={error}
        configured={data?.configured}
        totalRows={rows.length}
        filtered={filtered}
        headers={headers}
        editar={editar}
        traspasar={traspasar}
        badge={badge}
        onOpenDetail={setDetallePalletId}
        onOpenTraspaso={setTraspasoPalletId}
      />

      <UbicacionOverlays
        location={location}
        canRegisterPatio={canRegisterPatio}
        showPatioIngreso={showPatioIngreso}
        detallePalletId={detallePalletId}
        traspasoPalletId={traspasoPalletId}
        onCloseIngreso={() => setShowPatioIngreso(false)}
        onSaved={handleSaved}
        onCloseDetail={cerrarDetalle}
        onCloseTraspaso={() => setTraspasoPalletId(null)}
      />
    </div>
  );
}
