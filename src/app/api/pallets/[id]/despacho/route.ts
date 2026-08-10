import { NextResponse } from 'next/server';
import { mockStore } from '@/lib/mock-store';

// Mock del futuro endpoint Express: POST /pallets/:id/despacho
export const dynamic = 'force-dynamic';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const body = await request.json().catch(() => ({}));
  const pallet = mockStore.despacharPallet(params.id, body.destino);
  if (!pallet) {
    return NextResponse.json({ error: 'Pallet no encontrado' }, { status: 404 });
  }
  return NextResponse.json(pallet);
}
