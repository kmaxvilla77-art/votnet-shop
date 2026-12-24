import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { CONNECT_ERROR, getSupabase } from '@/lib/supabase';
export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  const sb = getSupabase();
  if (!sb) return NextResponse.json({ error: CONNECT_ERROR }, { status: 503 });
  const { id } = await ctx.params;
  const { error } = await sb.from('sales').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
