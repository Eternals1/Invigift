import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';

function cleanEnv(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^["']|["']$/g, '').trim();
}

function safeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function readRuntimeEnv() {
  let cfEnv: Record<string, unknown> = {};
  try {
    const ctx = await getCloudflareContext({ async: true });
    cfEnv = (ctx.env as unknown as Record<string, unknown>) || {};
  } catch {
    cfEnv = {};
  }
  const pick = (key: string) => cleanEnv(cfEnv[key]) || cleanEnv(process.env[key]);
  const adminEmailsRaw = pick('ADMIN_EMAILS') || 'aska.siapa@gmail.com';
  const adminEmails = adminEmailsRaw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  return {
    supabaseUrl: pick('NEXT_PUBLIC_SUPABASE_URL'),
    serviceRoleKey: pick('SUPABASE_SERVICE_ROLE_KEY'),
    adminSecret: pick('ADMIN_PANEL_SECRET'),
    adminEmails,
  };
}

async function authorizeAdmin(req: NextRequest) {
  const env = await readRuntimeEnv();
  if (!env.supabaseUrl || !env.serviceRoleKey) {
    return {
      ok: false as const,
      status: 503,
      error: 'SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di server Cloudflare.',
    };
  }

  const adminClient = createClient(env.supabaseUrl, env.serviceRoleKey);

  // Method 1: Verify authenticated Supabase user JWT against ADMIN_EMAILS whitelist
  const authHeader = req.headers.get('authorization') || '';
  const bearer = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';

  if (bearer) {
    const { data, error } = await adminClient.auth.getUser(bearer);
    const email = data?.user?.email?.trim().toLowerCase() || '';
    if (!error && email && env.adminEmails.includes(email)) {
      return { ok: true as const, adminClient, adminEmail: email };
    }
  }

  // Method 2: Optional ADMIN_PANEL_SECRET header (only when configured on server)
  const providedSecret = req.headers.get('x-admin-secret')?.trim() || '';
  if (env.adminSecret && providedSecret && safeEquals(providedSecret, env.adminSecret)) {
    return { ok: true as const, adminClient, adminEmail: env.adminEmails[0] || 'admin' };
  }

  return {
    ok: false as const,
    status: 403,
    error: 'Akses ditolak. Silakan masuk menggunakan akun email admin resmi.',
  };
}

/**
 * GET /api/admin/payments?status=pending|paid|failed|all
 * Lists customer orders enriched with site & customer info for 1-tap Admin ACC.
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await authorizeAdmin(req);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const statusFilter = (req.nextUrl.searchParams.get('status') || 'all').toLowerCase();
    let query = auth.adminClient
      .from('payments')
      .select('id, site_id, user_id, amount, status, method, created_at, paid_at')
      .order('created_at', { ascending: false })
      .limit(120);

    if (['pending', 'paid', 'failed'].includes(statusFilter)) {
      query = query.eq('status', statusFilter);
    }

    const { data: paymentRows, error: payErr } = await query;
    if (payErr) {
      return NextResponse.json({ error: payErr.message }, { status: 500 });
    }

    const payments = paymentRows || [];
    const siteIds = Array.from(new Set(payments.map((p) => p.site_id).filter(Boolean)));
    const userIds = Array.from(new Set(payments.map((p) => p.user_id).filter(Boolean)));

    const sitesMap = new Map<
      string,
      { id: string; slug: string; title: string | null; template_id: string; status: string }
    >();
    const usersMap = new Map<string, { id: string; name: string; email: string }>();

    if (siteIds.length > 0) {
      const { data: siteRows } = await auth.adminClient
        .from('sites')
        .select('id, slug, title, template_id, status')
        .in('id', siteIds);
      for (const s of siteRows || []) {
        sitesMap.set(s.id, s);
      }
    }

    if (userIds.length > 0) {
      const { data: userRows } = await auth.adminClient
        .from('users')
        .select('id, name, email')
        .in('id', userIds);
      for (const u of userRows || []) {
        usersMap.set(u.id, u);
      }
    }

    const enriched = payments.map((p) => {
      const site = sitesMap.get(p.site_id);
      const customer = usersMap.get(p.user_id);
      return {
        id: p.id,
        siteId: p.site_id,
        userId: p.user_id,
        amount: p.amount,
        status: p.status,
        method: p.method || 'manual_whatsapp',
        createdAt: p.created_at,
        paidAt: p.paid_at,
        siteSlug: site?.slug || null,
        siteTitle: site?.title || null,
        templateId: site?.template_id || null,
        siteStatus: site?.status || null,
        customerName: customer?.name || null,
        customerEmail: customer?.email || null,
      };
    });

    return NextResponse.json({
      ok: true,
      adminEmail: auth.adminEmail,
      payments: enriched,
    });
  } catch (error) {
    console.error('[API /admin/payments GET] Error:', error);
    return NextResponse.json({ error: 'Gagal memuat daftar pembayaran.' }, { status: 500 });
  }
}

/**
 * POST /api/admin/payments
 * Body: { orderId: string, siteId?: string, action: 'approve' | 'reject' }
 * Server-authoritative approval that marks payment 'paid' and publishes the site.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await authorizeAdmin(req);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = (await req.json()) as {
      orderId?: string;
      siteId?: string;
      action?: 'approve' | 'reject';
    };

    const orderId = body.orderId?.trim() || '';
    const action = body.action;

    if (!orderId || (action !== 'approve' && action !== 'reject')) {
      return NextResponse.json(
        { error: 'Parameter orderId dan action (approve/reject) wajib diisi.' },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const nextPaymentStatus = action === 'approve' ? 'paid' : 'failed';

    const { data: updatedPayment, error: updateErr } = await auth.adminClient
      .from('payments')
      .update({
        status: nextPaymentStatus,
        paid_at: action === 'approve' ? nowIso : null,
      })
      .eq('id', orderId)
      .select('id, site_id, status')
      .maybeSingle();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    const resolvedSiteId = updatedPayment?.site_id || body.siteId?.trim() || '';

    if (action === 'approve' && resolvedSiteId) {
      const { error: siteErr } = await auth.adminClient
        .from('sites')
        .update({
          status: 'published',
          published_at: nowIso,
        })
        .eq('id', resolvedSiteId);

      if (siteErr) {
        return NextResponse.json({ error: siteErr.message }, { status: 500 });
      }
    }

    return NextResponse.json({
      ok: true,
      orderId,
      siteId: resolvedSiteId || null,
      status: nextPaymentStatus,
      siteStatus: action === 'approve' ? 'published' : 'pending_payment',
    });
  } catch (error) {
    console.error('[API /admin/payments POST] Error:', error);
    return NextResponse.json({ error: 'Gagal memproses konfirmasi admin.' }, { status: 500 });
  }
}
