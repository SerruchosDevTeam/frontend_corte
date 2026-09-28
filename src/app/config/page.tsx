'use client';

import { useRequireRole } from '@/hooks/useRequireRole';
import { ConfigView } from '@/components/config/ConfigView';

export default function ConfigPage() {
  const { isAllowed } = useRequireRole(['JEFE_PLANTA']);
  return isAllowed ? <ConfigView /> : null;
}
