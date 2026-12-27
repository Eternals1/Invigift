import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { getTemplateById } from '@/data/templates';
import { createMayarInvoice } from '@/lib/mayar';

function cleanEnv(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^["']|["']$/g, '').trim();
}

async function readRuntimeEnv(): Promise<Record<string, string>> {
  let cfEnv: Record<string, unknown> = {};
  try {
    const ctx = await getCloudflareContext({ async: true });
    cfEnv = (ctx.env as unknown as Record<string, unknown>) || {};
  } catch {
    cfEnv = {};
  }
  const pick = (key: string) => cleanEnv(cfEnv[key]) || cleanEnv(process.env[key]);
  return {
    NEXT_PUBLIC_APP_URL: pick('NEXT_PUBLIC_APP_URL'),
    NEXT_PUBLIC_SUPABASE_URL: pick('NEXT_PUBLIC_SUPABASE_URL'),
    SUPABASE_SERVICE_ROLE_KEY: pick('SUPABASE_SERVICE_ROLE_KEY'),
    PAYMENT_PROVIDER: pick('PAYMENT_PROVIDER'),
    MAYAR_API_KEY: pick('MAYAR_API_KEY'),
    MAYAR_IS_PRODUCTION: pick('MAYAR_IS_PRODUCTION'),
    MIDTRANS_SERVER_KEY: pick('MIDTRANS_SERVER_KEY'),
    MIDTRANS_IS_PRODUCTION: pick('MIDTRANS_IS_PRODUCTION'),
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      siteId,
      userId,
      templateId,
      method,
      slug,
      customerName,
      customerEmail,
      customerPhone,
    } = body as {
      siteId?: string;
      userId?: string;
      templateId?: string;
      method?: string;
      slug?: string;
      customerName?: string;
      customerEmail?: string;
      customerPhone?: string;
    };

    if (!siteId || !templateId) {
      return NextResponse.json(
        { error: 'Parameter siteId dan templateId wajib diisi.' },
        { status: 400 }
      );
    }

    const template = getTemplateById(templateId);
    if (!template) {
      return NextResponse.json(
        { error: 'Template tidak ditemukan.' },
        { status: 404 }
      );
    }

    // Canonical server-side pricing (never trust client-submitted price)
    const amount = template.price;
    const now = new Date();

    const env = await readRuntimeEnv();
    const configuredAppUrl = (env.NEXT_PUBLIC_APP_URL || '').replace(/\/+$/, '');
    const requestOrigin = req.nextUrl.origin.replace(/\/+$/, '');
    const isRequestLiveDomain =
      Boolean(requestOrigin) &&
      !requestOrigin.includes('localhost') &&
      !requestOrigin.includes('127.0.0.1');
    const isConfiguredLocalhost =
      configuredAppUrl.includes('localhost') || configuredAppUrl.includes('127.0.0.1');
    const appOrigin =
      isRequestLiveDomain && isConfiguredLocalhost
        ? requestOrigin
        : configuredAppUrl || requestOrigin;

    const persistPendingPaymentServerSide = async (
      resolvedOrderId: string,
      paymentMethod: string
    ) => {
      const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
      const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
      if (!supabaseUrl || !serviceRoleKey || !userId) return;
      try {
        const admin = createClient(supabaseUrl, serviceRoleKey);
        await admin.from('payments').upsert({
          id: resolvedOrderId,
          site_id: siteId,
          user_id: userId,
          amount,
          method: paymentMethod,
          status: 'pending',
          created_at: now.toISOString(),
        });
      } catch (err) {
        console.warn('[API /payments/create] Server-side payment log skipped:', err);
      }
    };

    const preferredProvider = env.PAYMENT_PROVIDER.toLowerCase();
    const mayarApiKey = env.MAYAR_API_KEY;
    const midtransServerKey = env.MIDTRANS_SERVER_KEY;

    const useMayar =
      Boolean(mayarApiKey) && preferredProvider !== 'midtrans' && preferredProvider !== 'sandbox';
    const useMidtrans =
      !useMayar &&
      Boolean(midtransServerKey) &&
      preferredProvider !== 'sandbox' &&
      preferredProvider !== 'mayar';

    // 1. Primary Integration: Mayar.id Headless API V2
    if (useMayar) {
      // Default to Production (api.mayar.id) unless explicitly set to "false" for Sandbox (api.mayar.io)
      const isMayarProduction = env.MAYAR_IS_PRODUCTION.toLowerCase() !== 'false';
      const expiresAt = new Date(now.getTime() + 60 * 60 * 1000).toISOString();
      const redirectUrl = `${appOrigin}/success/${encodeURIComponent(siteId)}?provider=mayar`;

      try {
        const mayarSession = await createMayarInvoice({
          apiKey: mayarApiKey,
          isProduction: isMayarProduction,
          customerName: customerName || 'Pelanggan Invigift',
          customerEmail: customerEmail || 'pelanggan@invigift.biz.id',
          customerPhone,
          amount,
          itemName: `Template Invigift: ${template.name.id} (${slug || siteId})`,
          description: `Aktivasi halaman hadiah digital Invigift - ${template.name.id} (${appOrigin}/s/${slug || siteId})`,
          redirectUrl,
          expiresAtIso: expiresAt,
          siteId,
          userId,
          templateId: template.id,
          slug,
        });

        await persistPendingPaymentServerSide(mayarSession.orderId, method || 'qris');

        return NextResponse.json({
          orderId: mayarSession.orderId,
          mayarInvoiceId: mayarSession.invoiceId,
          siteId,
          amount,
          method: method || 'qris',
          provider: 'mayar',
          mode: isMayarProduction ? 'mayar_production' : 'mayar_sandbox',
          isProduction: isMayarProduction,
          redirectUrl: mayarSession.paymentUrl,
          expiresAt: mayarSession.expiresAtIso,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Gagal menghubungi layanan pembayaran Mayar.';
        console.error('[API /payments/create] Mayar error:', message);
        return NextResponse.json({ error: message }, { status: 502 });
      }
    }

    const dateStamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}`;
    const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const orderId = `INV-IGT-${dateStamp}-${randomSuffix}`;
    const expiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString();

    // 2. Secondary Integration: Midtrans Snap (modular fallback)
    if (useMidtrans) {
      const isProduction = env.MIDTRANS_IS_PRODUCTION.toLowerCase() === 'true';
      const baseUrl = isProduction
        ? 'https://app.midtrans.com/snap/v1/transactions'
        : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
      const authHeader = Buffer.from(`${midtransServerKey}:`).toString('base64');

      const snapResponse = await fetch(baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Basic ${authHeader}`,
        },
        body: JSON.stringify({
          transaction_details: {
            order_id: orderId,
            gross_amount: amount,
          },
          item_details: [
            {
              id: template.id,
              price: amount,
              quantity: 1,
              name: `${template.name.id} (${slug || siteId})`.slice(0, 50),
            },
          ],
          customer_details: {
            first_name: (customerName || 'Pelanggan Invigift').slice(0, 50),
            email: customerEmail || 'pelanggan@invigift.biz.id',
          },
          expiry: {
            unit: 'minutes',
            duration: 15,
          },
          callbacks: {
            finish: `${appOrigin}/success/${siteId}?order_id=${encodeURIComponent(orderId)}`,
          },
        }),
      });

      if (!snapResponse.ok) {
        const errText = await snapResponse.text();
        let detail = '';
        try {
          const parsed = JSON.parse(errText) as {
            error_messages?: string[];
            status_message?: string;
          };
          detail = parsed.error_messages?.join('; ') || parsed.status_message || '';
        } catch {
          detail = errText.slice(0, 160);
        }
        console.error('[API /payments/create] Midtrans Snap error:', snapResponse.status, detail);
        return NextResponse.json(
          {
            error: `Gagal membuat sesi Midtrans (HTTP ${snapResponse.status}, mode ${
              isProduction ? 'Production' : 'Sandbox'
            })${detail ? `: ${detail}` : ''}`,
          },
          { status: 502 }
        );
      }

      const snapData = await snapResponse.json();
      await persistPendingPaymentServerSide(orderId, method || 'qris');

      return NextResponse.json({
        orderId,
        siteId,
        amount,
        method: method || 'qris',
        provider: 'midtrans',
        mode: isProduction ? 'production' : 'midtrans_sandbox',
        isProduction,
        snapToken: snapData.token,
        redirectUrl: snapData.redirect_url,
        expiresAt,
      });
    }

    // 3. Built-in Local Sandbox Checkout (when neither MAYAR_API_KEY nor MIDTRANS_SERVER_KEY is set)
    return NextResponse.json({
      orderId,
      siteId,
      amount,
      method: method || 'qris',
      provider: 'sandbox',
      mode: 'sandbox',
      isProduction: false,
      qrisPayload: `https://qris.id/pay?merchant=INVIGIFT_INDONESIA&order=${orderId}&amount=${amount}`,
      virtualAccount: `8831${String(Math.floor(100000000000 + Math.random() * 899999999999))}`,
      expiresAt,
    });
  } catch (error) {
    console.error('[API /payments/create] Error:', error);
    return NextResponse.json(
      { error: 'Gagal membuat tagihan pembayaran.' },
      { status: 500 }
    );
  }
}
