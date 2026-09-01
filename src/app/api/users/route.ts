import { NextRequest, NextResponse } from 'next/server';
import { getUsers, findUserByRut, createUser, deleteUser } from '@/lib/credentials';

export const dynamic = 'force-dynamic';

// GET /api/users -> lista todos los usuarios.
export async function GET() {
  return NextResponse.json(getUsers());
}

// POST /api/users -> crea un usuario (password derivado de los últimos 5 dígitos del RUT).
export async function POST(request: NextRequest) {
  const body = (await request.json()) as {
    rut?: string;
    correo?: string;
    nombre?: string;
    apellido?: string;
    id_tipo_usuario?: string;
    telefono?: string;
  };

  const required = ['rut', 'correo', 'nombre', 'apellido', 'id_tipo_usuario', 'telefono'] as const;
  for (const field of required) {
    if (!body[field] || !String(body[field]).trim()) {
      return NextResponse.json(
        { success: false, error: `El campo '${field}' es obligatorio` },
        { status: 400 }
      );
    }
  }

  if (!/^\d{7,8}$/.test(String(body.rut).trim())) {
    return NextResponse.json(
      { success: false, error: 'RUT inválido' },
      { status: 400 }
    );
  }

  if (findUserByRut(body.rut as string)) {
    return NextResponse.json(
      { success: false, error: 'Ya existe un usuario con ese RUT' },
      { status: 409 }
    );
  }

  const user = createUser({
    rut: String(body.rut).trim(),
    correo: String(body.correo).trim(),
    nombre: String(body.nombre).trim(),
    apellido: String(body.apellido).trim(),
    id_tipo_usuario: String(body.id_tipo_usuario).trim(),
    telefono: String(body.telefono).trim(),
  });
  return NextResponse.json({ success: true, user });
}

// DELETE /api/users?rut=... -> elimina un usuario.
export async function DELETE(request: NextRequest) {
  const rut = request.nextUrl.searchParams.get('rut');
  if (!rut) {
    return NextResponse.json({ success: false, error: 'Falta el RUT' }, { status: 400 });
  }
  if (!deleteUser(rut)) {
    return NextResponse.json({ success: false, error: 'Usuario no encontrado' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}