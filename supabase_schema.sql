-- Invigift Commercial Production Schema & Row Level Security (Supabase)
-- Jalankan di Supabase Dashboard -> SQL Editor -> Run (Idempotent & kompatibel untuk kolom UUID maupun TEXT)

-- 1. Tabel Users
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  avatar TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  language TEXT DEFAULT 'id'
);

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS avatar TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS language TEXT DEFAULT 'id';

-- 2. Tabel Sites (Hadiah Digital Interaktif)
CREATE TABLE IF NOT EXISTS public.sites (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT DEFAULT 'Hadiah Invigift',
  template_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  status TEXT DEFAULT 'draft',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  published_at TIMESTAMPTZ,
  views INTEGER DEFAULT 0,
  customization JSONB DEFAULT '{}'::jsonb,
  color_scheme JSONB,
  font TEXT,
  qr_config JSONB
);

ALTER TABLE public.sites ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;
ALTER TABLE public.sites ADD COLUMN IF NOT EXISTS customization JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.sites ADD COLUMN IF NOT EXISTS color_scheme JSONB;
ALTER TABLE public.sites ADD COLUMN IF NOT EXISTS font TEXT;
ALTER TABLE public.sites ADD COLUMN IF NOT EXISTS qr_config JSONB;
ALTER TABLE public.sites ADD COLUMN IF NOT EXISTS title TEXT DEFAULT 'Hadiah Invigift';
ALTER TABLE public.sites ALTER COLUMN title DROP NOT NULL;

-- 3. Tabel Payments (Riwayat Transaksi & Invoice)
CREATE TABLE IF NOT EXISTS public.payments (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  amount INTEGER NOT NULL,
  status TEXT DEFAULT 'pending',
  method TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  paid_at TIMESTAMPTZ
);

ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS method TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending';

-- 4. Supabase Storage Bucket ('site-media')
INSERT INTO storage.buckets (id, name, public)
VALUES ('site-media', 'site-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 5. RPC Aman untuk Menambah Jumlah Views Tanpa Memberi Izin UPDATE Publik
CREATE OR REPLACE FUNCTION public.increment_site_views(site_slug TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.sites
  SET views = COALESCE(views, 0) + 1
  WHERE slug = site_slug AND status = 'published';
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_site_views(TEXT) TO anon, authenticated;

-- 6. Aktifkan Row Level Security (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- Kebijakan RLS untuk Users: hanya pemilik akun yang dapat mengakses & memperbarui profilnya
DROP POLICY IF EXISTS "Users can read own profile" ON public.users;
CREATE POLICY "Users can read own profile" ON public.users
  FOR SELECT USING (auth.uid()::text = id::text);

DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE USING (auth.uid()::text = id::text) WITH CHECK (auth.uid()::text = id::text);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.users;
CREATE POLICY "Users can insert own profile" ON public.users
  FOR INSERT WITH CHECK (auth.uid()::text = id::text);

-- Kebijakan RLS untuk Sites: publik hanya boleh melihat situs yang berstatus published; pemilik bebas kelola miliknya
DROP POLICY IF EXISTS "Public can view sites" ON public.sites;
CREATE POLICY "Public can view sites" ON public.sites
  FOR SELECT USING (status = 'published' OR auth.uid()::text = user_id::text);

DROP POLICY IF EXISTS "Users can insert own sites" ON public.sites;
CREATE POLICY "Users can insert own sites" ON public.sites
  FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

DROP POLICY IF EXISTS "Users can update own sites" ON public.sites;
CREATE POLICY "Users can update own sites" ON public.sites
  FOR UPDATE USING (auth.uid()::text = user_id::text) WITH CHECK (auth.uid()::text = user_id::text);

DROP POLICY IF EXISTS "Users can delete own sites" ON public.sites;
CREATE POLICY "Users can delete own sites" ON public.sites
  FOR DELETE USING (auth.uid()::text = user_id::text);

-- Kebijakan RLS untuk Payments: hanya pemilik transaksi yang dapat melihat & membuat invoice miliknya
DROP POLICY IF EXISTS "Users can manage payments" ON public.payments;
DROP POLICY IF EXISTS "Users can view own payments" ON public.payments;
CREATE POLICY "Users can view own payments" ON public.payments
  FOR SELECT USING (auth.uid()::text = user_id::text);

DROP POLICY IF EXISTS "Users can insert own payments" ON public.payments;
CREATE POLICY "Users can insert own payments" ON public.payments
  FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

DROP POLICY IF EXISTS "Users can update own payments" ON public.payments;
CREATE POLICY "Users can update own payments" ON public.payments
  FOR UPDATE USING (auth.uid()::text = user_id::text) WITH CHECK (auth.uid()::text = user_id::text);

-- 6b. Trigger Keamanan Anti-Bypass Pembayaran (Hanya server service_role / Admin ACC / Webhook / Verified Internal RPC yang boleh set 'paid' & 'published')
CREATE OR REPLACE FUNCTION public.guard_site_publish_status()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF (auth.role() = 'authenticated' OR auth.role() = 'anon')
     AND COALESCE(current_setting('invigift.internal_rpc', true), '') <> '1' THEN
    IF TG_OP = 'INSERT' AND NEW.status = 'published' THEN
      NEW.status := 'draft';
      NEW.published_at := NULL;
    ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM 'published' AND NEW.status = 'published' THEN
      RAISE EXCEPTION 'Publishing a site requires verified server payment confirmation.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_site_publish_status ON public.sites;
CREATE TRIGGER trg_guard_site_publish_status
  BEFORE INSERT OR UPDATE ON public.sites
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_site_publish_status();

CREATE OR REPLACE FUNCTION public.guard_payment_paid_status()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF (auth.role() = 'authenticated' OR auth.role() = 'anon')
     AND COALESCE(current_setting('invigift.internal_rpc', true), '') <> '1' THEN
    IF NEW.status = 'paid' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'paid') THEN
      RAISE EXCEPTION 'Marking a payment as paid requires verified server confirmation.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_payment_paid_status ON public.payments;
CREATE TRIGGER trg_guard_payment_paid_status
  BEFORE INSERT OR UPDATE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_payment_paid_status();

-- Kebijakan RLS untuk Storage ('site-media'): publik hanya baca, user hanya boleh unggah/ubah/hapus di foldernya sendiri
DROP POLICY IF EXISTS "Public Access Storage" ON storage.objects;
CREATE POLICY "Public Access Storage" ON storage.objects
  FOR SELECT USING (bucket_id = 'site-media');

DROP POLICY IF EXISTS "Authenticated Users Upload Storage" ON storage.objects;
CREATE POLICY "Authenticated Users Upload Storage" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'site-media'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users Update Own Storage" ON storage.objects;
CREATE POLICY "Users Update Own Storage" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'site-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users Delete Own Storage" ON storage.objects;
CREATE POLICY "Users Delete Own Storage" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'site-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 7. Tabel Site RSVPs (Konfirmasi Kehadiran & Ucapan Tamu Undangan)
CREATE TABLE IF NOT EXISTS public.site_rsvps (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL,
  guest_name TEXT NOT NULL,
  attendance TEXT NOT NULL DEFAULT 'hadir',
  guest_count INTEGER NOT NULL DEFAULT 1,
  message TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_site_rsvps_site_id
  ON public.site_rsvps (site_id, created_at DESC);

ALTER TABLE public.site_rsvps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public and owners can read site rsvps" ON public.site_rsvps;
CREATE POLICY "Public and owners can read site rsvps" ON public.site_rsvps
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.sites s
      WHERE s.id = site_rsvps.site_id
        AND (s.status = 'published' OR s.user_id::text = auth.uid()::text)
    )
  );

DROP POLICY IF EXISTS "Public can submit rsvp to published sites" ON public.site_rsvps;
CREATE POLICY "Public can submit rsvp to published sites" ON public.site_rsvps
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.sites s
      WHERE s.id = site_rsvps.site_id
        AND (s.status = 'published' OR s.user_id::text = auth.uid()::text)
    )
  );

DROP POLICY IF EXISTS "Site owners can delete rsvps" ON public.site_rsvps;
CREATE POLICY "Site owners can delete rsvps" ON public.site_rsvps
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.sites s
      WHERE s.id = site_rsvps.site_id
        AND s.user_id::text = auth.uid()::text
    )
  );


-- ============================================================================
-- 8. B2B Partner System (Mitra Toko Buket / Florist & White-Label Order Links)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.partners (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  user_id TEXT,
  slug TEXT UNIQUE NOT NULL,
  shop_name TEXT NOT NULL,
  whatsapp TEXT DEFAULT '',
  logo_url TEXT DEFAULT '',
  partner_price INTEGER NOT NULL DEFAULT 22000,
  free_credits INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partners_email_lower ON public.partners (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_partners_user_id ON public.partners (user_id);

CREATE TABLE IF NOT EXISTS public.partner_orders (
  token TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL,
  partner_user_id TEXT NOT NULL,
  site_id TEXT UNIQUE NOT NULL,
  customer_label TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending_fill',
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partner_orders_partner_user
  ON public.partner_orders (partner_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_partner_orders_site_id
  ON public.partner_orders (site_id);

ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Partners can view own profile" ON public.partners;
CREATE POLICY "Partners can view own profile" ON public.partners
  FOR SELECT USING (
    user_id::text = auth.uid()::text
    OR LOWER(email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
  );

DROP POLICY IF EXISTS "Partners can view own customer orders" ON public.partner_orders;
CREATE POLICY "Partners can view own customer orders" ON public.partner_orders
  FOR SELECT USING (partner_user_id::text = auth.uid()::text);

-- Izinkan upload foto/audio oleh customer mitra (tanpa login) ke folder 'partner-orders/<token>/...' selama situs belum dipublikasi
DROP POLICY IF EXISTS "Partner token can upload media for unpublished order" ON storage.objects;
CREATE POLICY "Partner token can upload media for unpublished order" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'site-media'
    AND (storage.foldername(name))[1] = 'partner-orders'
    AND EXISTS (
      SELECT 1
      FROM public.partner_orders po
      JOIN public.sites s ON s.id::text = po.site_id::text
      WHERE po.token = (storage.foldername(name))[2]
        AND s.status <> 'published'
    )
  );

-- Sinkronisasi otomatis status partner_orders saat situs dipublikasikan atau dihapus
CREATE OR REPLACE FUNCTION public.sync_partner_order_on_site_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.partner_orders WHERE site_id::text = OLD.id::text;
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status = 'published' AND OLD.status IS DISTINCT FROM 'published' THEN
      UPDATE public.partner_orders
      SET status = 'activated', updated_at = NOW()
      WHERE site_id::text = NEW.id::text;
    END IF;
    RETURN NEW;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_partner_order_on_site_change ON public.sites;
CREATE TRIGGER trg_sync_partner_order_on_site_change
  AFTER UPDATE OF status OR DELETE ON public.sites
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_partner_order_on_site_change();

-- 8a. Ambil profil mitra milik user yang sedang login (otomatis mengikat user_id pada login pertama)
CREATE OR REPLACE FUNCTION public.get_my_partner_profile()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid TEXT := auth.uid()::text;
  v_email TEXT := LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', '')));
  v_partner public.partners%ROWTYPE;
BEGIN
  IF v_uid IS NULL AND v_email = '' THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_partner
  FROM public.partners
  WHERE is_active = TRUE
    AND (
      (v_uid IS NOT NULL AND user_id::text = v_uid)
      OR (v_email <> '' AND LOWER(email) = v_email)
    )
  ORDER BY (CASE WHEN user_id::text = v_uid THEN 0 ELSE 1 END)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF v_uid IS NOT NULL AND (v_partner.user_id IS NULL OR v_partner.user_id = '') THEN
    UPDATE public.partners
    SET user_id = v_uid, updated_at = NOW()
    WHERE id = v_partner.id
    RETURNING * INTO v_partner;
  END IF;

  RETURN jsonb_build_object(
    'id', v_partner.id,
    'email', v_partner.email,
    'userId', v_partner.user_id,
    'slug', v_partner.slug,
    'shopName', v_partner.shop_name,
    'whatsapp', COALESCE(v_partner.whatsapp, ''),
    'logoUrl', COALESCE(v_partner.logo_url, ''),
    'partnerPrice', v_partner.partner_price,
    'freeCredits', v_partner.free_credits,
    'isActive', v_partner.is_active,
    'notes', COALESCE(v_partner.notes, ''),
    'createdAt', v_partner.created_at,
    'updatedAt', v_partner.updated_at
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_partner_profile() TO authenticated;

-- 8b. Mitra memperbarui nama tampilan toko & nomor WhatsApp konfirmasi customer
CREATE OR REPLACE FUNCTION public.update_my_partner_settings(
  p_shop_name TEXT,
  p_whatsapp TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid TEXT := auth.uid()::text;
  v_email TEXT := LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', '')));
  v_partner public.partners%ROWTYPE;
  v_clean_name TEXT := TRIM(COALESCE(p_shop_name, ''));
  v_clean_wa TEXT := REGEXP_REPLACE(COALESCE(p_whatsapp, ''), '[^0-9]', '', 'g');
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF LENGTH(v_clean_name) < 2 THEN
    RAISE EXCEPTION 'Nama toko minimal 2 karakter.';
  END IF;

  UPDATE public.partners
  SET
    shop_name = v_clean_name,
    whatsapp = v_clean_wa,
    user_id = COALESCE(NULLIF(user_id, ''), v_uid),
    updated_at = NOW()
  WHERE is_active = TRUE
    AND (user_id::text = v_uid OR (v_email <> '' AND LOWER(email) = v_email))
  RETURNING * INTO v_partner;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Akun mitra tidak ditemukan.';
  END IF;

  RETURN public.get_my_partner_profile();
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_my_partner_settings(TEXT, TEXT) TO authenticated;

-- 8c. Mitra membuat link unik per pesanan untuk diisi sendiri oleh customer
CREATE OR REPLACE FUNCTION public.create_partner_order_link(
  p_customer_label TEXT,
  p_default_template_id TEXT DEFAULT 'la-petite-fleuriste'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid TEXT := auth.uid()::text;
  v_email TEXT := LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', '')));
  v_partner public.partners%ROWTYPE;
  v_rand TEXT;
  v_token TEXT;
  v_site_id TEXT;
  v_slug TEXT;
  v_label TEXT := TRIM(COALESCE(p_customer_label, ''));
  v_tpl TEXT := COALESCE(NULLIF(TRIM(p_default_template_id), ''), 'la-petite-fleuriste');
  v_now TIMESTAMPTZ := NOW();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Silakan login terlebih dahulu.';
  END IF;

  SELECT * INTO v_partner
  FROM public.partners
  WHERE is_active = TRUE
    AND (user_id::text = v_uid OR (v_email <> '' AND LOWER(email) = v_email))
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Akun Anda belum terdaftar sebagai Mitra aktif.';
  END IF;

  IF v_partner.user_id IS NULL OR v_partner.user_id = '' THEN
    UPDATE public.partners SET user_id = v_uid, updated_at = v_now WHERE id = v_partner.id;
  END IF;

  v_rand := SUBSTR(MD5(RANDOM()::text || CLOCK_TIMESTAMP()::text || v_uid), 1, 8);
  v_token := v_partner.slug || '-' || v_rand;
  v_site_id := 'p_' || SUBSTR(MD5(v_token || CLOCK_TIMESTAMP()::text), 1, 14);
  v_slug := 'kado-' || SUBSTR(REGEXP_REPLACE(LOWER(v_partner.slug), '[^a-z0-9-]', '', 'g'), 1, 14) || '-' || SUBSTR(v_rand, 1, 6);

  IF v_label = '' THEN
    v_label := 'Pesanan Customer';
  END IF;

  INSERT INTO public.sites (
    id,
    slug,
    title,
    template_id,
    user_id,
    status,
    created_at,
    views,
    customization,
    color_scheme,
    font,
    qr_config
  ) VALUES (
    v_site_id,
    v_slug,
    v_label,
    v_tpl,
    v_uid,
    'draft',
    v_now,
    0,
    jsonb_build_object('partner_customer_label', v_label),
    jsonb_build_object(
      'primary', '#D86C8C',
      'secondary', '#F3B6C8',
      'accent', '#FCE4EC',
      'background', '#FFF8FA',
      'text', '#3B232B'
    ),
    CASE
      WHEN v_tpl IN ('golden-odyssey', 'la-petite-fleuriste') THEN 'Cormorant Garamond'
      WHEN v_tpl IN ('sage-lily', 'midnight-lantern-2627') THEN 'Adelora'
      ELSE 'Gilroy'
    END,
    jsonb_build_object(
      'shape', 'rounded',
      'foreground', '#141416',
      'background', '#FFFFFF',
      'cornerColor', '#141416'
    )
  );

  INSERT INTO public.partner_orders (
    token,
    partner_id,
    partner_user_id,
    site_id,
    customer_label,
    status,
    created_at,
    updated_at
  ) VALUES (
    v_token,
    v_partner.id,
    v_uid,
    v_site_id,
    v_label,
    'pending_fill',
    v_now,
    v_now
  );

  RETURN jsonb_build_object(
    'order', jsonb_build_object(
      'token', v_token,
      'partnerId', v_partner.id,
      'partnerUserId', v_uid,
      'siteId', v_site_id,
      'customerLabel', v_label,
      'status', 'pending_fill',
      'submittedAt', NULL,
      'createdAt', v_now
    ),
    'siteId', v_site_id,
    'slug', v_slug
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_partner_order_link(TEXT, TEXT) TO authenticated;

-- 8d. Daftar semua link pesanan customer milik mitra yang login
CREATE OR REPLACE FUNCTION public.list_my_partner_orders()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid TEXT := auth.uid()::text;
  v_result JSONB;
BEGIN
  IF v_uid IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'token', po.token,
        'partnerId', po.partner_id,
        'partnerUserId', po.partner_user_id,
        'siteId', po.site_id,
        'customerLabel', po.customer_label,
        'status', po.status,
        'submittedAt', po.submitted_at,
        'createdAt', po.created_at,
        'updatedAt', po.updated_at
      )
      ORDER BY po.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_result
  FROM public.partner_orders po
  WHERE po.partner_user_id::text = v_uid;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.list_my_partner_orders() TO authenticated;

-- 8e. Ambil data pesanan customer berdasarkan token (tanpa membocorkan harga modal mitra!)
CREATE OR REPLACE FUNCTION public.get_partner_order_by_token(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_token TEXT := TRIM(COALESCE(p_token, ''));
  v_order public.partner_orders%ROWTYPE;
  v_partner public.partners%ROWTYPE;
  v_site public.sites%ROWTYPE;
BEGIN
  IF v_clean_token = '' THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_order
  FROM public.partner_orders
  WHERE token = v_clean_token
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_partner
  FROM public.partners
  WHERE id = v_order.partner_id
  LIMIT 1;

  SELECT * INTO v_site
  FROM public.sites
  WHERE id::text = v_order.site_id::text
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  RETURN jsonb_build_object(
    'order', jsonb_build_object(
      'token', v_order.token,
      'partnerId', v_order.partner_id,
      'partnerUserId', v_order.partner_user_id,
      'siteId', v_order.site_id,
      'customerLabel', v_order.customer_label,
      'status', CASE WHEN v_site.status = 'published' THEN 'activated' ELSE v_order.status END,
      'submittedAt', v_order.submitted_at,
      'createdAt', v_order.created_at,
      'updatedAt', v_order.updated_at
    ),
    'partner', jsonb_build_object(
      'shopName', COALESCE(v_partner.shop_name, 'Partner Store'),
      'slug', COALESCE(v_partner.slug, 'partner'),
      'whatsapp', COALESCE(v_partner.whatsapp, ''),
      'logoUrl', COALESCE(v_partner.logo_url, '')
    ),
    'site', jsonb_build_object(
      'id', v_site.id,
      'userId', v_site.user_id,
      'templateId', v_site.template_id,
      'slug', v_site.slug,
      'customization', COALESCE(v_site.customization, '{}'::jsonb),
      'colorScheme', v_site.color_scheme,
      'font', COALESCE(v_site.font, 'Gilroy'),
      'qrConfig', v_site.qr_config,
      'status', v_site.status,
      'views', COALESCE(v_site.views, 0),
      'createdAt', v_site.created_at,
      'publishedAt', v_site.published_at
    )
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_partner_order_by_token(TEXT) TO anon, authenticated;

-- 8f. Cek ketersediaan slug di seluruh situs (termasuk draf) tanpa mengekspos data situs lain
CREATE OR REPLACE FUNCTION public.check_site_slug_available(
  p_slug TEXT,
  p_exclude_site_id TEXT DEFAULT ''
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_slug TEXT := LOWER(TRIM(COALESCE(p_slug, '')));
  v_exists BOOLEAN;
BEGIN
  IF LENGTH(v_slug) < 3 THEN
    RETURN FALSE;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.sites s
    WHERE LOWER(s.slug) = v_slug
      AND (p_exclude_site_id IS NULL OR p_exclude_site_id = '' OR s.id::text <> p_exclude_site_id)
  ) INTO v_exists;

  RETURN NOT v_exists;
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_site_slug_available(TEXT, TEXT) TO anon, authenticated;

-- 8g. Simpan/kirim hasil pengisian oleh customer mitra (masih bebas diedit sebelum status 'published')
CREATE OR REPLACE FUNCTION public.save_partner_order_content(
  p_token TEXT,
  p_template_id TEXT,
  p_slug TEXT,
  p_title TEXT,
  p_customization JSONB,
  p_color_scheme JSONB,
  p_font TEXT,
  p_qr_config JSONB,
  p_mark_submitted BOOLEAN DEFAULT TRUE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_token TEXT := TRIM(COALESCE(p_token, ''));
  v_clean_slug TEXT := REGEXP_REPLACE(LOWER(TRIM(COALESCE(p_slug, ''))), '[^a-z0-9-]', '', 'g');
  v_order public.partner_orders%ROWTYPE;
  v_site public.sites%ROWTYPE;
  v_slug_taken BOOLEAN;
BEGIN
  IF v_clean_token = '' THEN
    RAISE EXCEPTION 'Token pesanan tidak valid.';
  END IF;

  SELECT * INTO v_order
  FROM public.partner_orders
  WHERE token = v_clean_token
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tautan pesanan tidak ditemukan.';
  END IF;

  SELECT * INTO v_site
  FROM public.sites
  WHERE id::text = v_order.site_id::text
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Data halaman pesanan tidak ditemukan.';
  END IF;

  IF v_site.status = 'published' THEN
    RAISE EXCEPTION 'Pesanan ini sudah diaktifkan oleh toko dan tidak dapat diubah lagi.';
  END IF;

  IF LENGTH(v_clean_slug) < 3 THEN
    v_clean_slug := v_site.slug;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.sites s
    WHERE LOWER(s.slug) = v_clean_slug
      AND s.id::text <> v_site.id::text
  ) INTO v_slug_taken;

  IF v_slug_taken THEN
    RAISE EXCEPTION 'Alamat tautan (%) sudah dipakai. Silakan pilih nama tautan lain.', v_clean_slug;
  END IF;

  UPDATE public.sites
  SET
    template_id = COALESCE(NULLIF(TRIM(p_template_id), ''), v_site.template_id),
    slug = v_clean_slug,
    title = COALESCE(NULLIF(TRIM(p_title), ''), v_order.customer_label, v_site.title),
    customization = COALESCE(p_customization, v_site.customization),
    color_scheme = COALESCE(p_color_scheme, v_site.color_scheme),
    font = COALESCE(NULLIF(TRIM(p_font), ''), v_site.font),
    qr_config = COALESCE(p_qr_config, v_site.qr_config)
  WHERE id::text = v_site.id::text;

  UPDATE public.partner_orders
  SET
    status = CASE WHEN p_mark_submitted THEN 'submitted' ELSE v_order.status END,
    submitted_at = CASE WHEN p_mark_submitted THEN NOW() ELSE v_order.submitted_at END,
    updated_at = NOW()
  WHERE token = v_clean_token;

  RETURN public.get_partner_order_by_token(v_clean_token);
END;
$$;

GRANT EXECUTE ON FUNCTION public.save_partner_order_content(TEXT, TEXT, TEXT, TEXT, JSONB, JSONB, TEXT, JSONB, BOOLEAN) TO anon, authenticated;

-- 8h. Resolusi harga server-side untuk suatu situs (mengembalikan partner_price jika pemilik situs adalah mitra aktif)
CREATE OR REPLACE FUNCTION public.get_effective_site_price(p_site_id TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_price INTEGER;
BEGIN
  SELECT p.partner_price
  INTO v_price
  FROM public.sites s
  JOIN public.partners p
    ON p.user_id::text = s.user_id::text
  WHERE s.id::text = TRIM(COALESCE(p_site_id, ''))
    AND p.is_active = TRUE
  LIMIT 1;

  RETURN v_price;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_effective_site_price(TEXT) TO anon, authenticated;

-- 8i. Aktivasi situs 1-klik menggunakan Kuota Gratis (Free Trial Credit) Mitra
CREATE OR REPLACE FUNCTION public.redeem_partner_free_credit(p_site_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid TEXT := auth.uid()::text;
  v_email TEXT := LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', '')));
  v_partner public.partners%ROWTYPE;
  v_site public.sites%ROWTYPE;
  v_payment_id TEXT;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Silakan login terlebih dahulu.';
  END IF;

  SELECT * INTO v_site
  FROM public.sites
  WHERE id::text = TRIM(COALESCE(p_site_id, ''))
    AND user_id::text = v_uid
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Halaman tidak ditemukan atau bukan milik akun Anda.';
  END IF;

  IF v_site.status = 'published' THEN
    RETURN jsonb_build_object(
      'ok', TRUE,
      'alreadyPublished', TRUE,
      'siteId', v_site.id
    );
  END IF;

  UPDATE public.partners
  SET
    free_credits = free_credits - 1,
    user_id = COALESCE(NULLIF(user_id, ''), v_uid),
    updated_at = v_now
  WHERE is_active = TRUE
    AND free_credits > 0
    AND (user_id::text = v_uid OR (v_email <> '' AND LOWER(email) = v_email))
  RETURNING * INTO v_partner;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kuota gratis mitra sudah habis atau akun mitra tidak aktif.';
  END IF;

  PERFORM set_config('invigift.internal_rpc', '1', TRUE);

  v_payment_id := 'FREE-PARTNER-' || UPPER(SUBSTR(MD5(v_site.id || CLOCK_TIMESTAMP()::text), 1, 10));

  INSERT INTO public.payments (
    id,
    site_id,
    user_id,
    amount,
    status,
    method,
    created_at,
    paid_at
  ) VALUES (
    v_payment_id,
    v_site.id,
    v_uid,
    0,
    'paid',
    'partner_free_credit',
    v_now,
    v_now
  );

  UPDATE public.sites
  SET
    status = 'published',
    published_at = v_now
  WHERE id::text = v_site.id::text;

  UPDATE public.partner_orders
  SET
    status = 'activated',
    updated_at = v_now
  WHERE site_id::text = v_site.id::text;

  RETURN jsonb_build_object(
    'ok', TRUE,
    'orderId', v_payment_id,
    'siteId', v_site.id,
    'remainingCredits', v_partner.free_credits
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.redeem_partner_free_credit(TEXT) TO authenticated;

-- 8j. RPC Admin untuk mengelola Mitra B2B (mendukung service_role maupun login email admin utama)
CREATE OR REPLACE FUNCTION public.admin_list_partners()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_email TEXT := LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', '')));
  v_result JSONB;
BEGIN
  IF auth.role() <> 'service_role' AND v_caller_email <> 'aska.siapa@gmail.com' THEN
    RAISE EXCEPTION 'Akses admin ditolak.';
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', p.id,
        'email', p.email,
        'userId', p.user_id,
        'slug', p.slug,
        'shopName', p.shop_name,
        'whatsapp', COALESCE(p.whatsapp, ''),
        'logoUrl', COALESCE(p.logo_url, ''),
        'partnerPrice', p.partner_price,
        'freeCredits', p.free_credits,
        'isActive', p.is_active,
        'notes', COALESCE(p.notes, ''),
        'createdAt', p.created_at,
        'updatedAt', p.updated_at,
        'totalOrders', (
          SELECT COUNT(*)::int FROM public.partner_orders po WHERE po.partner_id = p.id
        ),
        'publishedSites', (
          SELECT COUNT(*)::int
          FROM public.sites s
          WHERE p.user_id IS NOT NULL AND p.user_id <> '' AND s.user_id::text = p.user_id::text AND s.status = 'published'
        )
      )
      ORDER BY p.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_result
  FROM public.partners p;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_list_partners() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_upsert_partner(
  p_id TEXT,
  p_email TEXT,
  p_slug TEXT,
  p_shop_name TEXT,
  p_whatsapp TEXT,
  p_partner_price INTEGER,
  p_free_credits INTEGER,
  p_is_active BOOLEAN,
  p_notes TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_email TEXT := LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', '')));
  v_clean_email TEXT := LOWER(TRIM(COALESCE(p_email, '')));
  v_clean_slug TEXT := REGEXP_REPLACE(LOWER(TRIM(COALESCE(p_slug, ''))), '[^a-z0-9-]', '', 'g');
  v_clean_name TEXT := TRIM(COALESCE(p_shop_name, ''));
  v_clean_wa TEXT := REGEXP_REPLACE(COALESCE(p_whatsapp, ''), '[^0-9]', '', 'g');
  v_matched_uid TEXT;
  v_partner_id TEXT := COALESCE(NULLIF(TRIM(p_id), ''), 'partner_' || SUBSTR(MD5(v_clean_email || CLOCK_TIMESTAMP()::text), 1, 10));
  v_row public.partners%ROWTYPE;
BEGIN
  IF auth.role() <> 'service_role' AND v_caller_email <> 'aska.siapa@gmail.com' THEN
    RAISE EXCEPTION 'Akses admin ditolak.';
  END IF;

  IF v_clean_email = '' OR POSITION('@' IN v_clean_email) = 0 THEN
    RAISE EXCEPTION 'Email mitra wajib diisi dengan benar.';
  END IF;

  IF LENGTH(v_clean_name) < 2 THEN
    RAISE EXCEPTION 'Nama toko mitra wajib diisi.';
  END IF;

  IF LENGTH(v_clean_slug) < 2 THEN
    v_clean_slug := REGEXP_REPLACE(LOWER(v_clean_name), '[^a-z0-9]+', '-', 'g');
    v_clean_slug := TRIM(BOTH '-' FROM v_clean_slug);
  END IF;

  SELECT u.id INTO v_matched_uid
  FROM public.users u
  WHERE LOWER(u.email) = v_clean_email
  LIMIT 1;

  INSERT INTO public.partners (
    id,
    email,
    user_id,
    slug,
    shop_name,
    whatsapp,
    partner_price,
    free_credits,
    is_active,
    notes,
    created_at,
    updated_at
  ) VALUES (
    v_partner_id,
    v_clean_email,
    v_matched_uid,
    v_clean_slug,
    v_clean_name,
    v_clean_wa,
    GREATEST(0, COALESCE(p_partner_price, 22000)),
    GREATEST(0, COALESCE(p_free_credits, 0)),
    COALESCE(p_is_active, TRUE),
    COALESCE(p_notes, ''),
    NOW(),
    NOW()
  )
  ON CONFLICT (email) DO UPDATE SET
    user_id = COALESCE(NULLIF(public.partners.user_id, ''), EXCLUDED.user_id),
    slug = EXCLUDED.slug,
    shop_name = EXCLUDED.shop_name,
    whatsapp = EXCLUDED.whatsapp,
    partner_price = EXCLUDED.partner_price,
    free_credits = EXCLUDED.free_credits,
    is_active = EXCLUDED.is_active,
    notes = EXCLUDED.notes,
    updated_at = NOW()
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'id', v_row.id,
    'email', v_row.email,
    'userId', v_row.user_id,
    'slug', v_row.slug,
    'shopName', v_row.shop_name,
    'whatsapp', COALESCE(v_row.whatsapp, ''),
    'partnerPrice', v_row.partner_price,
    'freeCredits', v_row.free_credits,
    'isActive', v_row.is_active,
    'notes', COALESCE(v_row.notes, '')
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_upsert_partner(TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER, BOOLEAN, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_delete_partner(p_partner_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_email TEXT := LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', '')));
BEGIN
  IF auth.role() <> 'service_role' AND v_caller_email <> 'aska.siapa@gmail.com' THEN
    RAISE EXCEPTION 'Akses admin ditolak.';
  END IF;

  DELETE FROM public.partners WHERE id = TRIM(COALESCE(p_partner_id, ''));
  RETURN jsonb_build_object('ok', TRUE);
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_delete_partner(TEXT) TO authenticated;
