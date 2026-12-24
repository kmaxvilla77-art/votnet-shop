import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { CONNECT_ERROR, connectionStatus, getSupabase } from '@/lib/supabase';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  const connection = await connectionStatus();
  const sb = getSupabase();
  if (!sb) return NextResponse.json({ sales: [], configured: false, connected: false, connection, error: connection.error });
  const { data, error } = await sb.from('sales').select('*').order('sale_date', { ascending: false }).limit(1000);
  if (error) return NextResponse.json({ sales: [], configured: true, connected: false, connection, error: error.message });
  return NextResponse.json({ sales: data || [], configured: true, connected: true, connection });
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  const sb = getSupabase();
  if (!sb) return NextResponse.json({ error: CONNECT_ERROR }, { status: 503 });
  const b = await req.json().catch(() => ({}));
  const row = {
    product_id: b.product_id && /^[0-9a-f-]{36}$/i.test(String(b.product_id)) ? String(b.product_id) : null,
    product_title: String(b.product_title || '').trim(),
    category: b.category ? String(b.category) : null,
    amount: Number(b.amount || 0),
    currency: b.currency === 'NGN' ? 'NGN' : 'USD',
    sale_date: String(b.sale_date || new Date().toISOString().slice(0, 10)),
    buyer_email: b.buyer_email ? String(b.buyer_email) : null,
    notes: b.notes ? String(b.notes) : null,
  };
  if (!row.product_title || !(row.amount > 0)) return NextResponse.json({ error: 'Product title and an amount above 0 are required.' }, { status: 400 });
  const { data, error } = await sb.from('sales').insert(row).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ sale: data });
}
