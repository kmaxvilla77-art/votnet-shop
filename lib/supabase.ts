import { createClient } from '@supabase/supabase-js';
import { SEED_PRODUCTS } from './seed';
import type { Product } from './types';

// Server-only. The service role key must NEVER be exposed to the browser.
export function supabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function getSupabase() {
  if (!supabaseConfigured()) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const CONNECT_ERROR = 'Supabase is not connected yet. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel (see README), then redeploy. Nothing was saved.';

export function normalizeProduct(row: any): Product {
  return {
    id: String(row.id),
    title: row.title || '',
    description: row.description || '',
    whats_inside: Array.isArray(row.whats_inside) ? row.whats_inside : [],
    category: row.category || 'eBooks',
    price: Number(row.price || 0),
    currency: row.currency === 'NGN' ? 'NGN' : 'USD',
    old_price: row.old_price == null ? null : Number(row.old_price),
    badge: row.badge || null,
    rating: row.rating == null ? null : Number(row.rating),
    reviews: row.reviews == null ? null : Number(row.reviews),
    image_url: row.image_url || null,
    selar_url: row.selar_url || '',
    visible: row.visible !== false,
    sort_order: row.sort_order ?? 0,
    color: row.color || undefined,
  };
}

export async function getStorefrontProducts(): Promise<{ products: Product[]; usingSeed: boolean }> {
  const sb = getSupabase();
  if (!sb) return { products: SEED_PRODUCTS, usingSeed: true };
  const { data, error } = await sb.from('products').select('*').eq('visible', true).order('sort_order').order('created_at');
  if (error || !data) return { products: SEED_PRODUCTS, usingSeed: true };
  return { products: data.map(normalizeProduct), usingSeed: false };
}
