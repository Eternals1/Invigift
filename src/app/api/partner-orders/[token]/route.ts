import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';

function cleanEnv(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^["']|["']$/g, '').trim();
}

async function readSupabaseClient() {
  let cfEnv: Record<string, unknown> = {};
  try {
    const ctx = await getCloudflareContext({ async: true });
    cfEnv = (ctx.env as unknown as Record<string, unknown>) || {};
  } catch {
    cfEnv = {};
  }
  const pick = (key: string) => cleanEnv(cfEnv[key]) || cleanEnv(process.env[key]);
  const supabaseUrl = pick('NEXT_PUBLIC_SUPABASE_URL');
  const serviceRoleKey = pick('SUPABASE_SERVICE_ROLE_KEY');
  const anonKey = pick('NEXT_PUBLIC_SUPABASE_ANON_KEY');
  const key = serviceRoleKey || anonKey;

  if (!supabaseUrl || !key || supabaseUrl.includes('demo-project')) {
    return null;
  }

  return createClient(supabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const cleanToken = (token || '').trim();
    if (!cleanToken) {
      return NextResponse.json({ error: 'Token pesanan kosong.' }, { status: 400 });
    }

    const client = await readSupabaseClient();
    if (!client) {
      return NextResponse.json(
        { error: 'Supabase belum dikonfigurasi.', fallback: true },
        { status: 503 }
      );
    }

    const checkSlug = req.nextUrl.searchParams.get('checkSlug')?.trim().toLowerCase();
    const excludeSiteId = req.nextUrl.searchParams.get('excludeSiteId')?.trim() || '';
    if (checkSlug) {
      const { data, error } = await client.rpc('check_site_slug_available', {
        p_slug: checkSlug,
        p_exclude_site_id: excludeSiteId,
      });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ available: Boolean(data) });
    }

    const { data, error } = await client.rpc('get_partner_order_by_token', {
      p_token: cleanToken,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json(
        { error: 'Tautan pesanan tidak ditemukan atau sudah tidak berlaku.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ payload: data });
  } catch (err) {
    console.error('[API /partner-orders/[token]] GET error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat data pesanan.' },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const cleanToken = (token || '').trim();
    if (!cleanToken) {
      return NextResponse.json({ error: 'Token pesanan tidak valid.' }, { status: 400 });
    }

    const client = await readSupabaseClient();
    if (!client) {
      return NextResponse.json(
        { error: 'Supabase belum dikonfigurasi.', fallback: true },
        { status: 503 }
      );
    }

    const body = (await req.json()) as {
      templateId?: string;
      slug?: string;
      title?: string;
      customization?: Record<string, unknown>;
      colorScheme?: Record<string, unknown>;
      font?: string;
      qrConfig?: Record<string, unknown>;
      markSubmitted?: boolean;
    };

    const { data, error } = await client.rpc('save_partner_order_content', {
      p_token: cleanToken,
      p_template_id: body.templateId || '',
      p_slug: body.slug || '',
      p_title: body.title || '',
      p_customization: body.customization || {},
      p_color_scheme: body.colorScheme || null,
      p_font: body.font || '',
      p_qr_config: body.qrConfig || null,
      p_mark_submitted: body.markSubmitted ?? true,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true, payload: data });
  } catch (err) {
    console.error('[API /partner-orders/[token]] PUT error:', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan pesanan.' },
      { status: 500 }
    );
  }
}
