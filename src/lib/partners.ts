import { supabase, isSupabaseConfigured } from './supabase';
import * as storage from './storage';
import type {
  PartnerCustomerOrderPayload,
  PartnerOrder,
  PartnerProfile,
  QRCodeConfig,
  Site,
  SiteCustomization,
  TemplateColorScheme,
} from '@/types';

const PARTNER_CACHE_KEY = 'invigift_partner_profile';
const LOCAL_PARTNERS_KEY = 'invigift_local_partners';
const LOCAL_PARTNER_ORDERS_KEY = 'invigift_local_partner_orders';

export function getCachedPartnerProfile(): PartnerProfile | null {
  return storage.getItem<PartnerProfile>(PARTNER_CACHE_KEY);
}

export function setCachedPartnerProfile(profile: PartnerProfile | null): void {
  if (!profile) {
    storage.removeItem(PARTNER_CACHE_KEY);
    return;
  }
  storage.setItem(PARTNER_CACHE_KEY, profile);
}

function getLocalPartners(): PartnerProfile[] {
  return storage.getItem<PartnerProfile[]>(LOCAL_PARTNERS_KEY) || [];
}

function saveLocalPartners(list: PartnerProfile[]): void {
  storage.setItem(LOCAL_PARTNERS_KEY, list);
}

function getLocalPartnerOrders(): PartnerOrder[] {
  return storage.getItem<PartnerOrder[]>(LOCAL_PARTNER_ORDERS_KEY) || [];
}

function saveLocalPartnerOrders(list: PartnerOrder[]): void {
  storage.setItem(LOCAL_PARTNER_ORDERS_KEY, list);
}

/**
 * Fetches the active B2B Partner profile for the signed-in user (if registered as a Partner).
 * Automatically binds `user_id` on first login via email match.
 */
export async function fetchMyPartnerProfile(
  fallbackEmail?: string,
  fallbackUserId?: string
): Promise<PartnerProfile | null> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.rpc('get_my_partner_profile');
      if (!error) {
        const profile = (data as PartnerProfile | null) || null;
        setCachedPartnerProfile(profile);
        return profile;
      }
      // Graceful fallback if SQL migration hasn't been executed yet
      console.warn('[Partners] RPC get_my_partner_profile unavailable:', error.message);
    } catch (err) {
      console.warn('[Partners] Error loading partner profile:', err);
    }
  }

  if (fallbackEmail || fallbackUserId) {
    const cleanEmail = (fallbackEmail || '').trim().toLowerCase();
    const local = getLocalPartners().find(
      (p) =>
        p.isActive &&
        ((fallbackUserId && p.userId === fallbackUserId) ||
          (cleanEmail && p.email.toLowerCase() === cleanEmail))
    );
    setCachedPartnerProfile(local || null);
    return local || null;
  }

  return null;
}

export async function updateMyPartnerSettings(
  shopName: string,
  whatsapp: string
): Promise<{ ok: boolean; profile?: PartnerProfile; error?: string }> {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.rpc('update_my_partner_settings', {
      p_shop_name: shopName.trim(),
      p_whatsapp: whatsapp.replace(/\D/g, ''),
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    const updated = data as PartnerProfile;
    setCachedPartnerProfile(updated);
    return { ok: true, profile: updated };
  }

  const cached = getCachedPartnerProfile();
  if (!cached) return { ok: false, error: 'Akun mitra tidak ditemukan.' };
  const next: PartnerProfile = {
    ...cached,
    shopName: shopName.trim(),
    whatsapp: whatsapp.replace(/\D/g, ''),
    updatedAt: new Date().toISOString(),
  };
  const list = getLocalPartners().map((p) => (p.id === next.id ? next : p));
  saveLocalPartners(list);
  setCachedPartnerProfile(next);
  return { ok: true, profile: next };
}

export async function createCustomerOrderLink(params: {
  customerLabel: string;
  defaultTemplateId?: string;
  partner: PartnerProfile;
  userId: string;
}): Promise<{
  ok: boolean;
  order?: PartnerOrder;
  siteId?: string;
  slug?: string;
  error?: string;
}> {
  const cleanLabel = params.customerLabel.trim() || 'Pesanan Customer';
  const defaultTpl = params.defaultTemplateId || 'la-petite-fleuriste';

  if (isSupabaseConfigured) {
    const { data, error } = await supabase.rpc('create_partner_order_link', {
      p_customer_label: cleanLabel,
      p_default_template_id: defaultTpl,
    });
    if (!error && data) {
      const payload = data as { order: PartnerOrder; siteId: string; slug: string };
      return {
        ok: true,
        order: payload.order,
        siteId: payload.siteId,
        slug: payload.slug,
      };
    }
    if (error) {
      return { ok: false, error: error.message };
    }
  }

  // Local dev fallback when offline / non-cloud
  const rand = Math.random().toString(36).slice(2, 10);
  const token = `${params.partner.slug}-${rand}`;
  const siteId = `p_${storage.generateId()}`;
  const slug = `kado-${params.partner.slug.slice(0, 12)}-${rand.slice(0, 6)}`;
  const now = new Date().toISOString();

  const draftSite: Site = {
    id: siteId,
    userId: params.userId,
    templateId: defaultTpl,
    slug,
    customization: { partner_customer_label: cleanLabel },
    colorScheme: {
      primary: '#D86C8C',
      secondary: '#F3B6C8',
      accent: '#FCE4EC',
      background: '#FFF8FA',
      text: '#3B232B',
    },
    font: 'Cormorant Garamond',
    qrConfig: {
      shape: 'rounded',
      foreground: '#141416',
      background: '#FFFFFF',
      cornerColor: '#141416',
    },
    status: 'draft',
    views: 0,
    createdAt: now,
  };
  storage.saveSite(draftSite);

  const order: PartnerOrder = {
    token,
    partnerId: params.partner.id,
    partnerUserId: params.userId,
    siteId,
    customerLabel: cleanLabel,
    status: 'pending_fill',
    submittedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  const existing = getLocalPartnerOrders();
  saveLocalPartnerOrders([order, ...existing]);

  return { ok: true, order, siteId, slug };
}

export async function fetchMyPartnerOrders(userId: string): Promise<PartnerOrder[]> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.rpc('list_my_partner_orders');
      if (!error && Array.isArray(data)) {
        return data as PartnerOrder[];
      }
    } catch (err) {
      console.warn('[Partners] Failed to fetch partner orders:', err);
    }
  }
  return getLocalPartnerOrders().filter((o) => o.partnerUserId === userId);
}

export async function fetchCustomerOrderByToken(
  token: string
): Promise<PartnerCustomerOrderPayload | null> {
  const cleanToken = token.trim();
  if (!cleanToken) return null;

  try {
    const res = await fetch(`/api/partner-orders/${encodeURIComponent(cleanToken)}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const data = (await res.json()) as { payload?: PartnerCustomerOrderPayload | null };
      if (data?.payload) return data.payload;
    }
  } catch {
    // Fallback to direct RPC / local below
  }

  if (isSupabaseConfigured) {
    const { data, error } = await supabase.rpc('get_partner_order_by_token', {
      p_token: cleanToken,
    });
    if (!error && data) {
      return data as PartnerCustomerOrderPayload;
    }
  }

  const localOrder = getLocalPartnerOrders().find((o) => o.token === cleanToken);
  if (!localOrder) return null;
  const localSite = storage.getSiteById(localOrder.siteId);
  if (!localSite) return null;
  const localPartner = getLocalPartners().find((p) => p.id === localOrder.partnerId);

  return {
    order: localOrder,
    partner: {
      shopName: localPartner?.shopName || 'Partner Store',
      slug: localPartner?.slug || 'partner',
      whatsapp: localPartner?.whatsapp || '',
      logoUrl: localPartner?.logoUrl || '',
    },
    site: localSite,
  };
}

export async function checkGlobalSlugAvailable(
  slug: string,
  excludeSiteId?: string | null
): Promise<boolean> {
  const clean = slug.trim().toLowerCase();
  if (clean.length < 3) return false;

  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.rpc('check_site_slug_available', {
        p_slug: clean,
        p_exclude_site_id: excludeSiteId || '',
      });
      if (!error && typeof data === 'boolean') {
        return data;
      }
    } catch {
      // Fallback below
    }
  }

  const existing = storage.getSiteBySlug(clean);
  if (!existing) return true;
  return Boolean(excludeSiteId && existing.id === excludeSiteId);
}

export async function saveCustomerOrderContent(params: {
  token: string;
  templateId: string;
  slug: string;
  title: string;
  customization: SiteCustomization;
  colorScheme: TemplateColorScheme;
  font: string;
  qrConfig: QRCodeConfig;
  markSubmitted?: boolean;
}): Promise<{ ok: boolean; payload?: PartnerCustomerOrderPayload; error?: string }> {
  try {
    const res = await fetch(`/api/partner-orders/${encodeURIComponent(params.token)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      payload?: PartnerCustomerOrderPayload;
      error?: string;
    };
    if (res.ok && data.payload) {
      return { ok: true, payload: data.payload };
    }
    if (!res.ok && data.error) {
      return { ok: false, error: data.error };
    }
  } catch {
    // Fallback to direct RPC / local below
  }

  if (isSupabaseConfigured) {
    const { data, error } = await supabase.rpc('save_partner_order_content', {
      p_token: params.token,
      p_template_id: params.templateId,
      p_slug: params.slug,
      p_title: params.title,
      p_customization: params.customization,
      p_color_scheme: params.colorScheme,
      p_font: params.font,
      p_qr_config: params.qrConfig,
      p_mark_submitted: params.markSubmitted ?? true,
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true, payload: data as PartnerCustomerOrderPayload };
  }

  return { ok: false, error: 'Gagal menyimpan pesanan. Periksa koneksi Anda.' };
}

export function formatWhatsAppNumber(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}
