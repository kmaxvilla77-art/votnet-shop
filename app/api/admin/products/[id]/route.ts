import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { CONNECT_ERROR, getSupabase, normalizeProduct } from '@/lib/supabase';

function clean(body: any) {
  const out: any = {};
  const fields = ['title','description','category','badge','image_url','selar_url','color','cover','book','ink','art'];
  for (const f of fields) if (f in body) out[f] = body[f] === '' && f !== 'selar_url' && f !== 'title' ? null : String(body[f] ?? '');
  if ('whats_inside' in body) out.whats_inside = Array.isArray(body.whats_inside) ? body.whats_inside.map(String).filter(Boolean) : [];
  if ('price' in body) out.price = Number(body.price || 0);
  if ('currency' in body) out.currency = body.currency === 'NGN' ? 'NGN' : 'USD';
  if ('old_price' in body) out.old_price = body.old_price === '' || body.old_price == null ? null : Number(body.old_price);
  if ('rating' in body) out.rating = body.rating === '' || body.rating == null ? null : Number(body.rating);
  if ('reviews' in body) out.reviews = body.reviews === '' || body.reviews == null ? null : Number(body.reviews);
  if ('visible' in body) out.visible = Boolean(body.visible);
  if ('sort_order' in body) out.sort_order = Number(body.sort_order || 0);
  return out;
}

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  const sb = getSupabase();
  if (!sb) return NextResponse.json({ error: CONNECT_ERROR }, { status: 503 });
  const { id } = await ctx.params;
  const row = clean(await req.json().catch(() => ({})));
  if (row.selar_url && !/^https?:\/\//.test(row.selar_url)) return NextResponse.json({ error: 'Selar link must start with https://' }, { status: 400 });
  let { data, error } = await sb.from('products').update(row).eq('id', id).select().single();
  if (error && /cover|book|ink|art|column/i.test(error.message)) {
    const { cover, book, ink, art, ...rest } = row;
    ({ data, error } = await sb.from('products').update(rest).eq('id', id).select().single());
  }
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ product: normalizeProduct(data) });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  const sb = getSupabase();
  if (!sb) return NextResponse.json({ error: CONNECT_ERROR }, { status: 503 });
  const { id } = await ctx.params;
  const { error } = await sb.from('products').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
