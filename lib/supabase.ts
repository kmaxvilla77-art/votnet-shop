import { createClient } from '@supabase/supabase-js';
import { SEED_PRODUCTS } from './seed';
import type { Product } from './types';

// Server-only. The service role / secret key must NEVER be exposed to the browser.
//
// Env aliases: the official Supabase <-> Vercel integration syncs newer names
// (SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_PUBLISHABLE_KEY) and, while legacy
// keys are enabled, SUPABASE_SERVICE_ROLE_KEY + NEXT_PUBLIC_SUPABASE_URL. Accept
// every combination so the shop works whichever set Vercel actually has.
export function supabaseUrl() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '';
}
export function supabaseServerKey() {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';
}
export function supabaseConfigured() {
  return Boolean(supabaseUrl() && supabaseServerKey());
}

export function getSupabase() {
  if (!supabaseConfigured()) return null;
  return createClient(supabaseUrl(), supabaseServerKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const CONNECT_ERROR =
  'Supabase is not connected. In Vercel, connect the Supabase integration (or add SUPABASE_URL + SUPABASE_SECRET_KEY, or NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY), then redeploy. Nothing was saved.';

export type ConnectionStatus = {
  configured: boolean;
  connected: boolean;
  productCount: number | null;
  error: string | null;
  env: { url: boolean; serverKey: boolean };
};

/** Real connectivity probe for the admin panel — never returns secret values. */
export async function connectionStatus(): Promise<ConnectionStatus> {
  const env = { url: Boolean(supabaseUrl()), serverKey: Boolean(supabaseServerKey()) };
  const sb = getSupabase();
  if (!sb) {
    return {
      configured: false, connected: false, productCount: null, env,
      error: !env.url && !env.serverKey
        ? 'No Supabase environment variables found in Vercel.'
        : !env.url
          ? 'Supabase URL is missing (SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL).'
          : 'Supabase server key is missing (SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY).',
    };
  }
  const { count, error } = await sb.from('products').select('id', { count: 'exact', head: true });
  if (error) return { configured: true, connected: false, productCount: null, env, error: error.message };
  return { configured: true, connected: true, productCount: count ?? 0, env, error: null };
}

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
    color: row.color || row.cover || undefined,
    cover: row.cover || row.color || null,
    book: row.book || null,
    ink: row.ink || null,
    art: row.art || null,
  };
}

export async function getStorefrontProducts(): Promise<{ products: Product[]; usingSeed: boolean; error: string | null }> {
  const sb = getSupabase();
  if (!sb) return { products: SEED_PRODUCTS, usingSeed: true, error: CONNECT_ERROR };
  const { data, error } = await sb.from('products').select('*').eq('visible', true).order('sort_order').order('created_at');
  if (error || !data) {
    console.error('[votnet] Supabase products query failed:', error?.message);
    return { products: SEED_PRODUCTS, usingSeed: true, error: error?.message || 'Supabase query failed.' };
  }
  // Connected: return exactly what's in the database, even if empty (owner
  // deleted everything) — never resurrect seed products.
  return { products: data.map(normalizeProduct), usingSeed: false, error: null };
}
