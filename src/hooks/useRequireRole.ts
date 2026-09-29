import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp, AppRole } from '@/components/layout/AppProvider';

export function useRequireRole(allowedRoles: AppRole[], redirectUrl: string = '/inventario') {
  const { currentRole, isLoggedIn, sessionReady } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!sessionReady) return;
    if (!isLoggedIn) {
      router.push('/login');
      return;
    }
    if (!allowedRoles.includes(currentRole)) {
      router.push(redirectUrl);
    }
  }, [currentRole, allowedRoles, router, redirectUrl, isLoggedIn, sessionReady]);

  return { isAllowed: sessionReady && isLoggedIn && allowedRoles.includes(currentRole), currentRole };
}
