import { NextResponse } from 'next/server';
import { mockStore } from '@/lib/mock-store';
import { ActivityEntry } from '@/lib/types';

// Mock del futuro endpoint Express: GET /actividad, POST /actividad
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(mockStore.listActividad());
}

export async function POST(request: Request) {
  const data = (await request.json()) as Omit<ActivityEntry, 'id' | 'fechaHora'>;
  const entry = mockStore.createActividad(data);
  return NextResponse.json(entry, { status: 201 });
}
