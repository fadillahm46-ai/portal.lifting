    function getAuthView() {
        const settings = getSettings();
        const m = getMasterData();
        const bgStyle = settings.bg_url ? `background-image: url('${settings.bg_url}'); background-size: cover; background-position: center;` : 'background-color: #1e293b;';
        const logoHtml = settings.logo_url ? `<img src="${settings.logo_url}" alt="Logo" class="w-14 h-14 object-contain mx-auto mb-2 relative z-10 drop-shadow-md">` : `<div class="w-12 h-12 bg-cyan-500 flex items-center justify-center mx-auto mb-2 relative z-10 rounded-full shadow-md"><i class="fa-solid fa-truck-moving text-2xl text-white"></i></div>`;
        const overlay = settings.bg_url ? `<div class="absolute inset-0 bg-slate-900/70 backdrop-blur-[2px]"></div>` : '';

        const optPerusahaan = `<option value="" disabled selected>-- Pilih Perusahaan --</option>` + (m.perusahaan || []).map(p=>`<option value="${p}">${p}</option>`).join('');
        const optDepartemen = `<option value="" disabled selected>-- Pilih Departemen --</option>` + (m.departemen || []).map(d=>`<option value="${d}">${d}</option>`).join('');
        const optSection = `<option value="" disabled selected>-- Pilih Section --</option>` + (m.section || []).map(s=>`<option value="${s}">${s}</option>`).join('');

        return `
        <div class="min-h-screen flex items-center justify-center p-4 bg-slate-100 relative page-flip-anim">
            <div id="authForm" class="bg-white border border-slate-200 w-full max-w-[320px] overflow-hidden rounded-xl shadow-2xl z-10">
                <div class="relative p-6 text-center border-b border-slate-200/50" style="${bgStyle}">
                    ${overlay}
                    <div class="relative z-10">
                        ${logoHtml}
                        <h1 class="text-xl font-extrabold text-white tracking-tight uppercase drop-shadow-md">ORDER LIFTING</h1>
                        <p class="text-cyan-400 text-[11px] mt-1 font-bold tracking-wide drop-shadow-sm">Support Equipment PPA</p>
                    </div>
                </div>
                <div class="p-5">
                    <form onsubmit="handleLogin(event)" class="space-y-4">
                        <div>
                            <label class="block text-[11px] font-bold text-slate-600 mb-1.5">NRP / ID Pengguna</label>
                            <input type="text" id="loginNrp" oninput="this.value = this.value.toUpperCase()" placeholder="Masukan NRP" class="w-full border border-slate-300 rounded-md px-3 py-2 text-xs focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all shadow-sm" required>
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold text-slate-600 mb-1.5">Password</label>
                            <div class="relative">
                                <input type="password" id="loginPwd" placeholder="Masukan Password" class="w-full border border-slate-300 rounded-md px-3 py-2 pr-8 text-xs focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all shadow-sm" required>
                                <i id="toggleLoginPwd" class="fa-regular fa-eye absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer pwd-toggle text-[11px]" onclick="togglePassword('loginPwd', 'toggleLoginPwd')"></i>
                            </div>
                            <p id="loginErrorMsg" class="text-red-500 font-bold text-[10px] mt-1.5 hidden"></p>
                        </div>
                        <button type="submit" id="btnLoginSubmit" class="w-full bg-[#0891b2] hover:bg-cyan-700 text-white font-bold py-2.5 rounded-md text-sm transition-colors mt-2 shadow-md cursor-pointer">Masuk</button>
                    </form>
                    <div class="mt-5 text-center text-[11px] text-slate-500 flex flex-col gap-2">
                        <div>Belum punya akun? <span class="text-[#0891b2] font-bold cursor-pointer hover:underline" onclick="toggleAuthMode('signupForm')">Daftar (User)</span></div>
                        <div>Lupa password? <span class="text-red-500 font-bold cursor-pointer hover:underline" onclick="toggleAuthMode('forgotPwdForm')">Reset Disini</span></div>
                    </div>
                </div>
            </div>
            
            <div id="signupForm" class="bg-white border border-slate-200 shadow-2xl w-full max-w-[320px] overflow-hidden rounded-xl hidden z-10">
                <div class="p-4 text-center relative border-b border-slate-200/50" style="${bgStyle}">
                    ${overlay}
                    <h2 class="text-base font-bold text-white relative z-10 drop-shadow-md">Buat Akun User</h2>
                </div>
                <div class="p-4">
                    <form onsubmit="handleSignup(event)" class="space-y-3">
                        <div><label class="block text-[10px] font-bold text-slate-600 mb-1">NRP</label><input type="text" id="regNrp" oninput="this.value = this.value.toUpperCase()" class="w-full border border-slate-300 rounded-md px-2 py-1.5 text-xs focus:outline-none focus:border-cyan-500 shadow-sm" required></div>
                        <div><label class="block text-[10px] font-bold text-slate-600 mb-1">Nama Lengkap</label><input type="text" id="regName" oninput="this.value = this.value.toUpperCase()" class="w-full border border-slate-300 rounded-md px-2 py-1.5 text-xs focus:outline-none focus:border-cyan-500 shadow-sm" required></div>

                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-[10px] font-bold text-slate-600 mb-1">Perusahaan</label>
                                <select id="regPerusahaan" onchange="handleSelectOther(this, 'regPerusahaanOther')" class="w-full border border-slate-300 rounded-md px-2 py-1.5 text-xs focus:outline-none focus:border-cyan-500 cursor-pointer bg-white shadow-sm" required>
                                    ${buildSelectOptionsWithOther(m.perusahaan, '', 'Pilih Perusahaan')}
                                </select>
                                <input type="text" id="regPerusahaanOther" oninput="this.value = this.value.toUpperCase()" placeholder="Ketik perusahaan..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded-md px-2 py-1 text-xs mt-1 outline-none">
                            </div>
                            <div>
                                <label class="block text-[10px] font-bold text-slate-600 mb-1">Departemen</label>
                                <select id="regDepartemen" onchange="handleSelectOther(this, 'regDepartemenOther')" class="w-full border border-slate-300 rounded-md px-2 py-1.5 text-xs focus:outline-none focus:border-cyan-500 cursor-pointer bg-white shadow-sm" required>
                                    ${buildSelectOptionsWithOther(m.departemen, '', 'Pilih Departemen')}
                                </select>
                                <input type="text" id="regDepartemenOther" oninput="this.value = this.value.toUpperCase()" placeholder="Ketik departemen..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded-md px-2 py-1 text-xs mt-1 outline-none">
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-[10px] font-bold text-slate-600 mb-1">Section</label>
                                <select id="regSection" onchange="handleSelectOther(this, 'regSectionOther')" class="w-full border border-slate-300 rounded-md px-2 py-1.5 text-xs focus:outline-none focus:border-cyan-500 cursor-pointer bg-white shadow-sm" required>
                                    ${buildSelectOptionsWithOther(m.section, '', 'Pilih Section')}
                                </select>
                                <input type="text" id="regSectionOther" oninput="this.value = this.value.toUpperCase()" placeholder="Ketik section..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded-md px-2 py-1 text-xs mt-1 outline-none">
                            </div>
                            <div><label class="block text-[10px] font-bold text-slate-600 mb-1">Jabatan</label><input type="text" id="regJabatan" oninput="this.value = this.value.toUpperCase()" class="w-full border border-slate-300 rounded-md px-2 py-1.5 text-xs focus:outline-none focus:border-cyan-500 shadow-sm" required></div>
                        </div>

                        <div><label class="block text-[10px] font-bold text-slate-600 mb-1">No WhatsApp</label><input type="number" id="regWa" class="w-full border border-slate-300 rounded-md px-2 py-1.5 text-xs focus:outline-none focus:border-cyan-500 shadow-sm" required></div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-600 mb-1">Password</label>
                            <div class="relative">
                                <input type="password" id="regPwd" class="w-full border border-slate-300 rounded-md px-2 py-1.5 pr-8 text-xs focus:outline-none focus:border-cyan-500 shadow-sm" required>
                                <i id="toggleRegPwd" class="fa-regular fa-eye absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer pwd-toggle text-[11px]" onclick="togglePassword('regPwd', 'toggleRegPwd')"></i>
                            </div>
                        </div>
                        <button type="submit" class="w-full bg-[#0891b2] hover:bg-cyan-700 text-white font-bold py-2 rounded-md text-sm mt-3 transition-colors shadow-md">Daftar Akun</button>
                    </form>
                    <div class="mt-4 text-center text-[11px] text-slate-500">
                        Sudah punya akun? <span class="text-[#0891b2] font-bold cursor-pointer hover:underline" onclick="toggleAuthMode('authForm')">Masuk</span>
                    </div>
                </div>
            </div>

            <div id="forgotPwdForm" class="bg-white border border-slate-200 shadow-2xl w-full max-w-[320px] overflow-hidden rounded-xl hidden z-10">
                <div class="p-4 text-center relative border-b border-slate-200/50" style="${bgStyle}">
                    ${overlay}
                    <h2 class="text-base font-bold text-white relative z-10 drop-shadow-md">Lupa Password</h2>
                </div>
                <div class="p-5 space-y-3 text-center">
                    <div class="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center text-xl mx-auto">
                        <i class="fa-solid fa-shield-halved"></i>
                    </div>
                    <p class="text-xs font-bold text-slate-800">Reset Password Melalui Admin / GL</p>
                    <p class="text-[11px] text-slate-600 leading-relaxed">
                        Demi keamanan akun, reset kata sandi hanya dapat dilakukan oleh <strong>Admin / Group Leader (GL)</strong> melalui menu <strong>Master Data &rarr; Manajemen Akun</strong>.
                    </p>
                    <button type="button" onclick="toggleAuthMode('authForm')" class="w-full bg-[#0891b2] hover:bg-cyan-700 text-white font-bold py-2 rounded-md text-xs transition-colors shadow-sm cursor-pointer">
                        Kembali ke Login
                    </button>
                </div>
            </div>

            <div id="successRegModal" class="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex justify-center items-center z-[150] hidden">
                <div class="bg-white rounded-xl shadow-2xl w-full max-w-[250px] p-6 text-center animate-pop-in flex flex-col items-center">
                    <div class="w-16 h-16 rounded-full flex items-center justify-center text-3xl mb-3 text-white bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]">
                        <i class="fa-solid fa-check"></i>
                    </div>
                    <h2 class="text-sm font-bold text-slate-800 mb-1">Berhasil!</h2>
                    <p class="text-[10px] text-slate-500" id="successRegMsg">Silakan masuk dengan akun Anda.</p>
                </div>
            </div>
        </div>`;
    }

    function toggleAuthMode(targetId) { 
        document.getElementById('authForm').classList.add('hidden'); 
        document.getElementById('signupForm').classList.add('hidden'); 
        document.getElementById('forgotPwdForm').classList.add('hidden'); 
        
        const target = document.getElementById(targetId);
        if (target) target.classList.remove('hidden'); 
    }

    async function ensureCompanyColorMapLoaded() {
        if (window.companyColorMap && Object.keys(window.companyColorMap).length > 0 && localStorage.getItem('lifting_raw_comp_status')) {
            return;
        }
        if (!SUPABASE_KEY || SUPABASE_KEY.includes('PASTE_KUNCI')) return;
        try {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/company_status?select=${COMPANY_STATUS_SELECT_COLUMNS}`, {
                headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
            });
            if (res && res.ok) {
                const compData = await res.json();
                if (Array.isArray(compData) && compData.length > 0) {
                    localStorage.setItem('lifting_raw_comp_status', JSON.stringify(compData));
                    let m = getMasterData();
                    if (!m.perusahaan_colors) m.perusahaan_colors = {};
                    if (!window.companyColorMap) window.companyColorMap = {};
                    compData.forEach(row => {
                        const cName = row.nama_perusahaan || row.name;
                        const cColor = (row.warna_wo || 'BLUE').toUpperCase() === 'RED' ? 'merah' : 'biru';
                        if (cName) {
                            const norm = normalizeName(cName);
                            window.companyColorMap[norm] = cColor;
                            m.perusahaan_colors[cName] = cColor;
                            m.perusahaan_colors[norm] = cColor;
                        }
                    });
                    localStorage.setItem('lifting_master_data', JSON.stringify(m));
                }
            }
        } catch (e) {}
    }

    async function handleLogin(e) {
        e.preventDefault();
        requestNotificationAccess();
        const nrp = document.getElementById('loginNrp').value.trim().toUpperCase();
        const pwd = document.getElementById('loginPwd').value;
        const errorMsg = document.getElementById('loginErrorMsg');
        const btn = document.getElementById('btnLoginSubmit');
        const origBtnHtml = btn ? btn.innerHTML : 'Masuk';

        if (errorMsg) errorMsg.classList.add('hidden');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i> Memeriksa...';
        }

        let verifiedUser = null;
        let authErrText = 'NRP atau Password salah!';

        try {
            let rpcMissing = false;

            if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
                // 1. Verifikasi aman server-side via Supabase RPC (verify_portal_login)
                try {
                    const rpcRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/verify_portal_login`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': SUPABASE_KEY,
                            'Authorization': `Bearer ${SUPABASE_KEY}`
                        },
                        body: JSON.stringify({ p_nrp: nrp, p_password: pwd })
                    });
                    if (rpcRes.ok) {
                        const rpcData = await rpcRes.json();
                        if (rpcData && rpcData.ok && rpcData.user) {
                            verifiedUser = rpcData.user;
                        } else if (rpcData && rpcData.message) {
                            authErrText = rpcData.message;
                        }
                    } else if (rpcRes.status === 404) {
                        rpcMissing = true;
                    } else {
                        const errBody = await rpcRes.text().catch(() => '');
                        if (errBody.includes('PGRST202') || errBody.toLowerCase().includes('verify_portal_login')) {
                            rpcMissing = true;
                        }
                    }
                } catch (rpcErr) {
                    rpcMissing = true;
                }

                // 2. Fallback terfilter jika RPC belum dipasang di Supabase (pencocokan ketat tanpa wildcard!)
                if (!verifiedUser && rpcMissing && !/[%_*]/.test(nrp)) {
                    try {
                        const res = await fetch(`${SUPABASE_URL}/rest/v1/users?nrp=eq.${encodeURIComponent(nrp)}&password_hash=eq.${encodeURIComponent(pwd)}&status_akun=eq.ACTIVE&select=${USER_SELECT_COLUMNS}&limit=1`, {
                            headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
                        });
                        if (res.ok) {
                            const rows = await res.json();
                            if (Array.isArray(rows) && rows.length > 0) {
                                verifiedUser = rows[0];
                            }
                        }
                    } catch (fbErr) {}
                }
            } else {
                // Mode offline / dev tanpa SUPABASE_KEY
                const users = getUsers();
                const localMatch = users.find(u => (u.nrp || '').toUpperCase() === nrp && u.password_hash === pwd && u.status_akun === 'ACTIVE');
                if (localMatch) {
                    verifiedUser = { ...localMatch };
                    delete verifiedUser.password_hash;
                }
            }

            if (verifiedUser) {
                delete verifiedUser.password_hash;
                // Sinkronkan warna perusahaan sebelum cek redirect perusahaan merah (mencegah race condition di HP baru)
                if (String(verifiedUser.role || '').toUpperCase().trim() === 'USER') {
                    await ensureCompanyColorMapLoaded();
                }

                localStorage.setItem('lifting_user', JSON.stringify(verifiedUser));
                localStorage.removeItem('lifting_order_draft');
                const homeTab = typeof getHomeTabForRole === 'function' ? getHomeTabForRole(verifiedUser.role) : ((verifiedUser.role === 'ADMIN' || verifiedUser.role === 'GL') ? 'dashboard' : (verifiedUser.role === 'PE' ? 'p2h' : (verifiedUser.role === 'USER' ? 'order' : 'dashboard')));
                currentTab = homeTab;
                window.location.hash = homeTab;

                const userDraftKey = `lifting_order_draft_${String(verifiedUser.nrp || '').toUpperCase()}`;
                try {
                    const savedDraft = JSON.parse(localStorage.getItem(userDraftKey));
                    userOrderFleetMode = (savedDraft && savedDraft.fleetMode) ? savedDraft.fleetMode : null;
                } catch(err) {
                    userOrderFleetMode = null;
                }
                mpFleetMode = null;
                if (isRedCompanyUser(verifiedUser)) {
                    renderApp(false);
                    return;
                }
                renderApp(false);
                if (typeof initSupabaseRealtime === 'function') initSupabaseRealtime();
                syncWebPushSubscriptionToSupabase(false);
                fetchFromSupabase(false, true);
            } else if (errorMsg) {
                errorMsg.innerHTML = `<i class="fa-solid fa-circle-exclamation mr-1"></i>${escapeHtml(authErrText)}`;
                errorMsg.classList.remove('hidden');
            }
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = origBtnHtml;
            }
        }
    }

    function handleLogout() { 
        window._redCompanyRedirecting = false;
        deactivateWebPushSubscription();
        if (typeof disconnectSupabaseRealtime === 'function') disconnectSupabaseRealtime();
        userOrderFleetMode = null;
        mpFleetMode = null;
        window.globalOrdersCache = [];
        window._oldestLoadedOrderDate = null;
        localStorage.removeItem('lifting_user');
        localStorage.removeItem('lifting_orders');
        localStorage.removeItem('lifting_static_sync_ts');
        localStorage.removeItem('lifting_users_sync_ts');
        localStorage.removeItem('lifting_unit_sync_ts');
        window._p2hGlFetchAttempted = false;
        window._p2hRemoteGlUsers = [];
        window._p2hApprovalFetchedKey = null;
        window.location.hash = ''; 
        renderApp(false); 
    }

    async function handleSignup(e) {
        e.preventDefault();
        const users = getUsers();
        const nrp = document.getElementById('regNrp').value.trim().toUpperCase();
        if (!nrp) return showToast('NRP wajib diisi!', 'error');
        if (users.find(u => (u.nrp || '').toUpperCase() === nrp)) return showToast('NRP sudah terdaftar!', 'error');

        const perusahaanVal = resolveMasterValue('regPerusahaan', 'regPerusahaanOther', 'perusahaan');
        const deptVal = resolveMasterValue('regDepartemen', 'regDepartemenOther', 'departemen');
        const sectionVal = resolveMasterValue('regSection', 'regSectionOther', 'section');

        if (!perusahaanVal || !deptVal || !sectionVal) {
            return showToast('Mohon lengkapi data Perusahaan, Departemen, dan Section!', 'error');
        }

        const pwd = document.getElementById('regPwd').value || '';
        if (pwd.length < 3) {
            return showToast('Password minimal 3 karakter!', 'error');
        }

        const newUserPayload = {
            nrp: nrp, 
            nama_lengkap: document.getElementById('regName').value.trim().toUpperCase(), 
            jabatan: document.getElementById('regJabatan').value.trim().toUpperCase(),
            perusahaan: perusahaanVal, 
            departemen: deptVal,
            section: sectionVal, 
            no_wa: document.getElementById('regWa').value.trim(),
            password_hash: pwd, 
            role: 'USER', 
            status_akun: 'ACTIVE'
        };

        let createdUser = null;
        if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
            try {
                let rpcMissing = false;
                const rpcRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/register_portal_user`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': SUPABASE_KEY,
                        'Authorization': `Bearer ${SUPABASE_KEY}`
                    },
                    body: JSON.stringify({
                        p_nrp: newUserPayload.nrp,
                        p_nama_lengkap: newUserPayload.nama_lengkap,
                        p_jabatan: newUserPayload.jabatan,
                        p_perusahaan: newUserPayload.perusahaan,
                        p_departemen: newUserPayload.departemen,
                        p_section: newUserPayload.section,
                        p_no_wa: newUserPayload.no_wa,
                        p_password: newUserPayload.password_hash
                    })
                });

                if (rpcRes.ok) {
                    const rpcData = await rpcRes.json().catch(() => null);
                    if (rpcData && rpcData.ok === true) {
                        createdUser = rpcData.user || newUserPayload;
                    } else {
                        return showToast((rpcData && rpcData.message) || 'Pendaftaran akun gagal!', 'error');
                    }
                } else if (rpcRes.status === 404) {
                    rpcMissing = true;
                } else {
                    const errBody = await rpcRes.text().catch(() => '');
                    if (errBody.includes('PGRST202') || errBody.toLowerCase().includes('register_portal_user')) {
                        rpcMissing = true;
                    } else {
                        return showToast('Gagal mendaftarkan akun ke server. Coba lagi.', 'error');
                    }
                }

                // Fallback INSERT murni (tanpa on_conflict / upsert) bila RPC belum terpasang
                if (rpcMissing) {
                    const insRes = await fetch(`${SUPABASE_URL}/rest/v1/users`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': SUPABASE_KEY,
                            'Authorization': `Bearer ${SUPABASE_KEY}`,
                            'Prefer': 'return=minimal'
                        },
                        body: JSON.stringify(newUserPayload)
                    });
                    if (!insRes.ok) {
                        const errJson = await insRes.json().catch(() => ({}));
                        if (insRes.status === 409 || String(errJson.code || '') === '23505') {
                            return showToast('NRP sudah terdaftar! Silakan login atau hubungi Admin.', 'error');
                        }
                        return showToast(`Pendaftaran gagal disimpan ke server: ${errJson.message || 'HTTP ' + insRes.status}`, 'error');
                    }
                    createdUser = newUserPayload;
                }
            } catch (err) {
                console.warn('Signup sync error:', err);
                return showToast('Gagal terhubung ke server. Periksa koneksi internet Anda.', 'error');
            }
        } else {
            createdUser = newUserPayload;
        }

        const safeLocalUser = { ...(createdUser || newUserPayload) };
        delete safeLocalUser.password_hash;
        users.push(safeLocalUser);
        saveUsers(users);
        
        document.getElementById('successRegMsg').innerText = "Silakan masuk dengan akun Anda.";
        const m = document.getElementById('successRegModal');
        m.classList.remove('hidden');
        
        setTimeout(() => {
            m.classList.add('hidden');
            toggleAuthMode('authForm');
            document.getElementById('loginNrp').value = nrp;
            document.getElementById('loginPwd').value = '';
        }, 1500);
    }

    function openCustomConfirm(title, message, onConfirm) {
        document.getElementById('confirmTitle').innerText = title; document.getElementById('confirmMessage').innerText = message;
        document.getElementById('confirmButtons').innerHTML = `
            <button class="flex-1 bg-slate-100 text-slate-600 font-bold py-2 text-[10px] hover:bg-slate-200 transition-colors border-t border-slate-200" id="btnConfirmCancel">Batal</button>
            <button class="flex-1 bg-red-500 text-white font-bold py-2 text-[10px] hover:bg-red-600 transition-colors border-t border-red-500" id="btnConfirmOk">Ya, Lanjutkan</button>
        `;
        document.getElementById('globalConfirmModal').classList.remove('hidden');
        document.getElementById('btnConfirmCancel').onclick = () => { document.getElementById('globalConfirmModal').classList.add('hidden'); };
        document.getElementById('btnConfirmOk').onclick = () => { document.getElementById('globalConfirmModal').classList.add('hidden'); onConfirm(); };
    }

    function openProfileBiodata() {
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const m = getMasterData();

        const isMP = (user.role || '').toUpperCase() === 'MANPOWER';

        const inputNrp = document.getElementById('profNrp');
        const inputName = document.getElementById('profName');
        const inputJabatan = document.getElementById('profJabatan');
        const inputWa = document.getElementById('profWa');

        if (inputNrp) {
            inputNrp.value = user.nrp || '';
            inputNrp.readOnly = true;
        }

        if (inputName) {
            inputName.value = user.nama_lengkap || '';
            if (isMP) {
                inputName.readOnly = true;
                inputName.classList.add('bg-slate-100', 'cursor-not-allowed', 'text-slate-500');
                inputName.title = "Nama Manpower terkunci agar selalu sinkron dengan Master Data penugasan";
            } else {
                inputName.readOnly = false;
                inputName.classList.remove('bg-slate-100', 'cursor-not-allowed', 'text-slate-500');
                inputName.removeAttribute('title');
            }
        }

        if (inputJabatan) inputJabatan.value = user.jabatan || '';
        if (inputWa) inputWa.value = user.no_wa || '';

        const selPerusahaan = document.getElementById('profPerusahaan');
        const selDept = document.getElementById('profDepartemen');
        const selSection = document.getElementById('profSection');

        if (selPerusahaan) {
            selPerusahaan.innerHTML = buildSelectOptionsWithOther(m.perusahaan, user.perusahaan, 'Perusahaan');
        }
            
        if (selDept) {
            selDept.innerHTML = buildSelectOptionsWithOther(m.departemen, user.departemen, 'Departemen');
        }
            
        if (selSection) {
            selSection.innerHTML = buildSelectOptionsWithOther(m.section, user.section, 'Section');
        }

        ['profPerusahaanOther', 'profDepartemenOther', 'profSectionOther'].forEach(id => {
            const el = document.getElementById(id);
            if (el) { el.value = ''; el.classList.add('hidden'); }
        });

        const modal = document.getElementById('profileBiodataModal');
        if (modal) modal.classList.remove('hidden');
    }

    /* ========================================================
       SISTEM PENGATURAN UKURAN TEKS & MODAL PENGATURAN (4 TINGKAT)
       ======================================================== */
    const FONT_LEVELS = ['original', 'sedang', 'besar', 'sangat-besar'];
    let tempSelectedFontSizeLevel = 0;

    function getAppFontSizeLevel() {
        const saved = localStorage.getItem('lifting_font_size') || 'original';
        if (saved === 'sedang' || saved === '1') return 1;
        if (saved === 'besar' || saved === 'medium' || saved === '2') return 2;
        if (saved === 'sangat-besar' || saved === 'large' || saved === '3') return 3;
        return 0; // 'original', 'small', '0'
    }

    function applyAppFontSizeLevel(level) {
        level = parseInt(level, 10);
        if (isNaN(level) || level < 0) level = 0;
        if (level > 3) level = 3;

        const root = document.documentElement;
        root.classList.remove('font-size-original', 'font-size-small', 'font-size-sedang', 'font-size-besar', 'font-size-medium', 'font-size-sangat-besar', 'font-size-large');

        const levelKey = FONT_LEVELS[level];
        root.classList.add('font-size-' + levelKey);
        localStorage.setItem('lifting_font_size', levelKey);
    }

    function handleFontSizeSlider(val) {
        tempSelectedFontSizeLevel = parseInt(val, 10);
        updateFontSizeUI(tempSelectedFontSizeLevel, true);
    }

    function setAppFontSizeLevel(val) {
        tempSelectedFontSizeLevel = parseInt(val, 10);
        updateFontSizeUI(tempSelectedFontSizeLevel, true);
    }

    function updateFontSizeUI(level, isDirty = false) {
        level = parseInt(level, 10);
        if (isNaN(level) || level < 0) level = 0;
        if (level > 3) level = 3;

        const range = document.getElementById('fontSizeRange');
        const thumb = document.getElementById('fontSizeThumb');
        const preview = document.getElementById('fontSizePreviewText');
        const btnSave = document.getElementById('btnSaveFontSize');

        if (range) range.value = level;
        if (thumb) {
            const pct = (level / 3) * 100;
            thumb.style.left = `${pct}%`;
        }

        if (preview) {
            if (level === 1) {
                preview.style.fontSize = '13.5px';
                preview.innerText = "Contoh Teks: Ukuran Sedang (+12%). Teks sedikit lebih nyaman dibaca.";
            } else if (level === 2) {
                preview.style.fontSize = '15px';
                preview.innerText = "Contoh Teks: Ukuran Besar (+25%). Teks lebih besar dan proporsional.";
            } else if (level === 3) {
                preview.style.fontSize = '18px';
                preview.innerText = "Contoh Teks: Ukuran Sangat Besar (+50%). Teks jauh lebih jelas dan besar.";
            } else {
                preview.style.fontSize = '12px';
                preview.innerText = "Contoh Teks: Ukuran Original Kecil (100%). Standar antarmuka sistem.";
            }
        }

        // Highlight label step yang aktif
        for (let i = 0; i <= 3; i++) {
            const lbl = document.getElementById('fontStepLbl' + i);
            if (lbl) {
                if (i === level) {
                    lbl.className = "cursor-pointer text-center font-bold text-blue-600 leading-tight";
                } else {
                    lbl.className = "cursor-pointer text-center font-medium text-slate-500 hover:text-blue-600 leading-tight";
                }
            }
        }

        // Indikator tombol simpan: aktif jika ada perubahan dari yang tersimpan
        if (btnSave) {
            const currentSaved = getAppFontSizeLevel();
            if (level !== currentSaved) {
                btnSave.className = "w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-md text-xs transition-colors shadow-md flex items-center justify-center gap-1.5 animate-pulse cursor-pointer";
                btnSave.innerHTML = '<i class="fa-solid fa-check"></i> Simpan Perubahan Ukuran';
            } else {
                btnSave.className = "w-full bg-slate-100 text-slate-500 font-bold py-2 rounded-md text-xs transition-colors border border-slate-200 flex items-center justify-center gap-1.5 cursor-default";
                btnSave.innerHTML = '<i class="fa-solid fa-circle-check text-emerald-600"></i> Ukuran Teks Aktif (Tersimpan)';
            }
        }
    }

    function saveAppFontSize() {
        applyAppFontSizeLevel(tempSelectedFontSizeLevel);
        updateFontSizeUI(tempSelectedFontSizeLevel, false);
        showToast('Ukuran teks berhasil disimpan!', 'success');
    }

    function closeProfileSettingsModal() {
        // Kembalikan slider ke ukuran yang tersimpan saat ini tanpa mengubah sistem
        tempSelectedFontSizeLevel = getAppFontSizeLevel();
        updateFontSizeUI(tempSelectedFontSizeLevel, false);
        const modal = document.getElementById('profileSettingsModal');
        if (modal) modal.classList.add('hidden');
    }

    // Inisialisasi ukuran teks tersimpan sejak skrip pertama kali dijalankan
    (function initFontSize() {
        const level = getAppFontSizeLevel();
        applyAppFontSizeLevel(level);
    })();

    function openProfileSettings() {
        const p1 = document.getElementById('profPwd1');
        const p2 = document.getElementById('profPwd2');
        if (p1) p1.value = '';
        if (p2) p2.value = '';
        tempSelectedFontSizeLevel = getAppFontSizeLevel();
        updateFontSizeUI(tempSelectedFontSizeLevel, false);

        // Tampilkan saklar notifikasi sesuai role pengguna (Admin/GL vs User/MP)
        renderNotificationSettingsUI();

        const modal = document.getElementById('profileSettingsModal');
        if (modal) modal.classList.remove('hidden');
    }

    function getProfileView() {
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};

        return `
        <div class="max-w-md w-full mx-auto pt-6 pb-8 px-4 space-y-3">
            
            <!-- Card Profil Pengguna (Avatar Bulat Biru, Nama, Role | Dept, NRP) -->
            <div class="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 flex flex-col items-center justify-center text-center">
                <div class="w-16 h-16 bg-blue-100 text-blue-500 rounded-full flex items-center justify-center text-3xl mb-3 shadow-inner">
                    <i class="fa-solid fa-user"></i>
                </div>
                <h2 class="text-base sm:text-lg font-bold text-slate-800 tracking-tight uppercase">${user.nama_lengkap || '-'}</h2>
                <div class="text-xs text-slate-500 font-semibold mt-1 uppercase">${user.role || '-'} | ${user.departemen || '-'}</div>
                <div class="text-[11px] text-slate-400 font-medium mt-0.5">NRP: ${user.nrp || '-'}</div>
            </div>
            
            <!-- Item 1: Identitas Saya -->
            <button onclick="openProfileBiodata()" class="w-full bg-white rounded-2xl shadow-sm border border-slate-100 p-3.5 hover:border-emerald-300 transition-all text-left flex items-center justify-between cursor-pointer group">
                <div class="flex items-center gap-3.5">
                    <div class="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-500 flex items-center justify-center text-xl shrink-0">
                        <i class="fa-solid fa-id-card"></i>
                    </div>
                    <div>
                        <div class="font-bold text-slate-800 text-xs sm:text-sm">Identitas Saya</div>
                        <div class="text-[11px] text-slate-400 mt-0.5">Informasi detail personal</div>
                    </div>
                </div>
                <i class="fa-solid fa-chevron-right text-slate-300 text-xs group-hover:translate-x-0.5 group-hover:text-emerald-500 transition-all"></i>
            </button>

            <!-- Item 2: Pengaturan (Ikon Roda Gigi) -->
            <button onclick="openProfileSettings()" class="w-full bg-white rounded-2xl shadow-sm border border-slate-100 p-3.5 hover:border-cyan-300 transition-all text-left flex items-center justify-between cursor-pointer group">
                <div class="flex items-center gap-3.5">
                    <div class="w-11 h-11 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center text-xl shrink-0">
                        <i class="fa-solid fa-gear"></i>
                    </div>
                    <div>
                        <div class="font-bold text-slate-800 text-xs sm:text-sm">Pengaturan</div>
                        <div class="text-[11px] text-slate-400 mt-0.5">Ukuran teks & kata sandi</div>
                    </div>
                </div>
                <i class="fa-solid fa-chevron-right text-slate-300 text-xs group-hover:translate-x-0.5 group-hover:text-cyan-500 transition-all"></i>
            </button>

            <!-- Menu Jadwal BC, Rekapan Rental, Bigcrane & P2H Tools (Mode HP khusus Admin & GL) -->
            ${(user.role === 'ADMIN' || user.role === 'GL') ? (() => {
                const p2hPendingCnt = typeof getPendingP2hCountForUser === 'function' ? getPendingP2hCountForUser(user) : 0;
                const p2hOn = typeof isP2hToolsEnabled === 'function' ? isP2hToolsEnabled() : true;
                return `
            <div class="md:hidden space-y-3">
                ${(user.role === 'ADMIN' || p2hOn) ? `
                <button onclick="switchTab('p2h')" class="w-full bg-white rounded-2xl shadow-sm border border-slate-100 p-3.5 hover:border-amber-300 transition-all text-left flex items-center justify-between cursor-pointer group">
                    <div class="flex items-center gap-3.5">
                        <div class="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-xl shrink-0">
                            <i class="fa-solid fa-screwdriver-wrench"></i>
                        </div>
                        <div>
                            <div class="font-bold text-slate-800 text-xs sm:text-sm flex items-center gap-1.5">
                                <span>P2H Tools</span>
                                ${(user.role === 'ADMIN' && !p2hOn) ? `<span class="bg-slate-200 text-slate-600 text-[9px] font-black px-1.5 py-0.5 rounded-full leading-none">OFF</span>` : (p2hPendingCnt > 0 ? `<span class="bg-rose-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full leading-none">${p2hPendingCnt}</span>` : '')}
                            </div>
                            <div class="text-[11px] text-slate-400 mt-0.5">Approval &amp; Riwayat P2H Rigger</div>
                        </div>
                    </div>
                    <i class="fa-solid fa-chevron-right text-slate-300 text-xs group-hover:translate-x-0.5 group-hover:text-amber-500 transition-all"></i>
                </button>` : ''}
                <button onclick="switchTab('jadwal')" class="w-full bg-white rounded-2xl shadow-sm border border-slate-100 p-3.5 hover:border-cyan-300 transition-all text-left flex items-center justify-between cursor-pointer group">
                    <div class="flex items-center gap-3.5">
                        <div class="w-11 h-11 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center text-xl shrink-0">
                            <i class="fa-regular fa-calendar-days"></i>
                        </div>
                        <div>
                            <div class="font-bold text-slate-800 text-xs sm:text-sm">Kalender Big Crane</div>
                            <div class="text-[11px] text-slate-400 mt-0.5">Kalender jadwal Big Crane</div>
                        </div>
                    </div>
                    <i class="fa-solid fa-chevron-right text-slate-300 text-xs group-hover:translate-x-0.5 group-hover:text-cyan-500 transition-all"></i>
                </button>
                <button onclick="switchTab('rekapan_rental')" class="w-full bg-white rounded-2xl shadow-sm border border-slate-100 p-3.5 hover:border-rose-300 transition-all text-left flex items-center justify-between cursor-pointer group">
                    <div class="flex items-center gap-3.5">
                        <div class="w-11 h-11 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center text-xl shrink-0">
                            <i class="fa-solid fa-file-invoice"></i>
                        </div>
                        <div>
                            <div class="font-bold text-slate-800 text-xs sm:text-sm">Rekapan Rental</div>
                            <div class="text-[11px] text-slate-400 mt-0.5">Job WO Merah & Berkas PDF</div>
                        </div>
                    </div>
                    <i class="fa-solid fa-chevron-right text-slate-300 text-xs group-hover:translate-x-0.5 group-hover:text-rose-500 transition-all"></i>
                </button>
                <button onclick="switchTab('rekapan_bigcrane')" class="w-full bg-white rounded-2xl shadow-sm border border-slate-100 p-3.5 hover:border-indigo-300 transition-all text-left flex items-center justify-between cursor-pointer group">
                    <div class="flex items-center gap-3.5">
                        <div class="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-500 flex items-center justify-center text-xl shrink-0">
                            <i class="fa-solid fa-file-contract"></i>
                        </div>
                        <div>
                            <div class="font-bold text-slate-800 text-xs sm:text-sm">Rekapan Big Crane</div>
                            <div class="text-[11px] text-slate-400 mt-0.5">Job WO Big Crane & Berkas PDF</div>
                        </div>
                    </div>
                    <i class="fa-solid fa-chevron-right text-slate-300 text-xs group-hover:translate-x-0.5 group-hover:text-indigo-500 transition-all"></i>
                </button>
            </div>`;
            })() : ''}

            <!-- Item 3: Master Data (Hanya untuk Admin) -->
            ${user.role === 'ADMIN' ? `
            <button onclick="switchTab('master')" class="w-full bg-white rounded-2xl shadow-sm border border-slate-100 p-3.5 hover:border-purple-300 transition-all text-left flex items-center justify-between cursor-pointer group">
                <div class="flex items-center gap-3.5">
                    <div class="w-11 h-11 rounded-xl bg-purple-50 text-purple-500 flex items-center justify-center text-xl shrink-0">
                        <i class="fa-solid fa-database"></i>
                    </div>
                    <div>
                        <div class="font-bold text-slate-800 text-xs sm:text-sm">Master Data</div>
                        <div class="text-[11px] text-slate-400 mt-0.5">Kelola data aplikasi</div>
                    </div>
                </div>
                <i class="fa-solid fa-chevron-right text-slate-300 text-xs group-hover:translate-x-0.5 group-hover:text-purple-500 transition-all"></i>
            </button>` : ''}

            <!-- Item 4: Keluar Akun -->
            <button onclick="openCustomConfirm('Keluar Akun', 'Apakah Anda yakin ingin keluar dari sistem?', handleLogout)" class="w-full bg-white rounded-2xl shadow-sm border border-red-100 p-3.5 hover:border-red-200 transition-all text-left flex items-center justify-between cursor-pointer group">
                <div class="flex items-center gap-3.5">
                    <div class="w-11 h-11 rounded-xl bg-red-50 text-red-500 flex items-center justify-center text-xl shrink-0">
                        <i class="fa-solid fa-arrow-right-from-bracket"></i>
                    </div>
                    <div>
                        <div class="font-bold text-red-500 text-xs sm:text-sm">Keluar Akun</div>
                    </div>
                </div>
                <i class="fa-solid fa-chevron-right text-red-200 text-xs group-hover:translate-x-0.5 group-hover:text-red-400 transition-all"></i>
            </button>
            
            <!-- Watermark Footer & Indikator Penanda Versi Anti-Zombie Cache -->
            <div class="text-center mt-6 mb-2 flex flex-col items-center justify-center gap-1.5 select-none">
                <div class="text-[11px] text-slate-400 font-medium italic">
                    created by @fadillm
                </div>
                <div class="inline-flex items-center gap-1.5 text-[9px] font-mono font-bold text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full shadow-2xs" title="Versi Build Aplikasi & Pembersihan Cache Otomatis">
                    <i class="fa-solid fa-code-branch text-cyan-600 text-[8px]"></i>
                    <span>Versi: ${APP_BUILD_VERSION}</span>
                </div>
            </div>
            
        </div>`;
    }

    async function saveProfile(e) { 
        e.preventDefault(); 
        let user = JSON.parse(localStorage.getItem('lifting_user')); 
        let users = getUsers(); 
        let idx = users.findIndex(u => (u.nrp || '').toUpperCase() === (user.nrp || '').toUpperCase()); 
        
        // Nama akun Manpower dikunci dan tidak diubah mandiri agar selalu cocok dengan data master
        if ((user.role || '').toUpperCase() !== 'MANPOWER') {
            user.nama_lengkap = document.getElementById('profName').value.trim().toUpperCase(); 
        }
        user.jabatan = document.getElementById('profJabatan').value.trim().toUpperCase(); 
        user.perusahaan = resolveMasterValue('profPerusahaan', 'profPerusahaanOther', 'perusahaan') || user.perusahaan; 
        user.departemen = resolveMasterValue('profDepartemen', 'profDepartemenOther', 'departemen') || user.departemen; 
        user.section = resolveMasterValue('profSection', 'profSectionOther', 'section') || user.section; 
        user.no_wa = document.getElementById('profWa').value.trim(); 
        
        if(idx !== -1) {
            users[idx] = user; 
            saveUsers(users); 
            localStorage.setItem('lifting_user', JSON.stringify(user)); 
            
            if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
                try {
                    if (supabaseClient) {
                        await supabaseClient.from('users').update({
                            nama_lengkap: user.nama_lengkap,
                            jabatan: user.jabatan,
                            perusahaan: user.perusahaan,
                            departemen: user.departemen,
                            section: user.section,
                            no_wa: user.no_wa
                        }).eq('nrp', user.nrp);
                    } else {
                        await fetch(`${SUPABASE_URL}/rest/v1/users?nrp=eq.${user.nrp}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` },
                            body: JSON.stringify({
                                nama_lengkap: user.nama_lengkap,
                                jabatan: user.jabatan,
                                perusahaan: user.perusahaan,
                                departemen: user.departemen,
                                section: user.section,
                                no_wa: user.no_wa
                            })
                        });
                    }
                } catch(err) { console.warn(err); }
            }

            showToast('Profil berhasil diperbarui!'); 
            document.getElementById('profileBiodataModal').classList.add('hidden');
            renderApp(true); 
        }
    }
    
    async function savePassword(e) { 
        e.preventDefault(); 
        let oldPwd = document.getElementById('profOldPwd')?.value || '';
        let pwd1 = document.getElementById('profPwd1').value; 
        let pwd2 = document.getElementById('profPwd2').value; 
        if (!oldPwd) return showToast('Masukkan kata sandi lama terlebih dahulu!', 'error');
        if (pwd1 !== pwd2) return showToast('Password tidak cocok!', 'error'); 
        
        let user = JSON.parse(localStorage.getItem('lifting_user')); 
        let users = getUsers(); 
        let idx = users.findIndex(u => (u.nrp || '').toUpperCase() === (user.nrp || '').toUpperCase()); 
        
        if (idx !== -1) {
            if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
                let updatedViaRpc = false;
                let rpcMissing = false;
                try {
                    const rpcRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/change_portal_password`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` },
                        body: JSON.stringify({ p_nrp: user.nrp, p_old_password: oldPwd, p_new_password: pwd1 })
                    });
                    if (rpcRes.ok) {
                        const rpcData = await rpcRes.json().catch(() => null);
                        if (rpcData && rpcData.ok === true) {
                            updatedViaRpc = true;
                        } else if (rpcData && rpcData.ok === false) {
                            return showToast(rpcData.message || 'Kata sandi lama tidak sesuai!', 'error');
                        }
                    } else if (rpcRes.status === 404) {
                        rpcMissing = true;
                    } else {
                        const errBody = await rpcRes.text().catch(() => '');
                        if (errBody.includes('PGRST202') || errBody.toLowerCase().includes('change_portal_password')) {
                            rpcMissing = true;
                        } else {
                            return showToast('Gagal mengubah kata sandi. Silakan coba lagi.', 'error');
                        }
                    }
                } catch(err) {
                    rpcMissing = true;
                }

                if (!updatedViaRpc && rpcMissing) {
                    try {
                        if (supabaseClient) {
                            await supabaseClient.from('users').update({ password_hash: pwd1 }).eq('nrp', user.nrp);
                        } else {
                            await fetch(`${SUPABASE_URL}/rest/v1/users?nrp=eq.${encodeURIComponent(user.nrp)}`, {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}`, 'Prefer': 'return=minimal' },
                                body: JSON.stringify({ password_hash: pwd1 })
                            });
                        }
                    } catch(err) { console.warn(err); }
                }
            }
            
            const oldPwdEl = document.getElementById('profOldPwd');
            if (oldPwdEl) oldPwdEl.value = '';
            document.getElementById('profPwd1').value = ''; 
            document.getElementById('profPwd2').value = ''; 
            showToast('Password berhasil diubah!'); 
            document.getElementById('profileSettingsModal').classList.add('hidden');
        } else {
            showToast('Gagal mereset, user tidak ditemukan', 'error');
        }
    }

