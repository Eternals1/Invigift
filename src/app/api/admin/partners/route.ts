import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';

function cleanEnv(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^["']|["']$/g, '').trim();
}

async function getAdminContext(req: NextRequest) {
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
  const adminEmailsRaw = pick('ADMIN_EMAILS') || 'aska.siapa@gmail.com';
  const adminEmails = adminEmailsRaw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (!supabaseUrl || (!serviceRoleKey && !anonKey)) {
    return {
      ok: false as const,
      status: 503,
      error: 'Konfigurasi Supabase belum tersedia di server.',
    };
  }

  const authHeader = req.headers.get('authorization') || '';
  const bearer = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';

  if (!bearer) {
    return {
      ok: false as const,
      status: 401,
      error: 'Silakan masuk terlebih dahulu menggunakan akun admin.',
    };
  }

  const verifyClient = createClient(supabaseUrl, serviceRoleKey || anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: authErr } = await verifyClient.auth.getUser(bearer);
  const email = userData?.user?.email?.trim().toLowerCase() || '';

  if (authErr || !email || !adminEmails.includes(email)) {
    return {
      ok: false as const,
      status: 403,
      error: 'Akses ditolak. Gunakan akun email admin resmi.',
    };
  }

  // Prefer service_role when present; fall back to user-scoped JWT client (calls SECURITY DEFINER admin RPCs)
  const rpcClient = serviceRoleKey
    ? verifyClient
    : createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: `Bearer ${bearer}` } },
        auth: { persistSession: false, autoRefreshToken: false },
      });

  return { ok: true as const, rpcClient, adminEmail: email };
}

export async function GET(req: NextRequest) {
  try {
    const ctx = await getAdminContext(req);
    if (!ctx.ok) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    const { data, error } = await ctx.rpcClient.rpc('admin_list_partners');
    if (error) {
      return NextResponse.json(
        {
          error: error.message.includes('admin_list_partners')
            ? 'Tabel/RPC Mitra belum dijalankan di Supabase SQL Editor. Jalankan file supabase_schema.sql terlebih dahulu.'
            : error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ partners: Array.isArray(data) ? data : [] });
  } catch (err) {
    console.error('[API /admin/partners] GET error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat daftar mitra.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getAdminContext(req);
    if (!ctx.ok) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    const body = (await req.json()) as {
      id?: string;
      email?: string;
      slug?: string;
      shopName?: string;
      whatsapp?: string;
      partnerPrice?: number;
      freeCredits?: number;
      isActive?: boolean;
      notes?: string;
    };

    const { data, error } = await ctx.rpcClient.rpc('admin_upsert_partner', {
      p_id: body.id || '',
      p_email: body.email || '',
      p_slug: body.slug || '',
      p_shop_name: body.shopName || '',
      p_whatsapp: body.whatsapp || '',
      p_partner_price:
        typeof body.partnerPrice === 'number' && Number.isFinite(body.partnerPrice)
          ? Math.max(0, Math.round(body.partnerPrice))
          : 22000,
      p_free_credits:
        typeof body.freeCredits === 'number' && Number.isFinite(body.freeCredits)
          ? Math.max(0, Math.round(body.freeCredits))
          : 0,
      p_is_active: body.isActive ?? true,
      p_notes: body.notes || '',
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true, partner: data });
  } catch (err) {
    console.error('[API /admin/partners] POST error:', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan data mitra.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await getAdminContext(req);
    if (!ctx.ok) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    const id = req.nextUrl.searchParams.get('id')?.trim() || '';
    if (!id) {
      return NextResponse.json({ error: 'ID mitra wajib diisi.' }, { status: 400 });
    }

    const { error } = await ctx.rpcClient.rpc('admin_delete_partner', {
      p_partner_id: id,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[API /admin/partners] DELETE error:', err);
    return NextResponse.json(
      { error: 'Gagal menghapus mitra.' },
      { status: 500 }
    );
  }
}
