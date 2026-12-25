import { User, Site, Payment, Language, SiteRsvp, RsvpAttendanceStatus } from '../types';
import { supabase, isSupabaseConfigured } from './supabase';

export const STORAGE_KEYS = {
  USERS: 'invigift_users',
  CURRENT_USER: 'invigift_current_user',
  SITES: 'invigift_sites',
  PAYMENTS: 'invigift_payments',
  LANGUAGE: 'invigift_language',
  DRAFT_SITE: 'invigift_draft_site',
  RSVPS: 'invigift_rsvps',
} as const;

export const generateId = (): string => {
  return Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
};

export const getItem = <T>(key: string): T | null => {
  if (typeof window === 'undefined') return null;
  try {
    const item = window.localStorage.getItem(key);
    return item ? (JSON.parse(item) as T) : null;
  } catch (error) {
    console.error(`[Storage] Error reading ${key}:`, error);
    return null;
  }
};

export const setItem = <T>(key: string, value: T): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`[Storage] Error writing ${key}:`, error);
  }
};

export const removeItem = (key: string): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    console.error(`[Storage] Error removing ${key}:`, error);
  }
};

// User operations
export const isCloud = (): boolean => isSupabaseConfigured;

export const getUsers = (): User[] => {
  return getItem<User[]>(STORAGE_KEYS.USERS) || [];
};

export const saveUser = (user: User): void => {
  const users = getUsers();
  const existingIndex = users.findIndex((u) => u.id === user.id);

  if (existingIndex >= 0) {
    users[existingIndex] = user;
  } else {
    users.push(user);
  }

  setItem(STORAGE_KEYS.USERS, users);

  if (isSupabaseConfigured) {
    supabase
      .from('users')
      .upsert({
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        created_at: user.createdAt || new Date().toISOString(),
        language: user.language || 'id',
      })
      .then(({ error }) => {
        if (error) console.error('[Supabase] Failed to save user:', error.message);
      });
  }
};

export const getCurrentUser = (): User | null => {
  return getItem<User>(STORAGE_KEYS.CURRENT_USER);
};

export const setCurrentUser = (user: User): void => {
  setItem(STORAGE_KEYS.CURRENT_USER, user);
};

export const clearCurrentUser = (): void => {
  removeItem(STORAGE_KEYS.CURRENT_USER);
};

// All known base64 media fields across active gift templates (SakuraGift & VelvetLetter)
export const MEDIA_FIELDS = [
  'couple_photo',
  'photo',
  'song',
  'audio',
  'bucket_flower',
  'memory_photo_1',
  'memory_photo_2',
  'memory_photo_3',
  'memory_photo_4',
  'memory_photo_5',
  'memory_photo_6',
  'memory_photo_7',
  'memory_photo_8',
  'slide_1_photo',
  'slide_2_photo',
  'slide_3_photo',
  'menu_icon_1',
  'menu_icon_2',
  'menu_icon_3',
  'menu_icon_4',
  'photo_1',
  'photo_2',
  'photo_3',
  'photo_4',
  'photo_5',
  'photo_6',
  'photo_7',
  'photo_8',
  'hero_photo',
  'memory_1',
  'memory_2',
  'memory_3',
  'memory_4',
  'memory_5',
  'memory_6',
  'secret_gift_photo',
  'couple_hero_photo',
  'bride_photo',
  'groom_photo',
  'calendar_mini_photo',
  'story_1_photo',
  'story_2_photo',
  'story_3_photo',
  'gallery_1',
  'gallery_2',
  'gallery_3',
  'gallery_4',
  'gallery_5',
  'gallery_6',
  'song_1_cover',
  'song_1_audio',
  'song_2_cover',
  'song_2_audio',
  'song_3_cover',
  'song_3_audio',
  'song_4_cover',
  'song_4_audio',
  'song_5_cover',
  'song_5_audio',
  'moment_1_photo',
  'moment_2_photo',
  'moment_3_photo',
  'moment_4_photo',
  'moment_5_photo',
  'collage_1_photo',
  'collage_2_photo',
  'collage_3_photo',
  'collage_4_photo',
  'collage_5_photo',
  'collage_6_photo',
] as const;

/** Strip base64 from site.customization and save media to sessionStorage. */
const saveMediaSeparately = (site: Site): Site => {
  if (typeof window === 'undefined') return site;
  const media: Record<string, string> = {};
  const cleanCustomization = { ...site.customization };
  for (const f of MEDIA_FIELDS) {
    const val = String(cleanCustomization[f] ?? '');
    if (val.startsWith('data:')) {
      media[f] = val;
      delete cleanCustomization[f];
    }
  }
  try {
    if (Object.keys(media).length > 0) {
      sessionStorage.setItem(`invigift_media_${site.id}`, JSON.stringify(media));
    }
  } catch (e) {
    console.warn('[Storage] sessionStorage media save failed:', e);
  }
  return { ...site, customization: cleanCustomization };
};

/** Merge sessionStorage media back into a site object when reading. */
const mergeMedia = (site: Site): Site => {
  if (typeof window === 'undefined') return site;
  try {
    const raw = sessionStorage.getItem(`invigift_media_${site.id}`);
    if (!raw) return site;
    const media = JSON.parse(raw) as Record<string, string>;
    return { ...site, customization: { ...site.customization, ...media } };
  } catch {
    return site;
  }
};

// Site operations
export const getSites = (): Site[] => {
  return getItem<Site[]>(STORAGE_KEYS.SITES) || [];
};

export const getUserSites = (userId: string): Site[] => {
  const sites = getSites();
  return sites.filter((site) => site.userId === userId);
};

export const getSiteBySlug = (slug: string): Site | undefined => {
  const sites = getSites();
  const site = sites.find((s) => s.slug === slug);
  return site ? mergeMedia(site) : undefined;
};

export const getSiteById = (id: string): Site | undefined => {
  const sites = getSites();
  const site = sites.find((s) => s.id === id);
  return site ? mergeMedia(site) : undefined;
};

// Supabase SQL row mappers
const mapRowToSite = (row: Record<string, any>): Site => ({
  id: row.id,
  slug: row.slug,
  templateId: row.template_id,
  userId: row.user_id,
  status: row.status || 'draft',
  createdAt: row.created_at || new Date().toISOString(),
  publishedAt: row.published_at || undefined,
  views: row.views || 0,
  customization: row.customization || {},
  colorScheme: row.color_scheme || {
    primary: '#E8547A',
    secondary: '#F4A0B5',
    accent: '#FFD6E7',
    background: '#1A0A0F',
    text: '#FFE8F0',
  },
  font: row.font || 'Gilroy',
  qrConfig: row.qr_config || {
    shape: 'rounded',
    foreground: '#141416',
    background: '#FFFFFF',
    cornerColor: '#141416',
  },
});

const mapSiteToRow = (site: Site): Record<string, any> => {
  const weddingPair =
    site.customization?.bride_nickname && site.customization?.groom_nickname
      ? `${site.customization.bride_nickname} & ${site.customization.groom_nickname}`
      : '';
  const derivedTitle =
    weddingPair ||
    site.customization?.recipient_name ||
    site.customization?.couple_names ||
    site.customization?.title ||
    site.slug ||
    'Hadiah Invigift';
  return {
    id: site.id,
    slug: site.slug,
    title: String(derivedTitle),
    template_id: site.templateId,
    user_id: site.userId,
    status: site.status || 'draft',
    created_at: site.createdAt || new Date().toISOString(),
    published_at: site.publishedAt || null,
    views: site.views || 0,
    customization: site.customization || {},
    color_scheme: site.colorScheme,
    font: site.font,
    qr_config: site.qrConfig,
  };
};

// Cloud Supabase sync methods
export const syncUserSitesFromCloud = async (userId: string): Promise<Site[]> => {
  if (!isSupabaseConfigured || typeof window === 'undefined') return getUserSites(userId);
  try {
    const { data, error } = await supabase
      .from('sites')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (data && !error) {
      const cloudSites: Site[] = data.map(mapRowToSite);
      const allSites = getSites();
      const otherSites = allSites.filter((s) => s.userId !== userId);
      setItem(STORAGE_KEYS.SITES, [...otherSites, ...cloudSites.map(saveMediaSeparately)]);
      return cloudSites;
    }
  } catch (err) {
    console.error('[Supabase] Failed to sync user sites:', err);
  }
  return getUserSites(userId);
};

export const syncSiteBySlugFromCloud = async (slug: string): Promise<Site | undefined> => {
  if (!isSupabaseConfigured || typeof window === 'undefined') return getSiteBySlug(slug);
  try {
    const { data, error } = await supabase
      .from('sites')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();
    if (data && !error) {
      const cloudSite = mapRowToSite(data);
      const sites = getSites();
      const idx = sites.findIndex((s) => s.id === cloudSite.id);
      const stripped = saveMediaSeparately(cloudSite);
      if (idx >= 0) sites[idx] = stripped;
      else sites.push(stripped);
      setItem(STORAGE_KEYS.SITES, sites);
      return cloudSite;
    }
  } catch (err) {
    console.error('[Supabase] Failed to sync site by slug:', err);
  }
  return getSiteBySlug(slug);
};

export const syncSiteByIdFromCloud = async (id: string): Promise<Site | undefined> => {
  if (!isSupabaseConfigured || typeof window === 'undefined') return getSiteById(id);
  try {
    const { data, error } = await supabase
      .from('sites')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (data && !error) {
      const cloudSite = mapRowToSite(data);
      const sites = getSites();
      const idx = sites.findIndex((s) => s.id === cloudSite.id);
      const stripped = saveMediaSeparately(cloudSite);
      if (idx >= 0) sites[idx] = stripped;
      else sites.push(stripped);
      setItem(STORAGE_KEYS.SITES, sites);
      return cloudSite;
    }
  } catch (err) {
    console.error('[Supabase] Failed to sync site by id:', err);
  }
  return getSiteById(id);
};

export const saveSite = (site: Site): void => {
  const sites = getSites();
  const stripped = saveMediaSeparately(site);
  sites.unshift(stripped);
  setItem(STORAGE_KEYS.SITES, sites);

  if (isSupabaseConfigured) {
    const row = mapSiteToRow(site);
    supabase
      .from('sites')
      .upsert(row)
      .then(({ error }) => {
        if (error) {
          console.warn('[Supabase] Retrying site save without raw base64:', error.message);
          const strippedRow = mapSiteToRow(stripped);
          supabase
            .from('sites')
            .upsert(strippedRow)
            .then(({ error: err2 }) => {
              if (err2) console.error('[Supabase] Failed to save stripped site:', err2.message);
            });
        }
      });
  }
};

export const updateSite = (updatedSite: Site): void => {
  const sites = getSites();
  const index = sites.findIndex((site) => site.id === updatedSite.id);
  const stripped = saveMediaSeparately(updatedSite);
  if (index >= 0) {
    sites[index] = stripped;
  } else {
    sites.unshift(stripped);
  }
  setItem(STORAGE_KEYS.SITES, sites);

  if (isSupabaseConfigured) {
    const row = mapSiteToRow(updatedSite);
    supabase
      .from('sites')
      .upsert(row)
      .then(({ error }) => {
        if (error) {
          const strippedRow = mapSiteToRow(stripped);
          supabase
            .from('sites')
            .upsert(strippedRow)
            .then(({ error: err2 }) => {
              if (err2) console.error('[Supabase] Failed to update stripped site:', err2.message);
            });
        }
      });
  }
};

export const incrementSiteViews = async (site: Site): Promise<void> => {
  const nextViews = (site.views || 0) + 1;
  const sites = getSites();
  const idx = sites.findIndex((s) => s.id === site.id);
  if (idx >= 0) {
    sites[idx] = { ...sites[idx], views: nextViews };
    setItem(STORAGE_KEYS.SITES, sites);
  }

  if (isSupabaseConfigured) {
    try {
      await supabase.from('sites').update({ views: nextViews }).eq('id', site.id);
    } catch {
      // Ignore view-counter write errors when anonymous visitor lacks update rights
    }
  }
};

export const deleteSite = (id: string): void => {
  const sites = getSites();
  const filteredSites = sites.filter((site) => site.id !== id);
  setItem(STORAGE_KEYS.SITES, filteredSites);
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.removeItem(`invigift_media_${id}`);
    } catch {}
  }

  if (isSupabaseConfigured) {
    supabase
      .from('sites')
      .delete()
      .eq('id', id)
      .then(({ error }) => {
        if (error) console.error('[Supabase] Failed to delete site:', error.message);
      });
  }
};

// Payment operations
export const getPayments = (): Payment[] => {
  return getItem<Payment[]>(STORAGE_KEYS.PAYMENTS) || [];
};

export const getUserPayments = (userId: string): Payment[] => {
  return getPayments().filter((p) => p.userId === userId);
};

export const getPaymentBySiteId = (siteId: string): Payment | undefined => {
  const list = getPayments().filter((p) => p.siteId === siteId);
  return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
};

export const syncUserPaymentsFromCloud = async (userId: string): Promise<Payment[]> => {
  if (!isSupabaseConfigured || typeof window === 'undefined') return getUserPayments(userId);
  try {
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (data && !error) {
      const cloudPayments: Payment[] = data.map((row: Record<string, any>) => ({
        id: row.id,
        siteId: row.site_id,
        userId: row.user_id,
        amount: row.amount,
        method: row.method || 'qris',
        status: row.status || 'pending',
        createdAt: row.created_at || new Date().toISOString(),
        paidAt: row.paid_at || undefined,
      }));
      const other = getPayments().filter((p) => p.userId !== userId);
      setItem(STORAGE_KEYS.PAYMENTS, [...other, ...cloudPayments]);
      return cloudPayments;
    }
  } catch (err) {
    console.error('[Supabase] Failed to sync user payments:', err);
  }
  return getUserPayments(userId);
};

export const savePayment = (payment: Payment): void => {
  const payments = getPayments();
  const idx = payments.findIndex((p) => p.id === payment.id);
  if (idx >= 0) payments[idx] = payment;
  else payments.unshift(payment);
  setItem(STORAGE_KEYS.PAYMENTS, payments);

  if (isSupabaseConfigured) {
    supabase
      .from('payments')
      .upsert({
        id: payment.id,
        site_id: payment.siteId,
        user_id: payment.userId,
        amount: payment.amount,
        status: payment.status,
        method: payment.method,
        created_at: payment.createdAt || new Date().toISOString(),
        paid_at: payment.paidAt || null,
      })
      .then(({ error }) => {
        if (error) console.error('[Supabase] Failed to save payment:', error.message);
      });
  }
};

export const updatePaymentStatus = (
  id: string,
  status: Payment['status'],
  paidAt?: string
): void => {
  const payments = getPayments();
  const payment = payments.find((p) => p.id === id);

  if (payment) {
    payment.status = status;
    if (paidAt) {
      payment.paidAt = paidAt;
    }
    setItem(STORAGE_KEYS.PAYMENTS, payments);

    if (isSupabaseConfigured) {
      supabase
        .from('payments')
        .update({
          status,
          paid_at: paidAt || new Date().toISOString(),
        })
        .eq('id', id)
        .then(({ error }) => {
          if (error) console.error('[Supabase] Failed to update payment status:', error.message);
        });
    }
  }
};

// Language operations
export const getLanguage = (): Language => {
  return getItem<Language>(STORAGE_KEYS.LANGUAGE) || 'id';
};

export const setLanguage = (lang: Language): void => {
  setItem(STORAGE_KEYS.LANGUAGE, lang);
};

// Draft operations
export const getDraftSite = (): Partial<Site> | null => {
  return getItem<Partial<Site>>(STORAGE_KEYS.DRAFT_SITE);
};

export const saveDraftSite = (siteData: Partial<Site>): void => {
  setItem(STORAGE_KEYS.DRAFT_SITE, siteData);
};

export const clearDraftSite = (): void => {
  removeItem(STORAGE_KEYS.DRAFT_SITE);
};

export const clearAllDraftsAndMedia = (): void => {
  if (typeof window === 'undefined') return;
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('draft_') || key.startsWith('invigift_draft'))) {
        localStorage.removeItem(key);
      }
    }
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const key = sessionStorage.key(i);
      if (key && (key.startsWith('media_') || key.startsWith('invigift_media_'))) {
        sessionStorage.removeItem(key);
      }
    }
  } catch (e) {
    console.warn('[Storage] Failed to clear drafts/media:', e);
  }
};

// RSVP / Attendance Confirmation operations (Cloud API + Local Fallback)
export const getLocalSiteRsvps = (siteId: string): SiteRsvp[] => {
  const all = getItem<SiteRsvp[]>(STORAGE_KEYS.RSVPS) || [];
  return all
    .filter((r) => r.siteId === siteId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
};

const saveLocalSiteRsvps = (siteId: string, list: SiteRsvp[]): void => {
  const all = getItem<SiteRsvp[]>(STORAGE_KEYS.RSVPS) || [];
  const others = all.filter((r) => r.siteId !== siteId);
  setItem(STORAGE_KEYS.RSVPS, [...list, ...others]);
};

export const fetchSiteRsvps = async (siteId: string): Promise<SiteRsvp[]> => {
  if (!siteId || siteId === 'preview-mock') return [];
  const localList = getLocalSiteRsvps(siteId);
  if (!isSupabaseConfigured || typeof window === 'undefined') {
    return localList;
  }

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    const res = await fetch(`/api/rsvp?siteId=${encodeURIComponent(siteId)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      cache: 'no-store',
    });
    if (res.ok) {
      const payload = (await res.json()) as { rsvps?: SiteRsvp[] };
      if (Array.isArray(payload.rsvps)) {
        saveLocalSiteRsvps(siteId, payload.rsvps);
        return payload.rsvps;
      }
    }
  } catch (err) {
    console.warn('[RSVP] Falling back to local RSVPs:', err);
  }

  return localList;
};

export const submitSiteRsvp = async (input: {
  siteId: string;
  guestName: string;
  attendance: RsvpAttendanceStatus;
  guestCount: number;
  message: string;
}): Promise<SiteRsvp> => {
  const cleanCount =
    input.attendance === 'tidak_hadir'
      ? 0
      : Math.min(10, Math.max(1, Math.round(input.guestCount || 1)));
  const entry: SiteRsvp = {
    id: `rsvp_${generateId()}`,
    siteId: input.siteId,
    guestName: input.guestName.trim().slice(0, 80),
    attendance: input.attendance,
    guestCount: cleanCount,
    message: input.message.trim().slice(0, 500),
    createdAt: new Date().toISOString(),
  };

  if (input.siteId === 'preview-mock') {
    return entry;
  }

  if (isSupabaseConfigured && typeof window !== 'undefined') {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const res = await fetch('/api/rsvp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(entry),
      });
      if (res.ok) {
        const payload = (await res.json()) as { rsvp?: SiteRsvp };
        const saved = payload.rsvp || entry;
        const current = getLocalSiteRsvps(input.siteId);
        saveLocalSiteRsvps(input.siteId, [saved, ...current.filter((r) => r.id !== saved.id)]);
        return saved;
      }
    } catch (err) {
      console.warn('[RSVP] Cloud save unavailable, storing locally:', err);
    }
  }

  const current = getLocalSiteRsvps(input.siteId);
  saveLocalSiteRsvps(input.siteId, [entry, ...current]);
  return entry;
};

export const deleteSiteRsvp = async (siteId: string, rsvpId: string): Promise<void> => {
  const current = getLocalSiteRsvps(siteId).filter((r) => r.id !== rsvpId);
  saveLocalSiteRsvps(siteId, current);

  if (isSupabaseConfigured && typeof window !== 'undefined') {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (token) {
        await fetch(
          `/api/rsvp?siteId=${encodeURIComponent(siteId)}&id=${encodeURIComponent(rsvpId)}`,
          {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      }
    } catch (err) {
      console.warn('[RSVP] Cloud delete failed:', err);
    }
  }
};
