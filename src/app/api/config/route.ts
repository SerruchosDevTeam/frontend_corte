import { NextResponse } from 'next/server';
import { mockStore } from '@/lib/mock-store';
import { ConfigFIFO } from '@/lib/types';

// Mock del futuro endpoint Express: GET /config, PUT /config
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(mockStore.getConfig());
}

export async function PUT(request: Request) {
  const data = (await request.json()) as ConfigFIFO;
  return NextResponse.json(mockStore.updateConfig(data));
}
