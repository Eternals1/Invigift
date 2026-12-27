/**
 * Mayar.id Headless API V2 helper module (Cloudflare Workers & Node.js compatible).
 * Note: Mayar API V1 (/hl/v1) was deprecated in Oct 2026; this uses /hl/v2 endpoints
 * with safe fallback paths and server-to-server invoice verification.
 */

export const MAYAR_ORDER_PREFIX = 'MYR-';

export function getMayarBaseUrl(isProduction: boolean): string {
  return isProduction ? 'https://api.mayar.id' : 'https://api.mayar.io';
}

export function isMayarOrderId(orderId?: string | null): boolean {
  return Boolean(orderId && orderId.startsWith(MAYAR_ORDER_PREFIX));
}

export function extractMayarInvoiceId(orderIdOrUuid?: string | null): string | null {
  if (!orderIdOrUuid) return null;
  const trimmed = orderIdOrUuid.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith(MAYAR_ORDER_PREFIX)) {
    const raw = trimmed.slice(MAYAR_ORDER_PREFIX.length).trim();
    return raw || null;
  }
  // Accept raw UUID / Mayar ID when passed from webhook payload
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export function formatDisplayInvoiceId(orderId?: string | null): string {
  if (!orderId) return '';
  if (orderId.startsWith(MAYAR_ORDER_PREFIX)) {
    const shortPart = orderId
      .slice(MAYAR_ORDER_PREFIX.length)
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 8)
      .toUpperCase();
    return shortPart ? `INV-MYR-${shortPart}` : orderId;
  }
  return orderId;
}

/**
 * Normalizes an Indonesian phone number to 08xxxxxxxxxx format required by Mayar's `mobile` field.
 * Falls back to a valid placeholder number when the customer signed up with email/OAuth only.
 */
export function sanitizeIndonesianMobile(raw?: string | null): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '081234567890';
  let normalized = digits;
  if (normalized.startsWith('628')) {
    normalized = `0${normalized.slice(2)}`;
  } else if (normalized.startsWith('8')) {
    normalized = `0${normalized}`;
  }
  if (normalized.startsWith('08') && normalized.length >= 10 && normalized.length <= 14) {
    return normalized;
  }
  return '081234567890';
}

export interface CreateMayarInvoiceParams {
  apiKey: string;
  isProduction: boolean;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  amount: number;
  itemName: string;
  description: string;
  redirectUrl: string;
  expiresAtIso: string;
  siteId: string;
  userId?: string;
  templateId: string;
  slug?: string;
}

export interface CreateMayarInvoiceResult {
  invoiceId: string;
  orderId: string;
  transactionId: string | null;
  paymentUrl: string;
  expiresAtIso: string;
}

export async function createMayarInvoice(
  params: CreateMayarInvoiceParams
): Promise<CreateMayarInvoiceResult> {
  const baseUrl = getMayarBaseUrl(params.isProduction);
  const payload = {
    name: (params.customerName || 'Pelanggan Invigift').trim().slice(0, 60) || 'Pelanggan Invigift',
    email: (params.customerEmail || 'pelanggan@invigift.biz.id').trim(),
    mobile: sanitizeIndonesianMobile(params.customerPhone),
    redirectUrl: params.redirectUrl,
    description: params.description.slice(0, 200),
    expiredAt: params.expiresAtIso,
    items: [
      {
        quantity: 1,
        rate: params.amount,
        description: params.itemName.slice(0, 120),
      },
    ],
    extraData: {
      noCustomer: (params.userId || params.siteId).slice(0, 64),
      idProd: params.siteId,
      siteId: params.siteId,
      templateId: params.templateId,
      slug: params.slug || '',
    },
  };

  // Try official V2 endpoint first, with plural fallback if Mayar routes shift
  const candidatePaths = ['/hl/v2/invoice/create', '/hl/v2/invoices/create'];
  let lastStatus = 500;
  let lastErrorText = '';

  for (const path of candidatePaths) {
    const res = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (res.status === 404 && path !== candidatePaths[candidatePaths.length - 1]) {
      continue;
    }

    const rawText = await res.text();
    lastStatus = res.status;
    lastErrorText = rawText;

    if (!res.ok) {
      break;
    }

    let parsed: {
      statusCode?: number;
      messages?: string;
      data?: Record<string, unknown>;
    } = {};
    try {
      parsed = JSON.parse(rawText);
    } catch {
      throw new Error('Respons Mayar API tidak valid (bukan JSON).');
    }

    const data = parsed.data || {};
    const invoiceId = typeof data.id === 'string' ? data.id.trim() : '';
    const rawLink =
      (typeof data.paymentUrl === 'string' && data.paymentUrl.trim()) ||
      (typeof data.link === 'string' && data.link.trim()) ||
      '';

    if (!invoiceId || !rawLink) {
      throw new Error(
        `Respons Mayar tidak menyertakan ID atau tautan pembayaran (${parsed.messages || 'incomplete data'}).`
      );
    }

    const paymentUrl = rawLink.startsWith('http')
      ? rawLink
      : `https://${params.isProduction ? 'mayar.id' : 'mayar.io'}/invoices/${rawLink}`;

    const transactionId =
      (typeof data.transactionId === 'string' && data.transactionId) ||
      (typeof data.transaction_id === 'string' && data.transaction_id) ||
      null;

    return {
      invoiceId,
      orderId: `${MAYAR_ORDER_PREFIX}${invoiceId}`,
      transactionId,
      paymentUrl,
      expiresAtIso: params.expiresAtIso,
    };
  }

  let detail = '';
  try {
    const errJson = JSON.parse(lastErrorText) as {
      messages?: string;
      message?: string;
      error?: string;
    };
    detail = errJson.messages || errJson.message || errJson.error || '';
  } catch {
    detail = lastErrorText.slice(0, 180);
  }

  throw new Error(
    `Gagal membuat tagihan Mayar (HTTP ${lastStatus}, mode ${
      params.isProduction ? 'Production' : 'Sandbox'
    })${detail ? `: ${detail}` : ''}`
  );
}

export interface MayarInvoiceStatusResult {
  found: boolean;
  invoiceId: string;
  normalizedStatus: 'paid' | 'failed' | 'pending';
  rawStatus: string;
  amount: number | null;
  siteIdFromExtraData: string | null;
}

export async function getMayarInvoiceDetail(params: {
  apiKey: string;
  isProduction: boolean;
  invoiceId: string;
}): Promise<MayarInvoiceStatusResult> {
  const baseUrl = getMayarBaseUrl(params.isProduction);
  const encoded = encodeURIComponent(params.invoiceId);
  const candidatePaths = [`/hl/v2/invoices/${encoded}`, `/hl/v2/invoice/${encoded}`];

  for (const path of candidatePaths) {
    const res = await fetch(`${baseUrl}${path}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (res.status === 404 && path !== candidatePaths[candidatePaths.length - 1]) {
      continue;
    }

    if (!res.ok) {
      return {
        found: false,
        invoiceId: params.invoiceId,
        normalizedStatus: 'pending',
        rawStatus: `http_${res.status}`,
        amount: null,
        siteIdFromExtraData: null,
      };
    }

    const parsed = (await res.json()) as {
      data?: Record<string, unknown>;
    };
    const data = parsed?.data || {};

    const rawStatusValue = data.status;
    const rawStatus =
      typeof rawStatusValue === 'string'
        ? rawStatusValue.toLowerCase().trim()
        : rawStatusValue === true
        ? 'paid'
        : 'unpaid';

    const transactions = Array.isArray(data.transactions)
      ? (data.transactions as Array<Record<string, unknown>>)
      : [];

    const hasSettledTx = transactions.some((tx) => {
      const txStatus = String(tx?.status || tx?.transactionStatus || '').toLowerCase();
      return (
        txStatus === 'paid' ||
        txStatus === 'settled' ||
        txStatus === 'success' ||
        tx?.status === true
      );
    });

    const isPaid =
      rawStatus === 'paid' ||
      rawStatus === 'settled' ||
      rawStatus === 'success' ||
      rawStatus === 'completed' ||
      hasSettledTx;

    const expiredEpoch =
      typeof data.expiredAt === 'number'
        ? data.expiredAt
        : typeof data.expiredAt === 'string'
        ? Date.parse(data.expiredAt)
        : NaN;
    const isExpiredByTime = !isPaid && Number.isFinite(expiredEpoch) && expiredEpoch < Date.now();

    const isFailed =
      !isPaid &&
      (['closed', 'cancelled', 'canceled', 'expired', 'failed'].includes(rawStatus) ||
        isExpiredByTime);

    const extraData =
      data.extraData && typeof data.extraData === 'object'
        ? (data.extraData as Record<string, unknown>)
        : {};
    const siteIdFromExtraData =
      (typeof extraData.siteId === 'string' && extraData.siteId) ||
      (typeof extraData.idProd === 'string' && extraData.idProd) ||
      null;

    const amount = typeof data.amount === 'number' ? data.amount : null;

    return {
      found: true,
      invoiceId: params.invoiceId,
      normalizedStatus: isPaid ? 'paid' : isFailed ? 'failed' : 'pending',
      rawStatus,
      amount,
      siteIdFromExtraData,
    };
  }

  return {
    found: false,
    invoiceId: params.invoiceId,
    normalizedStatus: 'pending',
    rawStatus: 'not_found',
    amount: null,
    siteIdFromExtraData: null,
  };
}
