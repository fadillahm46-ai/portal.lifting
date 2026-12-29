    /* ========================================================
       PROTEKSI WEBSOCKET CANVAS & FALLBACK OTOMATIS
       Mencegah SecurityError di iframe / preview Canvas sandbox
       ======================================================== */
    (function guardWebSocketForCanvas() {
        window._isWebSocketBlocked = false;
        try {
            const loc = [
                window.location ? window.location.href : '',
                window.location ? window.location.hostname : '',
                document.referrer || ''
            ].join(' ').toLowerCase();

            if (loc.includes('canvas') || loc.includes('googleusercontent') || loc.includes('sandbox')) {
                window._isWebSocketBlocked = true;
            }
        } catch(e) {
            window._isWebSocketBlocked = true;
        }

        if (typeof WebSocket === 'undefined') {
            window._isWebSocketBlocked = true;
            return;
        }

        const NativeWebSocket = window.WebSocket;
        if (typeof NativeWebSocket !== 'function') {
            window._isWebSocketBlocked = true;
        }

        // Jika terdeteksi di Canvas / sandbox WebSocket diblokir, pasang proxy pelindung agar tidak memicu unhandled [GLOBAL] SecurityError
        if (window._isWebSocketBlocked) {
            window.WebSocket = function(url, protocols) {
                try {
                    return new NativeWebSocket(url, protocols);
                } catch (e) {
                    console.info('[WebSocket Guard] Suppressed WebSocket in Canvas sandbox:', e.message || e);
                    const dummy = {
                        url: url,
                        readyState: 3,
                        send: function() {},
                        close: function() {},
                        addEventListener: function() {},
                        removeEventListener: function() {},
                        dispatchEvent: function() { return false; }
                    };
                    setTimeout(() => {
                        if (typeof dummy.onerror === 'function') dummy.onerror(new Event('error'));
                        if (typeof dummy.onclose === 'function') dummy.onclose({ wasClean: false, code: 1006, reason: 'Canvas Sandbox' });
                    }, 0);
                    return dummy;
                }
            };
            window.WebSocket.prototype = NativeWebSocket.prototype;
            window.WebSocket.CONNECTING = 0;
            window.WebSocket.OPEN = 1;
            window.WebSocket.CLOSING = 2;
            window.WebSocket.CLOSED = 3;
        }
    })();

    const SUPABASE_URL = 'https://dtcxhpwownzgxzmurtkr.supabase.co';
    const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR0Y3hocHdvd256Z3h6bXVydGtyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkxMzkwMDQsImV4cCI6MjEwNDcxNTAwNH0.U8HkMTbP6zAoWcLFs0BNE9seO6Ja8jHDvTi8YVQLQao';
    // VAPID Public Key (Aman ditaruh di frontend — JANGAN taruh Private Key di sini!)
    // Ganti dengan VAPID Public Key yang sama dengan Secret VAPID_PUBLIC_KEY di Supabase Edge Function
    const VAPID_PUBLIC_KEY = 'PASTE_VAPID_PUBLIC_KEY_ANDA_DISINI';
    const supabaseClient = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
    const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbx5oDgIH3yJX6zqLNCIQiK0-ZITW5073DAZ1o2qBXLwVk6pqpxgiCZk0YyN0_3-ARvA2Q/exec';
    const GOOGLE_PDF_SCRIPT_URL = ''; // Opsional: isi jika Web App GAS PDF memakai deployment berbeda; kosong = ikut GOOGLE_SCRIPT_URL
    const GAS_API_SECRET = 'PPA_LIFTING_DRIVE_2026_SEC';
    const RED_COMPANY_REDIRECT_URL = 'https://script.google.com/a/macros/ppa.co.id/s/AKfycbwFGImVRHM0DuoIK21wUdogBqjc6XDWjrxg0GsoAuXvLUPTXc7L9n2e9uweKFlS7XB8Aw/exec';

    /* ========================================================
       HELPER ANTI-XSS & VALIDASI URL EKSTERNAL
       ======================================================== */
    function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function escapeJsAttr(str) {
        if (str === null || str === undefined) return '';
        return escapeHtml(
            String(str)
                .replace(/\\/g, '\\\\')
                .replace(/'/g, "\\'")
                .replace(/\r/g, '\\r')
                .replace(/\n/g, '\\n')
        );
    }

    function safeExternalUrl(url) {
        if (!url) return '';
        const s = String(url).trim();
        if (/^https?:\/\//i.test(s)) return s;
        return '';
    }

    function extractGoogleDriveFileId(url) {
        const s = String(url || '').trim();
        if (!s) return '';
        const matchD = s.match(/\/d\/([a-zA-Z0-9_-]+)/);
        if (matchD && matchD[1]) return matchD[1];
        const matchId = s.match(/[?&]id=([a-zA-Z0-9_-]+)/);
        if (matchId && matchId[1]) return matchId[1];
        return '';
    }

    function getDrivePdfViewUrl(url) {
        const safe = safeExternalUrl(url);
        if (!safe) return '';
        const fileId = extractGoogleDriveFileId(safe);
        return fileId ? `https://drive.google.com/file/d/${fileId}/view` : safe;
    }

    function getDriveDownloadUrl(url) {
        const safe = safeExternalUrl(url);
        if (!safe) return '';
        const fileId = extractGoogleDriveFileId(safe);
        return fileId ? `https://drive.google.com/uc?export=download&id=${fileId}` : safe;
    }

    /* ========================================================
       PROTEKSI ANTI-ZOMBIE DATA & CACHE VERSIONING OTOMATIS
       Membersihkan sisa orderan lama yang sudah terhapus di HP orang lain
       ======================================================== */
    const APP_BUILD_VERSION = '2026.12.29-v1';
    (function purgeStaleZombieCache() {
        try {
            const currentVer = localStorage.getItem('lifting_app_version');
            if (currentVer !== APP_BUILD_VERSION) {
                // Hapus cache orderan lama agar tidak membangkitkan data yang telah dihapus
                localStorage.removeItem('lifting_orders');
                localStorage.removeItem('orders');
                localStorage.removeItem('portal_orders');
                localStorage.removeItem('crane_orders_cache');
                localStorage.removeItem('app_orders_backup');
                window.globalOrdersCache = [];
                localStorage.setItem('lifting_app_version', APP_BUILD_VERSION);
                console.log("Anti-zombie cache purge aktif untuk versi:", APP_BUILD_VERSION);
            }
        } catch(e) {}
    })();

    /* ========================================================
       DETEKTOR RESPONSIF GLOBAL & CACHE CLOUD REALTIME
       ======================================================== */
    var forceMobileView = false;
    function isMobileLayout() {
        if (typeof forceMobileView !== 'undefined' && forceMobileView) return true;
        return window.innerWidth < 768;
    }
    function toggleMobileDesktopView(force) {
        if (typeof force !== 'undefined') forceMobileView = Boolean(force);
        else forceMobileView = !forceMobileView;
        renderApp(false);
    }
    window.isMobileLayout = isMobileLayout;
    window.toggleMobileDesktopView = toggleMobileDesktopView;

    // Cache Single Source of Truth dari Supabase (bebas zombi local storage)
    window.globalOrdersCache = [];
    window.companyColorMap = {};

    // Pembersihan instan sisa data TOHA dari memori browser lokal
    (function purgeZombieOrders() {
        try {
            let raw = localStorage.getItem('lifting_orders');
            if (raw) {
                let parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    let cleaned = parsed.filter(o => {
                        let wo = String(o.no_wo || '').toUpperCase();
                        let pemohon = String(o.nama_pemohon || '').toUpperCase();
                        return !(wo === 'CT-20260917-18' || pemohon.includes('TOHA'));
                    });
                    localStorage.setItem('lifting_orders', JSON.stringify(cleaned));
                    window.globalOrdersCache = cleaned;
                }
            }
        } catch(e) {}
    })();

    /* ========================================================
       ROTASI FOTO UNIT UNTUK BACKGROUND ANIMASI HP
       ======================================================== */
    const UNIT_SPLASH_IMAGES = [
        'https://lh3.googleusercontent.com/d/1RlxQL5Vdkq1XF3ZhjW4i0KsYnuXLg-aw', // Foto 1 Unit Crane
        'https://lh3.googleusercontent.com/d/1wwl4IRJggVH1EBW54ANXb2Mi3dnUejEU'  // Foto 2 Unit Crane
    ];

    let splashClosed = false;
    function hideSplashScreen() {
        if (splashClosed) return;
        splashClosed = true;
        var splash = document.getElementById('custom-splash');
        if (splash && splash.style.display !== 'none') {
            splash.style.opacity = '0';
            setTimeout(function() { splash.style.display = 'none'; }, 500); 
        }
    }

    // Terapkan foto unit: rotasi bergantian antara Foto 1 dan Foto 2
    (function initMobileUnitSplash() {
        if (window.innerWidth < 768) {
            try {
                const splashEl = document.getElementById('custom-splash');
                if (splashEl) {
                    let lastIdx = parseInt(localStorage.getItem('lifting_last_splash_idx') || '-1', 10);
                    let nextIdx = (lastIdx + 1) % UNIT_SPLASH_IMAGES.length;
                    localStorage.setItem('lifting_last_splash_idx', nextIdx);
                    splashEl.style.backgroundImage = `url('${UNIT_SPLASH_IMAGES[nextIdx]}')`;
                }
            } catch(e) {}
        }
    })();

    // Di Web PC / Desktop: Matikan seketika tanpa loading (0 ms)
    if (window.innerWidth >= 768) {
        hideSplashScreen();
    } else {
        // Di HP: Tampilkan animasi visual ~2.3 detik lalu transisi memudar (fade-out)
    setTimeout(hideSplashScreen, 2300);
}

    const defaultUsers = [
        { nrp: 'ADMIN', nama_lengkap: 'FADILLAH M', jabatan: 'ADMIN', perusahaan: 'PPA', departemen: 'PLANT', section: 'SE', no_wa: '08', role: 'ADMIN', status_akun: 'ACTIVE' },
        { nrp: 'GL', nama_lengkap: 'FADILLAH M', jabatan: 'GL', perusahaan: 'PPA', departemen: 'PLANT', section: 'SE', no_wa: '08', role: 'GL', status_akun: 'ACTIVE' },
        { nrp: 'USER', nama_lengkap: 'FADILLAH M', jabatan: 'ADMIN', perusahaan: 'PPA', departemen: 'PLANT', section: 'SE', no_wa: '08', role: 'USER', status_akun: 'ACTIVE' },
        { nrp: 'MP', nama_lengkap: 'FADILLAH M', jabatan: 'Operator', perusahaan: 'PPA', departemen: 'PLANT', section: 'SE', no_wa: '08', role: 'MANPOWER', status_akun: 'ACTIVE' },
        { nrp: 'PE', nama_lengkap: 'PLANT ENGINEER', jabatan: 'PE', perusahaan: 'PPA', departemen: 'PLANT', section: 'PE', no_wa: '08', role: 'PE', status_akun: 'ACTIVE' }
    ];

    const defaultP2hTools = [
        { name: 'Webbing Sling (Belt) 1 ton', qty_std: '2' },
        { name: 'Webbing Sling (Belt) 2 ton, 3 m', qty_std: '2' },
        { name: 'Webbing Sling (Belt) 3 ton, 6 m', qty_std: '2' },
        { name: 'Trackbelt 3 ton', qty_std: '2' },
        { name: 'Rantai Boomer + Ratchet', qty_std: '' },
        { name: 'Rantai Mata 4 (4 ton, 4 m)', qty_std: '1' },
        { name: 'Rantai Mata 4 (2 ton, 2 m)', qty_std: '1' },
        { name: 'Shackle 3 ton', qty_std: '' },
        { name: 'Shackle 4 ton', qty_std: '' },
        { name: 'Shackle 6 ton', qty_std: '' },
        { name: 'Drum Lifting', qty_std: '1' },
        { name: 'Tool Gorong-gorong', qty_std: '2' },
        { name: 'Tali Tagline', qty_std: '1' },
        { name: 'Safety Latch (Kunci Pengaman Rantai)', qty_std: '' }
    ];

    const P2H_TOOL_CATEGORIES = [
        { id: 'crane_truck', label: 'Crane Truck' },
        { id: 'gr501', label: 'GR501' },
        { id: 'mc7001', label: 'MC7001' },
        { id: 'lowboy', label: 'Lowboy' }
    ];

    function getDefaultP2hToolsByCategory() {
        const res = { _enabled: true };
        P2H_TOOL_CATEGORIES.forEach(cat => {
            res[cat.id] = defaultP2hTools.map(t => ({ ...t }));
        });
        return res;
    }

    function normalizeP2hToolsMap(raw) {
        if (Array.isArray(raw)) {
            const base = getDefaultP2hToolsByCategory();
            if (raw.length > 0) {
                base.crane_truck = raw.map(t => ({
                    name: String(t && t.name ? t.name : '').trim(),
                    qty_std: String(t && t.qty_std !== undefined && t.qty_std !== null ? t.qty_std : '').trim()
                })).filter(t => t.name);
            }
            return base;
        }
        if (raw && typeof raw === 'object') {
            const res = { _enabled: raw._enabled !== false };
            P2H_TOOL_CATEGORIES.forEach(cat => {
                if (Array.isArray(raw[cat.id])) {
                    res[cat.id] = raw[cat.id].map(t => ({
                        name: String(t && t.name ? t.name : '').trim(),
                        qty_std: String(t && t.qty_std !== undefined && t.qty_std !== null ? t.qty_std : '').trim()
                    })).filter(t => t.name);
                } else {
                    res[cat.id] = defaultP2hTools.map(t => ({ ...t }));
                }
            });
            return res;
        }
        return getDefaultP2hToolsByCategory();
    }

    function resolveP2hUnitCategory(unitCode, masterData) {
        const u = String(unitCode || '').toUpperCase().trim();
        if (!u) return 'crane_truck';
        if (u.includes('GR501') || u.includes('TADANO')) return 'gr501';
        if (u.includes('MC7001') || u.includes('LIEBHERR')) return 'mc7001';
        if (u.includes('LB') || u.includes('LOWBOY')) return 'lowboy';
        const m = masterData || (typeof getMasterData === 'function' ? getMasterData() : null);
        if (m && Array.isArray(m.unit_lowboy) && m.unit_lowboy.some(item => String(item || '').toUpperCase().trim() === u)) {
            return 'lowboy';
        }
        return 'crane_truck';
    }

    function getP2hCategoryLabel(catId) {
        const found = P2H_TOOL_CATEGORIES.find(c => c.id === catId);
        return found ? found.label : 'Crane Truck';
    }

    function isP2hToolsEnabled(masterData) {
        const m = masterData || (typeof getMasterData === 'function' ? getMasterData() : null);
        if (!m || !m.p2h_tools || typeof m.p2h_tools !== 'object' || Array.isArray(m.p2h_tools)) return true;
        return m.p2h_tools._enabled !== false;
    }

    const defaultMasterData = {
        perusahaan: [
            'PPA', 'BIB', 'BOSTON',
            'KME', 'MNK', 'UT',
            'BTB', 'SES', 'TRIATRA',
            'AMM', 'SRJ', 'SWI',
            'SUI', 'EDJS'
        ],
        perusahaan_colors: {
            'PPA': 'biru', 'BIB': 'biru', 'BOSTON': 'biru',
            'KME': 'biru', 'MNK': 'biru', 'UT': 'biru',
            'BTB': 'biru', 'SES': 'biru', 'TRIATRA': 'biru',
            'AMM': 'biru', 'SRJ': 'biru', 'SWI': 'biru',
            'SUI': 'biru', 'EDJS': 'biru'
        },
        departemen: [
            'PLANT', 'PRODUKSI', 'HCGA',
            'SHE', 'COE', 'ENG',
            'OPD', 'MNG', 'ERC',
            'SCM-FAT', 'LAIN-LAIN'
        ],
        section: [
            'TRACK', 'WHEEL', 'FABRIKASI',
            'SUPPORT', 'HAULING', 'TYRE',
            'PE', 'PPD', 'SE',
            'PIT SERVICE', 'MANPOWER', 'PURCHASING',
            'WAREHOUSE', 'LAIN - LAIN'
        ],
        unit_ct: [
            'CT2514', 'CT2515', 'CT52503', 'CT52505', 'CT52508'
        ],
        unit_big_crane: [
            'MC7001 (LIEBHERR)', 'GR501 (TADANO)'
        ],
        unit_lowboy: [
            'LB5801 (LOWBOY)'
        ],
        p2h_tools: getDefaultP2hToolsByCategory(),
        gl: [],
        operator: [],
        rigger: []
    };

    if (!localStorage.getItem('lifting_users')) localStorage.setItem('lifting_users', JSON.stringify(defaultUsers));
    if (!localStorage.getItem('lifting_master_data')) localStorage.setItem('lifting_master_data', JSON.stringify(defaultMasterData));
    if (!localStorage.getItem('lifting_orders')) localStorage.setItem('lifting_orders', JSON.stringify([]));

    try {
        let storedUsers = JSON.parse(localStorage.getItem('lifting_users'));
        if (Array.isArray(storedUsers)) {
            let changed = false;
            defaultUsers.forEach(defU => {
                const exists = storedUsers.some(u => (u.nrp || '').toUpperCase() === defU.nrp.toUpperCase());
                if (!exists) {
                    storedUsers.push(defU);
                    changed = true;
                }
            });
            // Bersihkan sisa password_hash jika masih tersimpan di cache lama browser
            storedUsers = storedUsers.map(u => {
                if (u && 'password_hash' in u) {
                    const copy = { ...u };
                    delete copy.password_hash;
                    changed = true;
                    return copy;
                }
                return u;
            });
            if (changed) localStorage.setItem('lifting_users', JSON.stringify(storedUsers));
        }
        let curUser = JSON.parse(localStorage.getItem('lifting_user'));
        if (curUser && 'password_hash' in curUser) {
            delete curUser.password_hash;
            localStorage.setItem('lifting_user', JSON.stringify(curUser));
        }
        let storedMaster = JSON.parse(localStorage.getItem('lifting_master_data'));
        if (storedMaster && Array.isArray(storedMaster.section) && !storedMaster.section.includes('SE')) {
            storedMaster.section.push('SE');
            localStorage.setItem('lifting_master_data', JSON.stringify(storedMaster));
        }
    } catch(e) {}

    const defaultSettings = { id: 1, bg_url: '', logo_url: '', icon_ct_url: '', icon_bc_url: '', icon_lb_url: '' };
    if (!localStorage.getItem('lifting_settings')) localStorage.setItem('lifting_settings', JSON.stringify(defaultSettings));
    
    function getSettings() { return JSON.parse(localStorage.getItem('lifting_settings')) || defaultSettings; }

    /* ========================================================
       HELPER DATA PENGGUNA, MASTER DATA & FORM DRAFT
       ======================================================== */
    function getUsers() {
        try {
            const raw = localStorage.getItem('lifting_users');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch(e) {}
        return defaultUsers;
    }

    function saveUsers(users) {
        const sanitized = Array.isArray(users) ? users.map(u => {
            if (!u || typeof u !== 'object') return u;
            const copy = { ...u };
            delete copy.password_hash;
            return copy;
        }) : [];
        localStorage.setItem('lifting_users', JSON.stringify(sanitized));
    }

    function getMasterData() {
        try {
            const raw = localStorage.getItem('lifting_master_data');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    parsed.p2h_tools = normalizeP2hToolsMap(parsed.p2h_tools);
                    return parsed;
                }
            }
        } catch(e) {}
        return { ...defaultMasterData, p2h_tools: getDefaultP2hToolsByCategory() };
    }

    function saveMasterData(data) {
        localStorage.setItem('lifting_master_data', JSON.stringify(data));
        syncMasterToSupabase(data);
    }

    function getUserDraftKey() {
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const nrp = user.nrp ? String(user.nrp).toUpperCase().trim() : 'DEFAULT';
        return `lifting_order_draft_${nrp}`;
    }

    function getOrderDraft() {
        try {
            const key = getUserDraftKey();
            const raw = localStorage.getItem(key);
            if (raw) return JSON.parse(raw);
        } catch(e) {}
        return null;
    }

    function saveOrderDraft() {
        if (currentTab !== 'order' || !userOrderFleetMode) return;
        try {
            const key = getUserDraftKey();
            const draft = {
                fleetMode: userOrderFleetMode,
                tgl: document.getElementById('req_tgl')?.value || '',
                shift: document.getElementById('req_shift')?.value || '',
                jam: document.getElementById('req_jam')?.value || '',
                durasi: document.getElementById('req_durasi')?.value || '',
                satuan: document.getElementById('req_satuan')?.value || '',
                lok_asal: document.getElementById('req_lok_asal')?.value || '',
                lok_tujuan: document.getElementById('req_lok_tujuan')?.value || '',
                deskripsi: document.getElementById('req_deskripsi')?.value || '',
                del_nama: document.getElementById('del_nama')?.value || '',
                del_dept: document.getElementById('del_dept')?.value || '',
                del_vendor: document.getElementById('del_vendor')?.value || '',
                del_wa: document.getElementById('del_wa')?.value || '',
                del_sect: document.getElementById('del_sect')?.value || ''
            };
            localStorage.setItem(key, JSON.stringify(draft));
        } catch(e) {}
    }

    function clearOrderDraft() {
        try {
            const key = getUserDraftKey();
            localStorage.removeItem(key);
        } catch(e) {}
    }

    function backToFleetSelection() {
        userOrderFleetMode = null;
        clearOrderDraft();
        renderApp(false);
    }

    /* ========================================================
       SISTEM STATUS UNIT & KETERANGAN NON-AKTIF (OFF/BREAKDOWN)
       ======================================================== */
    function normalizeUnitKey(str) {
        return String(str || '').toUpperCase().replace(/[\s\-_]/g, '').trim();
    }

    function getUnitStatusMap() {
        try {
            const direct = JSON.parse(localStorage.getItem('lifting_unit_status'));
            if (direct && typeof direct === 'object') return direct;
        } catch(e) {}
        const m = getMasterData();
        if (m.unit_status_map && typeof m.unit_status_map === 'object') {
            return m.unit_status_map;
        }
        return {};
    }

    function getUnitStatus(unitName) {
        if (!unitName) return { status: 'ACTIVE', reason: '' };
        const map = getUnitStatusMap();
        if (map[unitName]) return map[unitName];
        
        const norm = normalizeUnitKey(unitName);
        for (const key of Object.keys(map)) {
            if (normalizeUnitKey(key) === norm) {
                return map[key];
            }
        }
        return { status: 'ACTIVE', reason: '' };
    }

    function normalizeName(str) {
        return String(str || '').toUpperCase().replace(/\s+/g, ' ').trim();
    }

    /* ========================================================
       SISTEM PEWARNAAN NO WO MANUAL PER PERUSAHAAN (BIRU / MERAH)
       TERHUBUNG LANGSUNG KE TABEL SUPABASE (company_status)
       ======================================================== */
    function getCompanyWoColor(jobOrCompany) {
        if (!jobOrCompany) return 'biru';
        const comp = typeof jobOrCompany === 'object' ? (jobOrCompany.perusahaan || '') : String(jobOrCompany);
        if (!comp) return 'biru';
        
        const norm = normalizeName(comp);
        // 1. Prioritaskan warna resmi dari tabel company_status Supabase
        if (window.companyColorMap && window.companyColorMap[norm]) {
            return window.companyColorMap[norm].toLowerCase();
        }
        if (window.companyColorMap && window.companyColorMap[comp]) {
            return window.companyColorMap[comp].toLowerCase();
        }
        // 2. Cek master data lokal
        const m = getMasterData();
        const colors = m.perusahaan_colors || {};
        if (colors[comp]) return colors[comp].toLowerCase();
        if (colors[norm]) return colors[norm].toLowerCase();
        for (const [k, v] of Object.entries(colors)) {
            if (normalizeName(k) === norm) return v.toLowerCase();
        }
        // 3. Fallback jika ada properti warna_wo pada objek job
        if (typeof jobOrCompany === 'object' && jobOrCompany.warna_wo) {
            return String(jobOrCompany.warna_wo).toLowerCase();
        }
        return 'biru';
    }

    function isRedCompanyUser(user) {
        if (!user) return false;
        const role = String(user.role || '').toUpperCase().trim();
        if (role !== 'USER') return false;
        return getCompanyWoColor(user.perusahaan) === 'merah';
    }

    function renderRedCompanyRedirectView(user) {
        return `
            <div class="min-h-screen w-full flex items-center justify-center bg-slate-50 p-4">
                <div class="max-w-md w-full bg-white border border-slate-200 rounded-2xl shadow-lg p-6 text-center space-y-4">
                    <div class="w-12 h-12 mx-auto rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center">
                        <i class="fa-solid fa-arrow-up-right-from-square text-rose-600 text-lg"></i>
                    </div>
                    <div>
                        <h2 class="text-sm font-black text-slate-800 uppercase">Mengarahkan ke Portal Layanan</h2>
                        <p class="text-xs text-slate-500 mt-1">
                            Akun <b>${escapeHtml(user.nama_lengkap || user.nrp)}</b> (${escapeHtml(user.perusahaan || '-')}) sedang dialihkan otomatis ke halaman layanan...
                        </p>
                    </div>
                    <div class="flex items-center justify-center gap-2 text-cyan-600 text-xs font-bold">
                        <i class="fa-solid fa-circle-notch fa-spin"></i>
                        <span>Mohon tunggu sebentar...</span>
                    </div>
                    <div class="pt-2 flex flex-col gap-2">
                        <a href="${RED_COMPANY_REDIRECT_URL}" class="w-full bg-[#0891b2] hover:bg-cyan-700 text-white font-bold py-2.5 px-4 rounded-lg text-xs transition-colors shadow-sm inline-flex items-center justify-center gap-1.5">
                            <i class="fa-solid fa-external-link-alt"></i> Buka Halaman Sekarang
                        </a>
                        <button type="button" onclick="handleLogout()" class="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold py-2 px-4 rounded-lg text-xs transition-colors cursor-pointer">
                            <i class="fa-solid fa-right-from-bracket mr-1"></i> Keluar / Ganti Akun
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    function triggerRedCompanyRedirect() {
        if (window._redCompanyRedirecting) return;
        window._redCompanyRedirecting = true;
        window.location.href = RED_COMPANY_REDIRECT_URL;
    }

    async function setCompanyWoColor(companyName, color) {
        if (!companyName) return;
        const norm = normalizeName(companyName);
        const cleanColor = String(color).toLowerCase() === 'merah' ? 'merah' : 'biru';
        const dbColor = cleanColor === 'merah' ? 'RED' : 'BLUE';

        // 1. Simpan di memori lokal seketika agar antarmuka responsif tanpa lag
        if (!window.companyColorMap) window.companyColorMap = {};
        window.companyColorMap[norm] = cleanColor;
        window.companyColorMap[companyName] = cleanColor;

        let m = getMasterData();
        if (!m.perusahaan_colors) m.perusahaan_colors = {};
        m.perusahaan_colors[companyName] = cleanColor;
        m.perusahaan_colors[norm] = cleanColor;
        saveMasterData(m);

        // 2. Simpan langsung ke tabel company_status di Supabase (Multi-Strategy Guarantee)
        if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
            try {
                let rawComps = [];
                try {
                    rawComps = JSON.parse(localStorage.getItem('lifting_raw_comp_status')) || [];
                } catch(e) { rawComps = []; }

                const existingRow = rawComps.find(r => 
                    normalizeName(r.nama_perusahaan || r.name) === norm ||
                    (r.nama_perusahaan && r.nama_perusahaan.toUpperCase() === companyName.toUpperCase())
                );

                let updateSuccess = false;

                if (supabaseClient) {
                    // Strategi 1: Update langsung via Primary Key ID (100% Berhasil tanpa butuh Unique Index)
                    if (existingRow && existingRow.id) {
                        const { data, error } = await supabaseClient
                            .from('company_status')
                            .update({
                                warna_wo: dbColor,
                                updated_at: new Date().toISOString()
                            })
                            .eq('id', existingRow.id)
                            .select('id');

                        if (!error && Array.isArray(data) && data.length > 0) {
                            updateSuccess = true;
                            existingRow.warna_wo = dbColor;
                            localStorage.setItem('lifting_raw_comp_status', JSON.stringify(rawComps));
                        }
                    }

                    // Strategi 2: Update berdasarkan nama_perusahaan (Case-Insensitive)
                    if (!updateSuccess) {
                        const targetName = existingRow ? (existingRow.nama_perusahaan || companyName) : companyName;
                        const { data, error } = await supabaseClient
                            .from('company_status')
                            .update({
                                warna_wo: dbColor,
                                updated_at: new Date().toISOString()
                            })
                            .ilike('nama_perusahaan', targetName)
                            .select('id');

                        if (!error && Array.isArray(data) && data.length > 0) {
                            updateSuccess = true;
                        }
                    }

                    // Strategi 3: Upsert jika data baru
                    if (!updateSuccess) {
                        const { data, error } = await supabaseClient
                            .from('company_status')
                            .upsert({
                                nama_perusahaan: companyName,
                                warna_wo: dbColor,
                                updated_at: new Date().toISOString()
                            }, { onConflict: 'nama_perusahaan' })
                            .select('id,nama_perusahaan,warna_wo');

                        if (!error && Array.isArray(data) && data.length > 0) {
                            updateSuccess = true;
                            rawComps.push(data[0]);
                            localStorage.setItem('lifting_raw_comp_status', JSON.stringify(rawComps));
                        }
                    }
                }

                // Strategi 4: Cadangan REST API PATCH jika SDK terkendala
                if (!updateSuccess) {
                    let patchRes = await fetch(`${SUPABASE_URL}/rest/v1/company_status?nama_perusahaan=ilike.${encodeURIComponent(companyName)}`, {
                        method: 'PATCH',
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': SUPABASE_KEY,
                            'Authorization': `Bearer ${SUPABASE_KEY}`,
                            'Prefer': 'return=representation'
                        },
                        body: JSON.stringify({
                            warna_wo: dbColor,
                            updated_at: new Date().toISOString()
                        })
                    });
                    if (patchRes.ok) {
                        const pData = await patchRes.json().catch(() => []);
                        if (Array.isArray(pData) && pData.length > 0) updateSuccess = true;
                    }
                }

                // Strategi 5: Cadangan REST API POST Upsert
                if (!updateSuccess) {
                    let postRes = await fetch(`${SUPABASE_URL}/rest/v1/company_status?on_conflict=nama_perusahaan`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': SUPABASE_KEY,
                            'Authorization': `Bearer ${SUPABASE_KEY}`,
                            'Prefer': 'resolution=merge-duplicates,return=representation'
                        },
                        body: JSON.stringify({
                            nama_perusahaan: companyName,
                            warna_wo: dbColor,
                            updated_at: new Date().toISOString()
                        })
                    });
                    if (postRes.ok) updateSuccess = true;
                }

                console.log(`[Sync Supabase] Warna WO ${companyName} -> ${dbColor} berhasil:`, updateSuccess);
            } catch(err) {
                console.warn("Gagal simpan company_status ke Supabase:", err);
            }
        }

        showToast(`Warna WO untuk perusahaan ${companyName} diatur ke ${cleanColor.toUpperCase()}`, 'success');
        renderApp(true);
    }

    function getWoColorClass(jobOrCompany, defaultColor = 'text-cyan-700 font-bold') {
        const color = getCompanyWoColor(jobOrCompany);
        if (color === 'merah') {
            return 'text-red-600 font-black';
        }
        return defaultColor && (defaultColor.includes('cyan') || defaultColor.includes('blue')) ? defaultColor : 'text-cyan-700 font-bold';
    }

    function getUnitWorkload(unitName, ordersList = null) {
        if (!unitName) return { count: 0, hours: 0, isCrowded: false };
        const orders = ordersList || getOrders();
        // HANYA hitung pekerjaan yang benar-benar sedang berjalan (ON PROGRESS)
        // Status PENDING, SCHEDULED, & UNSCHEDULED tidak dihitung sebagai beban progres unit aktif
        const activeJobs = orders.filter(j => 
            j.unit === unitName && j.status === 'ON PROGRESS'
        );
        let totalHours = 0;
        activeJobs.forEach(j => {
            if (j.durasi_request) {
                let h = parseFloat(j.durasi_request) || 0;
                if (String(j.durasi_request).toUpperCase().includes('HARI')) h *= 24;
                totalHours += h;
            }
        });
        const count = activeJobs.length;
        const isCrowded = count >= 5 || totalHours > 7;
        return { count, hours: totalHours, isCrowded };
    }

    async function saveUnitStatus(unitName, status, reason) {
        if (!unitName) return false;
        const currentUser = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const isActive = (status === 'ACTIVE');
        const finalReason = isActive ? null : (reason || 'Non-Aktif');
        const updatedBy = currentUser.nama_lengkap || currentUser.nrp || 'SYSTEM';
        const updatedAt = new Date().toISOString();

        // 1. Simpan langsung ke cache lokal agar UI seketika responsif
        let unitStatusMap = getUnitStatusMap();
        unitStatusMap[unitName] = { status, reason: isActive ? '' : (reason || 'Non-Aktif'), updated_at: updatedAt };
        const normName = normalizeUnitKey(unitName);
        unitStatusMap[normName] = unitStatusMap[unitName];
        localStorage.setItem('lifting_unit_status', JSON.stringify(unitStatusMap));

        const m = getMasterData();
        if (!m.unit_status_map) m.unit_status_map = {};
        m.unit_status_map[unitName] = unitStatusMap[unitName];
        m.unit_status_map[normName] = unitStatusMap[unitName];
        localStorage.setItem('lifting_master_data', JSON.stringify(m));

        if (!SUPABASE_KEY || SUPABASE_KEY.includes('PASTE_KUNCI')) return true;

        // 2. Ambil cache baris database asli dari Supabase
        let rawUnits = [];
        try {
            rawUnits = JSON.parse(localStorage.getItem('lifting_raw_unit_status')) || [];
        } catch(e) { rawUnits = []; }
        if (!Array.isArray(rawUnits) || rawUnits.length === 0) {
            if (Array.isArray(window._rawSupabaseUnits)) rawUnits = window._rawSupabaseUnits;
        }

        const normTarget = normalizeUnitKey(unitName);
        const existingRow = rawUnits.find(r => normalizeUnitKey(r.unit_code || r.unit_name || r.nama_unit || r.name) === normTarget);

        // Gunakan unit_code persis sesuai nama kolom Primary Key di tabel Supabase
        const targetUnitCode = existingRow ? (existingRow.unit_code || existingRow.unit_name || unitName) : unitName;

        let saveSuccess = false;

        // METODE 1: Gunakan supabaseClient resmi (100% aman untuk unit dengan tanda kurung seperti 'LB5801 (LOWBOY)')
        if (supabaseClient) {
            try {
                const { data, error } = await supabaseClient
                    .from('unit_status')
                    .upsert({
                        unit_code: targetUnitCode,
                        is_active: isActive,
                        alasan_off: finalReason,
                        updated_by: updatedBy,
                        updated_at: updatedAt
                    }, { onConflict: 'unit_code' })
                    .select('unit_code,is_active,alasan_off,updated_at');

                if (!error && Array.isArray(data) && data.length > 0) {
                    saveSuccess = true;
                    const idx = rawUnits.findIndex(r => normalizeUnitKey(r.unit_code) === normTarget);
                    if (idx !== -1) rawUnits[idx] = data[0];
                    else rawUnits.push(data[0]);
                    localStorage.setItem('lifting_raw_unit_status', JSON.stringify(rawUnits));
                } else if (error) {
                    console.warn("supabaseClient upsert error:", error);
                }
            } catch (err) {
                console.warn("supabaseClient upsert exception:", err);
            }
        }

        // METODE 2: Fallback REST PATCH dengan pelindung tanda kutip ganda pada parameter unit_code
        if (!saveSuccess) {
            try {
                const quotedCode = encodeURIComponent(`"${targetUnitCode.replace(/"/g, '\\"')}"`);
                let res = await fetch(`${SUPABASE_URL}/rest/v1/unit_status?unit_code=eq.${quotedCode}`, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': SUPABASE_KEY,
                        'Authorization': `Bearer ${SUPABASE_KEY}`,
                        'Prefer': 'return=representation'
                    },
                    body: JSON.stringify({
                        is_active: isActive,
                        alasan_off: finalReason,
                        updated_by: updatedBy,
                        updated_at: updatedAt
                    })
                });

                if (res.ok) {
                    const data = await res.json().catch(() => []);
                    if (Array.isArray(data) && data.length > 0) {
                        saveSuccess = true;
                        const idx = rawUnits.findIndex(r => normalizeUnitKey(r.unit_code) === normTarget);
                        if (idx !== -1) rawUnits[idx] = data[0];
                        else rawUnits.push(data[0]);
                        localStorage.setItem('lifting_raw_unit_status', JSON.stringify(rawUnits));
                    }
                }
            } catch (err) {
                console.warn("Fallback PATCH error:", err);
            }
        }

        // METODE 3: Fallback REST POST Upsert
        if (!saveSuccess) {
            try {
                let resPost = await fetch(`${SUPABASE_URL}/rest/v1/unit_status?on_conflict=unit_code`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': SUPABASE_KEY,
                        'Authorization': `Bearer ${SUPABASE_KEY}`,
                        'Prefer': 'resolution=merge-duplicates,return=representation'
                    },
                    body: JSON.stringify({
                        unit_code: targetUnitCode,
                        is_active: isActive,
                        alasan_off: finalReason,
                        updated_by: updatedBy,
                        updated_at: updatedAt
                    })
                });

                if (resPost.ok) {
                    saveSuccess = true;
                    const inserted = await resPost.json().catch(() => []);
                    if (Array.isArray(inserted) && inserted.length > 0) {
                        const idx = rawUnits.findIndex(r => normalizeUnitKey(r.unit_code) === normTarget);
                        if (idx !== -1) rawUnits[idx] = inserted[0];
                        else rawUnits.push(inserted[0]);
                        localStorage.setItem('lifting_raw_unit_status', JSON.stringify(rawUnits));
                    }
                }
            } catch(e) {
                console.warn("Fallback POST upsert error:", e);
            }
        }

        // Sinkronkan juga master_data sebagai backup sekunder
        try {
            await syncMasterToSupabase(m);
        } catch(e) {}

        return saveSuccess;
    }

