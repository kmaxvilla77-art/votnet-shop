import { NextResponse } from 'next/server';
import { adminConfigured, isAdmin } from '@/lib/auth';
import { supabaseConfigured } from '@/lib/supabase';
export const dynamic = 'force-dynamic';
export async function GET() {
  return NextResponse.json({ configured: adminConfigured(), authed: await isAdmin(), supabase: supabaseConfigured() });
}
