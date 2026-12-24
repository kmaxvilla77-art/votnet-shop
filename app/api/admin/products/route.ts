import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { CONNECT_ERROR, connectionStatus, getSupabase, normalizeProduct } from '@/lib/supabase';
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
    color: body.color ? String(body.color) : null,
    cover: body.cover ? String(body.cover) : (body.color ? String(body.color) : null),
    book: body.book ? String(body.book) : null,
    ink: body.ink ? String(body.ink) : null,
    art: ['book','phone','stack','checklist'].includes(body.art) ? body.art : 'book',
  };
}

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  const connection = await connectionStatus();
  const sb = getSupabase();
  // Never pass seed products off as real rows: admin shows the true DB state.
  if (!sb) return NextResponse.json({ products: [], configured: false, connected: false, connection, error: connection.error });
  const { data, error } = await sb.from('products').select('*').order('sort_order').order('created_at');
  if (error) return NextResponse.json({ products: [], configured: true, connected: false, connection, error: error.message });
  return NextResponse.json({ products: (data || []).map(normalizeProduct), configured: true, connected: true, connection });
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  const sb = getSupabase();
  if (!sb) return NextResponse.json({ error: CONNECT_ERROR }, { status: 503 });
  const row = clean(await req.json().catch(() => ({})));
  if (!row.title) return NextResponse.json({ error: 'Title is required.' }, { status: 400 });
  if (row.selar_url && !/^https?:\/\//.test(row.selar_url)) return NextResponse.json({ error: 'Selar link must start with https://' }, { status: 400 });
  let { data, error } = await sb.from('products').insert(row).select().single();
  if (error && /cover|book|ink|art|column/i.test(error.message)) {
    // Production DB may predate the cover-art columns — save without them.
    const { cover, book, ink, art, ...rest } = row as any;
    ({ data, error } = await sb.from('products').insert(rest).select().single());
  }
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ product: normalizeProduct(data) });
}
