'use client';

import useSWR from 'swr';
import { completeInventory, INVENTORY_KEY } from '@/lib/account-inventory-api';

export function useInventory(enabled: boolean) {
  return useSWR(enabled ? INVENTORY_KEY : null, completeInventory, {
    refreshInterval: 30000,
    shouldRetryOnError: false,
  });
}
