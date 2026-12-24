import { NextRequest, NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const items = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
    const sb = getSupabase();
    if (sb && items.length) {
      await sb.from('checkout_clicks').insert(items.map((i: any) => ({
        product_ref: String(i.id || ''), product_title: String(i.title || '').slice(0, 200),
      })));
    }
  } catch { /* best-effort only, never block checkout */ }
  return NextResponse.json({ ok: true });
}
