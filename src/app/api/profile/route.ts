import { NextRequest, NextResponse } from 'next/server';
import { findUserByRut, updateUser, passwordOk } from '@/lib/credentials';

export const dynamic = 'force-dynamic';

function authError(): NextResponse<{ success: boolean; error: string }> {
  return NextResponse.json({ success: false, error: 'Usuario no encontrado o sin sesión' }, { status: 404 });
}

// GET /api/profile?rut=... -> datos del usuario logueado.
export async function GET(request: NextRequest) {
  const rut = request.nextUrl.searchParams.get('rut');
  if (!rut) return authError();
  const user = findUserByRut(rut);
  if (!user) return authError();
  return NextResponse.json(user);
}

// PUT /api/profile?rut=... -> actualiza solo correo, password, telefono.
export async function PUT(request: NextRequest) {
  const rut = request.nextUrl.searchParams.get('rut');
  if (!rut) return authError();

  const body = (await request.json()) as { correo?: string; password?: string; telefono?: string };

  if (body.password !== undefined && body.password !== '' && !passwordOk(body.password)) {
    return NextResponse.json(
      { success: false, error: 'La contraseña debe tener al menos 12 caracteres, 1 mayúscula, 1 minúscula y 1 número' },
      { status: 400 }
    );
  }

  const updated = updateUser(rut, {
    correo: body.correo,
    password: body.password,
    telefono: body.telefono,
  });
  if (!updated) return authError();

  return NextResponse.json({ success: true, profile: updated });
}
