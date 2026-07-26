import { NextResponse } from 'next/server';
import { mockStore } from '@/lib/mock-store';

// Mock del futuro endpoint Express: GET /temperatura (sensor de cámara)
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ temperatura: mockStore.getTemperatura() });
}
