'use client';

import Link from 'next/link';
import { AlertTriangle, Boxes, CheckCircle, Clock, Fence, ListChecks, ListOrdered, MapPin, TrendingDown, TrendingUp, Truck } from 'lucide-react';
import { FIFOStatus, Pallet } from '@/lib/types';
import { describirPosicionCamara } from '@/lib/posiciones-camara';
import { calcularFueraDeFrio, calcularVencimiento, formatearDiasRestantes } from '@/lib/vencimiento';
import type { InventoryRow } from '@/lib/account-inventory-api';
import type { AlertaStockEvaluada } from '@/lib/config-api';

export type EnrichedAlertPallet = Pallet & NonNullable<ReturnType<typeof calcularVencimiento>>;
export type EnrichedPatioAlert = InventoryRow & NonNullable<ReturnType<typeof calcularFueraDeFrio>>;
export type AlertFilterTab = 'todos' | FIFOStatus | 'fuera_frio' | 'stock';

const FIFO_CARD_META: Record<FIFOStatus, {
  label: string;
  sectionLabel: string;
  text: string;
  badge: string;
  progress: string;
  divider: string;
  Icon: typeof AlertTriangle;
}> = {
  critico: {
    label: 'CRÍTICO',
    sectionLabel: 'Crítico',
    text: 'text-red-400',
    badge: 'bg-red-500 text-white',
    progress: 'bg-red-500',
    divider: 'bg-red-500/30',
    Icon: AlertTriangle,
  },
  preventivo: {
    label: 'PREVENTIVO',
    sectionLabel: 'Preventivo',
    text: 'text-amber-400',
    badge: 'bg-amber-500 text-black',
    progress: 'bg-amber-500',
    divider: 'bg-amber-500/30',
    Icon: Clock,
  },
  activo: {
    label: 'ÓPTIMO',
    sectionLabel: 'Óptimo',
    text: 'text-emerald-400',
    badge: 'bg-emerald-600 text-white',
    progress: 'bg-emerald-500',
    divider: 'bg-emerald-500/20',
    Icon: CheckCircle,
  },
};

const getEstadoBadgeClass = (pallet: Pallet): string => {
  if (pallet.estado === 'En Cámara') return 'bg-blue-500/20 text-blue-400';
  if (pallet.estado === 'En Camión') return 'bg-amber-500/20 text-amber-400';
  return 'bg-gray-500/20 text-gray-400';
};

const formatUtcDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('es-CL', { timeZone: 'UTC' });

export interface AlertaCardActions {
  selecting: boolean;
  selectedIds: string[];
  onToggleSelect: (id: string, checked: boolean) => void;
  onSelectPallet: (pallet: Pallet) => void;
  onVerEnCamara: (pallet: Pallet) => void;
  onDespachar: (pallet: Pallet) => void;
}

interface AlertaPalletCardProps {
  pallet: EnrichedAlertPallet;
  actions: AlertaCardActions;
}

export function AlertaPalletCard({ pallet, actions }: AlertaPalletCardProps) {
  const meta = FIFO_CARD_META[pallet.fifo];
  const { selecting, selectedIds, onToggleSelect, onSelectPallet, onVerEnCamara, onDespachar } = actions;
  const isSelected = selecting && selectedIds.includes(pallet.id);
  const dispatchBtnClass = pallet.fifo === 'critico'
    ? 'bg-red-600 hover:bg-red-700 text-white'
    : 'border border-[#3a3a3a] text-gray-400 hover:border-amber-600/50 hover:text-amber-400';
  const cardSurfaceClass = isSelected
    ? 'bg-amber-500/10 border-amber-500 shadow-[0_0_0_1px_rgba(245,158,11,0.35)]'
    : 'bg-[#1a1a1a] border-[#2a2a2a]';

  const handleCardClick = () => {
    if (selecting) {
      onToggleSelect(pallet.id, !isSelected);
      return;
    }
    onSelectPallet(pallet);
  };

  return (
    <div
      onClick={handleCardClick}
      className={`border rounded-xl p-4 cursor-pointer transition-colors ${cardSurfaceClass}`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          {selecting && (
            <input
              type="checkbox"
              aria-label={`Seleccionar pallet ${pallet.id}, lote ${pallet.lote}`}
              checked={isSelected}
              onClick={e => e.stopPropagation()}
              onChange={e => onToggleSelect(pallet.id, e.target.checked)}
              className="w-5 h-5 accent-amber-600 shrink-0 cursor-pointer"
            />
          )}
          <meta.Icon size={15} className={`${meta.text} shrink-0`} />
          <button
            type="button"
            onClick={(e) => {
              if (selecting) return;
              e.stopPropagation();
              onSelectPallet(pallet);
            }}
            className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0 text-left"
            aria-label={`Ver detalles del pallet ${pallet.lote}, ${pallet.estilo}, ${pallet.envase}`}
          >
            <span className="text-white font-semibold">{pallet.lote}</span>
            <span className="text-gray-400 text-sm">· {pallet.estilo} · {pallet.envase}</span>
          </button>
        </div>
        <span className={`px-2 py-0.5 rounded text-xs font-bold shrink-0 ${meta.badge}`}>
          {meta.label}
        </span>
      </div>

      <div className="mb-3">
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span>Tiempo consumido</span>
          <span className={`font-semibold ${meta.text}`}>
            {Math.round(pallet.porcentajeConsumido)}% · {formatearDiasRestantes(pallet.diasRestantes)} / {pallet.vidaUtilDias} días
          </span>
        </div>
        <div className="w-full bg-black/30 rounded-full h-2">
          <div className={`h-2 rounded-full ${meta.progress}`} style={{ width: `${pallet.porcentajeConsumido}%` }} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-400 mb-3">
        <div className="flex items-center gap-1">
          <MapPin size={11} />
          <span>{describirPosicionCamara(pallet.posicion)}</span>
        </div>
        <span>Envasado: <span className="text-gray-300">{formatUtcDate(pallet.fechaEnvasado)}</span></span>
        <span>Vencimiento: <span className="text-gray-300">{formatUtcDate(pallet.fechaVencimiento!)}</span></span>
        <span className={`px-1.5 py-0.5 rounded text-[10px] ${getEstadoBadgeClass(pallet)}`}>
          {pallet.estado}
        </span>
      </div>

      {!selecting && (
        <div className="flex gap-2">
          <button
            onClick={(e) => { e.stopPropagation(); onVerEnCamara(pallet); }}
            className="flex-1 py-2.5 text-xs text-gray-300 border border-[#3a3a3a] rounded-lg hover:bg-[#252525] hover:text-white transition-colors"
          >
            Ver en Cámara
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDespachar(pallet); }}
            className={`flex-1 py-2.5 text-xs rounded-lg font-semibold transition-colors flex items-center justify-center gap-1.5 ${dispatchBtnClass}`}
          >
            <Truck size={12} />
            Despachar
          </button>
        </div>
      )}
    </div>
  );
}

interface AlertaGroupSectionProps {
  status: FIFOStatus;
  items: EnrichedAlertPallet[];
  stockItems?: AlertaStockEvaluada[];
  actions: AlertaCardActions;
}

export function AlertaGroupSection({ status, items, stockItems = [], actions }: AlertaGroupSectionProps) {
  if (items.length === 0 && stockItems.length === 0) return null;
  const meta = FIFO_CARD_META[status];

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <div className={`h-px flex-1 ${meta.divider}`} />
        <span className={`${meta.text} text-xs font-bold uppercase tracking-wider flex items-center gap-1`}>
          <meta.Icon size={11} /> {meta.sectionLabel}
        </span>
        <div className={`h-px flex-1 ${meta.divider}`} />
      </div>
      <div className="space-y-3">
        {stockItems.map(item => <AlertaStockCard key={item.clave} item={item} />)}
        {items.map(pallet => <AlertaPalletCard key={pallet.id} pallet={pallet} actions={actions} />)}
      </div>
    </div>
  );
}

interface AlertasHeaderProps {
  counts: {
    total: number;
    criticos: number;
    preventivos: number;
    optimos: number;
    fueraFrio: number;
    stockTotal: number;
    stockActivas: number;
  };
  filter: AlertFilterTab;
  selecting: boolean;
  canSelect: boolean;
  onStartSelecting: () => void;
  onFilterChange: (tab: AlertFilterTab) => void;
}

export function formatAlcanceStock(item: Pick<AlertaStockEvaluada, 'nombreCerveza' | 'nombreEnvase'>): string {
  if (item.nombreCerveza && item.nombreEnvase) return `${item.nombreCerveza} · ${item.nombreEnvase}`;
  if (item.nombreCerveza) return `${item.nombreCerveza} · Todos los envases`;
  if (item.nombreEnvase) return `Todos los estilos · ${item.nombreEnvase}`;
  return 'Todo el inventario activo';
}

const formatPallets = (cantidad: number): string =>
  `${cantidad} ${cantidad === 1 ? 'pallet' : 'pallets'}`;

export function AlertaStockCard({ item }: { item: AlertaStockEvaluada }) {
  const esMin = item.tipo === 'STOCK_MINIMO';
  const esCritico = item.severidad === 'critico';
  const esOptimo = item.severidad === 'activo';
  const Icon = esOptimo ? CheckCircle : esMin ? TrendingDown : TrendingUp;
  const badgeText = esOptimo
    ? 'ÓPTIMO'
    : esCritico
      ? (esMin ? 'CRÍTICO · STOCK BAJO' : 'CRÍTICO · SOBRESTOCK')
      : (esMin ? 'PREVENTIVO · STOCK BAJO' : 'PREVENTIVO · SOBRESTOCK');
  const badgeClass = esOptimo
    ? 'bg-emerald-600 text-white'
    : esCritico
      ? 'bg-red-500 text-white'
      : 'bg-amber-500 text-black';
  const toneText = esOptimo ? 'text-emerald-400' : esCritico ? 'text-red-400' : 'text-amber-400';
  const barColor = esOptimo ? 'bg-emerald-500' : esCritico ? 'bg-red-500' : 'bg-amber-500';
  const pct = item.umbral > 0
    ? Math.max(0, Math.min(100, Math.round((item.stockActual / item.umbral) * 100)))
    : 100;
  const barWidth = esOptimo ? (esMin ? 100 : pct) : (esMin ? pct : 100);
  const resumenComparacion = esOptimo
    ? esMin
      ? `${formatPallets(item.stockActual)} actuales · mínimo ${formatPallets(item.umbral)} (cumple)`
      : `${formatPallets(item.stockActual)} actuales · máximo ${formatPallets(item.umbral)} (dentro del límite)`
    : esMin
      ? `${formatPallets(item.stockActual)} actuales · mínimo ${formatPallets(item.umbral)} (faltan ${formatPallets(item.diferencia)})`
      : `${formatPallets(item.stockActual)} actuales · máximo ${formatPallets(item.umbral)} (excede por ${formatPallets(item.diferencia)})`;

  return (
    <div className="border border-[#2a2a2a] bg-[#1a1a1a] rounded-xl p-4">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <Icon size={16} className={`${toneText} shrink-0`} />
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
            <span className="text-white font-semibold">{item.nombre}</span>
            <span className="text-gray-400 text-sm">· {formatAlcanceStock(item)}</span>
          </div>
        </div>
        <span className={`px-2 py-0.5 rounded text-xs font-bold shrink-0 ${badgeClass}`}>
          {badgeText}
        </span>
      </div>

      <div className="mb-3">
        <div className="flex flex-wrap justify-between gap-1 text-xs text-gray-500 mb-1">
          <span>{esMin ? 'Nivel respecto al mínimo' : 'Nivel respecto al máximo'}</span>
          <span className={`font-semibold ${toneText}`}>{resumenComparacion}</span>
        </div>
        <div className="w-full bg-black/30 rounded-full h-2">
          <div className={`h-2 rounded-full ${barColor}`} style={{ width: `${barWidth}%` }} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-400 mb-3">
        <span>Cámara: <span className="text-gray-200 font-medium">{formatPallets(item.desglose.camara)}</span></span>
        <span>Patio: <span className="text-gray-200 font-medium">{formatPallets(item.desglose.patio)}</span></span>
        <span>Bodega 2: <span className="text-gray-200 font-medium">{formatPallets(item.desglose.bodega2)}</span></span>
      </div>

      <div className="flex gap-2">
        <Link
          href="/inventario"
          className="flex-1 py-2.5 text-xs text-gray-300 border border-[#3a3a3a] rounded-lg hover:bg-[#252525] hover:text-white transition-colors flex items-center justify-center gap-1.5"
        >
          <Boxes size={13} />
          Ver en Inventario
        </Link>
        <Link
          href="/patio"
          className="flex-1 py-2.5 text-xs text-amber-200 border border-amber-500/40 bg-amber-500/10 rounded-lg hover:bg-amber-500/20 transition-colors font-semibold flex items-center justify-center gap-1.5"
        >
          <Fence size={13} />
          Ir a Patio
        </Link>
      </div>
    </div>
  );
}

export function AlertaPatioCard({ item }: { item: EnrichedPatioAlert }) {
  const meta = FIFO_CARD_META[item.fifo];
  const tiempoTexto = item.horasRestantes <= 0
    ? `Excedido por ${Math.abs(item.horasRestantes).toFixed(1)} h (límite ${item.limiteHoras} h)`
    : `${item.horasRestantes.toFixed(1)} h restantes / ${item.limiteHoras} h`;

  return (
    <div className="border border-[#2a2a2a] bg-[#1a1a1a] rounded-xl p-4">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <meta.Icon size={15} className={`${meta.text} shrink-0`} />
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
            <span className="text-white font-semibold">{item.lote}</span>
            <span className="text-gray-400 text-sm">· {item.cerveza} · {item.envase}</span>
          </div>
        </div>
        <span className={`px-2 py-0.5 rounded text-xs font-bold shrink-0 ${meta.badge}`}>
          {meta.label}
        </span>
      </div>

      <div className="mb-3">
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span>Fuera de cámara (Patio)</span>
          <span className={`font-semibold ${meta.text}`}>
            {Math.round(item.porcentajeConsumido)}% · {tiempoTexto}
          </span>
        </div>
        <div className="w-full bg-black/30 rounded-full h-2">
          <div className={`h-2 rounded-full ${meta.progress}`} style={{ width: `${item.porcentajeConsumido}%` }} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-400 mb-3">
        <span className="inline-flex items-center gap-1">
          <Fence size={11} />
          {item.bodega || 'Patio'} · Pallet #{item.id}
        </span>
        <span>Cantidad: <span className="text-gray-300">{item.cantidad}</span></span>
        <span>Vencimiento: <span className="text-gray-300">{formatUtcDate(item.vencimiento)}</span></span>
        <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-300">
          En Patio
        </span>
      </div>

      <div className="flex gap-2">
        <Link
          href="/organizar"
          className="flex-1 py-2.5 text-xs text-amber-200 border border-amber-500/40 bg-amber-500/10 rounded-lg hover:bg-amber-500/20 transition-colors font-semibold flex items-center justify-center gap-1.5"
        >
          <ListOrdered size={13} />
          Organizar cámara
        </Link>
        <Link
          href="/patio"
          className="flex-1 py-2.5 text-xs text-gray-300 border border-[#3a3a3a] rounded-lg hover:bg-[#252525] hover:text-white transition-colors flex items-center justify-center gap-1.5"
        >
          <Fence size={13} />
          Ver en Patio
        </Link>
      </div>
    </div>
  );
}

export function AlertasHeader({
  counts,
  filter,
  selecting,
  canSelect,
  onStartSelecting,
  onFilterChange,
}: AlertasHeaderProps) {
  const tabs: Array<{ id: AlertFilterTab; label: string; count: number; color: string }> = [
    { id: 'todos', label: 'Todos', count: counts.total, color: 'text-gray-300' },
    { id: 'critico', label: 'Crítico', count: counts.criticos, color: 'text-red-400' },
    { id: 'preventivo', label: 'Preventivo', count: counts.preventivos, color: 'text-amber-400' },
    { id: 'activo', label: 'Óptimo', count: counts.optimos, color: 'text-emerald-400' },
    { id: 'fuera_frio', label: 'Fuera de frío (Patio)', count: counts.fueraFrio, color: 'text-orange-400' },
    { id: 'stock', label: 'Stock (mín/máx)', count: counts.stockTotal, color: 'text-purple-400' },
  ];

  return (
    <div className="px-4 sm:px-8 pt-5 sm:pt-8 pb-4 border-b border-[#2a2a2a] flex-shrink-0">
      <div className="flex flex-col gap-3 mb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-9 h-9 rounded-lg bg-amber-600/20 border border-amber-500/40 flex items-center justify-center flex-shrink-0">
              <AlertTriangle size={20} className="text-amber-400" aria-hidden="true" />
            </div>
            <h2
              className="text-white text-xl sm:text-2xl font-semibold uppercase tracking-wider"
              style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}
            >
              Alertas
            </h2>
          </div>
          <p className="text-gray-400 text-sm">Nivel de riesgo por vencimiento, stock mínimo/máximo y pallets fuera de frío</p>
        </div>
        {!selecting && (
          <button
            onClick={onStartSelecting}
            disabled={!canSelect}
            className="flex items-center justify-center gap-2 px-4 py-2.5 text-white rounded-xl font-semibold text-sm transition-colors btn-golden disabled:opacity-40"
          >
            <ListChecks size={18} />
            Seleccionar
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {counts.criticos > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/15 border border-red-500/30 rounded-lg">
            <AlertTriangle size={13} className="text-red-400" />
            <span className="text-red-400 font-semibold text-sm">{counts.criticos} críticos</span>
          </div>
        )}
        {counts.preventivos > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/15 border border-amber-500/30 rounded-lg">
            <Clock size={13} className="text-amber-400" />
            <span className="text-amber-400 font-semibold text-sm">{counts.preventivos} preventivos</span>
          </div>
        )}
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/15 border border-emerald-500/30 rounded-lg">
          <CheckCircle size={13} className="text-emerald-400" />
          <span className="text-emerald-400 font-semibold text-sm">{counts.optimos} óptimos</span>
        </div>
        {counts.fueraFrio > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-500/15 border border-orange-500/30 rounded-lg">
            <Fence size={13} className="text-orange-400" />
            <span className="text-orange-300 font-semibold text-sm">{counts.fueraFrio} en patio (fuera de frío)</span>
          </div>
        )}
        {counts.stockActivas > 0 && (
          <button
            type="button"
            onClick={() => onFilterChange('stock')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-500/15 border border-purple-500/35 rounded-lg hover:bg-purple-500/25 transition-colors"
          >
            <Boxes size={13} className="text-purple-300" />
            <span className="text-purple-300 font-semibold text-sm">{counts.stockActivas} alertas de stock</span>
          </button>
        )}
      </div>

      <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
        <div className="flex gap-1 bg-[#0f0f0f] p-1 rounded-xl w-fit min-w-full sm:min-w-0">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => onFilterChange(t.id)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                filter === t.id ? 'bg-[#2a2a2a] text-white' : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {t.label}
              <span className={`text-xs ${t.color}`}>{t.count}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
