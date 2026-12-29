-- ============================================================================
-- SETUP HARDENING KEAMANAN LOGIN & HASH PASSWORD - PORTAL LIFTING PPA
-- Jalankan script ini di Supabase SQL Editor
-- Tujuan:
--   1. Mengaktifkan enkripsi bcrypt (pgcrypto) untuk password user.
--   2. Menyediakan fungsi RPC login server-side (verify_portal_login) sehingga
--      password_hash TIDAK PERNAH dikirim ke browser / localStorage.
--   3. Otomatis meng-upgrade password plaintext lama menjadi hash bcrypt saat login.
--   4. Menutup akses baca kolom password_hash dari REST API publik (anon).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Trigger otomatis: setiap INSERT atau UPDATE password_hash pada tabel users
--    otomatis di-hash menggunakan bcrypt jika belum berbentuk hash ($2a$/$2b$/$2y$)
CREATE OR REPLACE FUNCTION public.hash_user_password_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    IF NEW.password_hash IS NOT NULL
       AND NEW.password_hash <> ''
       AND NEW.password_hash !~ '^\$2[aby]\$' THEN
        NEW.password_hash := crypt(NEW.password_hash, gen_salt('bf', 10));
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_hash_user_password ON public.users;
CREATE TRIGGER trg_hash_user_password
BEFORE INSERT OR UPDATE OF password_hash ON public.users
FOR EACH ROW EXECUTE FUNCTION public.hash_user_password_trigger();

-- 2. RPC Verifikasi Login Server-Side (mengembalikan profil user TANPA password_hash)
CREATE OR REPLACE FUNCTION public.verify_portal_login(p_nrp TEXT, p_password TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    u RECORD;
    is_valid BOOLEAN := FALSE;
BEGIN
    SELECT nrp, nama_lengkap, jabatan, perusahaan, departemen, section, no_wa, role, status_akun, password_hash
    INTO u
    FROM public.users
    WHERE UPPER(TRIM(nrp)) = UPPER(TRIM(COALESCE(p_nrp, '')))
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'NRP atau Password salah!');
    END IF;

    IF UPPER(TRIM(COALESCE(u.status_akun, ''))) <> 'ACTIVE' THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'Akun tidak aktif. Hubungi Admin.');
    END IF;

    IF u.password_hash IS NOT NULL AND u.password_hash ~ '^\$2[aby]\$' THEN
        is_valid := (crypt(COALESCE(p_password, ''), u.password_hash) = u.password_hash);
    ELSE
        is_valid := (COALESCE(u.password_hash, '') = COALESCE(p_password, ''));
        -- Upgrade otomatis plaintext lama menjadi bcrypt hash saat login berhasil
        IF is_valid THEN
            UPDATE public.users
            SET password_hash = crypt(p_password, gen_salt('bf', 10))
            WHERE nrp = u.nrp;
        END IF;
    END IF;

    IF NOT is_valid THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'NRP atau Password salah!');
    END IF;

    RETURN jsonb_build_object(
        'ok', TRUE,
        'user', jsonb_build_object(
            'nrp', u.nrp,
            'nama_lengkap', u.nama_lengkap,
            'jabatan', u.jabatan,
            'perusahaan', u.perusahaan,
            'departemen', u.departemen,
            'section', u.section,
            'no_wa', u.no_wa,
            'role', u.role,
            'status_akun', u.status_akun
        )
    );
END;
$$;

-- 3. RPC Ganti Password Aman oleh User yang Sedang Login
CREATE OR REPLACE FUNCTION public.change_portal_password(p_nrp TEXT, p_old_password TEXT, p_new_password TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    u RECORD;
    old_ok BOOLEAN := FALSE;
BEGIN
    IF LENGTH(COALESCE(p_new_password, '')) < 2 THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'Password baru terlalu pendek.');
    END IF;

    SELECT nrp, password_hash, status_akun
    INTO u
    FROM public.users
    WHERE UPPER(TRIM(nrp)) = UPPER(TRIM(COALESCE(p_nrp, '')))
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'User tidak ditemukan.');
    END IF;

    if p_old_password IS NULL OR p_old_password = '' THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'Password lama wajib diisi.');
    END IF;

    IF u.password_hash IS NOT NULL AND u.password_hash ~ '^\$2[aby]\$' THEN
        old_ok := (crypt(p_old_password, u.password_hash) = u.password_hash);
    ELSE
        old_ok := (COALESCE(u.password_hash, '') = p_old_password);
    END IF;

    IF NOT old_ok THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'Password lama tidak sesuai.');
    END IF;

    UPDATE public.users
    SET password_hash = crypt(p_new_password, gen_salt('bf', 10))
    WHERE nrp = u.nrp;

    RETURN jsonb_build_object('ok', TRUE);
END;
$$;

-- 4. RPC Reset Password Aman oleh Admin
CREATE OR REPLACE FUNCTION public.admin_reset_portal_password(p_admin_nrp TEXT, p_target_nrp TEXT, p_new_password TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    admin_role TEXT;
    target_role TEXT;
BEGIN
    IF LENGTH(COALESCE(p_new_password, '')) < 3 THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'Password baru minimal 3 karakter.');
    END IF;

    SELECT UPPER(TRIM(role)) INTO admin_role
    FROM public.users
    WHERE UPPER(TRIM(nrp)) = UPPER(TRIM(COALESCE(p_admin_nrp, '')))
      AND UPPER(TRIM(status_akun)) = 'ACTIVE'
    LIMIT 1;

    IF admin_role IS DISTINCT FROM 'ADMIN' THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'Hanya ADMIN aktif yang diizinkan mereset password.');
    END IF;

    SELECT UPPER(TRIM(role)) INTO target_role
    FROM public.users
    WHERE UPPER(TRIM(nrp)) = UPPER(TRIM(COALESCE(p_target_nrp, '')))
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'Akun target tidak ditemukan.');
    END IF;

    IF target_role = 'ADMIN' AND UPPER(TRIM(COALESCE(p_target_nrp, ''))) <> UPPER(TRIM(COALESCE(p_admin_nrp, ''))) THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'Reset password akun ADMIN lain tidak diizinkan melalui RPC.');
    END IF;

    UPDATE public.users
    SET password_hash = crypt(p_new_password, gen_salt('bf', 10))
    WHERE UPPER(TRIM(nrp)) = UPPER(TRIM(COALESCE(p_target_nrp, '')));

    RETURN jsonb_build_object('ok', TRUE);
END;
$$;

-- 5. RPC Pendaftaran Mandiri (Role otomatis 'USER')
CREATE OR REPLACE FUNCTION public.register_portal_user(
    p_nrp TEXT,
    p_nama_lengkap TEXT,
    p_jabatan TEXT,
    p_perusahaan TEXT,
    p_departemen TEXT,
    p_section TEXT,
    p_no_wa TEXT,
    p_password TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_nrp TEXT := UPPER(TRIM(COALESCE(p_nrp, '')));
    v_nama TEXT := UPPER(TRIM(COALESCE(p_nama_lengkap, '')));
    v_jabatan TEXT := UPPER(TRIM(COALESCE(p_jabatan, '-')));
    v_perusahaan TEXT := UPPER(TRIM(COALESCE(p_perusahaan, '')));
    v_departemen TEXT := UPPER(TRIM(COALESCE(p_departemen, '')));
    v_section TEXT := UPPER(TRIM(COALESCE(p_section, '')));
    v_wa TEXT := TRIM(COALESCE(p_no_wa, ''));
BEGIN
    IF v_nrp = '' THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'NRP wajib diisi.');
    END IF;
    IF v_nama = '' THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'Nama lengkap wajib diisi.');
    END IF;
    IF LENGTH(COALESCE(p_password, '')) < 3 THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'Password minimal 3 karakter.');
    END IF;
    IF EXISTS (SELECT 1 FROM public.users WHERE UPPER(TRIM(nrp)) = v_nrp) THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'NRP sudah terdaftar! Silakan login atau hubungi Admin.');
    END IF;

    INSERT INTO public.users (
        nrp, nama_lengkap, jabatan, perusahaan, departemen, section, no_wa, password_hash, role, status_akun
    ) VALUES (
        v_nrp, v_nama, CASE WHEN v_jabatan = '' THEN '-' ELSE v_jabatan END,
        v_perusahaan, v_departemen, v_section, v_wa,
        crypt(p_password, gen_salt('bf', 10)), 'USER', 'ACTIVE'
    );

    RETURN jsonb_build_object(
        'ok', TRUE,
        'user', jsonb_build_object(
            'nrp', v_nrp, 'nama_lengkap', v_nama,
            'jabatan', CASE WHEN v_jabatan = '' THEN '-' ELSE v_jabatan END,
            'perusahaan', v_perusahaan, 'departemen', v_departemen,
            'section', v_section, 'no_wa', v_wa, 'role', 'USER', 'status_akun', 'ACTIVE'
        )
    );
EXCEPTION
    WHEN unique_violation THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'NRP sudah terdaftar! Silakan login atau hubungi Admin.');
    WHEN OTHERS THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'Gagal mendaftarkan akun: ' || SQLERRM);
END;
$$;

-- 6. RPC Tambah Akun oleh Admin
CREATE OR REPLACE FUNCTION public.admin_create_portal_user(
    p_admin_nrp TEXT,
    p_nrp TEXT,
    p_nama_lengkap TEXT,
    p_jabatan TEXT,
    p_perusahaan TEXT,
    p_departemen TEXT,
    p_section TEXT,
    p_no_wa TEXT,
    p_password TEXT,
    p_role TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    admin_role TEXT;
    v_nrp TEXT := UPPER(TRIM(COALESCE(p_nrp, '')));
    v_nama TEXT := UPPER(TRIM(COALESCE(p_nama_lengkap, '')));
    v_jabatan TEXT := UPPER(TRIM(COALESCE(p_jabatan, '-')));
    v_perusahaan TEXT := UPPER(TRIM(COALESCE(p_perusahaan, 'PPA')));
    v_departemen TEXT := UPPER(TRIM(COALESCE(p_departemen, 'OPERATION')));
    v_section TEXT := UPPER(TRIM(COALESCE(p_section, 'LIFTING')));
    v_wa TEXT := TRIM(COALESCE(p_no_wa, ''));
    v_role TEXT := UPPER(TRIM(COALESCE(p_role, 'USER')));
BEGIN
    SELECT UPPER(TRIM(role)) INTO admin_role
    FROM public.users
    WHERE UPPER(TRIM(nrp)) = UPPER(TRIM(COALESCE(p_admin_nrp, '')))
      AND UPPER(TRIM(status_akun)) = 'ACTIVE'
    LIMIT 1;

    IF admin_role IS DISTINCT FROM 'ADMIN' THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'Hanya ADMIN aktif yang diizinkan menambah akun.');
    END IF;
    IF v_nrp = '' OR v_nama = '' THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'NRP dan Nama Lengkap wajib diisi.');
    END IF;
    IF LENGTH(COALESCE(p_password, '')) < 3 THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'Password minimal 3 karakter.');
    END IF;
    IF v_role NOT IN ('USER', 'MANPOWER', 'GL', 'PE', 'ADMIN') THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'Role akun tidak valid.');
    END IF;
    IF EXISTS (SELECT 1 FROM public.users WHERE UPPER(TRIM(nrp)) = v_nrp) THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'NRP sudah terdaftar!');
    END IF;

    INSERT INTO public.users (
        nrp, nama_lengkap, jabatan, perusahaan, departemen, section, no_wa, password_hash, role, status_akun
    ) VALUES (
        v_nrp, v_nama, CASE WHEN v_jabatan = '' THEN '-' ELSE v_jabatan END,
        v_perusahaan, v_departemen, v_section, v_wa,
        crypt(p_password, gen_salt('bf', 10)), v_role, 'ACTIVE'
    );

    RETURN jsonb_build_object(
        'ok', TRUE,
        'user', jsonb_build_object(
            'nrp', v_nrp, 'nama_lengkap', v_nama,
            'jabatan', CASE WHEN v_jabatan = '' THEN '-' ELSE v_jabatan END,
            'perusahaan', v_perusahaan, 'departemen', v_departemen,
            'section', v_section, 'no_wa', v_wa, 'role', v_role, 'status_akun', 'ACTIVE'
        )
    );
EXCEPTION
    WHEN unique_violation THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'NRP sudah terdaftar!');
    WHEN OTHERS THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'Gagal menambahkan akun: ' || SQLERRM);
END;
$$;

-- 7. Hak eksekusi RPC untuk client browser (anon & authenticated)
GRANT EXECUTE ON FUNCTION public.verify_portal_login(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.change_portal_password(TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reset_portal_password(TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_portal_user(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_create_portal_user(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;

-- 6. Cabut SELECT level tabel pada public.users dari anon & PUBLIC,
--    lalu izinkan SELECT HANYA pada 9 kolom aman (tanpa password_hash)
--    Mulai saat ini, tidak ada pihak luar yang bisa mengunduh password_hash dari /rest/v1/users!
REVOKE SELECT ON TABLE public.users FROM anon, PUBLIC;

GRANT SELECT (
    nrp, nama_lengkap, jabatan, perusahaan,
    departemen, section, no_wa, role, status_akun
) ON TABLE public.users TO anon;

-- 7. Enkripsi seluruh password lama yang masih plaintext menjadi bcrypt
UPDATE public.users
SET password_hash = crypt(password_hash, gen_salt('bf', 10))
WHERE password_hash IS NOT NULL
  AND password_hash <> ''
  AND password_hash !~ '^\$2[aby]\$';
