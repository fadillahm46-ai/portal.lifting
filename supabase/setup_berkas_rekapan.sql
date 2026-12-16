-- ============================================================================
-- SETUP KOLOM BERKAS PDF REKAPAN RENTAL & REKAPAN BIGCRANE - PORTAL LIFTING PPA
-- Jalankan script ini di Supabase SQL Editor
-- Catatan: Supabase HANYA menyimpan link Google Drive (bukan isi file PDF),
--          sehingga sangat hemat storage dan egress database.
-- ============================================================================

ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS berkas_pdf_url TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS berkas_pdf_name TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS berkas_pdf_uploaded_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS berkas_bc_pdf_url TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS berkas_bc_pdf_name TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS berkas_bc_pdf_uploaded_at TIMESTAMPTZ;

-- Index tambahan agar filter tanggal, status, dan kategori Big Crane semakin cepat
CREATE INDEX IF NOT EXISTS idx_orders_tgl_pelaksanaan ON public.orders (tgl_pelaksanaan DESC);
CREATE INDEX IF NOT EXISTS idx_orders_kategori ON public.orders (kategori);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders (status);
