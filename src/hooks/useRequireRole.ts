import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp, AppRole } from '@/components/layout/AppProvider';

export function useRequireRole(allowedRoles: AppRole[], redirectUrl: string = '/inventario') {
  const { currentRole, isLoggedIn } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!isLoggedIn) {
      router.push('/login');
      return;
    }
    if (!allowedRoles.includes(currentRole)) {
      router.push(redirectUrl);
    }
  }, [currentRole, allowedRoles, router, redirectUrl, isLoggedIn]);

  return { isAllowed: isLoggedIn && allowedRoles.includes(currentRole), currentRole };
}
