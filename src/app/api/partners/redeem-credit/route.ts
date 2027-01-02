import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';

function cleanEnv(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^["']|["']$/g, '').trim();
}

export async function POST(req: NextRequest) {
  try {
    let cfEnv: Record<string, unknown> = {};
    try {
      const ctx = await getCloudflareContext({ async: true });
      cfEnv = (ctx.env as unknown as Record<string, unknown>) || {};
    } catch {
      cfEnv = {};
    }
    const pick = (key: string) => cleanEnv(cfEnv[key]) || cleanEnv(process.env[key]);

    const supabaseUrl = pick('NEXT_PUBLIC_SUPABASE_URL');
    const anonKey = pick('NEXT_PUBLIC_SUPABASE_ANON_KEY');
    if (!supabaseUrl || !anonKey) {
      return NextResponse.json(
        { error: 'Konfigurasi Supabase belum tersedia.' },
        { status: 503 }
      );
    }

    const authHeader = req.headers.get('authorization') || '';
    const bearer = authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : '';

    if (!bearer) {
      return NextResponse.json(
        { error: 'Sesi login mitra diperlukan.' },
        { status: 401 }
      );
    }

    const body = (await req.json()) as { siteId?: string };
    const siteId = (body.siteId || '').trim();
    if (!siteId) {
      return NextResponse.json(
        { error: 'Parameter siteId wajib diisi.' },
        { status: 400 }
      );
    }

    const userScopedClient = createClient(supabaseUrl, anonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${bearer}`,
        },
      },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data, error } = await userScopedClient.rpc('redeem_partner_free_credit', {
      p_site_id: siteId,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(data || { ok: true });
  } catch (err) {
    console.error('[API /partners/redeem-credit] Error:', err);
    return NextResponse.json(
      { error: 'Gagal mengaktifkan kuota gratis mitra.' },
      { status: 500 }
    );
  }
}
