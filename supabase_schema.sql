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

-- 6b. Trigger Keamanan Anti-Bypass Pembayaran (Hanya server service_role / Admin ACC / Webhook yang boleh set 'paid' & 'published')
CREATE OR REPLACE FUNCTION public.guard_site_publish_status()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.role() = 'authenticated' OR auth.role() = 'anon' THEN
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
  IF auth.role() = 'authenticated' OR auth.role() = 'anon' THEN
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
