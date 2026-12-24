import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
export const dynamic = 'force-dynamic';
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  const sb = getSupabase();
  if (!sb) return NextResponse.json({ sales: [], clicks: [], configured: false });
  const [sales, clicks] = await Promise.all([
    sb.from('sales').select('*').order('sale_date', { ascending: false }).limit(5000),
    sb.from('checkout_clicks').select('*').order('created_at', { ascending: false }).limit(5000),
  ]);
  if (sales.error) return NextResponse.json({ error: sales.error.message }, { status: 500 });
  return NextResponse.json({ sales: sales.data || [], clicks: clicks.data || [], configured: true });
}
