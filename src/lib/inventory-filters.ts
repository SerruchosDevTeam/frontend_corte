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
  search: '',
  palletId: '',
  warehouse: '',
  style: '',
  envase: '',
  state: '',
  fifo: '',
  dateField: 'fechaEnvasado',
  dateFrom: '',
  dateTo: '',
  quantityFrom: '',
  quantityTo: '',
  sortBy: 'vencimiento',
};

export const normalizeInventoryText = (text: string): string =>
  text.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Agrupa las presentaciones existentes sin perder su nombre completo en la tabla.
export function inventoryContainerType(name: string): string {
  const normalized = normalizeInventoryText(name);
  if (normalized.includes('lata')) return 'Latas';
  if (normalized.includes('barril')) return 'Barriles';
  return name;
}

type ValidatedField = 'palletId' | 'dateFrom' | 'dateTo' | 'quantityFrom' | 'quantityTo';
export type InventoryFilterErrors = Partial<Record<ValidatedField, string>>;

const MAX_INT_32 = 2147483647;
const QUANTITY_ERROR = 'La cantidad debe ser un entero igual o mayor que cero.';
const DATE_ERROR = 'Ingresa una fecha válida.';

const isSafeNonNegativeInt = (value: string): boolean => {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return false;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) && parsed <= MAX_INT_32;
};

const isValidIsoDate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  if (!Number.isFinite(Date.parse(value))) return false;
  return new Date(value).toISOString().slice(0, 10) === value;
};

const validatePalletIdField = (filters: InventoryFilters, errors: InventoryFilterErrors): void => {
  const raw = filters.palletId.trim();
  if (!raw) return;
  if (!isSafeNonNegativeInt(raw) || Number(raw) < 1) {
    errors.palletId = 'El identificador del pallet debe ser un entero mayor que cero.';
  }
};

const checkSingleQuantity = (raw: string): string | undefined => {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  return isSafeNonNegativeInt(trimmed) ? undefined : QUANTITY_ERROR;
};

const hasInvertedQuantityRange = (filters: InventoryFilters, errors: InventoryFilterErrors): boolean => {
  if (errors.quantityFrom || errors.quantityTo) return false;
  if (!filters.quantityFrom.trim() || !filters.quantityTo.trim()) return false;
  return Number(filters.quantityFrom) > Number(filters.quantityTo);
};

const validateQuantityFields = (filters: InventoryFilters, errors: InventoryFilterErrors): void => {
  const fromErr = checkSingleQuantity(filters.quantityFrom);
  const toErr = checkSingleQuantity(filters.quantityTo);
  if (fromErr) errors.quantityFrom = fromErr;
  if (toErr) errors.quantityTo = toErr;
  if (hasInvertedQuantityRange(filters, errors)) {
    errors.quantityTo = 'La cantidad máxima debe ser igual o mayor que la mínima.';
  }
};

const checkSingleDate = (raw: string): string | undefined => {
  if (!raw) return undefined;
  return isValidIsoDate(raw) ? undefined : DATE_ERROR;
};

const hasInvertedDateRange = (filters: InventoryFilters, errors: InventoryFilterErrors): boolean => {
  if (errors.dateFrom || errors.dateTo) return false;
  if (!filters.dateFrom || !filters.dateTo) return false;
  return filters.dateFrom > filters.dateTo;
};

const validateDateFields = (filters: InventoryFilters, errors: InventoryFilterErrors): void => {
  const fromErr = checkSingleDate(filters.dateFrom);
  const toErr = checkSingleDate(filters.dateTo);
  if (fromErr) errors.dateFrom = fromErr;
  if (toErr) errors.dateTo = toErr;
  if (hasInvertedDateRange(filters, errors)) {
    errors.dateTo = 'La fecha final debe ser igual o posterior a la inicial.';
  }
};

export function validateInventoryFilters(filters: InventoryFilters): InventoryFilterErrors {
  const errors: InventoryFilterErrors = {};
  validatePalletIdField(filters, errors);
  validateQuantityFields(filters, errors);
  validateDateFields(filters, errors);
  return errors;
}

export interface EnrichedInventoryRow extends CompleteInventoryRow {
  fifo: FIFOStatus | null;
  dias: number | null;
}

const enrichInventoryRow = (row: CompleteInventoryRow, now: Date): EnrichedInventoryRow => {
  const expiration = calcularVencimiento(row.fechaEnvasado, row.vencimiento, now);
  return { ...row, fifo: expiration?.fifo ?? null, dias: expiration?.diasRestantes ?? null };
};

const matchesSearch = (row: EnrichedInventoryRow, query: string): boolean => {
  if (!query) return true;
  const fields = [row.lote, String(row.id), row.cerveza, row.envase, row.bodega, row.posicion];
  return fields.some(text => normalizeInventoryText(text).includes(query));
};

const matchesLocationAndId = (row: EnrichedInventoryRow, filters: InventoryFilters): boolean => {
  if (filters.palletId.trim() && row.id !== Number(filters.palletId)) return false;
  if (filters.warehouse && row.idBodega !== Number(filters.warehouse)) return false;
  return true;
};

const matchesProductFilters = (row: EnrichedInventoryRow, filters: InventoryFilters): boolean => {
  if (filters.style && row.cerveza !== filters.style) return false;
  if (filters.envase && inventoryContainerType(row.envase) !== filters.envase) return false;
  return true;
};

const matchesStatusFilters = (row: EnrichedInventoryRow, filters: InventoryFilters): boolean => {
  if (filters.state && row.estado !== filters.state) return false;
  if (filters.fifo && row.fifo !== filters.fifo) return false;
  return true;
};

const matchesDateBounds = (row: EnrichedInventoryRow, filters: InventoryFilters): boolean => {
  const date = row[filters.dateField].slice(0, 10);
  if (filters.dateFrom && date < filters.dateFrom) return false;
  if (filters.dateTo && date > filters.dateTo) return false;
  return true;
};

const matchesQuantityBounds = (row: EnrichedInventoryRow, filters: InventoryFilters): boolean => {
  if (filters.quantityFrom.trim() && row.cantidad < Number(filters.quantityFrom)) return false;
  if (filters.quantityTo.trim() && row.cantidad > Number(filters.quantityTo)) return false;
  return true;
};

const matchesAllRowFilters = (row: EnrichedInventoryRow, filters: InventoryFilters, query: string): boolean => {
  if (!matchesSearch(row, query)) return false;
  if (!matchesLocationAndId(row, filters)) return false;
  if (!matchesProductFilters(row, filters)) return false;
  if (!matchesStatusFilters(row, filters)) return false;
  return matchesDateBounds(row, filters) && matchesQuantityBounds(row, filters);
};

const compareBySortKey = (a: EnrichedInventoryRow, b: EnrichedInventoryRow, filters: InventoryFilters): number => {
  switch (filters.sortBy) {
    case 'vencimiento': return (a.dias ?? Infinity) - (b.dias ?? Infinity);
    case 'fecha': return a[filters.dateField].localeCompare(b[filters.dateField]);
    case 'lote': return a.lote.localeCompare(b.lote, 'es', { numeric: true });
    case 'cantidad': return b.cantidad - a.cantidad;
    case 'id': return a.id - b.id;
  }
};

export function filterInventory(
  rows: CompleteInventoryRow[],
  filters: InventoryFilters,
  now = new Date(),
): EnrichedInventoryRow[] {
  if (Object.keys(validateInventoryFilters(filters)).length > 0) return [];
  const query = normalizeInventoryText(filters.search);

  return rows
    .map(row => enrichInventoryRow(row, now))
    .filter(row => matchesAllRowFilters(row, filters, query))
    .sort((a, b) => compareBySortKey(a, b, filters) || a.id - b.id);
}

export function hasInventoryFilters(filters: InventoryFilters): boolean {
  return (Object.keys(DEFAULT_INVENTORY_FILTERS) as Array<keyof InventoryFilters>)
    .some(key => key !== 'dateField' && key !== 'sortBy' && filters[key].trim() !== '');
}
