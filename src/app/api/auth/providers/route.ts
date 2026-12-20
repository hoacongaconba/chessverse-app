import { NextResponse } from 'next/server';
import { getPublicProviderStatus } from '@/lib/server/oauth';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(getPublicProviderStatus());
}
