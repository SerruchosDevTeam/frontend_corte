'use client';

import { UsuariosView } from '@/components/usuarios/UsuariosView';
import { useRequireRole } from '@/hooks/useRequireRole';

export default function UsuariosPage() {
  const { isAllowed } = useRequireRole(['JEFE_PLANTA']);
  if (!isAllowed) return null;
  return <UsuariosView />;
}
