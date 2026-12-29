-- ============================================================================
-- PATCH REGISTRASI & TAMBAH AKUN AMAN (RPC SECURITY DEFINER)
-- Jalankan script ini di Supabase SQL Editor (Project: dtcxhpwownzgxzmurtkr)
-- Tujuan:
--   1. Memastikan trigger bcrypt `hash_user_password_trigger` selalu menemukan
--      ekstensi `pgcrypto` (SET search_path = public, extensions).
--   2. Menyediakan RPC `register_portal_user` untuk pendaftaran mandiri USER
--      tanpa perlu izin SELECT pada kolom `password_hash`.
--   3. Menyediakan RPC `admin_create_portal_user` untuk tambah akun oleh ADMIN.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Perbaiki search_path pada trigger bcrypt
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

-- 2. RPC Pendaftaran Mandiri (Role otomatis 'USER')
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
        v_nrp,
        v_nama,
        CASE WHEN v_jabatan = '' THEN '-' ELSE v_jabatan END,
        v_perusahaan,
        v_departemen,
        v_section,
        v_wa,
        crypt(p_password, gen_salt('bf', 10)),
        'USER',
        'ACTIVE'
    );

    RETURN jsonb_build_object(
        'ok', TRUE,
        'user', jsonb_build_object(
            'nrp', v_nrp,
            'nama_lengkap', v_nama,
            'jabatan', CASE WHEN v_jabatan = '' THEN '-' ELSE v_jabatan END,
            'perusahaan', v_perusahaan,
            'departemen', v_departemen,
            'section', v_section,
            'no_wa', v_wa,
            'role', 'USER',
            'status_akun', 'ACTIVE'
        )
    );
EXCEPTION
    WHEN unique_violation THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'NRP sudah terdaftar! Silakan login atau hubungi Admin.');
    WHEN OTHERS THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'Gagal mendaftarkan akun: ' || SQLERRM);
END;
$$;

-- 3. RPC Tambah Akun oleh Admin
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
        v_nrp,
        v_nama,
        CASE WHEN v_jabatan = '' THEN '-' ELSE v_jabatan END,
        v_perusahaan,
        v_departemen,
        v_section,
        v_wa,
        crypt(p_password, gen_salt('bf', 10)),
        v_role,
        'ACTIVE'
    );

    RETURN jsonb_build_object(
        'ok', TRUE,
        'user', jsonb_build_object(
            'nrp', v_nrp,
            'nama_lengkap', v_nama,
            'jabatan', CASE WHEN v_jabatan = '' THEN '-' ELSE v_jabatan END,
            'perusahaan', v_perusahaan,
            'departemen', v_departemen,
            'section', v_section,
            'no_wa', v_wa,
            'role', v_role,
            'status_akun', 'ACTIVE'
        )
    );
EXCEPTION
    WHEN unique_violation THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'NRP sudah terdaftar!');
    WHEN OTHERS THEN
        RETURN jsonb_build_object('ok', FALSE, 'message', 'Gagal menambahkan akun: ' || SQLERRM);
END;
$$;

-- 4. Beri izin eksekusi RPC ke anon & authenticated
GRANT EXECUTE ON FUNCTION public.register_portal_user(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_create_portal_user(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;

-- 5. Verifikasi akhir
SELECT 'trg_hash_user_password' AS objek,
       CASE WHEN EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_hash_user_password') THEN 'OK' ELSE 'MISSING' END AS status
UNION ALL
SELECT 'rpc_register_portal_user',
       CASE WHEN to_regprocedure('public.register_portal_user(text,text,text,text,text,text,text,text)') IS NOT NULL THEN 'OK' ELSE 'MISSING' END
UNION ALL
SELECT 'rpc_admin_create_portal_user',
       CASE WHEN to_regprocedure('public.admin_create_portal_user(text,text,text,text,text,text,text,text,text,text)') IS NOT NULL THEN 'OK' ELSE 'MISSING' END;
