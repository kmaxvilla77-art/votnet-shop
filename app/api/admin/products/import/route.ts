import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { CONNECT_ERROR, getSupabase, normalizeProduct } from '@/lib/supabase';
import { SEED_PRODUCTS } from '@/lib/seed';
export const dynamic = 'force-dynamic';

/** One-click: insert the 12 starter products as real, editable/deletable rows.
 *  Only runs when the products table is empty, so it can never duplicate. */
export async function POST() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  const sb = getSupabase();
  if (!sb) return NextResponse.json({ error: CONNECT_ERROR }, { status: 503 });
  const { count, error: countError } = await sb.from('products').select('id', { count: 'exact', head: true });
  if (countError) return NextResponse.json({ error: countError.message }, { status: 500 });
  if ((count ?? 0) > 0) return NextResponse.json({ ok: true, imported: 0, message: 'Products already exist — nothing imported.' });
  const rows = SEED_PRODUCTS.map((p, i) => ({
    title: p.title, description: p.description, whats_inside: p.whats_inside,
    category: p.category, price: p.price, currency: p.currency, old_price: p.old_price,
    badge: p.badge, rating: p.rating, reviews: p.reviews, image_url: p.image_url,
    selar_url: p.selar_url || '', visible: true, sort_order: i + 1, color: p.color || null,
    cover: p.cover || p.color || null, book: p.book || null, ink: p.ink || null, art: p.art || 'book',
  }));
  let { data, error } = await sb.from('products').insert(rows).select();
  if (error && /cover|book|ink|art|column/i.test(error.message)) {
    const stripped = rows.map(({ cover, book, ink, art, ...rest }: any) => rest);
    ({ data, error } = await sb.from('products').insert(stripped).select());
  }
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, imported: data?.length ?? 0, products: (data || []).map(normalizeProduct) });
}
