'use client';

import { EditUsuarioView } from '@/components/usuarios/EditUsuarioView';
import { useRequireRole } from '@/hooks/useRequireRole';

export default function EditUsuarioPage({ params }: { params: { id: string } }) {
  const { isAllowed } = useRequireRole(['JEFE_PLANTA']);
  if (!isAllowed) return null;
  return <EditUsuarioView id={Number(params.id)} />;
}
