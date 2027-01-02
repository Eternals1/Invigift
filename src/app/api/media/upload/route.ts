import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';

interface R2PutOptions {
  httpMetadata?: {
    contentType?: string;
    cacheControl?: string;
  };
}

interface R2BucketBinding {
  put: (
    key: string,
    value: ArrayBuffer | Uint8Array | ReadableStream | string,
    options?: R2PutOptions
  ) => Promise<unknown>;
}

interface InvigiftCloudflareEnv {
  MEDIA_BUCKET?: R2BucketBinding;
  NEXT_PUBLIC_R2_PUBLIC_URL?: string;
  NEXT_PUBLIC_SUPABASE_URL?: string;
  NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;
}

function cleanEnv(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^["']|["']$/g, '').trim();
}

const DEFAULT_R2_PUBLIC_URL = 'https://media.invigift.biz.id';
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/mp4': 'm4a',
  'audio/m4a': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/webm': 'webm',
};

function sanitizeFolderSegment(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'uploads';
}

export async function POST(req: NextRequest) {
  try {
    // Guard: in local dev (next dev / wrangler dev), initOpenNextCloudflareForDev()
    // mounts a local Miniflare emulated R2 bucket (.wrangler/state/v3/r2). Writing
    // there while returning https://media.invigift.biz.id/... always 404s in the browser.
    const reqHost = (req.nextUrl.hostname || '').toLowerCase();
    const isLocalHost =
      reqHost === 'localhost' ||
      reqHost === '127.0.0.1' ||
      reqHost === '::1' ||
      reqHost.endsWith('.local');
    if (process.env.NODE_ENV !== 'production' || isLocalHost) {
      return NextResponse.json(
        {
          error:
            'Cloudflare R2 lokal (Miniflare) tidak tersinkron ke domain publik; gunakan fallback penyimpanan.',
          fallback: true,
        },
        { status: 503 }
      );
    }

    let cfEnv: InvigiftCloudflareEnv = {};
    try {
      const ctx = await getCloudflareContext({ async: true });
      cfEnv = (ctx.env as unknown as InvigiftCloudflareEnv) || {};
    } catch {
      cfEnv = {};
    }

    // 1. Verify authenticated Supabase session before granting R2 write access
    const supabaseUrl =
      cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL) || cleanEnv(cfEnv.NEXT_PUBLIC_SUPABASE_URL);
    const supabaseAnonKey =
      cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
      cleanEnv(cfEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY);

    if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('demo-project')) {
      return NextResponse.json(
        { error: 'Supabase belum dikonfigurasi untuk verifikasi upload.', fallback: true },
        { status: 503 }
      );
    }

    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const partnerOrderToken = (req.headers.get('x-partner-token') || '').trim();

    if (!token && !partnerOrderToken) {
      return NextResponse.json(
        { error: 'Sesi masuk atau tautan pesanan mitra diperlukan untuk mengunggah media.' },
        { status: 401 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    let uploadOwnerFolder = '';

    if (token) {
      const { data: userData, error: authError } = await supabase.auth.getUser(token);
      if (authError || !userData?.user) {
        return NextResponse.json(
          { error: 'Token sesi tidak valid atau kedaluwarsa.' },
          { status: 401 }
        );
      }
      uploadOwnerFolder = sanitizeFolderSegment(userData.user.id);
    } else {
      const { data: orderPayload, error: orderErr } = await supabase.rpc(
        'get_partner_order_by_token',
        { p_token: partnerOrderToken }
      );
      const siteInfo = (orderPayload as { site?: { id?: string; status?: string } } | null)?.site;
      if (orderErr || !siteInfo?.id) {
        return NextResponse.json(
          { error: 'Tautan pesanan mitra tidak valid.' },
          { status: 401 }
        );
      }
      if (siteInfo.status === 'published') {
        return NextResponse.json(
          { error: 'Pesanan ini sudah diaktifkan dan tidak dapat diubah lagi.' },
          { status: 403 }
        );
      }
      uploadOwnerFolder = `partner-orders/${sanitizeFolderSegment(siteInfo.id)}`;
    }

    // 2. Access Cloudflare R2 binding directly via OpenNext Cloudflare context
    const bucket = cfEnv.MEDIA_BUCKET;
    const cfPublicUrl = cleanEnv(cfEnv.NEXT_PUBLIC_R2_PUBLIC_URL);

    if (!bucket) {
      return NextResponse.json(
        { error: 'Cloudflare R2 binding tidak tersedia di environment ini.', fallback: true },
        { status: 503 }
      );
    }

    // 3. Parse and validate multipart media payload
    const formData = await req.formData();
    const file = formData.get('file');
    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { error: 'File media tidak ditemukan.' },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran file maksimal 12MB.' },
        { status: 413 }
      );
    }

    const contentType = (file.type || '').toLowerCase().trim();
    const ext = ALLOWED_MIME_EXT[contentType];
    if (!ext) {
      return NextResponse.json(
        { error: `Format media (${contentType || 'unknown'}) tidak diizinkan.` },
        { status: 415 }
      );
    }

    const randomPart = Math.random().toString(36).substring(2, 10);
    const objectKey = `${uploadOwnerFolder}/${Date.now()}_${randomPart}.${ext}`;

    const bytes = await file.arrayBuffer();
    await bucket.put(objectKey, bytes, {
      httpMetadata: {
        contentType,
        cacheControl: 'public, max-age=31536000, immutable',
      },
    });

    // Prefer Cloudflare Runtime Secret over build-time inlined NEXT_PUBLIC_* and never emit ISP-blocked *.r2.dev URLs
    const rawPublicBase =
      cfPublicUrl || cleanEnv(process.env.NEXT_PUBLIC_R2_PUBLIC_URL) || DEFAULT_R2_PUBLIC_URL;
    const safePublicBase = /\.r2\.dev(\/|$)/i.test(rawPublicBase)
      ? DEFAULT_R2_PUBLIC_URL
      : rawPublicBase;
    const publicBase = safePublicBase.trim().replace(/\/+$/, '');

    return NextResponse.json({
      url: `${publicBase}/${objectKey}`,
      key: objectKey,
      storage: 'r2',
    });
  } catch (err) {
    console.error('[API /media/upload] R2 upload error:', err);
    return NextResponse.json(
      { error: 'Gagal mengunggah media ke Cloudflare R2.', fallback: true },
      { status: 500 }
    );
  }
}
