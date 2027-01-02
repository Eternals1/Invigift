import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import {
  extractMayarInvoiceId,
  getMayarInvoiceDetail,
  isMayarOrderId,
  MAYAR_ORDER_PREFIX,
} from '@/lib/mayar';

function cleanEnv(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^["']|["']$/g, '').trim();
}

/**
 * Verifies authoritative payment status from Supabase first (set ONLY by Admin ACC or
 * verified payment webhooks), then falls back to live Mayar V2 / Midtrans Core API checks.
 * NEVER auto-approves or returns 'sandbox' — unverified payments always stay 'pending'.
 */
export async function GET(req: NextRequest) {
  try {
    let orderId = req.nextUrl.searchParams.get('orderId')?.trim() || '';
    const siteId = req.nextUrl.searchParams.get('siteId')?.trim() || '';

    if (!orderId && !siteId) {
      return NextResponse.json(
        { error: 'Parameter orderId atau siteId wajib diisi.' },
        { status: 400 }
      );
    }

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
    const admin =
      supabaseUrl && serviceRoleKey ? createClient(supabaseUrl, serviceRoleKey) : null;

    let resolvedSiteId = siteId;

    // Fallback check via public RLS ('published' sites are readable by anon) when service_role is absent locally
    if (!admin && supabaseUrl && anonKey && siteId) {
      const anonClient = createClient(supabaseUrl, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: pubSite } = await anonClient
        .from('sites')
        .select('id, status')
        .eq('id', siteId)
        .eq('status', 'published')
        .maybeSingle();
      if (pubSite?.status === 'published') {
        return NextResponse.json({
          orderId: orderId || null,
          status: 'paid',
          transactionStatus: 'settled',
          source: 'supabase_published',
        });
      }
    }

    // 1. Authoritative Supabase check (handles Admin ACC & already-processed webhooks)
    if (admin) {
      if (orderId) {
        const { data: existingPayment } = await admin
          .from('payments')
          .select('id, site_id, status')
          .eq('id', orderId)
          .maybeSingle();

        if (existingPayment?.site_id && !resolvedSiteId) {
          resolvedSiteId = existingPayment.site_id;
        }

        if (existingPayment?.status === 'paid') {
          if (resolvedSiteId) {
            await admin
              .from('sites')
              .update({ status: 'published', published_at: new Date().toISOString() })
              .eq('id', resolvedSiteId)
              .neq('status', 'published');
          }
          return NextResponse.json({
            orderId,
            status: 'paid',
            transactionStatus: 'settled',
            source: 'supabase',
          });
        }

        if (existingPayment?.status === 'failed') {
          return NextResponse.json({
            orderId,
            status: 'failed',
            transactionStatus: 'rejected',
            source: 'supabase',
          });
        }
      } else if (siteId) {
        const { data: latestPayments } = await admin
          .from('payments')
          .select('id, site_id, status')
          .eq('site_id', siteId)
          .order('created_at', { ascending: false })
          .limit(1);

        const latest = latestPayments?.[0];
        if (latest) {
          orderId = latest.id;
          if (latest.status === 'paid') {
            await admin
              .from('sites')
              .update({ status: 'published', published_at: new Date().toISOString() })
              .eq('id', siteId)
              .neq('status', 'published');
            return NextResponse.json({
              orderId: latest.id,
              status: 'paid',
              transactionStatus: 'settled',
              source: 'supabase',
            });
          }
          if (latest.status === 'failed') {
            return NextResponse.json({
              orderId: latest.id,
              status: 'failed',
              transactionStatus: 'rejected',
              source: 'supabase',
            });
          }
        }
      }

      // Also check if the site itself was already published by admin
      if (resolvedSiteId) {
        const { data: siteRow } = await admin
          .from('sites')
          .select('status')
          .eq('id', resolvedSiteId)
          .maybeSingle();

        if (siteRow?.status === 'published') {
          return NextResponse.json({
            orderId: orderId || null,
            status: 'paid',
            transactionStatus: 'published',
            source: 'supabase',
          });
        }
      }
    }

    const preferredProvider = pick('PAYMENT_PROVIDER').toLowerCase();
    const mayarApiKey = pick('MAYAR_API_KEY');
    const isMayarProduction = pick('MAYAR_IS_PRODUCTION').toLowerCase() !== 'false';
    const mayarInvoiceId = extractMayarInvoiceId(orderId);

    // 2. Live Mayar V2 check (only when orderId is a real Mayar invoice & key is configured)
    if (mayarApiKey && (isMayarOrderId(orderId) || mayarInvoiceId)) {
      const targetInvoiceId = mayarInvoiceId!;
      const canonicalOrderId = `${MAYAR_ORDER_PREFIX}${targetInvoiceId}`;

      const mayarStatus = await getMayarInvoiceDetail({
        apiKey: mayarApiKey,
        isProduction: isMayarProduction,
        invoiceId: targetInvoiceId,
      });

      const finalSiteId = resolvedSiteId || mayarStatus.siteIdFromExtraData || '';

      if (
        admin &&
        mayarStatus.found &&
        (mayarStatus.normalizedStatus === 'paid' || mayarStatus.normalizedStatus === 'failed')
      ) {
        const nowIso = new Date().toISOString();
        const { data: paymentRow } = await admin
          .from('payments')
          .update({
            status: mayarStatus.normalizedStatus,
            paid_at: mayarStatus.normalizedStatus === 'paid' ? nowIso : null,
          })
          .eq('id', canonicalOrderId)
          .select('site_id')
          .maybeSingle();

        const publishTarget = paymentRow?.site_id || finalSiteId;
        if (mayarStatus.normalizedStatus === 'paid' && publishTarget) {
          await admin
            .from('sites')
            .update({
              status: 'published',
              published_at: nowIso,
            })
            .eq('id', publishTarget);
        }
      }

      return NextResponse.json({
        orderId: canonicalOrderId,
        status: mayarStatus.normalizedStatus,
        transactionStatus: mayarStatus.rawStatus,
        source: 'mayar',
      });
    }

    // 3. Optional Midtrans check (only when PAYMENT_PROVIDER === 'midtrans')
    const midtransServerKey = pick('MIDTRANS_SERVER_KEY');
    if (preferredProvider === 'midtrans' && midtransServerKey && orderId) {
      const isMidtransProduction = pick('MIDTRANS_IS_PRODUCTION').toLowerCase() === 'true';
      const statusUrl = isMidtransProduction
        ? `https://api.midtrans.com/v2/${encodeURIComponent(orderId)}/status`
        : `https://api.sandbox.midtrans.com/v2/${encodeURIComponent(orderId)}/status`;

      const authHeader = Buffer.from(`${midtransServerKey}:`).toString('base64');
      const midtransRes = await fetch(statusUrl, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Basic ${authHeader}`,
        },
        cache: 'no-store',
      });

      if (midtransRes.ok) {
        const data = (await midtransRes.json()) as Record<string, string>;
        const txStatus = data.transaction_status || 'pending';
        const fraudStatus = data.fraud_status;

        const isPaid =
          txStatus === 'settlement' ||
          (txStatus === 'capture' && (!fraudStatus || fraudStatus === 'accept'));
        const isFailed = ['cancel', 'deny', 'expire', 'failure'].includes(txStatus);
        const normalizedStatus = isPaid ? 'paid' : isFailed ? 'failed' : 'pending';

        if (admin && (isPaid || isFailed)) {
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

          const publishTarget = paymentRow?.site_id || resolvedSiteId;
          if (isPaid && publishTarget) {
            await admin
              .from('sites')
              .update({
                status: 'published',
                published_at: nowIso,
              })
              .eq('id', publishTarget);
          }
        }

        return NextResponse.json({
          orderId,
          status: normalizedStatus,
          transactionStatus: txStatus,
          paymentType: data.payment_type || null,
          source: 'midtrans',
        });
      }
    }

    // Default secure state: ALWAYS 'pending' until Admin ACC or verified gateway settlement
    return NextResponse.json({
      orderId: orderId || null,
      status: 'pending',
      transactionStatus: 'awaiting_confirmation',
      source: 'manual_whatsapp',
    });
  } catch (error) {
    console.error('[API /payments/status] Error:', error);
    return NextResponse.json(
      { error: 'Gagal memeriksa status pembayaran.' },
      { status: 500 }
    );
  }
}
