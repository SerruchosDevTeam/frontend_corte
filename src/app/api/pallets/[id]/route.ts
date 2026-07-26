import { NextResponse } from 'next/server';
import { mockStore } from '@/lib/mock-store';
import { UpdatePalletDTO } from '@/lib/types';

// Mock del futuro endpoint Express: PATCH /pallets/:id (update/mover)
export const dynamic = 'force-dynamic';

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const data = (await request.json()) as UpdatePalletDTO;
  const pallet = mockStore.updatePallet(params.id, data);
  if (!pallet) {
    return NextResponse.json({ error: 'Pallet no encontrado' }, { status: 404 });
  }
  return NextResponse.json(pallet);
}
