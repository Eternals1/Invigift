import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';

function cleanEnv(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^["']|["']$/g, '').trim();
}

/**
 * Production Midtrans Payment Notification Webhook.
 * Verifies SHA-512 signature before marking payments as paid and publishing sites.
 */
export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();
    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
    } = payload as Record<string, string>;

    let cfEnv: Record<string, unknown> = {};
    try {
      const ctx = await getCloudflareContext({ async: true });
      cfEnv = (ctx.env as unknown as Record<string, unknown>) || {};
    } catch {
      cfEnv = {};
    }
    const pick = (key: string) => cleanEnv(process.env[key]) || cleanEnv(cfEnv[key]);

    const serverKey = pick('MIDTRANS_SERVER_KEY');
    const signatureKeySecret = pick('MIDTRANS_SIGNATURE_KEY');
    const candidateKeys = [signatureKeySecret, serverKey].filter(
      (k, idx, arr) => Boolean(k) && arr.indexOf(k) === idx
    );

    if (candidateKeys.length === 0) {
      return NextResponse.json(
        { error: 'MIDTRANS_SERVER_KEY belum dikonfigurasi di server.' },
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

    const supabaseUrl = pick('NEXT_PUBLIC_SUPABASE_URL');
    const serviceRoleKey = pick('SUPABASE_SERVICE_ROLE_KEY');

    if (supabaseUrl && serviceRoleKey && order_id) {
      const admin = createClient(supabaseUrl, serviceRoleKey);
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

    return NextResponse.json({ received: true, orderId: order_id, status: transaction_status });
  } catch (error) {
    console.error('[API /payments/webhook] Error:', error);
    return NextResponse.json({ error: 'Webhook gagal diproses.' }, { status: 500 });
  }
}
