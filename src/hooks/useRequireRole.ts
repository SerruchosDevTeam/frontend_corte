import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp, AppRole } from '@/components/layout/AppProvider';

export function useRequireRole(allowedRoles: AppRole[], redirectUrl: string = '/inventario') {
  const { currentRole } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!allowedRoles.includes(currentRole)) {
      router.push(redirectUrl);
    }
  }, [currentRole, allowedRoles, router, redirectUrl]);

  return { isAllowed: allowedRoles.includes(currentRole), currentRole };
}
