import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useApp, AppRole } from '@/components/layout/AppProvider';

function permisoParaRuta(pathname: string | null): string | null {
  if (!pathname) return null;
  if (pathname === '/config' || pathname.startsWith('/config/')) return 'Configuración';
  if (pathname === '/registro' || pathname.startsWith('/registro/')) return 'Configuración';
  if (pathname === '/usuarios' || pathname.startsWith('/usuarios/')) return 'Administrar usuarios';
  if (pathname === '/ingresos' || pathname.startsWith('/ingresos/')) return 'Consultar inventario';
  return null;
}

export function useRequireRole(
  allowedRoles: AppRole[],
  redirectUrl: string = '/inventario',
  requiredPermission?: string,
) {
  const { currentRole, isLoggedIn, sessionReady, permisosLoaded, hasPermission } = useApp();
  const router = useRouter();
  const pathname = usePathname();

  const permisoAplicable = requiredPermission ?? permisoParaRuta(pathname);
  const permitidoPorRol = allowedRoles.includes(currentRole);
  const permitidoPorPermiso = Boolean(permisosLoaded && permisoAplicable && hasPermission(permisoAplicable));
  const tieneAcceso = permitidoPorRol || permitidoPorPermiso;

  useEffect(() => {
    if (!sessionReady) return;
    if (!isLoggedIn) {
      router.push('/login');
      return;
    }
    // Esperar a que carguen los permisos dinámicos si el rol base no coincide, para no redirigir por error.
    if (!permitidoPorRol && !permisosLoaded) return;
    if (!tieneAcceso) {
      router.push(redirectUrl);
    }
  }, [tieneAcceso, permitidoPorRol, permisosLoaded, router, redirectUrl, isLoggedIn, sessionReady]);

  return { isAllowed: sessionReady && isLoggedIn && tieneAcceso, currentRole };
}
