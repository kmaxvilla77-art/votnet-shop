import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { CONNECT_ERROR, getSupabase } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  const sb = getSupabase();
  if (!sb) return NextResponse.json({ error: CONNECT_ERROR }, { status: 503 });
  const form = await req.formData().catch(() => null);
  const file = form?.get('file') as File | null;
  if (!file) return NextResponse.json({ error: 'No image file received.' }, { status: 400 });
  if (!file.type.startsWith('image/')) return NextResponse.json({ error: 'Please upload an image file.' }, { status: 400 });
  if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: 'Image must be under 5MB.' }, { status: 400 });
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const buf = Buffer.from(await file.arrayBuffer());
  const { error } = await sb.storage.from('product-images').upload(path, buf, { contentType: file.type, upsert: false });
  if (error) return NextResponse.json({ error: 'Upload failed: ' + error.message + ' (Did you create the public storage bucket named product-images?)' }, { status: 500 });
  const { data } = sb.storage.from('product-images').getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl });
}
