import { NextResponse } from 'next/server';
import { mockStore } from '@/lib/mock-store';
import { CreatePalletDTO } from '@/lib/types';

// Mock del futuro endpoint Express: GET /pallets, POST /pallets
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(mockStore.listPallets());
}

export async function POST(request: Request) {
  const data = (await request.json()) as CreatePalletDTO;
  const pallet = mockStore.createPallet(data);
  return NextResponse.json(pallet, { status: 201 });
}
