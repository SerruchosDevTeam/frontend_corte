import type { CompleteInventoryRow } from './account-inventory-api';
import type { FIFOStatus } from './types';
import { calcularVencimiento } from './vencimiento';

export type InventoryDateField = 'fechaEnvasado' | 'fechaIngreso' | 'vencimiento';
export interface InventoryFilters {
  search: string;
  palletId: string;
  warehouse: string;
  style: string;
  envase: string;
  state: string;
  fifo: '' | FIFOStatus;
  dateField: InventoryDateField;
  dateFrom: string;
  dateTo: string;
  quantityFrom: string;
  quantityTo: string;
  sortBy: 'vencimiento' | 'fecha' | 'lote' | 'cantidad' | 'id';
}

export const DEFAULT_INVENTORY_FILTERS: InventoryFilters = {
  search: '', palletId: '', warehouse: '', style: '', envase: '', state: '', fifo: '',
  dateField: 'fechaEnvasado', dateFrom: '', dateTo: '', quantityFrom: '', quantityTo: '',
  sortBy: 'vencimiento',
};

export const normalizeInventoryText = (text: string) => text.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Agrupa las presentaciones existentes sin perder su nombre completo en la tabla.
export function inventoryContainerType(name: string): string {
  const normalized = normalizeInventoryText(name);
  if (normalized.includes('lata')) return 'Latas';
  if (normalized.includes('barril')) return 'Barriles';
  return name;
}

type ValidatedField = 'palletId' | 'dateFrom' | 'dateTo' | 'quantityFrom' | 'quantityTo';
export type InventoryFilterErrors = Partial<Record<ValidatedField, string>>;
const integer = (value: string) => /^\d+$/.test(value.trim()) && Number.isSafeInteger(Number(value)) && Number(value) <= 2147483647;
const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

export function validateInventoryFilters(filters: InventoryFilters): InventoryFilterErrors {
  const errors: InventoryFilterErrors = {};
  if (filters.palletId.trim() && (!integer(filters.palletId) || Number(filters.palletId) < 1)) {
    errors.palletId = 'El identificador del pallet debe ser un entero mayor que cero.';
  }
  for (const key of ['quantityFrom', 'quantityTo'] as const) {
    if (filters[key].trim() && !integer(filters[key])) errors[key] = 'La cantidad debe ser un entero igual o mayor que cero.';
  }
  if (!errors.quantityFrom && !errors.quantityTo && filters.quantityFrom.trim() && filters.quantityTo.trim()
    && Number(filters.quantityFrom) > Number(filters.quantityTo)) {
    errors.quantityTo = 'La cantidad máxima debe ser igual o mayor que la mínima.';
  }
  for (const key of ['dateFrom', 'dateTo'] as const) {
    if (filters[key] && !validDate(filters[key])) errors[key] = 'Ingresa una fecha válida.';
  }
  if (!errors.dateFrom && !errors.dateTo && filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
    errors.dateTo = 'La fecha final debe ser igual o posterior a la inicial.';
  }
  return errors;
}

export interface EnrichedInventoryRow extends CompleteInventoryRow { fifo: FIFOStatus | null; dias: number | null }

export function filterInventory(rows: CompleteInventoryRow[], filters: InventoryFilters, now = new Date()): EnrichedInventoryRow[] {
  if (Object.keys(validateInventoryFilters(filters)).length) return [];
  const query = normalizeInventoryText(filters.search);
  return rows.map(row => {
    const expiration = calcularVencimiento(row.fechaEnvasado, row.vencimiento, now);
    return { ...row, fifo: expiration?.fifo ?? null, dias: expiration?.diasRestantes ?? null };
  }).filter(row => {
    const date = row[filters.dateField].slice(0, 10);
    return (!query || [row.lote, String(row.id), row.cerveza, row.envase, row.bodega, row.posicion].some(text => normalizeInventoryText(text).includes(query)))
      && (!filters.palletId.trim() || row.id === Number(filters.palletId))
      && (!filters.warehouse || row.idBodega === Number(filters.warehouse))
      && (!filters.style || row.cerveza === filters.style)
      && (!filters.envase || inventoryContainerType(row.envase) === filters.envase)
      && (!filters.state || row.estado === filters.state)
      && (!filters.fifo || row.fifo === filters.fifo)
      && (!filters.dateFrom || date >= filters.dateFrom)
      && (!filters.dateTo || date <= filters.dateTo)
      && (!filters.quantityFrom.trim() || row.cantidad >= Number(filters.quantityFrom))
      && (!filters.quantityTo.trim() || row.cantidad <= Number(filters.quantityTo));
  }).sort((a, b) => {
    let comparison = 0;
    switch (filters.sortBy) {
      case 'vencimiento': comparison = (a.dias ?? Infinity) - (b.dias ?? Infinity); break;
      case 'fecha': comparison = a[filters.dateField].localeCompare(b[filters.dateField]); break;
      case 'lote': comparison = a.lote.localeCompare(b.lote, 'es', { numeric: true }); break;
      case 'cantidad': comparison = b.cantidad - a.cantidad; break;
      case 'id': comparison = a.id - b.id; break;
    }
    return comparison || a.id - b.id;
  });
}

export function hasInventoryFilters(filters: InventoryFilters): boolean {
  return (Object.keys(DEFAULT_INVENTORY_FILTERS) as (keyof InventoryFilters)[])
    .some(key => key !== 'dateField' && key !== 'sortBy' && filters[key].trim() !== '');
}
