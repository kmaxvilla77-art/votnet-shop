import { NextRequest, NextResponse } from 'next/server';
import { adminConfigured, checkPassword, setSessionCookie } from '@/lib/auth';
export async function POST(req: NextRequest) {
  if (!adminConfigured()) {
    return NextResponse.json({ error: 'ADMIN_PASSWORD is not set. Add it in Vercel Environment Variables, then redeploy.' }, { status: 503 });
  }
  const body = await req.json().catch(() => ({}));
  if (!checkPassword(String(body.password || ''))) {
    return NextResponse.json({ error: 'Wrong password.' }, { status: 401 });
  }
  await setSessionCookie();
  return NextResponse.json({ ok: true });
}
