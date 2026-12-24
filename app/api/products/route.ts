import { NextResponse } from 'next/server';
import { getStorefrontProducts } from '@/lib/supabase';
export const dynamic = 'force-dynamic';
export async function GET() {
  const { products, usingSeed } = await getStorefrontProducts();
  return NextResponse.json({ products, usingSeed });
}
