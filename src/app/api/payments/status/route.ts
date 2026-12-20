import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';

function cleanEnv(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^["']|["']$/g, '').trim();
}

/**
 * Verifies transaction status directly against Midtrans Core API and syncs
 * Supabase payments + sites status when settled (handles webhook latency & localhost testing).
 */
export async function GET(req: NextRequest) {
  try {
    const orderId = req.nextUrl.searchParams.get('orderId')?.trim();
    const siteId = req.nextUrl.searchParams.get('siteId')?.trim();

    if (!orderId) {
      return NextResponse.json({ error: 'Parameter orderId wajib diisi.' }, { status: 400 });
    }

    let cfEnv: Record<string, unknown> = {};
    try {
      const ctx = await getCloudflareContext({ async: true });
      cfEnv = (ctx.env as unknown as Record<string, unknown>) || {};
    } catch {
      cfEnv = {};
    }
    const pick = (key: string) => cleanEnv(process.env[key]) || cleanEnv(cfEnv[key]);

    const serverKey = pick('MIDTRANS_SERVER_KEY');
    if (!serverKey) {
      return NextResponse.json({
        orderId,
        status: 'sandbox',
        source: 'sandbox',
      });
    }

    const isProduction = pick('MIDTRANS_IS_PRODUCTION').toLowerCase() === 'true';
    const statusUrl = isProduction
      ? `https://api.midtrans.com/v2/${encodeURIComponent(orderId)}/status`
      : `https://api.sandbox.midtrans.com/v2/${encodeURIComponent(orderId)}/status`;

    const authHeader = Buffer.from(`${serverKey}:`).toString('base64');
    const midtransRes = await fetch(statusUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Basic ${authHeader}`,
      },
      cache: 'no-store',
    });

    if (!midtransRes.ok) {
      return NextResponse.json({
        orderId,
        status: 'pending',
        transactionStatus: 'not_found',
        source: 'midtrans',
      });
    }

    const data = (await midtransRes.json()) as Record<string, string>;
    const txStatus = data.transaction_status || 'pending';
    const fraudStatus = data.fraud_status;

    const isPaid =
      txStatus === 'settlement' ||
      (txStatus === 'capture' && (!fraudStatus || fraudStatus === 'accept'));
    const isFailed = ['cancel', 'deny', 'expire', 'failure'].includes(txStatus);
    const normalizedStatus = isPaid ? 'paid' : isFailed ? 'failed' : 'pending';

    const supabaseUrl = pick('NEXT_PUBLIC_SUPABASE_URL');
    const serviceRoleKey = pick('SUPABASE_SERVICE_ROLE_KEY');

    if (supabaseUrl && serviceRoleKey && (isPaid || isFailed)) {
      const admin = createClient(supabaseUrl, serviceRoleKey);
      const nowIso = new Date().toISOString();

      const { data: paymentRow } = await admin
        .from('payments')
        .update({
          status: normalizedStatus,
          paid_at: isPaid ? nowIso : null,
        })
        .eq('id', orderId)
        .select('site_id')
        .maybeSingle();

      const resolvedSiteId = paymentRow?.site_id || siteId;
      if (isPaid && resolvedSiteId) {
        await admin
          .from('sites')
          .update({
            status: 'published',
            published_at: nowIso,
          })
          .eq('id', resolvedSiteId);
      }
    }

    return NextResponse.json({
      orderId,
      status: normalizedStatus,
      transactionStatus: txStatus,
      paymentType: data.payment_type || null,
      source: 'midtrans',
    });
  } catch (error) {
    console.error('[API /payments/status] Error:', error);
    return NextResponse.json(
      { error: 'Gagal memeriksa status pembayaran.' },
      { status: 500 }
    );
  }
}
