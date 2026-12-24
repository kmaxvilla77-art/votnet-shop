import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { CONNECT_ERROR, getSupabase, normalizeProduct } from '@/lib/supabase';
import { SEED_PRODUCTS } from '@/lib/seed';
export const dynamic = 'force-dynamic';

function clean(body: any) {
  return {
    title: String(body.title || '').trim(),
    description: String(body.description || ''),
    whats_inside: Array.isArray(body.whats_inside) ? body.whats_inside.map(String).filter(Boolean) : [],
    category: String(body.category || 'eBooks').trim() || 'eBooks',
    price: Number(body.price || 0),
    currency: body.currency === 'NGN' ? 'NGN' : 'USD',
    old_price: body.old_price === '' || body.old_price == null ? null : Number(body.old_price),
    badge: body.badge ? String(body.badge) : null,
    rating: body.rating === '' || body.rating == null ? null : Number(body.rating),
    reviews: body.reviews === '' || body.reviews == null ? null : Number(body.reviews),
    image_url: body.image_url ? String(body.image_url) : null,
    selar_url: body.selar_url ? String(body.selar_url).trim() : '',
    visible: body.visible !== false,
    sort_order: Number(body.sort_order || 0),
  };
}

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  const sb = getSupabase();
  if (!sb) return NextResponse.json({ products: SEED_PRODUCTS, configured: false });
  const { data, error } = await sb.from('products').select('*').order('sort_order').order('created_at');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ products: (data || []).map(normalizeProduct), configured: true });
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  const sb = getSupabase();
  if (!sb) return NextResponse.json({ error: CONNECT_ERROR }, { status: 503 });
  const row = clean(await req.json().catch(() => ({})));
  if (!row.title) return NextResponse.json({ error: 'Title is required.' }, { status: 400 });
  if (row.selar_url && !/^https?:\/\//.test(row.selar_url)) return NextResponse.json({ error: 'Selar link must start with https://' }, { status: 400 });
  const { data, error } = await sb.from('products').insert(row).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ product: normalizeProduct(data) });
}
