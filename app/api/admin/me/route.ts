import { NextResponse } from 'next/server';
import { adminConfigured, isAdmin } from '@/lib/auth';
import { connectionStatus, supabaseConfigured } from '@/lib/supabase';
export const dynamic = 'force-dynamic';
export async function GET() {
  const authed = await isAdmin();
  return NextResponse.json({
    configured: adminConfigured(),
    authed,
    supabase: supabaseConfigured(),
    connection: authed ? await connectionStatus() : null,
  });
}
