import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { RsvpAttendanceStatus, SiteRsvp } from '@/types';

interface CloudflareEnvVars {
  NEXT_PUBLIC_SUPABASE_URL?: string;
  NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;
}

function cleanEnv(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^["']|["']$/g, '').trim();
}

async function resolveSupabaseConfig(): Promise<{ url: string; anonKey: string }> {
  let cfEnv: CloudflareEnvVars = {};
  try {
    const ctx = await getCloudflareContext({ async: true });
    cfEnv = (ctx.env as unknown as CloudflareEnvVars) || {};
  } catch {
    cfEnv = {};
  }
  const url =
    cleanEnv(cfEnv.NEXT_PUBLIC_SUPABASE_URL) || cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey =
    cleanEnv(cfEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
    cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return { url, anonKey };
}

function buildSupabaseClient(url: string, anonKey: string, bearerToken?: string) {
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: bearerToken
      ? { headers: { Authorization: `Bearer ${bearerToken}` } }
      : undefined,
  });
}

function mapRowToRsvp(row: Record<string, unknown>): SiteRsvp {
  const rawAtt = String(row.attendance || 'hadir');
  const attendance: RsvpAttendanceStatus =
    rawAtt === 'tidak_hadir' || rawAtt === 'ragu' ? rawAtt : 'hadir';
  return {
    id: String(row.id || ''),
    siteId: String(row.site_id || ''),
    guestName: String(row.guest_name || ''),
    attendance,
    guestCount: Math.max(0, Number(row.guest_count ?? (attendance === 'tidak_hadir' ? 0 : 1))),
    message: String(row.message || ''),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

export async function GET(req: NextRequest) {
  const siteId = req.nextUrl.searchParams.get('siteId')?.trim() || '';
  if (!siteId) {
    return NextResponse.json({ error: 'Parameter siteId diperlukan.' }, { status: 400 });
  }

  const { url, anonKey } = await resolveSupabaseConfig();
  if (!url || !anonKey || url.includes('demo-project')) {
    return NextResponse.json(
      { error: 'Supabase belum dikonfigurasi.', fallback: true },
      { status: 503 }
    );
  }

  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  try {
    const client = buildSupabaseClient(url, anonKey, token || undefined);
    const { data, error } = await client
      .from('site_rsvps')
      .select('id, site_id, guest_name, attendance, guest_count, message, created_at')
      .eq('site_id', siteId)
      .order('created_at', { ascending: false })
      .limit(400);

    if (error) {
      return NextResponse.json(
        { error: error.message, fallback: true },
        { status: 503 }
      );
    }

    const rsvps = (data || []).map((row) => mapRowToRsvp(row as Record<string, unknown>));
    return NextResponse.json({ rsvps });
  } catch (err) {
    console.error('[API /rsvp GET]', err);
    return NextResponse.json(
      { error: 'Gagal memuat data kehadiran.', fallback: true },
      { status: 503 }
    );
  }
}

export async function POST(req: NextRequest) {
  const { url, anonKey } = await resolveSupabaseConfig();
  if (!url || !anonKey || url.includes('demo-project')) {
    return NextResponse.json(
      { error: 'Supabase belum dikonfigurasi.', fallback: true },
      { status: 503 }
    );
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
  }

  const siteId = String(body.siteId || '').trim();
  const guestName = String(body.guestName || '').trim().slice(0, 80);
  const rawAtt = String(body.attendance || 'hadir').trim();
  const attendance: RsvpAttendanceStatus =
    rawAtt === 'tidak_hadir' || rawAtt === 'ragu' ? rawAtt : 'hadir';
  const rawPax = Number(body.guestCount ?? 1);
  const guestCount =
    attendance === 'tidak_hadir'
      ? 0
      : Math.min(10, Math.max(1, Number.isFinite(rawPax) ? Math.round(rawPax) : 1));
  const message = String(body.message || '').trim().slice(0, 500);

  if (!siteId || !guestName) {
    return NextResponse.json(
      { error: 'Nama tamu wajib diisi.' },
      { status: 400 }
    );
  }

  const id =
    String(body.id || '').trim() ||
    `rsvp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const createdAt = new Date().toISOString();

  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  try {
    const client = buildSupabaseClient(url, anonKey, token || undefined);
    const { data, error } = await client
      .from('site_rsvps')
      .insert({
        id,
        site_id: siteId,
        guest_name: guestName,
        attendance,
        guest_count: guestCount,
        message,
        created_at: createdAt,
      })
      .select('id, site_id, guest_name, attendance, guest_count, message, created_at')
      .single();

    if (error) {
      return NextResponse.json(
        { error: error.message, fallback: true },
        { status: 503 }
      );
    }

    return NextResponse.json({
      rsvp: mapRowToRsvp((data || {}) as Record<string, unknown>),
    });
  } catch (err) {
    console.error('[API /rsvp POST]', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan konfirmasi kehadiran.', fallback: true },
      { status: 503 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id')?.trim() || '';
  const siteId = req.nextUrl.searchParams.get('siteId')?.trim() || '';
  if (!id || !siteId) {
    return NextResponse.json({ error: 'Parameter id dan siteId diperlukan.' }, { status: 400 });
  }

  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return NextResponse.json({ error: 'Autentikasi pemilik diperlukan.' }, { status: 401 });
  }

  const { url, anonKey } = await resolveSupabaseConfig();
  if (!url || !anonKey || url.includes('demo-project')) {
    return NextResponse.json(
      { error: 'Supabase belum dikonfigurasi.', fallback: true },
      { status: 503 }
    );
  }

  try {
    const client = buildSupabaseClient(url, anonKey, token);
    const { error } = await client
      .from('site_rsvps')
      .delete()
      .eq('id', id)
      .eq('site_id', siteId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[API /rsvp DELETE]', err);
    return NextResponse.json({ error: 'Gagal menghapus entri kehadiran.' }, { status: 500 });
  }
}
