import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { CONNECT_ERROR, getSupabase } from '@/lib/supabase';
export const dynamic = 'force-dynamic';

/** Bulk CSV import: client parses the CSV and posts { rows: [...] }. */
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  const sb = getSupabase();
  if (!sb) return NextResponse.json({ error: CONNECT_ERROR }, { status: 503 });
  const body = await req.json().catch(() => ({}));
  const input = Array.isArray(body.rows) ? body.rows.slice(0, 1000) : [];
  const rows = input.map((b: any) => ({
    product_id: null,
    product_title: String(b.product_title || b.title || b.product || '').trim(),
    category: b.category ? String(b.category) : null,
    amount: Number(b.amount || b.price || 0),
    currency: String(b.currency || 'USD').toUpperCase() === 'NGN' ? 'NGN' : 'USD',
    sale_date: /^\d{4}-\d{2}-\d{2}/.test(String(b.sale_date || b.date || ''))
      ? String(b.sale_date || b.date).slice(0, 10)
      : new Date().toISOString().slice(0, 10),
    buyer_email: b.buyer_email || b.email ? String(b.buyer_email || b.email) : null,
    notes: b.notes ? String(b.notes) : null,
  })).filter((r: any) => r.product_title && r.amount > 0);
  if (!rows.length) return NextResponse.json({ error: 'No valid rows found. CSV needs columns like product_title, amount, currency, sale_date.' }, { status: 400 });
  const { data, error } = await sb.from('sales').insert(rows).select();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, imported: data?.length ?? 0, skipped: input.length - rows.length });
}
