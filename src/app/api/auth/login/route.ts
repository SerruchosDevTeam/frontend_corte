import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const identificador = body.identificador || body.rut;
    const password = body.password;

    if (!identificador || !password) {
      return NextResponse.json(
        { success: false, error: 'Ingrese RUT o correo y contraseña' },
        { status: 400 }
      );
    }

    // Llamada al backend Express que consulta la BD MySQL
    const resBackend = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identificador, password }),
    });

    const data = await resBackend.json();

    if (!resBackend.ok || !data.success) {
      return NextResponse.json(
        { success: false, error: data.error || 'Credenciales incorrectas' },
        { status: resBackend.status || 401 }
      );
    }

    return NextResponse.json({
      success: true,
      role: data.data.role,
      rut: data.data.rut,
      token: data.data.token,
      user: data.data.user,
    });
  } catch (err) {
    console.error('Error conectando con backend:', err);
    return NextResponse.json(
      { success: false, error: 'No se pudo conectar con el servidor backend' },
      { status: 503 }
    );
  }
}
