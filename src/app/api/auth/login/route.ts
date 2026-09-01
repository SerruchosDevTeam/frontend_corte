import { NextResponse } from 'next/server';
import { autenticar, rolDeTipoUsuario } from '@/lib/credentials';

export const dynamic = 'force-dynamic';

export interface LoginResult {
  success: boolean;
  error?: string;
  role: 'JEFE_PLANTA' | 'PERSONAL_REPARTO' | 'OPERARIO' | 'ENCARGADO';
  rut?: string;
}

export async function POST(request: Request) {
  const { rut, password } = (await request.json()) as { rut?: string; password?: string };

  if (!rut || !password) {
    return NextResponse.json<LoginResult>(
      { success: false, error: 'Ingrese RUT y contraseña', role: 'OPERARIO' },
      { status: 400 }
    );
  }

  const user = autenticar(String(rut).trim(), String(password).trim());

  if (!user) {
    return NextResponse.json<LoginResult>(
      { success: false, error: 'RUT o contraseña incorrectos', role: 'OPERARIO' },
      { status: 401 }
    );
  }

  return NextResponse.json<LoginResult>({
    success: true,
    role: rolDeTipoUsuario(user.id_tipo_usuario),
    rut: user.rut,
  });
}
