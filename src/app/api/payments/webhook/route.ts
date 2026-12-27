import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import {
  extractMayarInvoiceId,
  getMayarInvoiceDetail,
  MAYAR_ORDER_PREFIX,
} from '@/lib/mayar';

function cleanEnv(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^["']|["']$/g, '').trim();
}

function safeTokenEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Health check endpoint so Mayar's Webhook URL tester / monitoring confirms reachability.
 */
export async function GET() {
  return NextResponse.json({
    ok: true,
    service: 'Invigift Payment Webhook (Mayar V2 & Midtrans)',
  });
}

/**
 * Unified Production Payment Webhook supporting:
 * 1. Mayar.id (`payment.received`) with optional `?token=` check + server-to-server Mayar API V2 verification.
 * 2. Midtrans Snap SHA-512 signature notification fallback.
 */
export async function POST(req: NextRequest) {
  try {
    const payload = (await req.json()) as Record<string, unknown>;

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
    const admin =
      supabaseUrl && serviceRoleKey ? createClient(supabaseUrl, serviceRoleKey) : null;

    // Detect Mayar webhook envelope (`{ event: "payment.received", data: { ... } }`)
    const isMayarPayload =
      typeof payload.event === 'string' ||
      req.nextUrl.searchParams.get('provider') === 'mayar' ||
      (payload.data !== null && typeof payload.data === 'object' && !('signature_key' in payload));

    if (isMayarPayload) {
      const expectedToken = pick('MAYAR_WEBHOOK_TOKEN');
      if (expectedToken) {
        const providedToken =
          req.nextUrl.searchParams.get('token')?.trim() ||
          req.headers.get('x-callback-token')?.trim() ||
          req.headers.get('x-webhook-token')?.trim() ||
          '';

        if (!providedToken || !safeTokenEquals(providedToken, expectedToken)) {
          return NextResponse.json(
            { error: 'Token webhook Mayar tidak valid.' },
            { status: 403 }
          );
        }
      }

      const eventName = String(payload.event || '').toLowerCase();
      // Acknowledge non-payment events (e.g. payment.reminder or test ping) with 200 OK
      if (eventName && eventName !== 'payment.received' && eventName !== 'testing') {
        return NextResponse.json({
          received: true,
          provider: 'mayar',
          ignoredEvent: eventName,
        });
      }

      if (eventName === 'testing') {
        return NextResponse.json({
          received: true,
          provider: 'mayar',
          test: true,
        });
      }

      const data =
        payload.data && typeof payload.data === 'object'
          ? (payload.data as Record<string, unknown>)
          : {};
      const extraData =
        data.extraData && typeof data.extraData === 'object'
          ? (data.extraData as Record<string, unknown>)
          : {};

      const candidateIds = [
        typeof data.invoiceId === 'string' ? data.invoiceId : '',
        typeof data.paymentLinkId === 'string' ? data.paymentLinkId : '',
        typeof data.id === 'string' ? data.id : '',
      ].filter(Boolean);

      let siteIdFromWebhook =
        (typeof extraData.siteId === 'string' && extraData.siteId.trim()) ||
        (typeof extraData.idProd === 'string' && extraData.idProd.trim()) ||
        '';

      // If Mayar doesn't mirror extraData on certain payment channels, look up pending MYR-* order in Supabase
      let matchedOrderId = '';
      if (admin) {
        for (const rawId of candidateIds) {
          const cleanUuid = extractMayarInvoiceId(rawId) || rawId;
          const candidateOrder = `${MAYAR_ORDER_PREFIX}${cleanUuid}`;
          const { data: row } = await admin
            .from('payments')
            .select('id, site_id')
            .eq('id', candidateOrder)
            .maybeSingle();
          if (row) {
            matchedOrderId = row.id;
            if (!siteIdFromWebhook) siteIdFromWebhook = row.site_id;
            break;
          }
        }

        if (!matchedOrderId && siteIdFromWebhook) {
          const { data: rows } = await admin
            .from('payments')
            .select('id, site_id')
            .eq('site_id', siteIdFromWebhook)
            .like('id', `${MAYAR_ORDER_PREFIX}%`)
            .order('created_at', { ascending: false })
            .limit(1);
          if (rows?.[0]) {
            matchedOrderId = rows[0].id;
          }
        }
      }

      const mayarApiKey = pick('MAYAR_API_KEY');
      const isMayarProduction = pick('MAYAR_IS_PRODUCTION').toLowerCase() !== 'false';

      if (!mayarApiKey && !expectedToken) {
        return NextResponse.json(
          { error: 'MAYAR_API_KEY belum dikonfigurasi di server.' },
          { status: 503 }
        );
      }

      // Server-to-server verification against Mayar API V2 to prevent spoofed webhook requests
      let verifiedPaid = false;
      let verifiedInvoiceId = extractMayarInvoiceId(matchedOrderId) || '';
      const idsToVerify = Array.from(
        new Set([verifiedInvoiceId, ...candidateIds].filter(Boolean))
      );

      if (mayarApiKey && idsToVerify.length > 0) {
        for (const candidateInvoiceId of idsToVerify) {
          const detail = await getMayarInvoiceDetail({
            apiKey: mayarApiKey,
            isProduction: isMayarProduction,
            invoiceId: candidateInvoiceId,
          });
          if (detail.found) {
            verifiedInvoiceId = candidateInvoiceId;
            if (!siteIdFromWebhook && detail.siteIdFromExtraData) {
              siteIdFromWebhook = detail.siteIdFromExtraData;
            }
            if (detail.normalizedStatus === 'paid') {
              verifiedPaid = true;
              break;
            }
          }
        }
      } else if (expectedToken) {
        // Token was cryptographically verified above and MAYAR_API_KEY wasn't set
        const rawTxStatus = String(data.transactionStatus || data.status || '').toLowerCase();
        verifiedPaid =
          data.status === true ||
          rawTxStatus === 'settled' ||
          rawTxStatus === 'paid' ||
          rawTxStatus === 'success';
      }

      if (!verifiedPaid) {
        return NextResponse.json(
          {
            received: true,
            provider: 'mayar',
            verified: false,
            message: 'Pembayaran belum terkonfirmasi lunas di API Mayar.',
          },
          { status: 202 }
        );
      }

      const finalOrderId =
        matchedOrderId ||
        (verifiedInvoiceId ? `${MAYAR_ORDER_PREFIX}${verifiedInvoiceId}` : '');
      const nowIso = new Date().toISOString();

      if (admin) {
        let targetSiteId = siteIdFromWebhook;

        if (finalOrderId) {
          const { data: updatedPayment } = await admin
            .from('payments')
            .update({
              status: 'paid',
              paid_at: nowIso,
            })
            .eq('id', finalOrderId)
            .select('site_id')
            .maybeSingle();

          if (!targetSiteId && updatedPayment?.site_id) {
            targetSiteId = updatedPayment.site_id;
          }
        }

        if (targetSiteId) {
          await admin
            .from('sites')
            .update({
              status: 'published',
              published_at: nowIso,
            })
            .eq('id', targetSiteId);
        }
      }

      return NextResponse.json({
        received: true,
        provider: 'mayar',
        orderId: finalOrderId || null,
        siteId: siteIdFromWebhook || null,
        status: 'paid',
      });
    }

    // --- Midtrans Webhook Fallback ---
    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
    } = payload as Record<string, string>;

    const serverKey = pick('MIDTRANS_SERVER_KEY');
    const signatureKeySecret = pick('MIDTRANS_SIGNATURE_KEY');
    const candidateKeys = [signatureKeySecret, serverKey].filter(
      (k, idx, arr) => Boolean(k) && arr.indexOf(k) === idx
    );

    if (candidateKeys.length === 0) {
      return NextResponse.json(
        { error: 'Konfigurasi webhook pembayaran belum aktif di server.' },
        { status: 503 }
      );
    }

    const isValidSignature = candidateKeys.some((key) => {
      const expected = crypto
        .createHash('sha512')
        .update(`${order_id}${status_code}${gross_amount}${key}`)
        .digest('hex');
      return signature_key === expected;
    });

    if (!isValidSignature) {
      return NextResponse.json({ error: 'Signature tidak valid.' }, { status: 403 });
    }

    const isPaid =
      (transaction_status === 'capture' && (!fraud_status || fraud_status === 'accept')) ||
      transaction_status === 'settlement';
    const isFailed = ['cancel', 'deny', 'expire', 'failure'].includes(transaction_status);

    if (admin && order_id) {
      const nextStatus = isPaid ? 'paid' : isFailed ? 'failed' : 'pending';
      const nowIso = new Date().toISOString();

      const { data: paymentRow } = await admin
        .from('payments')
        .update({
          status: nextStatus,
          paid_at: isPaid ? nowIso : null,
        })
        .eq('id', order_id)
        .select('site_id')
        .maybeSingle();

      if (isPaid && paymentRow?.site_id) {
        await admin
          .from('sites')
          .update({
            status: 'published',
            published_at: nowIso,
          })
          .eq('id', paymentRow.site_id);
      }
    }

    return NextResponse.json({
      received: true,
      provider: 'midtrans',
      orderId: order_id,
      status: transaction_status,
    });
  } catch (error) {
    console.error('[API /payments/webhook] Error:', error);
    return NextResponse.json({ error: 'Webhook gagal diproses.' }, { status: 500 });
  }
}
