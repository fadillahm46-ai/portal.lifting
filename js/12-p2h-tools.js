    /* ========================================================
       MODUL P2H TOOLS ALAT LIFTING (MANPOWER / RIGGER & APPROVAL GL/ADMIN)
       Format Dokumen Resmi: PPA-F-PLANT-171d (BIB-HSE-SOP-36-P2H-R00)
       ======================================================== */
    let hasP2hLogsTableInDb = true;
    let hasP2hApprovalColsInDb = true;
    window._p2hRemoteFetchedForNrp = null;
    window._p2hApprovalFetchedKey = null;
    window._p2hRemoteGlUsers = [];
    window._p2hGlFetchAttempted = false;
    window._p2hApprovalFilter = window._p2hApprovalFilter || {
        status: 'PENDING',
        search: '',
        gl: 'ALL',
        expandedCode: ''
    };

    const P2H_ALL_LOGS_KEY = 'lifting_p2h_all_logs';
    const P2H_LOGO_PATH = 'assets/logo-p2h.png';
    const P2H_BASE_SELECT_COLS = 'p2h_code,tgl_p2h,jam_p2h,shift,nrp_rigger,nama_rigger,unit_code,nama_gl,status_kelayakan,total_normal,total_rusak,total_hilang,items_json,catatan,pdf_url,pdf_name,created_at';
    const P2H_FULL_SELECT_COLS = `${P2H_BASE_SELECT_COLS},unit_type,approval_status,approved_by,approved_at,reject_reason`;
    window._p2hLogoAsset = null;
    window._p2hStampCache = {};

    async function loadP2hLogoAsset() {
        if (window._p2hLogoAsset && window._p2hLogoAsset.dataUrl) return window._p2hLogoAsset;
        if (typeof window.P2H_LOGO_DATA_URL === 'string' && window.P2H_LOGO_DATA_URL.startsWith('data:image')) {
            const dim = window.P2H_LOGO_DIM || {};
            window._p2hLogoAsset = {
                dataUrl: window.P2H_LOGO_DATA_URL,
                width: Number(dim.width) || 233,
                height: Number(dim.height) || 240
            };
            return window._p2hLogoAsset;
        }
        if (window.location && window.location.protocol === 'file:') {
            return null;
        }
        try {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            const loaded = await new Promise((resolve) => {
                img.onload = () => resolve(true);
                img.onerror = () => resolve(false);
                img.src = P2H_LOGO_PATH;
            });
            if (loaded && img.naturalWidth > 0 && img.naturalHeight > 0) {
                const maxDim = 220;
                const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
                const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
                const targetH = Math.max(1, Math.round(img.naturalHeight * scale));
                const canvas = document.createElement('canvas');
                canvas.width = targetW;
                canvas.height = targetH;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, targetW, targetH);
                window._p2hLogoAsset = {
                    dataUrl: canvas.toDataURL('image/png'),
                    width: targetW,
                    height: targetH
                };
                return window._p2hLogoAsset;
            }
        } catch (e) {}

        try {
            const res = await fetch(P2H_LOGO_PATH);
            if (res && res.ok) {
                const blob = await res.blob();
                const dataUrl = await new Promise((resolve, reject) => {
                    const fr = new FileReader();
                    fr.onload = () => resolve(fr.result);
                    fr.onerror = reject;
                    fr.readAsDataURL(blob);
                });
                if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image')) {
                    window._p2hLogoAsset = { dataUrl, width: 180, height: 180 };
                    return window._p2hLogoAsset;
                }
            }
        } catch (e2) {}
        return null;
    }

    function getP2hStampDataUrl(type) {
        const key = String(type || 'APPROVED').toUpperCase();
        if (window._p2hStampCache && window._p2hStampCache[key]) return window._p2hStampCache[key];
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 360;
            canvas.height = 140;
            const ctx = canvas.getContext('2d');
            const isReject = key === 'REJECTED';
            const color = isReject ? '#dc2626' : '#15803d';

            ctx.save();
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate(-10 * Math.PI / 180);

            const drawRoundRect = (x, y, w, h, r) => {
                ctx.beginPath();
                ctx.moveTo(x + r, y);
                ctx.lineTo(x + w - r, y);
                ctx.quadraticCurveTo(x + w, y, x + w, y + r);
                ctx.lineTo(x + w, y + h - r);
                ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
                ctx.lineTo(x + r, y + h);
                ctx.quadraticCurveTo(x, y + h, x, y + h - r);
                ctx.lineTo(x, y + r);
                ctx.quadraticCurveTo(x, y, x + r, y);
                ctx.closePath();
            };

            ctx.strokeStyle = color;
            ctx.lineWidth = 6;
            drawRoundRect(-142, -46, 284, 92, 12);
            ctx.stroke();

            ctx.lineWidth = 2.5;
            drawRoundRect(-133, -37, 266, 74, 8);
            ctx.stroke();

            ctx.fillStyle = color;
            ctx.font = '900 44px Arial, Helvetica, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(isReject ? 'REJECTED' : 'APPROVED', 0, 2);
            ctx.restore();

            const url = canvas.toDataURL('image/png');
            if (!window._p2hStampCache) window._p2hStampCache = {};
            window._p2hStampCache[key] = url;
            return url;
        } catch (e) {
            return '';
        }
    }

    function getP2hStampHtml(type) {
        const key = String(type || 'APPROVED').toUpperCase();
        const isReject = key === 'REJECTED';
        const colorCls = isReject
            ? 'border-red-600 text-red-600 bg-red-50/30'
            : 'border-emerald-700 text-emerald-700 bg-emerald-50/30';
        const innerBorder = isReject ? 'border-red-600' : 'border-emerald-700';
        return `<span class="inline-block -rotate-10 border-2 ${colorCls} rounded-md p-0.5 select-none shadow-2xs my-1"><span class="block border ${innerBorder} rounded-xs px-2.5 py-0.5 text-[10px] font-black tracking-wider leading-none uppercase">${isReject ? 'REJECTED' : 'APPROVED'}</span></span>`;
    }

    function getP2hDraftStorageKey(nrp) {
        const cleanNrp = String(nrp || 'DEFAULT').toUpperCase().trim();
        return `lifting_p2h_draft_${cleanNrp}`;
    }

    function getP2hLogsStorageKey(nrp) {
        const cleanNrp = String(nrp || 'DEFAULT').toUpperCase().trim();
        return `lifting_p2h_logs_${cleanNrp}`;
    }

    function normalizeP2hName(name) {
        return String(name || '').toUpperCase().replace(/\./g, ' ').replace(/\s+/g, ' ').trim();
    }

    function normalizeP2hRecord(rec) {
        if (!rec || typeof rec !== 'object') return null;
        const rawStatus = String(rec.approval_status || 'PENDING').toUpperCase().trim();
        const approvalStatus = ['PENDING', 'APPROVED', 'REJECTED'].includes(rawStatus) ? rawStatus : 'PENDING';
        return {
            ...rec,
            approval_status: approvalStatus,
            approved_by: String(rec.approved_by || '').trim(),
            approved_at: rec.approved_at || null,
            reject_reason: String(rec.reject_reason || '').trim()
        };
    }

    function getDefaultP2hState() {
        const now = new Date();
        return {
            subTab: 'form',
            unit: '',
            gl: '',
            tgl: typeof getShiftDateString === 'function' ? getShiftDateString(now) : now.toISOString().substring(0, 10),
            checks: {},
            catatan: ''
        };
    }

    function getP2hState() {
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const key = getP2hDraftStorageKey(user.nrp);
        if (!window._p2hState || window._p2hStateNrp !== String(user.nrp || '').toUpperCase()) {
            let loaded = null;
            try {
                loaded = JSON.parse(localStorage.getItem(key));
            } catch (e) {}
            const def = getDefaultP2hState();
            window._p2hState = (loaded && typeof loaded === 'object')
                ? { ...def, ...loaded, checks: (loaded.checks && typeof loaded.checks === 'object') ? loaded.checks : {} }
                : def;
            window._p2hStateNrp = String(user.nrp || '').toUpperCase();
        }
        return window._p2hState;
    }

    function saveP2hStateDraft() {
        try {
            const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
            const key = getP2hDraftStorageKey(user.nrp);
            localStorage.setItem(key, JSON.stringify(getP2hState()));
        } catch (e) {}
    }

    function getLocalP2hLogs(nrp) {
        try {
            const raw = localStorage.getItem(getP2hLogsStorageKey(nrp));
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed.map(normalizeP2hRecord).filter(Boolean) : [];
        } catch (e) { return []; }
    }

    function saveLocalP2hLogs(nrp, logs) {
        try {
            const trimmed = Array.isArray(logs) ? logs.map(normalizeP2hRecord).filter(Boolean).slice(0, 100) : [];
            localStorage.setItem(getP2hLogsStorageKey(nrp), JSON.stringify(trimmed));
        } catch (e) {}
    }

    function getAllCachedP2hLogs() {
        try {
            const raw = localStorage.getItem(P2H_ALL_LOGS_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed.map(normalizeP2hRecord).filter(Boolean) : [];
        } catch (e) { return []; }
    }

    function saveAllCachedP2hLogs(logs) {
        try {
            const list = Array.isArray(logs) ? logs.map(normalizeP2hRecord).filter(Boolean) : [];
            const map = new Map();
            list.forEach(item => {
                if (item.p2h_code) map.set(item.p2h_code, item);
            });
            const sorted = Array.from(map.values()).sort((a, b) =>
                String(b.created_at || b.tgl_p2h || '').localeCompare(String(a.created_at || a.tgl_p2h || ''))
            );
            localStorage.setItem(P2H_ALL_LOGS_KEY, JSON.stringify(sorted.slice(0, 200)));
        } catch (e) {}
    }

    function upsertRecordInAllP2hCaches(record) {
        const norm = normalizeP2hRecord(record);
        if (!norm || !norm.p2h_code) return;

        // 1. Update global cache
        const allLogs = getAllCachedP2hLogs().filter(r => r.p2h_code !== norm.p2h_code);
        allLogs.unshift(norm);
        saveAllCachedP2hLogs(allLogs);

        // 2. Update per-rigger cache
        if (norm.nrp_rigger) {
            const mpLogs = getLocalP2hLogs(norm.nrp_rigger).filter(r => r.p2h_code !== norm.p2h_code);
            mpLogs.unshift(norm);
            saveLocalP2hLogs(norm.nrp_rigger, mpLogs);
        }
    }

    function removeRecordFromAllP2hCaches(p2hCode, nrpRigger) {
        if (!p2hCode) return;
        const allLogs = getAllCachedP2hLogs().filter(r => r.p2h_code !== p2hCode);
        saveAllCachedP2hLogs(allLogs);

        const cleanNrp = String(nrpRigger || '').toUpperCase().trim();
        if (cleanNrp) {
            const mpLogs = getLocalP2hLogs(cleanNrp).filter(r => r.p2h_code !== p2hCode);
            saveLocalP2hLogs(cleanNrp, mpLogs);
        }
    }

    function getVisibleP2hLogsForUser(user) {
        const u = user || JSON.parse(localStorage.getItem('lifting_user')) || {};
        const role = String(u.role || '').toUpperCase().trim();
        const allLogs = getAllCachedP2hLogs();
        if (role === 'ADMIN') return allLogs;
        if (role === 'PE') {
            return allLogs.filter(rec => String(rec.approval_status || '').toUpperCase() === 'APPROVED');
        }
        if (role === 'GL') {
            const targetGl = normalizeP2hName(u.nama_lengkap);
            if (!targetGl) return [];
            return allLogs.filter(rec => normalizeP2hName(rec.nama_gl) === targetGl);
        }
        if (role === 'MANPOWER' || role === 'MP') {
            const targetNrp = String(u.nrp || '').toUpperCase().trim();
            return allLogs.filter(rec => String(rec.nrp_rigger || '').toUpperCase().trim() === targetNrp);
        }
        return [];
    }

    function getPendingP2hCountForUser(user) {
        const visible = getVisibleP2hLogsForUser(user);
        return visible.filter(rec => String(rec.approval_status || 'PENDING').toUpperCase() === 'PENDING').length;
    }

    function getP2hToolsMasterList(unitCode) {
        const m = getMasterData();
        const targetUnit = unitCode !== undefined ? unitCode : ((window._p2hState && window._p2hState.unit) || '');
        const catId = typeof resolveP2hUnitCategory === 'function' ? resolveP2hUnitCategory(targetUnit, m) : 'crane_truck';
        const map = typeof normalizeP2hToolsMap === 'function' ? normalizeP2hToolsMap(m.p2h_tools) : null;
        if (map && Array.isArray(map[catId])) return map[catId];
        return typeof defaultP2hTools !== 'undefined' ? defaultP2hTools : [];
    }

    function getP2hGlList() {
        const localUsers = typeof getUsers === 'function' ? getUsers() : [];
        const remoteUsers = Array.isArray(window._p2hRemoteGlUsers) ? window._p2hRemoteGlUsers : [];
        const combined = [...localUsers, ...remoteUsers];
        const fromUsers = combined
            .filter(u => {
                if (!u || String(u.status_akun || '').toUpperCase().trim() !== 'ACTIVE') return false;
                const role = String(u.role || '').toUpperCase().trim();
                const jab = String(u.jabatan || '').toUpperCase().trim();
                if (role === 'GL' || role === 'GROUP LEADER') return true;
                return role !== 'USER' && /\bGL\b|GROUP\s*LEADER|GRUP\s*LEADER/.test(jab);
            })
            .map(u => String(u.nama_lengkap || '').trim().toUpperCase())
            .filter(Boolean);
        const fromHelper = typeof getAccountGLs === 'function' ? getAccountGLs() : [];
        return [...new Set([...fromUsers, ...fromHelper])].sort();
    }

    function refreshP2hGlSelectOptions() {
        const sel = document.getElementById('p2h_gl');
        if (!sel) return;
        const glList = getP2hGlList();
        const st = getP2hState();
        const currentVal = sel.value || st.gl || '';
        const optionsHtml = ['<option value="">-- Pilih Group Leader --</option>']
            .concat(glList.map(g => `<option value="${escapeHtml(g)}" ${currentVal === g ? 'selected' : ''}>${escapeHtml(g)}</option>`))
            .join('');
        sel.innerHTML = optionsHtml;
        if (currentVal && glList.includes(currentVal)) {
            sel.value = currentVal;
        }
    }

    async function ensureP2hGlAccountsLoaded(force = false) {
        if (!force && (window._p2hGlFetchAttempted || getP2hGlList().length > 1)) return;
        if (typeof SUPABASE_KEY === 'undefined' || !SUPABASE_KEY || SUPABASE_KEY.includes('PASTE_KUNCI')) return;
        window._p2hGlFetchAttempted = true;
        try {
            const selectCols = typeof USER_SELECT_COLUMNS !== 'undefined'
                ? USER_SELECT_COLUMNS
                : 'nrp,nama_lengkap,jabatan,perusahaan,departemen,section,no_wa,role,status_akun';
            const res = await fetch(`${SUPABASE_URL}/rest/v1/users?role=eq.GL&status_akun=eq.ACTIVE&select=${selectCols}`, {
                headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
            });
            if (res && res.ok) {
                const rows = await res.json();
                if (Array.isArray(rows) && rows.length > 0) {
                    window._p2hRemoteGlUsers = rows;
                    refreshP2hGlSelectOptions();
                }
            }
        } catch (e) {
            window._p2hGlFetchAttempted = false;
        }
    }

    function computeP2hEligibility(tools, checks) {
        const list = Array.isArray(tools) ? tools : [];
        const map = checks && typeof checks === 'object' ? checks : {};
        let normalCount = 0;
        let rusakCount = 0;
        let hilangCount = 0;
        let uncheckedCount = 0;

        list.forEach((tool, idx) => {
            const entry = map[idx] || {};
            const st = String(entry.status || '').toUpperCase();
            if (st === 'NORMAL') normalCount++;
            else if (st === 'RUSAK') rusakCount++;
            else if (st === 'HILANG') hilangCount++;
            else uncheckedCount++;
        });

        let status = 'BELUM LENGKAP';
        if (hilangCount > 0) {
            status = 'TIDAK SIAP OPERASI';
        } else if (rusakCount > 0) {
            status = 'SIAP OPERASI BERSYARAT';
        } else if (list.length > 0 && uncheckedCount === 0) {
            status = 'SIAP OPERASI';
        }

        return {
            status,
            total: list.length,
            normalCount,
            rusakCount,
            hilangCount,
            uncheckedCount,
            checkedCount: normalCount + rusakCount + hilangCount
        };
    }

    function setP2hHeaderField(field, value) {
        const st = getP2hState();
        if (field === 'unit') {
            const m = getMasterData();
            const prevCat = typeof resolveP2hUnitCategory === 'function' ? resolveP2hUnitCategory(st.unit, m) : 'crane_truck';
            const nextCat = typeof resolveP2hUnitCategory === 'function' ? resolveP2hUnitCategory(value, m) : 'crane_truck';
            if (prevCat !== nextCat) {
                st.checks = {};
            }
        }
        st[field] = value;
        saveP2hStateDraft();
        if (field === 'unit' || field === 'gl') {
            renderMpP2hContainer();
        }
    }

    function setP2hSubTab(tab) {
        const st = getP2hState();
        st.subTab = tab === 'history' ? 'history' : 'form';
        saveP2hStateDraft();
        renderMpP2hContainer();
        if (st.subTab === 'history') {
            const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
            if (user.nrp) {
                fetchP2hLogsFromSupabase(user.nrp, true);
            }
        }
    }

    function setP2hItemStatus(idx, statusVal) {
        const st = getP2hState();
        const prev = st.checks[idx] || { status: '', ket: '' };
        st.checks[idx] = {
            status: statusVal,
            ket: statusVal === 'NORMAL' ? '' : (prev.ket || '')
        };
        saveP2hStateDraft();
        renderMpP2hContainer();
    }

    function setP2hItemKet(idx, ketVal) {
        const st = getP2hState();
        const prev = st.checks[idx] || { status: '', ket: '' };
        st.checks[idx] = {
            status: prev.status || '',
            ket: ketVal
        };
        saveP2hStateDraft();
    }

    function resetP2hForm() {
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const def = getDefaultP2hState();
        window._p2hState = def;
        window._p2hStateNrp = String(user.nrp || '').toUpperCase();
        saveP2hStateDraft();
        renderMpP2hContainer();
    }

    function renderMpP2hContainer() {
        const root = document.getElementById('p2hModuleRoot');
        if (root) {
            const scrollParent = document.getElementById('mainTabContentArea');
            const prevTop = scrollParent ? scrollParent.scrollTop : 0;
            root.innerHTML = buildMpP2hInnerHtml();
            if (scrollParent) scrollParent.scrollTop = prevTop;
        } else {
            renderApp(true);
        }
    }

    function renderGlAdminP2hContainer() {
        const root = document.getElementById('p2hApprovalRoot');
        if (root) {
            const scrollParent = document.getElementById('mainTabContentArea');
            const prevTop = scrollParent ? scrollParent.scrollTop : 0;
            root.innerHTML = buildGlAdminP2hInnerHtml();
            if (scrollParent) scrollParent.scrollTop = prevTop;
        } else {
            renderApp(true);
        }
    }

    function isApprovalColumnError(errObj) {
        const msg = String(errObj && (errObj.message || errObj.details || errObj.hint || errObj.code) || '').toLowerCase();
        return msg.includes('unit_type') || msg.includes('approval_status') || msg.includes('approved_by') || msg.includes('approved_at') || msg.includes('reject_reason') || msg.includes('42703');
    }

    function isMissingP2hTableError(errObj) {
        const msg = String(errObj && (errObj.message || errObj.details || errObj.code) || '').toLowerCase();
        return msg.includes('42p01') || msg.includes('does not exist') || msg.includes('could not find the table');
    }

    async function fetchP2hLogsFromSupabase(nrp, force = false) {
        const cleanNrp = String(nrp || '').toUpperCase().trim();
        if (!cleanNrp || !hasP2hLogsTableInDb || !SUPABASE_KEY || SUPABASE_KEY.includes('PASTE_KUNCI')) return;
        if (!force && window._p2hRemoteFetchedForNrp === cleanNrp) return;
        window._p2hRemoteFetchedForNrp = cleanNrp;

        try {
            const selectCols = hasP2hApprovalColsInDb ? P2H_FULL_SELECT_COLS : P2H_BASE_SELECT_COLS;
            let res = await fetch(`${SUPABASE_URL}/rest/v1/p2h_logs?nrp_rigger=eq.${encodeURIComponent(cleanNrp)}&select=${selectCols}&order=created_at.desc&limit=30`, {
                headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
            });
            if (!res.ok && res.status === 400 && hasP2hApprovalColsInDb) {
                hasP2hApprovalColsInDb = false;
                res = await fetch(`${SUPABASE_URL}/rest/v1/p2h_logs?nrp_rigger=eq.${encodeURIComponent(cleanNrp)}&select=${P2H_BASE_SELECT_COLS}&order=created_at.desc&limit=30`, {
                    headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
                });
            }
            if (!res.ok) {
                if (res.status === 404) hasP2hLogsTableInDb = false;
                return;
            }
            const rows = await res.json();
            if (Array.isArray(rows) && rows.length > 0) {
                const normRows = rows.map(normalizeP2hRecord).filter(Boolean);
                const local = getLocalP2hLogs(cleanNrp);
                const remoteCodes = new Set(normRows.map(r => r.p2h_code));
                const merged = [...normRows, ...local.filter(l => !remoteCodes.has(l.p2h_code))];
                merged.sort((a, b) => String(b.created_at || b.tgl_p2h || '').localeCompare(String(a.created_at || a.tgl_p2h || '')));
                saveLocalP2hLogs(cleanNrp, merged);
                normRows.forEach(upsertRecordInAllP2hCaches);
                const st = getP2hState();
                if (currentTab === 'p2h' && st.subTab === 'history') {
                    renderMpP2hContainer();
                }
            }
        } catch (e) {}
    }

    async function fetchP2hLogsForApproval(force = false) {
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const role = String(user.role || '').toUpperCase().trim();
        if (!['ADMIN', 'GL', 'PE'].includes(role) || !hasP2hLogsTableInDb || !SUPABASE_KEY || SUPABASE_KEY.includes('PASTE_KUNCI')) return;
        const fetchKey = `${role}:${String(user.nrp || '').toUpperCase().trim()}`;
        if (!force && window._p2hApprovalFetchedKey === fetchKey) return;
        window._p2hApprovalFetchedKey = fetchKey;

        try {
            const selectCols = hasP2hApprovalColsInDb ? P2H_FULL_SELECT_COLS : P2H_BASE_SELECT_COLS;
            const glClean = normalizeP2hName(user.nama_lengkap);
            const glFilter = role === 'GL' && glClean
                ? `nama_gl=ilike.${encodeURIComponent(glClean.replace(/\s+/g, '*') + '*')}&`
                : (role === 'PE' ? 'approval_status=eq.APPROVED&' : '');
            const limit = role === 'PE' ? 100 : (role === 'ADMIN' ? 60 : 40);
            let res = await fetch(`${SUPABASE_URL}/rest/v1/p2h_logs?${glFilter}select=${selectCols}&order=created_at.desc&limit=${limit}`, {
                headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
            });
            if (!res.ok && res.status === 400 && hasP2hApprovalColsInDb) {
                hasP2hApprovalColsInDb = false;
                res = await fetch(`${SUPABASE_URL}/rest/v1/p2h_logs?${glFilter}select=${P2H_BASE_SELECT_COLS}&order=created_at.desc&limit=${limit}`, {
                    headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
                });
            }
            if (!res.ok) {
                window._p2hApprovalFetchedKey = null;
                if (res.status === 404) {
                    hasP2hLogsTableInDb = false;
                } else if (res.status === 401 || res.status === 403) {
                    console.warn('Akses p2h_logs ditolak Supabase (HTTP ' + res.status + '). Jalankan GRANT SQL pada setup_p2h_tools.sql.');
                    if (force && typeof showToast === 'function') {
                        showToast('Akses tabel p2h_logs ditolak Supabase (401/403). Jalankan GRANT SQL pada setup_p2h_tools.sql di Supabase SQL Editor.', 'error');
                    }
                }
                return;
            }
            const rows = await res.json();
            if (Array.isArray(rows)) {
                const normRows = rows.map(normalizeP2hRecord).filter(Boolean);
                const existing = getAllCachedP2hLogs();
                const remoteMap = new Map(normRows.map(r => [r.p2h_code, r]));
                const merged = [
                    ...normRows,
                    ...existing.filter(e => !remoteMap.has(e.p2h_code))
                ];
                saveAllCachedP2hLogs(merged);
                if (currentTab === 'p2h') {
                    renderGlAdminP2hContainer();
                }
                if (typeof updateNotificationBadge === 'function') updateNotificationBadge();
                if (force && typeof showToast === 'function') {
                    showToast('Data P2H berhasil disinkronkan!', 'success');
                }
            }
        } catch (e) {
            window._p2hApprovalFetchedKey = null;
        }
    }

    function handleRealtimeP2hChange(payload) {
        try {
            if (!payload) return;
            const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
            const role = String(user.role || '').toUpperCase().trim();
            if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
                if (payload.new && payload.new.p2h_code) {
                    upsertRecordInAllP2hCaches(payload.new);
                }
            } else if (payload.eventType === 'DELETE') {
                if (payload.old && payload.old.p2h_code) {
                    removeRecordFromAllP2hCaches(payload.old.p2h_code, payload.old.nrp_rigger);
                }
            }
            if (currentTab === 'p2h') {
                if (['ADMIN', 'GL', 'PE'].includes(role)) {
                    renderGlAdminP2hContainer();
                } else if ((role === 'MANPOWER' || role === 'MP') && getP2hState().subTab === 'history') {
                    renderMpP2hContainer();
                }
            }
            if (typeof updateNotificationBadge === 'function') updateNotificationBadge();
        } catch (e) {}
    }

    async function saveP2hRecordToSupabase(record) {
        if (!hasP2hLogsTableInDb || !SUPABASE_KEY || SUPABASE_KEY.includes('PASTE_KUNCI')) return { ok: false, skipped: true };
        const fullPayload = { ...record };
        const basePayload = { ...record };
        delete basePayload.unit_type;
        delete basePayload.approval_status;
        delete basePayload.approved_by;
        delete basePayload.approved_at;
        delete basePayload.reject_reason;

        const payloadToSend = hasP2hApprovalColsInDb ? fullPayload : basePayload;

        try {
            if (supabaseClient) {
                let { error } = await supabaseClient.from('p2h_logs').upsert(payloadToSend, { onConflict: 'p2h_code' });
                if (error && hasP2hApprovalColsInDb && isApprovalColumnError(error)) {
                    hasP2hApprovalColsInDb = false;
                    const retry = await supabaseClient.from('p2h_logs').upsert(basePayload, { onConflict: 'p2h_code' });
                    error = retry.error;
                }
                if (error) {
                    if (isMissingP2hTableError(error)) hasP2hLogsTableInDb = false;
                    return { ok: false, error };
                }
                return { ok: true };
            } else {
                let sbRes = await fetch(`${SUPABASE_URL}/rest/v1/p2h_logs?on_conflict=p2h_code`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': SUPABASE_KEY,
                        'Authorization': `Bearer ${SUPABASE_KEY}`,
                        'Prefer': 'resolution=merge-duplicates,return=minimal'
                    },
                    body: JSON.stringify(payloadToSend)
                });
                if (!sbRes.ok && sbRes.status === 400 && hasP2hApprovalColsInDb) {
                    hasP2hApprovalColsInDb = false;
                    sbRes = await fetch(`${SUPABASE_URL}/rest/v1/p2h_logs?on_conflict=p2h_code`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': SUPABASE_KEY,
                            'Authorization': `Bearer ${SUPABASE_KEY}`,
                            'Prefer': 'resolution=merge-duplicates,return=minimal'
                        },
                        body: JSON.stringify(basePayload)
                    });
                }
                if (!sbRes.ok) {
                    const errBody = await sbRes.json().catch(() => null);
                    if (sbRes.status === 404) hasP2hLogsTableInDb = false;
                    return { ok: false, status: sbRes.status, error: errBody || { message: `HTTP ${sbRes.status}` } };
                }
                return { ok: true };
            }
        } catch (err) {
            return { ok: false, error: err };
        }
    }

    async function uploadP2hPdfToDrive(record, docInstance) {
        if (!GOOGLE_SCRIPT_URL || !GOOGLE_SCRIPT_URL.startsWith('http') || !docInstance) return '';
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 15000) : null;
        try {
            const dataUri = docInstance.output('datauristring');
            const commaIdx = dataUri.indexOf(',');
            const base64Data = commaIdx !== -1 ? dataUri.slice(commaIdx + 1) : '';
            if (!base64Data) return '';
            const gasRes = await fetch(GOOGLE_SCRIPT_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                signal: ctrl ? ctrl.signal : undefined,
                body: JSON.stringify({
                    token: GAS_API_SECRET,
                    action: 'upload_pdf',
                    category: 'p2h',
                    no_wo: record.p2h_code,
                    p2h_code: record.p2h_code,
                    unit_code: record.unit_code,
                    nama_rigger: record.nama_rigger,
                    nama_gl: record.nama_gl,
                    status_kelayakan: record.status_kelayakan,
                    fileName: record.pdf_name || buildP2hPdfFileName(record),
                    mimeType: 'application/pdf',
                    base64Data: base64Data
                })
            });
            if (gasRes.ok) {
                const gasJson = await gasRes.json().catch(() => null);
                if (gasJson && gasJson.url && gasJson.type === 'pdf') {
                    return gasJson.fileId
                        ? `https://drive.google.com/file/d/${gasJson.fileId}/view`
                        : getDrivePdfViewUrl(gasJson.url);
                }
            }
        } catch (gasErr) {
            console.warn('Upload PDF P2H ke Drive dilewati:', gasErr);
        } finally {
            if (timer) clearTimeout(timer);
        }
        return '';
    }

    async function updateP2hFieldsInSupabase(p2hCode, fieldsObj) {
        if (!p2hCode || !fieldsObj || !hasP2hLogsTableInDb || !SUPABASE_KEY || SUPABASE_KEY.includes('PASTE_KUNCI')) {
            return { ok: false, skipped: true };
        }
        const payload = { ...fieldsObj };
        if (!hasP2hApprovalColsInDb) {
            delete payload.unit_type;
            delete payload.approval_status;
            delete payload.approved_by;
            delete payload.approved_at;
            delete payload.reject_reason;
        }
        if (Object.keys(payload).length === 0) return { ok: true };
        try {
            if (supabaseClient) {
                const { error } = await supabaseClient.from('p2h_logs').update(payload).eq('p2h_code', p2hCode);
                if (error) {
                    if (isApprovalColumnError(error)) hasP2hApprovalColsInDb = false;
                    else if (isMissingP2hTableError(error)) hasP2hLogsTableInDb = false;
                    return { ok: false, error };
                }
                return { ok: true };
            } else {
                const sbRes = await fetch(`${SUPABASE_URL}/rest/v1/p2h_logs?p2h_code=eq.${encodeURIComponent(p2hCode)}`, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': SUPABASE_KEY,
                        'Authorization': `Bearer ${SUPABASE_KEY}`,
                        'Prefer': 'return=minimal'
                    },
                    body: JSON.stringify(payload)
                });
                if (!sbRes.ok) {
                    if (sbRes.status === 404) hasP2hLogsTableInDb = false;
                    else if (sbRes.status === 400) hasP2hApprovalColsInDb = false;
                    return { ok: false };
                }
                return { ok: true };
            }
        } catch (err) {
            return { ok: false, error: err };
        }
    }

    function uploadP2hPdfInBackground(record) {
        if (!record || !record.p2h_code || !GOOGLE_SCRIPT_URL || !GOOGLE_SCRIPT_URL.startsWith('http')) return;
        if (!window.jspdf || typeof window.jspdf.jsPDF !== 'function') return;
        setTimeout(async () => {
            try {
                await loadP2hLogoAsset();
                const latest = findP2hRecordByCode(record.p2h_code) || record;
                const doc = generateP2hPdfDoc(latest);
                const newUrl = await uploadP2hPdfToDrive(latest, doc);
                if (!newUrl) return;
                const merged = normalizeP2hRecord({
                    ...(findP2hRecordByCode(record.p2h_code) || latest),
                    pdf_url: newUrl
                });
                upsertRecordInAllP2hCaches(merged);
                await updateP2hFieldsInSupabase(record.p2h_code, { pdf_url: newUrl });
                if (window._activeP2hDetailCode === record.p2h_code) {
                    const driveBtn = document.getElementById('p2hDetailDriveBtn');
                    const safeUrl = safeExternalUrl(newUrl);
                    if (driveBtn && safeUrl) {
                        driveBtn.href = safeUrl;
                        driveBtn.classList.remove('hidden');
                    }
                }
            } catch (e) {
                console.warn('Background upload PDF P2H dilewati:', e);
            }
        }, 50);
    }

    function buildP2hPdfFileName(record) {
        const cleanUnit = String(record.unit_code || 'UNIT').replace(/[\\/:*?"<>|\s]+/g, '-');
        const tglStr = typeof formatDisplayDate === 'function' ? formatDisplayDate(record.tgl_p2h) : (record.tgl_p2h || '-');
        const shiftTag = String(record.shift || '').includes('2') ? 'Shift2' : 'Shift1';
        const cleanName = String(record.nama_rigger || 'RIGGER').replace(/[\\/:*?"<>|]+/g, '').trim().replace(/\s+/g, '_');
        return `P2H_${cleanUnit}_${tglStr}_${shiftTag}_${cleanName}.pdf`;
    }

    function drawPdfCheckbox(doc, x, y, size, checked, checkRgb) {
        doc.setDrawColor(51, 65, 85);
        doc.setLineWidth(0.28);
        doc.rect(x, y, size, size);
        if (checked) {
            const rgb = Array.isArray(checkRgb) ? checkRgb : [21, 128, 61];
            doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
            doc.setLineWidth(0.5);
            doc.line(x + size * 0.2, y + size * 0.55, x + size * 0.42, y + size * 0.8);
            doc.line(x + size * 0.42, y + size * 0.8, x + size * 0.82, y + size * 0.22);
            doc.setDrawColor(51, 65, 85);
            doc.setLineWidth(0.28);
        }
    }

    function generateP2hPdfDoc(record) {
        if (!window.jspdf || typeof window.jspdf.jsPDF !== 'function') {
            throw new Error('Library PDF (jsPDF) belum siap. Pastikan koneksi internet aktif lalu muat ulang halaman.');
        }
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const pageW = doc.internal.pageSize.getWidth();
        const pageH = doc.internal.pageSize.getHeight();
        const margin = 12;
        const contentW = pageW - margin * 2; // 186mm
        const tglDisplay = typeof formatDisplayDate === 'function' ? formatDisplayDate(record.tgl_p2h) : (record.tgl_p2h || '-');
        const isShift1 = !String(record.shift || '').includes('2');
        const elig = String(record.status_kelayakan || 'SIAP OPERASI').toUpperCase();
        const apprStatus = String(record.approval_status || 'PENDING').toUpperCase();
        const glDisplayName = (apprStatus === 'APPROVED' || apprStatus === 'REJECTED') && record.approved_by
            ? record.approved_by
            : (record.nama_gl || '-');

        // 1. Header Dokumen Resmi (PPA-F-PLANT-171d): Logo | Judul Tengah | Meta 4 Baris
        let curY = 10;
        const hdrH = 24;
        const logoBoxW = 30;
        const metaBoxW = 70;
        const titleBoxW = contentW - logoBoxW - metaBoxW; // 86mm
        const metaLabelW = 29;
        const metaValW = metaBoxW - metaLabelW;

        doc.setDrawColor(30, 41, 59);
        doc.setLineWidth(0.32);
        doc.rect(margin, curY, contentW, hdrH);
        doc.line(margin + logoBoxW, curY, margin + logoBoxW, curY + hdrH);
        doc.line(margin + logoBoxW + titleBoxW, curY, margin + logoBoxW + titleBoxW, curY + hdrH);
        doc.line(margin + logoBoxW + titleBoxW + metaLabelW, curY, margin + logoBoxW + titleBoxW + metaLabelW, curY + hdrH);

        // Logo Perusahaan (bebas CORS via window.P2H_LOGO_DATA_URL / assets/logo-p2h.png)
        let logoAsset = window._p2hLogoAsset;
        if ((!logoAsset || !logoAsset.dataUrl) && typeof window.P2H_LOGO_DATA_URL === 'string' && window.P2H_LOGO_DATA_URL.startsWith('data:image')) {
            const dim = window.P2H_LOGO_DIM || {};
            logoAsset = {
                dataUrl: window.P2H_LOGO_DATA_URL,
                width: Number(dim.width) || 233,
                height: Number(dim.height) || 240
            };
            window._p2hLogoAsset = logoAsset;
        }
        if (logoAsset && logoAsset.dataUrl) {
            try {
                const maxW = logoBoxW - 6;
                const maxH = hdrH - 4;
                const ratio = (logoAsset.width || 1) / (logoAsset.height || 1);
                let drawW = maxW;
                let drawH = drawW / ratio;
                if (drawH > maxH) {
                    drawH = maxH;
                    drawW = drawH * ratio;
                }
                const lx = margin + (logoBoxW - drawW) / 2;
                const ly = curY + (hdrH - drawH) / 2;
                doc.addImage(logoAsset.dataUrl, 'PNG', lx, ly, drawW, drawH, 'p2h_logo', 'FAST');
            } catch (e) {}
        } else {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9);
            doc.setTextColor(15, 23, 42);
            doc.text('PPA', margin + logoBoxW / 2, curY + hdrH / 2 + 1, { align: 'center' });
        }

        // Judul Tengah 3 Baris
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);
        const titleCenterX = margin + logoBoxW + titleBoxW / 2;
        doc.text('FORMULIR', titleCenterX, curY + 7.5, { align: 'center' });
        doc.text('PEMERIKSAAN PERAWATAN HARIAN (P2H)', titleCenterX, curY + 13, { align: 'center' });
        doc.text('ALAT LIFTING', titleCenterX, curY + 18.5, { align: 'center' });

        // Meta Info Kanan 4 Baris
        const metaRows = [
            ['No. Formulir', 'PPA-F-PLANT-171d'],
            ['No. SOP', 'BIB-HSE-SOP-36-P2H-R00'],
            ['Pemilik / Owner', 'Plant / Operation Dept.'],
            ['Revisi Ke', '1']
        ];
        const metaRowH = hdrH / 4;
        metaRows.forEach((mr, i) => {
            const ry = curY + i * metaRowH;
            if (i > 0) doc.line(margin + logoBoxW + titleBoxW, ry, margin + contentW, ry);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.8);
            doc.setTextColor(30, 41, 59);
            doc.text(mr[0], margin + logoBoxW + titleBoxW + 2, ry + 4.1);
            doc.setTextColor(15, 23, 42);
            doc.text(mr[1], margin + logoBoxW + titleBoxW + metaLabelW + 2, ry + 4.1);
        });

        // 2. Blok Terpadu Simetris: Data Operator/Unit/Tgl | Pernyataan Kelayakan | Mengetahui & Dilakukan Oleh
        curY += hdrH + 3;
        const blk2H = 36;
        const b2LeftW = 54;
        const b2MidW = 62;
        const b2RightW = contentW - b2LeftW - b2MidW; // 70mm
        const b2LeftLblW = 18;
        const b2SignHalf = b2RightW / 2;
        const midX = margin + b2LeftW;
        const rightX = midX + b2MidW;

        const y0 = curY;
        const y1 = curY + 10;
        const y2 = curY + 18.5;
        const y3 = curY + 27.5;
        const y4 = curY + blk2H;

        doc.setLineWidth(0.3);
        doc.setDrawColor(30, 41, 59);
        doc.rect(margin, y0, contentW, blk2H);
        doc.line(margin + b2LeftLblW, y0, margin + b2LeftLblW, y4);
        doc.line(midX, y0, midX, y4);
        doc.line(rightX, y0, rightX, y4);
        doc.line(rightX + b2SignHalf, y0, rightX + b2SignHalf, y4);

        // Garis horizontal sejajar antar kolom
        doc.line(rightX, y0 + 5, margin + contentW, y0 + 5); // Pemisah Mengetahui / Group Leader
        doc.line(margin, y1, margin + contentW, y1);         // Garis penuh baris 1
        doc.line(margin, y2, rightX, y2);                    // Batas bawah Kode Unit & SIAP OPERASI
        doc.line(midX, y3, margin + contentW, y3);           // Batas bawah BERSYARAT & atas Date :

        // Kolom Kiri (Nama Opt: y0..y1, Kode Unit: y1..y2, Date/Tgl: y2..y4)
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.2);
        doc.setTextColor(15, 23, 42);
        doc.text('Nama', margin + 2, y0 + 5.8);
        doc.text('Kode Unit', margin + 2, y1 + 5.1);
        doc.text('Date/Tgl', margin + 2, y2 + 9.6);

        doc.setFontSize(7);
        const nameLines = doc.splitTextToSize(String(record.nama_rigger || '-'), b2LeftW - b2LeftLblW - 3);
        doc.text(nameLines.slice(0, 2), margin + b2LeftLblW + 2, nameLines.length > 1 ? (y0 + 4.3) : (y0 + 5.8));
        doc.text(String(record.unit_code || '-').substring(0, 22), margin + b2LeftLblW + 2, y1 + 5.1);
        doc.setFont('helvetica', 'normal');
        doc.text(String(tglDisplay), margin + b2LeftLblW + 2, y2 + 9.6);

        // Kolom Tengah (Pernyataan Kelayakan)
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.8);
        doc.setTextColor(15, 23, 42);
        doc.text('MENYATAKAN BAHWA SEMUA ITEM TELAH', midX + 2, y0 + 4.1);
        doc.text('DIPERIKSA DAN ALAT LIFTING', midX + 2, y0 + 8.0);

        const eligOpts = [
            { label: 'SIAP OPERASI', active: elig === 'SIAP OPERASI', rgb: [21, 128, 61], top: y1, h: y2 - y1 },
            { label: 'SIAP OPERASI BERSYARAT', active: elig === 'SIAP OPERASI BERSYARAT', rgb: [217, 119, 6], top: y2, h: y3 - y2 },
            { label: 'TIDAK SIAP OPERASI', active: elig === 'TIDAK SIAP OPERASI', rgb: [220, 38, 38], top: y3, h: y4 - y3 }
        ];
        eligOpts.forEach((opt) => {
            const boxSize = 3.2;
            const boxY = opt.top + (opt.h - boxSize) / 2;
            drawPdfCheckbox(doc, midX + 2.5, boxY, boxSize, opt.active, opt.rgb);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.2);
            doc.setTextColor(opt.active ? opt.rgb[0] : 15, opt.active ? opt.rgb[1] : 23, opt.active ? opt.rgb[2] : 42);
            doc.text(opt.label, midX + 7.5, opt.top + opt.h / 2 + 1.0);
        });

        // Kolom Kanan (Mengetahui GL & Dilakukan Oleh Operator + Stempel APPROVED Center)
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(15, 23, 42);
        doc.text('Mengetahui,', rightX + b2SignHalf / 2, y0 + 3.5, { align: 'center' });
        doc.text('Dilakukan Oleh,', rightX + b2SignHalf + b2SignHalf / 2, y0 + 3.5, { align: 'center' });
        doc.text('Group Leader', rightX + b2SignHalf / 2, y0 + 8.4, { align: 'center' });
        doc.text('Operator', rightX + b2SignHalf + b2SignHalf / 2, y0 + 8.4, { align: 'center' });

        // Stempel APPROVED / REJECTED tepat di tengah ruang tanda tangan
        const approvedStampUrl = getP2hStampDataUrl('APPROVED');
        const rejectedStampUrl = getP2hStampDataUrl('REJECTED');
        const stampW = 21;
        const stampH = 8.2;
        const stampY = y1 + (13 - stampH) / 2;
        if (apprStatus === 'APPROVED' && approvedStampUrl) {
            doc.addImage(approvedStampUrl, 'PNG', rightX + (b2SignHalf - stampW) / 2, stampY, stampW, stampH, 'p2h_stamp_ok', 'FAST');
        } else if (apprStatus === 'REJECTED' && rejectedStampUrl) {
            doc.addImage(rejectedStampUrl, 'PNG', rightX + (b2SignHalf - stampW) / 2, stampY, stampW, stampH, 'p2h_stamp_rej', 'FAST');
        }
        if (approvedStampUrl) {
            doc.addImage(approvedStampUrl, 'PNG', rightX + b2SignHalf + (b2SignHalf - stampW) / 2, stampY, stampW, stampH, 'p2h_stamp_ok', 'FAST');
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.6);
        doc.setTextColor(15, 23, 42);
        doc.text(`( ${String(glDisplayName).substring(0, 22)} )`, rightX + b2SignHalf / 2, y3 - 2.0, { align: 'center' });
        doc.text(`( ${String(record.nama_rigger || '-').substring(0, 22)} )`, rightX + b2SignHalf + b2SignHalf / 2, y3 - 2.0, { align: 'center' });

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.8);
        doc.setTextColor(51, 65, 85);
        let glDateText = `Date : ${tglDisplay}`;
        if (record.approved_at) {
            const dAppr = new Date(record.approved_at);
            if (!isNaN(dAppr.getTime())) {
                const tglA = typeof formatDisplayDate === 'function' ? formatDisplayDate(dAppr.toISOString().substring(0, 10)) : tglDisplay;
                glDateText = `Date : ${tglA}`;
            }
        }
        doc.text(glDateText, rightX + 2, y3 + 5.2);
        doc.text(`Date : ${tglDisplay}`, rightX + b2SignHalf + 2, y3 + 5.2);

        // 3. Strip SHIFT & Jam Pemeriksaan
        curY += blk2H + 4.5;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(15, 23, 42);
        doc.text('SHIFT', margin + 1, curY);
        drawPdfCheckbox(doc, margin + 14, curY - 2.7, 3.2, isShift1, [15, 23, 42]);
        doc.text('I', margin + 18.8, curY);
        drawPdfCheckbox(doc, margin + 25, curY - 2.7, 3.2, !isShift1, [15, 23, 42]);
        doc.text('II', margin + 29.8, curY);

        const rawJam = String(record.jam_p2h || '--:--').replace(':', ' : ');
        doc.text(`Jam Pemeriksaan : ${rawJam}`, margin + contentW, curY, { align: 'right' });

        // 4. Tabel Daftar Pemeriksaan Alat Lifting (Header 2-Tingkat + Checkbox Gambar Vector)
        curY += 3;
        const items = Array.isArray(record.items_json) ? record.items_json : [];
        const pengawasText = (apprStatus === 'APPROVED' && record.approved_by)
            ? record.approved_by
            : (record.nama_gl || '');

        const tableRows = items.map((it, idx) => [
            String(idx + 1),
            String(it.name || '-'),
            it.qty_std ? String(it.qty_std) : '',
            '',
            '',
            '',
            it.ket ? String(it.ket) : '',
            String(pengawasText).substring(0, 18)
        ]);

        doc.autoTable({
            startY: curY,
            margin: { left: margin, right: margin },
            head: [
                [
                    { content: 'No', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
                    { content: 'Jenis / Item Alat Lifting', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
                    { content: 'Qty Std', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
                    { content: 'Pemeriksaan', colSpan: 3, styles: { halign: 'center', valign: 'middle' } },
                    { content: 'Ket', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
                    { content: 'Pengawas', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } }
                ],
                [
                    { content: 'Normal', styles: { halign: 'center', valign: 'middle' } },
                    { content: 'Rusak', styles: { halign: 'center', valign: 'middle' } },
                    { content: 'Hilang', styles: { halign: 'center', valign: 'middle' } }
                ]
            ],
            body: tableRows,
            theme: 'grid',
            styles: {
                font: 'helvetica',
                fontSize: 7.2,
                cellPadding: 1.5,
                lineColor: [30, 41, 59],
                lineWidth: 0.25,
                textColor: [15, 23, 42],
                valign: 'middle'
            },
            headStyles: {
                fillColor: [248, 250, 252],
                textColor: [15, 23, 42],
                fontStyle: 'bold',
                halign: 'center',
                fontSize: 7.3
            },
            columnStyles: {
                0: { halign: 'center', cellWidth: 8 },
                1: { halign: 'left', cellWidth: 58 },
                2: { halign: 'center', cellWidth: 14 },
                3: { halign: 'center', cellWidth: 14 },
                4: { halign: 'center', cellWidth: 14 },
                5: { halign: 'center', cellWidth: 14 },
                6: { halign: 'left', cellWidth: 42 },
                7: { halign: 'center', cellWidth: 22, fontSize: 6.5 }
            },
            didDrawCell: (data) => {
                if (data.section === 'body' && [3, 4, 5].includes(data.column.index)) {
                    const rowItem = items[data.row.index];
                    const itemSt = String(rowItem && rowItem.status ? rowItem.status : '').toUpperCase();
                    const colMap = { 3: 'NORMAL', 4: 'RUSAK', 5: 'HILANG' };
                    const rgbMap = { 3: [21, 128, 61], 4: [217, 119, 6], 5: [220, 38, 38] };
                    const isChecked = itemSt === colMap[data.column.index];
                    const boxSize = 3.1;
                    const bx = data.cell.x + (data.cell.width - boxSize) / 2;
                    const by = data.cell.y + (data.cell.height - boxSize) / 2;
                    drawPdfCheckbox(doc, bx, by, boxSize, isChecked, rgbMap[data.column.index]);
                }
            }
        });

        // 5. Kotak Catatan / Note (+ alasan penolakan jika ditolak)
        let noteY = (doc.lastAutoTable && doc.lastAutoTable.finalY ? doc.lastAutoTable.finalY : curY + 80) + 3;
        if (noteY > pageH - 28) {
            doc.addPage();
            noteY = 14;
        }
        doc.setDrawColor(30, 41, 59);
        doc.setLineWidth(0.3);
        doc.rect(margin, noteY, contentW, 18);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.3);
        doc.setTextColor(15, 23, 42);
        doc.text('Catatan / Note:', margin + 2, noteY + 4.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(51, 65, 85);
        let noteText = record.catatan ? String(record.catatan) : '';
        if (apprStatus === 'REJECTED' && record.reject_reason) {
            noteText = `[DITOLAK GL: ${record.reject_reason}]` + (noteText ? ` | ${noteText}` : '');
        }
        if (noteText) {
            const splitNote = doc.splitTextToSize(noteText, contentW - 4);
            doc.text(splitNote.slice(0, 3), margin + 2, noteY + 9);
        }

        // 6. Footer Dokumen
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text('PPA-F-PLANT-171d | Formulir P2H Alat Lifting', margin, pageH - 8);
        doc.text('Page 1 of 1', margin + contentW, pageH - 8, { align: 'right' });

        return doc;
    }

    function buildP2hFormPreviewHtml(record) {
        const rec = normalizeP2hRecord(record) || {};
        const tglDisplay = typeof formatDisplayDate === 'function' ? formatDisplayDate(rec.tgl_p2h) : (rec.tgl_p2h || '-');
        const isShift1 = !String(rec.shift || '').includes('2');
        const elig = String(rec.status_kelayakan || 'SIAP OPERASI').toUpperCase();
        const apprStatus = String(rec.approval_status || 'PENDING').toUpperCase();
        const glDisplayName = (apprStatus === 'APPROVED' || apprStatus === 'REJECTED') && rec.approved_by
            ? rec.approved_by
            : (rec.nama_gl || '-');
        let glDateText = tglDisplay;
        if (rec.approved_at) {
            const dAppr = new Date(rec.approved_at);
            if (!isNaN(dAppr.getTime())) {
                glDateText = typeof formatDisplayDate === 'function' ? formatDisplayDate(dAppr.toISOString().substring(0, 10)) : tglDisplay;
            }
        }
        const items = Array.isArray(rec.items_json) ? rec.items_json : [];
        const pengawasText = (apprStatus === 'APPROVED' && rec.approved_by) ? rec.approved_by : (rec.nama_gl || '-');
        const rawJam = String(rec.jam_p2h || '--:--').replace(':', ' : ');

        const renderHtmlBox = (checked, colorCls) => checked
            ? `<span class="inline-flex items-center justify-center w-3.5 h-3.5 border border-slate-700 ${colorCls || 'text-emerald-700'} font-black text-[10px] leading-none bg-white">&#10003;</span>`
            : `<span class="inline-block w-3.5 h-3.5 border border-slate-500 bg-white align-middle"></span>`;

        let noteHtml = rec.catatan ? escapeHtml(rec.catatan) : '';
        if (apprStatus === 'REJECTED' && rec.reject_reason) {
            noteHtml = `<span class="text-rose-700 font-bold">[DITOLAK GL: ${escapeHtml(rec.reject_reason)}]</span>` + (noteHtml ? ` | ${noteHtml}` : '');
        }

        const logoSrc = (typeof window.P2H_LOGO_DATA_URL === 'string' && window.P2H_LOGO_DATA_URL.startsWith('data:image'))
            ? window.P2H_LOGO_DATA_URL
            : P2H_LOGO_PATH;

        return `
        <div class="bg-white border border-slate-300 shadow-sm p-3 sm:p-5 text-slate-900 text-[10px] min-w-[600px]">
            <!-- 1. Header Dokumen Resmi -->
            <table class="w-full border-collapse border border-slate-800">
                <tr>
                    <td class="border border-slate-800 w-[17%] p-1.5 text-center align-middle">
                        <img src="${logoSrc}" alt="Logo Perusahaan" class="max-h-12 w-auto mx-auto object-contain">
                    </td>
                    <td class="border border-slate-800 w-[45%] p-2 text-center align-middle font-black text-[11px] leading-snug uppercase">
                        FORMULIR<br>PEMERIKSAAN PERAWATAN HARIAN (P2H)<br>ALAT LIFTING
                    </td>
                    <td class="border border-slate-800 w-[38%] p-0 align-top">
                        <table class="w-full border-collapse text-[9px]">
                            <tr><td class="border-b border-r border-slate-800 px-1.5 py-0.5 font-bold w-[42%]">No. Formulir</td><td class="border-b border-slate-800 px-1.5 py-0.5 font-bold">PPA-F-PLANT-171d</td></tr>
                            <tr><td class="border-b border-r border-slate-800 px-1.5 py-0.5 font-bold">No. SOP</td><td class="border-b border-slate-800 px-1.5 py-0.5 font-bold">BIB-HSE-SOP-36-P2H-R00</td></tr>
                            <tr><td class="border-b border-r border-slate-800 px-1.5 py-0.5 font-bold">Pemilik / Owner</td><td class="border-b border-slate-800 px-1.5 py-0.5 font-bold">Plant / Operation Dept.</td></tr>
                            <tr><td class="border-r border-slate-800 px-1.5 py-0.5 font-bold">Revisi Ke</td><td class="px-1.5 py-0.5 font-bold">1</td></tr>
                        </table>
                    </td>
                </tr>
            </table>

            <!-- 2. Data Pemeriksaan, Kelayakan, & Persetujuan (1 Tabel Simetris Terpadu) -->
            <table class="w-full border-collapse border border-slate-800 mt-2 text-[9px]">
                <tr>
                    <td rowspan="2" class="border border-slate-800 px-1.5 py-1.5 font-bold w-[10%] align-middle">Nama</td>
                    <td rowspan="2" class="border border-slate-800 px-1.5 py-1.5 font-bold uppercase w-[20%] align-middle">${escapeHtml(rec.nama_rigger || '-')}</td>
                    <td rowspan="2" class="border border-slate-800 px-2 py-1.5 font-bold leading-tight w-[33%] align-middle">MENYATAKAN BAHWA SEMUA ITEM TELAH DIPERIKSA DAN ALAT LIFTING</td>
                    <td class="border border-slate-800 py-1 font-bold text-center w-[18.5%]">Mengetahui,</td>
                    <td class="border border-slate-800 py-1 font-bold text-center w-[18.5%]">Dilakukan Oleh,</td>
                </tr>
                <tr>
                    <td class="border border-slate-800 py-1 font-bold text-center">Group Leader</td>
                    <td class="border border-slate-800 py-1 font-bold text-center">Operator</td>
                </tr>
                <tr>
                    <td class="border border-slate-800 px-1.5 py-1.5 font-bold align-middle">Kode Unit</td>
                    <td class="border border-slate-800 px-1.5 py-1.5 font-bold uppercase align-middle">${escapeHtml(rec.unit_code || '-')}</td>
                    <td class="border border-slate-800 px-2 py-1.5 font-bold align-middle"><span class="inline-flex items-center gap-1.5">${renderHtmlBox(elig === 'SIAP OPERASI', 'text-emerald-700')} <span class="${elig === 'SIAP OPERASI' ? 'text-emerald-700' : ''}">SIAP OPERASI</span></span></td>
                    <td rowspan="2" class="border border-slate-800 px-1 py-1.5 text-center align-middle">
                        <div class="flex flex-col items-center justify-between min-h-[60px]">
                            <div class="flex-1 flex items-center justify-center">
                                ${apprStatus === 'APPROVED' ? getP2hStampHtml('APPROVED') : (apprStatus === 'REJECTED' ? getP2hStampHtml('REJECTED') : '<span class="text-[8px] italic text-slate-400">Menunggu</span>')}
                            </div>
                            <div class="font-bold text-[8.5px] uppercase">( ${escapeHtml(glDisplayName)} )</div>
                        </div>
                    </td>
                    <td rowspan="2" class="border border-slate-800 px-1 py-1.5 text-center align-middle">
                        <div class="flex flex-col items-center justify-between min-h-[60px]">
                            <div class="flex-1 flex items-center justify-center">
                                ${getP2hStampHtml('APPROVED')}
                            </div>
                            <div class="font-bold text-[8.5px] uppercase">( ${escapeHtml(rec.nama_rigger || '-')} )</div>
                        </div>
                    </td>
                </tr>
                <tr>
                    <td rowspan="2" class="border border-slate-800 px-1.5 py-1.5 font-bold align-middle">Date/Tgl</td>
                    <td rowspan="2" class="border border-slate-800 px-1.5 py-1.5 align-middle">${escapeHtml(tglDisplay)}</td>
                    <td class="border border-slate-800 px-2 py-1.5 font-bold align-middle"><span class="inline-flex items-center gap-1.5">${renderHtmlBox(elig === 'SIAP OPERASI BERSYARAT', 'text-amber-700')} <span class="${elig === 'SIAP OPERASI BERSYARAT' ? 'text-amber-700' : ''}">SIAP OPERASI BERSYARAT</span></span></td>
                </tr>
                <tr>
                    <td class="border border-slate-800 px-2 py-1.5 font-bold align-middle"><span class="inline-flex items-center gap-1.5">${renderHtmlBox(elig === 'TIDAK SIAP OPERASI', 'text-red-700')} <span class="${elig === 'TIDAK SIAP OPERASI' ? 'text-red-700' : ''}">TIDAK SIAP OPERASI</span></span></td>
                    <td class="border border-slate-800 px-1.5 py-1.5 text-left align-middle">Date : ${escapeHtml(glDateText)}</td>
                    <td class="border border-slate-800 px-1.5 py-1.5 text-left align-middle">Date : ${escapeHtml(tglDisplay)}</td>
                </tr>
            </table>

            <!-- 3. Shift & Jam Pemeriksaan -->
            <div class="flex items-center justify-between mt-2 mb-1.5 text-[9.5px] font-bold">
                <div class="flex items-center gap-3">
                    <span>SHIFT</span>
                    <span class="inline-flex items-center gap-1">${renderHtmlBox(isShift1, 'text-slate-800')} I</span>
                    <span class="inline-flex items-center gap-1">${renderHtmlBox(!isShift1, 'text-slate-800')} II</span>
                </div>
                <div>Jam Pemeriksaan : ${escapeHtml(rawJam)}</div>
            </div>

            <!-- 4. Tabel Daftar Item P2H -->
            <table class="w-full border-collapse border border-slate-800 text-[9px]">
                <thead class="bg-slate-50 font-bold text-center">
                    <tr>
                        <th rowspan="2" class="border border-slate-800 px-1 py-1.5 w-7">No</th>
                        <th rowspan="2" class="border border-slate-800 px-2 py-1.5">Jenis / Item Alat Lifting</th>
                        <th rowspan="2" class="border border-slate-800 px-1.5 py-1.5 w-12">Qty Std</th>
                        <th colspan="3" class="border border-slate-800 px-1.5 py-1">Pemeriksaan</th>
                        <th rowspan="2" class="border border-slate-800 px-2 py-1.5 w-32">Ket</th>
                        <th rowspan="2" class="border border-slate-800 px-1.5 py-1.5 w-24">Pengawas</th>
                    </tr>
                    <tr>
                        <th class="border border-slate-800 px-1.5 py-1 w-12">Normal</th>
                        <th class="border border-slate-800 px-1.5 py-1 w-12">Rusak</th>
                        <th class="border border-slate-800 px-1.5 py-1 w-12">Hilang</th>
                    </tr>
                </thead>
                <tbody>
                    ${items.map((it, idx) => {
                        const ist = String(it.status || '').toUpperCase();
                        return `
                        <tr>
                            <td class="border border-slate-800 px-1 py-1 text-center font-bold">${idx + 1}</td>
                            <td class="border border-slate-800 px-2 py-1 font-medium">${escapeHtml(it.name || '-')}</td>
                            <td class="border border-slate-800 px-1.5 py-1 text-center">${escapeHtml(it.qty_std || '')}</td>
                            <td class="border border-slate-800 px-1 py-1 text-center">${renderHtmlBox(ist === 'NORMAL', 'text-emerald-700')}</td>
                            <td class="border border-slate-800 px-1 py-1 text-center">${renderHtmlBox(ist === 'RUSAK', 'text-amber-700')}</td>
                            <td class="border border-slate-800 px-1 py-1 text-center">${renderHtmlBox(ist === 'HILANG', 'text-red-700')}</td>
                            <td class="border border-slate-800 px-2 py-1">${escapeHtml(it.ket || '')}</td>
                            <td class="border border-slate-800 px-1.5 py-1 text-center text-[8px]">${escapeHtml(pengawasText)}</td>
                        </tr>`;
                    }).join('')}
                </tbody>
            </table>

            <!-- 5. Catatan & Footer -->
            <div class="border border-slate-800 mt-2 p-2 min-h-[48px] text-[9px]">
                <div class="font-bold">Catatan / Note:</div>
                <div class="mt-1 text-slate-700">${noteHtml || '&nbsp;'}</div>
            </div>
            <div class="flex items-center justify-between text-[9px] text-slate-500 mt-2.5">
                <span>PPA-F-PLANT-171d | Formulir P2H Alat Lifting</span>
                <span>Page 1 of 1</span>
            </div>
        </div>`;
    }

    function canUserApproveP2h(rec, user) {
        if (!rec || !user) return false;
        const appr = String(rec.approval_status || 'PENDING').toUpperCase();
        if (appr !== 'PENDING') return false;
        const role = String(user.role || '').toUpperCase().trim();
        if (role !== 'GL') return false;
        const targetGl = normalizeP2hName(rec.nama_gl);
        const loginName = normalizeP2hName(user.nama_lengkap);
        return !!(targetGl && loginName && targetGl === loginName);
    }

    function openP2hDetailModal(p2hCode) {
        const rec = findP2hRecordByCode(p2hCode);
        if (!rec) return showToast('Data P2H tidak ditemukan.', 'error');
        window._activeP2hDetailCode = p2hCode;

        const modal = document.getElementById('p2hDetailModal');
        const body = document.getElementById('p2hDetailModalBody');
        const dlBtn = document.getElementById('p2hDetailDownloadBtn');
        const delBtn = document.getElementById('p2hDetailDeleteBtn');
        const driveBtn = document.getElementById('p2hDetailDriveBtn');
        const footer = document.getElementById('p2hDetailModalFooter');

        if (body) body.innerHTML = buildP2hFormPreviewHtml(rec);
        if (dlBtn) dlBtn.onclick = () => downloadP2hPdfByCode(p2hCode);

        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const isAdmin = String(user.role || '').toUpperCase().trim() === 'ADMIN';

        if (delBtn) {
            if (isAdmin) {
                delBtn.classList.remove('hidden');
                delBtn.onclick = () => confirmDeleteP2hRecord(p2hCode);
            } else {
                delBtn.classList.add('hidden');
                delBtn.onclick = null;
            }
        }

        const safeUrl = safeExternalUrl(rec.pdf_url);
        if (driveBtn) {
            if (safeUrl) {
                driveBtn.href = safeUrl;
                driveBtn.classList.remove('hidden');
            } else {
                driveBtn.href = '#';
                driveBtn.classList.add('hidden');
            }
        }

        if (footer) {
            const canAct = canUserApproveP2h(rec, user);
            if (canAct) {
                footer.classList.remove('hidden');
                footer.innerHTML = `
                    <button type="button" onclick="openRejectP2hModal('${escapeJsAttr(rec.p2h_code)}')" class="bg-rose-600 hover:bg-rose-700 text-white font-bold py-2 px-4 rounded-lg text-xs cursor-pointer shadow-xs">Reject</button>
                    <button type="button" id="btnDetailApproveP2h_${escapeHtml(rec.p2h_code)}" onclick="approveP2hRecord('${escapeJsAttr(rec.p2h_code)}')" class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-lg text-xs cursor-pointer shadow-xs">Approve</button>
                `;
            } else {
                footer.classList.add('hidden');
                footer.innerHTML = '';
            }
        }

        if (modal) modal.classList.remove('hidden');
    }

    function closeP2hDetailModal() {
        const modal = document.getElementById('p2hDetailModal');
        if (modal) modal.classList.add('hidden');
        window._activeP2hDetailCode = '';
    }

    function findP2hRecordByCode(p2hCode) {
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const fromAll = getAllCachedP2hLogs().find(l => l.p2h_code === p2hCode);
        if (fromAll) return fromAll;
        return getLocalP2hLogs(user.nrp).find(l => l.p2h_code === p2hCode) || null;
    }

    async function downloadP2hPdfByCode(p2hCode) {
        const rec = findP2hRecordByCode(p2hCode);
        if (!rec) return showToast('Data P2H tidak ditemukan.', 'error');
        try {
            await loadP2hLogoAsset();
            const doc = generateP2hPdfDoc(rec);
            const fname = rec.pdf_name || buildP2hPdfFileName(rec);
            doc.save(fname);
            showToast(`PDF ${fname} berhasil di-download!`, 'success');
        } catch (err) {
            showToast(err.message || 'Gagal membuat PDF P2H.', 'error');
        }
    }

    async function submitP2hForm(e) {
        e.preventDefault();
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const st = getP2hState();
        const m = getMasterData();
        const tools = getP2hToolsMasterList(st.unit);

        if (!st.unit) return showToast('Silakan pilih Kode Unit terlebih dahulu!', 'error');
        if (!st.gl) return showToast('Silakan pilih Nama Group Leader (GL) terlebih dahulu!', 'error');
        if (tools.length === 0) return showToast('Daftar tools P2H kosong. Hubungi Admin.', 'error');

        const itemsPayload = [];
        for (let i = 0; i < tools.length; i++) {
            const tool = tools[i];
            const entry = st.checks[i] || {};
            const itemStatus = String(entry.status || '').toUpperCase();
            const itemKet = String(entry.ket || '').trim();
            if (!['NORMAL', 'RUSAK', 'HILANG'].includes(itemStatus)) {
                return showToast(`Item #${i + 1} (${tool.name}) belum dipilih kondisinya!`, 'error');
            }
            if ((itemStatus === 'RUSAK' || itemStatus === 'HILANG') && !itemKet) {
                return showToast(`Wajib isi keterangan untuk item #${i + 1} (${tool.name}) yang ${itemStatus}!`, 'error');
            }
            itemsPayload.push({
                no: i + 1,
                name: tool.name,
                qty_std: tool.qty_std || '',
                status: itemStatus,
                ket: itemKet
            });
        }

        const elig = computeP2hEligibility(tools, st.checks);
        const now = new Date();
        const autoJam = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
        const autoHour = now.getHours();
        const autoShift = (autoHour >= 5 && autoHour < 17) ? 'Shift 1' : 'Shift 2';
        const cleanUnitCode = String(st.unit).replace(/[^A-Za-z0-9]/g, '').substring(0, 8).toUpperCase() || 'UNIT';
        const p2hCode = `P2H-${String(st.tgl || '').replace(/-/g, '')}-${cleanUnitCode}-${String(now.getTime()).slice(-4)}`;

        const record = {
            p2h_code: p2hCode,
            tgl_p2h: st.tgl || getShiftDateString(),
            jam_p2h: autoJam,
            shift: autoShift,
            nrp_rigger: String(user.nrp || '').toUpperCase().trim(),
            nama_rigger: String(user.nama_lengkap || '').toUpperCase().trim(),
            unit_code: st.unit,
            unit_type: typeof resolveP2hUnitCategory === 'function' ? resolveP2hUnitCategory(st.unit, m) : 'crane_truck',
            nama_gl: st.gl,
            status_kelayakan: elig.status,
            total_normal: elig.normalCount,
            total_rusak: elig.rusakCount,
            total_hilang: elig.hilangCount,
            items_json: itemsPayload,
            catatan: String(st.catatan || '').trim(),
            pdf_url: '',
            pdf_name: '',
            approval_status: 'PENDING',
            approved_by: '',
            approved_at: null,
            reject_reason: '',
            created_at: now.toISOString()
        };
        record.pdf_name = buildP2hPdfFileName(record);

        const btn = document.getElementById('btnSubmitP2hForm');
        const origBtnHtml = btn ? btn.innerHTML : 'Submit';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Prosess...';
        }

        try {
            // Simpan cepat ke cache lokal & Supabase terlebih dahulu agar proses submit instan
            upsertRecordInAllP2hCaches(record);
            const saveRes = await saveP2hRecordToSupabase(record);

            if (saveRes && !saveRes.ok && !saveRes.skipped) {
                const errMsg = (saveRes.error && (saveRes.error.message || saveRes.error.code)) || `HTTP ${saveRes.status || 'ERR'}`;
                showToast(`Gagal kirim P2H ke server: ${errMsg}. Pastikan GRANT tabel p2h_logs di Supabase sudah aktif.`, 'error');
                renderMpP2hContainer();
                return;
            }

            // Reset form & arahkan ke tab Riwayat P2H
            const fresh = getDefaultP2hState();
            fresh.subTab = 'history';
            window._p2hState = fresh;
            saveP2hStateDraft();

            showToast(`P2H ${record.unit_code} berhasil disubmit ke GL ${record.nama_gl} (Menunggu Approval).`, 'success');
            renderMpP2hContainer();

            // Unggah PDF ke Google Drive di background tanpa menghambat respon UI
            uploadP2hPdfInBackground(record);
        } catch (err) {
            console.error('Submit P2H error:', err);
            showToast(err.message || 'Gagal melakukan submit P2H Tools!', 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = origBtnHtml;
            }
        }
    }

    function getApprovalBadgeHtml(rec) {
        const st = String(rec && rec.approval_status ? rec.approval_status : 'PENDING').toUpperCase();
        if (st === 'APPROVED') {
            return `<span class="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded text-[9px] font-bold uppercase inline-flex items-center gap-1">Approved${rec.approved_by ? ` (${escapeHtml(rec.approved_by)})` : ''}</span>`;
        }
        if (st === 'REJECTED') {
            return `<span class="bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded text-[9px] font-bold uppercase inline-flex items-center gap-1">Ditolak GL</span>`;
        }
        return `<span class="bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded text-[9px] font-bold uppercase inline-flex items-center gap-1">Menunggu Approval GL</span>`;
    }

    function buildMpP2hInnerHtml() {
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        if (typeof isP2hToolsEnabled === 'function' && !isP2hToolsEnabled()) {
            return `
            <div class="max-w-lg w-full mx-auto py-10 px-4">
                <div class="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-2 shadow-2xs">
                    <div class="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-xl mx-auto">
                        <i class="fa-solid fa-power-off"></i>
                    </div>
                    <div class="text-sm font-black text-slate-800 uppercase">P2H Tools Nonaktif</div>
                    <p class="text-xs text-slate-500">Fitur P2H Tools sedang dinonaktifkan sementara oleh Admin.</p>
                </div>
            </div>`;
        }
        const st = getP2hState();
        const m = getMasterData();
        const tools = getP2hToolsMasterList(st.unit);
        const unitCatId = typeof resolveP2hUnitCategory === 'function' ? resolveP2hUnitCategory(st.unit, m) : 'crane_truck';
        const unitCatLabel = typeof getP2hCategoryLabel === 'function' ? getP2hCategoryLabel(unitCatId) : 'Crane Truck';
        const glList = getP2hGlList();

        const ctUnits = Array.isArray(m.unit_ct) ? m.unit_ct : [];
        const bcUnits = Array.isArray(m.unit_big_crane) ? m.unit_big_crane : [];
        const lbUnits = Array.isArray(m.unit_lowboy) ? m.unit_lowboy : [];
        const allKnownUnits = [...ctUnits, ...bcUnits, ...lbUnits];
        if (st.unit && !allKnownUnits.includes(st.unit)) ctUnits.unshift(st.unit);

        const buildUnitGroup = (label, list) => {
            if (!list || list.length === 0) return '';
            return `<optgroup label="${escapeHtml(label)}">${list.map(u => `<option value="${escapeHtml(u)}" ${st.unit === u ? 'selected' : ''}>${escapeHtml(u)}</option>`).join('')}</optgroup>`;
        };

        const readyToInspect = !!(st.unit && st.gl);
        const elig = computeP2hEligibility(tools, st.checks);

        let eligBannerClass = 'bg-slate-100 border-slate-300 text-slate-700';
        let eligIcon = 'fa-clipboard-list text-slate-500';
        if (elig.status === 'SIAP OPERASI') {
            eligBannerClass = 'bg-emerald-50 border-emerald-300 text-emerald-800';
            eligIcon = 'fa-circle-check text-emerald-600';
        } else if (elig.status === 'SIAP OPERASI BERSYARAT') {
            eligBannerClass = 'bg-amber-50 border-amber-300 text-amber-800';
            eligIcon = 'fa-triangle-exclamation text-amber-600';
        } else if (elig.status === 'TIDAK SIAP OPERASI') {
            eligBannerClass = 'bg-red-50 border-red-300 text-red-800';
            eligIcon = 'fa-circle-xmark text-red-600';
        }

        let bodyHtml = '';
        if (st.subTab === 'history') {
            const logs = getLocalP2hLogs(user.nrp);
            bodyHtml = `
            <div class="space-y-2.5">
                <div class="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <div class="text-[10px] text-slate-600 font-semibold">
                        Riwayat P2H milik <strong class="text-slate-800">${escapeHtml(user.nama_lengkap || '-')}</strong> (${escapeHtml(user.nrp || '-')})
                    </div>
                    <button type="button" onclick="fetchP2hLogsFromSupabase('${escapeJsAttr(user.nrp || '')}', true)" class="bg-white hover:bg-cyan-50 border border-slate-300 text-cyan-700 font-bold px-2.5 py-1 rounded text-[10px] flex items-center gap-1 cursor-pointer shrink-0">
                        <i class="fa-solid fa-rotate"></i> Sync
                    </button>
                </div>
                ${logs.length === 0 ? `
                <div class="bg-white border border-slate-200 rounded-xl p-6 text-center text-slate-400">
                    <i class="fa-solid fa-folder-open text-3xl mb-2 text-slate-300"></i>
                    <p class="text-xs font-semibold text-slate-500">Belum ada riwayat pengisian P2H Tools.</p>
                    <button type="button" onclick="setP2hSubTab('form')" class="mt-3 bg-[#0891b2] hover:bg-cyan-700 text-white font-bold px-4 py-1.5 rounded-lg text-xs cursor-pointer">
                        <i class="fa-solid fa-plus mr-1"></i> Isi P2H Sekarang
                    </button>
                </div>` : logs.map(rec => {
                    const recStatus = String(rec.status_kelayakan || '').toUpperCase();
                    const badgeClass = recStatus === 'SIAP OPERASI'
                        ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                        : (recStatus === 'SIAP OPERASI BERSYARAT'
                            ? 'bg-amber-100 text-amber-800 border-amber-200'
                            : 'bg-red-100 text-red-700 border-red-200');
                    const tglStr = typeof formatDisplayDate === 'function' ? formatDisplayDate(rec.tgl_p2h) : rec.tgl_p2h;
                    const safeDriveUrl = safeExternalUrl(rec.pdf_url);
                    const apprStatus = String(rec.approval_status || 'PENDING').toUpperCase();
                    return `
                    <div class="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs space-y-2">
                        <div class="flex items-start justify-between gap-2">
                            <div>
                                <div class="text-xs font-black text-slate-800 flex items-center gap-1.5 flex-wrap">
                                    <span class="bg-cyan-50 text-cyan-800 border border-cyan-200 px-2 py-0.5 rounded font-mono text-[10px]">${escapeHtml(rec.unit_code || '-')}</span>
                                    <span>${escapeHtml(tglStr)}</span>
                                </div>
                                <div class="text-[10px] text-slate-500 mt-1">
                                    ${escapeHtml(rec.shift || '-')} &bull; Jam ${escapeHtml(rec.jam_p2h || '--:--')} &bull; GL: <strong class="text-slate-700">${escapeHtml(rec.nama_gl || '-')}</strong>
                                </div>
                            </div>
                            <span class="${badgeClass} border px-2 py-0.5 rounded text-[9px] font-bold uppercase shrink-0">${escapeHtml(recStatus || '-')}</span>
                        </div>
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex items-center gap-2 flex-wrap">
                                ${getApprovalBadgeHtml(rec)}
                                <div class="flex items-center gap-2 text-[10px]">
                                    <span class="text-emerald-700 font-bold">Normal: ${Number(rec.total_normal || 0)}</span>
                                    <span class="text-slate-300">|</span>
                                    <span class="text-amber-700 font-bold">Rusak: ${Number(rec.total_rusak || 0)}</span>
                                    <span class="text-slate-300">|</span>
                                    <span class="text-red-600 font-bold">Hilang: ${Number(rec.total_hilang || 0)}</span>
                                </div>
                            </div>
                            <button type="button" onclick="openP2hDetailModal('${escapeJsAttr(rec.p2h_code)}')" title="Lihat Detail P2H" class="w-8 h-8 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-700 border border-cyan-200 flex items-center justify-center cursor-pointer shrink-0 transition-colors">
                                <i class="fa-solid fa-eye text-xs"></i>
                            </button>
                        </div>
                        ${apprStatus === 'REJECTED' && rec.reject_reason ? `
                        <div class="bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5 text-[10px] text-rose-700">
                            <strong>Alasan Ditolak:</strong> ${escapeHtml(rec.reject_reason)}
                        </div>` : ''}
                    </div>`;
                }).join('')}
            </div>`;
        } else {
            bodyHtml = `
            <form onsubmit="submitP2hForm(event)" class="space-y-3">
                <!-- 1. Identitas Rigger Otomatis sesuai NRP Login -->
                <div class="bg-cyan-50/70 border border-cyan-200 rounded-xl p-3 flex items-center justify-between gap-3">
                    <div class="min-w-0">
                        <div class="text-[9px] font-bold text-cyan-700 uppercase tracking-wider">Rigger Pemeriksa (Otomatis NRP Login)</div>
                        <div class="text-xs sm:text-sm font-black text-slate-800 uppercase truncate mt-0.5">${escapeHtml(user.nama_lengkap || '-')}</div>
                        <div class="text-[10px] text-slate-600 font-semibold mt-0.5">NRP: <span class="font-mono font-bold text-cyan-800">${escapeHtml(user.nrp || '-')}</span> &bull; ${escapeHtml(user.jabatan || 'RIGGER')}</div>
                    </div>
                    <div class="w-10 h-10 rounded-full bg-white border border-cyan-200 text-cyan-600 flex items-center justify-center text-base shrink-0 shadow-2xs">
                        <i class="fa-solid fa-id-badge"></i>
                    </div>
                </div>

                <!-- 2. Pilihan Tanggal, Unit, & GL (Jam & Shift terisi otomatis saat Submit) -->
                <div class="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5 shadow-2xs">
                    <div>
                        <label class="block text-[10px] font-bold text-slate-600 mb-1">Tanggal *</label>
                        <input type="date" id="p2h_tgl" value="${escapeHtml(st.tgl)}" onchange="setP2hHeaderField('tgl', this.value)" class="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs font-semibold focus:outline-none focus:border-cyan-500 bg-white" required>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-600 mb-1">Pilih Kode Unit *</label>
                            <select id="p2h_unit" onchange="setP2hHeaderField('unit', this.value)" class="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-cyan-500 bg-white cursor-pointer" required>
                                <option value="">-- Pilih Unit --</option>
                                ${buildUnitGroup('Crane Truck', ctUnits)}
                                ${buildUnitGroup('Big Crane', bcUnits)}
                                ${buildUnitGroup('Lowboy', lbUnits)}
                            </select>
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-600 mb-1">Pilih Group Leader / GL *</label>
                            <select id="p2h_gl" onchange="setP2hHeaderField('gl', this.value)" class="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-cyan-500 bg-white cursor-pointer" required>
                                <option value="">-- Pilih Group Leader --</option>
                                ${glList.map(g => `<option value="${escapeHtml(g)}" ${st.gl === g ? 'selected' : ''}>${escapeHtml(g)}</option>`).join('')}
                            </select>
                        </div>
                    </div>
                    <div class="text-[9px] text-slate-400 font-medium">Jam pemeriksaan &amp; Shift akan tercatat otomatis saat Anda menekan tombol Submit.</div>
                </div>

                ${!readyToInspect ? `
                <div class="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center space-y-1.5">
                    <i class="fa-solid fa-hand-pointer text-amber-500 text-xl"></i>
                    <div class="text-xs font-bold text-amber-900">Pilih Kode Unit &amp; Nama GL Terlebih Dahulu</div>
                    <p class="text-[10px] text-amber-700">Setelah Unit dan Group Leader dipilih, daftar checklist pemeriksaan alat lifting akan muncul otomatis di sini.</p>
                </div>` : `
                <!-- 3. Banner Status Kelayakan Otomatis (tanpa tombol Centang Semua) -->
                <div class="${eligBannerClass} border rounded-xl p-3 space-y-2 shadow-2xs">
                    <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2">
                            <i class="fa-solid ${eligIcon} text-lg"></i>
                            <div>
                                <div class="text-[9px] font-bold uppercase opacity-75">Status Kelayakan Alat Lifting</div>
                                <div class="text-xs font-black tracking-wide uppercase">
                                    ${elig.status === 'BELUM LENGKAP' ? `BELUM LENGKAP (${elig.uncheckedCount} item belum dicek)` : elig.status}
                                </div>
                            </div>
                        </div>
                        <span class="bg-white/90 border border-cyan-300 text-cyan-800 px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase shrink-0">${escapeHtml(unitCatLabel)}</span>
                    </div>
                    <div class="flex items-center gap-3 text-[10px] font-bold pt-1 border-t border-current/10">
                        <span>Total: ${elig.total}</span>
                        <span class="text-emerald-700">Normal: ${elig.normalCount}</span>
                        <span class="text-amber-700">Rusak: ${elig.rusakCount}</span>
                        <span class="text-red-700">Hilang: ${elig.hilangCount}</span>
                    </div>
                </div>

                <!-- 4. Daftar Checklist Alat Lifting (Tombol Normal / Rusak / Hilang di samping nama tools, tanpa ikon) -->
                <div class="space-y-2">
                    ${tools.map((tool, idx) => {
                        const entry = st.checks[idx] || {};
                        const itemSt = String(entry.status || '').toUpperCase();
                        const itemKet = entry.ket || '';
                        const cardBorder = itemSt === 'HILANG'
                            ? 'border-red-300 bg-red-50/30'
                            : (itemSt === 'RUSAK'
                                ? 'border-amber-300 bg-amber-50/30'
                                : (itemSt === 'NORMAL' ? 'border-emerald-200 bg-white' : 'border-slate-200 bg-white'));
                        return `
                        <div class="border ${cardBorder} rounded-xl p-2.5 shadow-2xs space-y-2 transition-colors">
                            <div class="flex items-center justify-between gap-2">
                                <div class="flex items-start gap-2 min-w-0 flex-1">
                                    <span class="w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">${idx + 1}</span>
                                    <div class="min-w-0 flex-1">
                                        <div class="text-[11px] sm:text-xs font-bold text-slate-800 leading-snug break-words">${escapeHtml(tool.name)}</div>
                                        ${tool.qty_std ? `<span class="inline-block mt-0.5 text-[9px] font-bold bg-cyan-50 text-cyan-700 border border-cyan-200 px-1.5 py-0.5 rounded">Qty Std: ${escapeHtml(tool.qty_std)}</span>` : `<span class="inline-block mt-0.5 text-[9px] text-slate-400">Qty Std: -</span>`}
                                    </div>
                                </div>
                                <div class="flex items-center gap-1 shrink-0">
                                    <button type="button" onclick="setP2hItemStatus(${idx}, 'NORMAL')" class="px-2 py-1.5 sm:px-2.5 rounded-md text-[10px] font-bold border transition-all cursor-pointer ${itemSt === 'NORMAL' ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs' : 'bg-white text-slate-600 border-slate-200 hover:bg-emerald-50'}">Normal</button>
                                    <button type="button" onclick="setP2hItemStatus(${idx}, 'RUSAK')" class="px-2 py-1.5 sm:px-2.5 rounded-md text-[10px] font-bold border transition-all cursor-pointer ${itemSt === 'RUSAK' ? 'bg-amber-500 text-white border-amber-500 shadow-xs' : 'bg-white text-slate-600 border-slate-200 hover:bg-amber-50'}">Rusak</button>
                                    <button type="button" onclick="setP2hItemStatus(${idx}, 'HILANG')" class="px-2 py-1.5 sm:px-2.5 rounded-md text-[10px] font-bold border transition-all cursor-pointer ${itemSt === 'HILANG' ? 'bg-red-600 text-white border-red-600 shadow-xs' : 'bg-white text-slate-600 border-slate-200 hover:bg-red-50'}">Hilang</button>
                                </div>
                            </div>
                            ${itemSt === 'RUSAK' ? `
                            <div class="pt-1">
                                <label class="block text-[9px] font-bold text-amber-800 mb-0.5">Keterangan Kerusakan (Operasi Bersyarat) *</label>
                                <input type="text" value="${escapeHtml(itemKet)}" oninput="setP2hItemKet(${idx}, this.value)" placeholder="Jelaskan kondisi kerusakan alat..." class="w-full border border-amber-300 bg-white rounded-md px-2.5 py-1.5 text-xs focus:outline-none focus:border-amber-500" required>
                            </div>` : ''}
                            ${itemSt === 'HILANG' ? `
                            <div class="pt-1">
                                <label class="block text-[9px] font-bold text-red-700 mb-0.5">Keterangan Kehilangan (Tidak Siap Operasi) *</label>
                                <input type="text" value="${escapeHtml(itemKet)}" oninput="setP2hItemKet(${idx}, this.value)" placeholder="Jelaskan alat yang hilang / lokasi terakhir..." class="w-full border border-red-300 bg-white rounded-md px-2.5 py-1.5 text-xs focus:outline-none focus:border-red-500" required>
                            </div>` : ''}
                        </div>`;
                    }).join('')}
                </div>

                <!-- 5. Catatan / Note + Tombol Submit -->
                <div class="bg-white border border-slate-200 rounded-xl p-3 space-y-2 shadow-2xs">
                    <label class="block text-[10px] font-bold text-slate-600 uppercase">Catatan / Note (Opsional)</label>
                    <textarea id="p2h_catatan" oninput="setP2hHeaderField('catatan', this.value)" placeholder="Tuliskan catatan atau temuan lapangan di sini..." class="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-xs focus:outline-none focus:border-cyan-500 h-16">${escapeHtml(st.catatan || '')}</textarea>
                    <div class="flex gap-2 pt-1">
                        <button type="button" onclick="resetP2hForm()" class="px-3 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer">
                            Reset
                        </button>
                        <button type="submit" id="btnSubmitP2hForm" class="flex-1 bg-[#0891b2] hover:bg-cyan-700 text-white font-bold py-2.5 px-4 rounded-lg text-xs shadow-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                            Submit
                        </button>
                    </div>
                </div>`}
            </form>`;
        }

        return `
        <div class="max-w-2xl w-full mx-auto pb-6 space-y-3">
            <div class="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                    <div class="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center text-sm shrink-0">
                        <i class="fa-solid fa-screwdriver-wrench"></i>
                    </div>
                    <div>
                        <h2 class="text-xs sm:text-sm font-black text-slate-800 uppercase leading-tight">P2H Tools Alat Lifting</h2>
                        <div class="text-[9px] text-slate-400 font-semibold">Form PPA-F-PLANT-171d &bull; BIB-HSE-SOP-36-P2H-R00</div>
                    </div>
                </div>
                <div class="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[10px] font-bold">
                    <button type="button" onclick="setP2hSubTab('form')" class="px-3 py-1 rounded-md transition-colors cursor-pointer ${st.subTab === 'form' ? 'bg-[#0891b2] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-800'}">
                        Isi P2H Baru
                    </button>
                    <button type="button" onclick="setP2hSubTab('history')" class="px-3 py-1 rounded-md transition-colors cursor-pointer ${st.subTab === 'history' ? 'bg-[#0891b2] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-800'}">
                        Riwayat P2H
                    </button>
                </div>
            </div>
            ${bodyHtml}
        </div>`;
    }

    function getMpP2hView() {
        loadP2hLogoAsset();
        if (getP2hGlList().length <= 1) {
            setTimeout(() => ensureP2hGlAccountsLoaded(false), 0);
        }
        return `<div id="p2hModuleRoot">${buildMpP2hInnerHtml()}</div>`;
    }

    /* ========================================================
       APPROVAL P2H TOOLS UNTUK GL & MONITORING ADMIN
       ======================================================== */
    function setP2hApprovalFilter(field, value) {
        if (!window._p2hApprovalFilter) {
            window._p2hApprovalFilter = { status: 'PENDING', search: '', gl: 'ALL', expandedCode: '' };
        }
        window._p2hApprovalFilter[field] = value;
        if (field !== 'search') {
            renderGlAdminP2hContainer();
        } else {
            renderGlAdminP2hListOnly();
        }
    }

    async function approveP2hRecord(p2hCode) {
        const rec = findP2hRecordByCode(p2hCode);
        if (!rec) return showToast('Data P2H tidak ditemukan.', 'error');
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        if (!canUserApproveP2h(rec, user)) {
            return showToast('Hanya GL yang dipilih yang dapat melakukan Approval / Penolakan P2H ini.', 'error');
        }

        const btn = document.getElementById(`btnApproveP2h_${p2hCode}`) || document.getElementById(`btnDetailApproveP2h_${p2hCode}`);
        const origHtml = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Prosess...';
        }

        try {
            const updated = normalizeP2hRecord({
                ...rec,
                approval_status: 'APPROVED',
                approved_by: String(user.nama_lengkap || rec.nama_gl || '').toUpperCase().trim(),
                approved_at: new Date().toISOString(),
                reject_reason: ''
            });

            upsertRecordInAllP2hCaches(updated);
            const patchRes = await updateP2hFieldsInSupabase(updated.p2h_code, {
                approval_status: updated.approval_status,
                approved_by: updated.approved_by,
                approved_at: updated.approved_at,
                reject_reason: ''
            });
            if (!patchRes.ok && !patchRes.skipped) {
                await saveP2hRecordToSupabase(updated);
            }

            showToast(`P2H ${updated.unit_code} (${updated.nama_rigger}) berhasil di-Approve!`, 'success');
            if (window._activeP2hDetailCode === p2hCode) {
                openP2hDetailModal(p2hCode);
            }
            renderGlAdminP2hContainer();
            if (typeof updateNotificationBadge === 'function') updateNotificationBadge();

            // Regenerasi & unggah PDF bertanda stempel APPROVED ke Drive secara asynchronous
            uploadP2hPdfInBackground(updated);
        } catch (err) {
            showToast(err.message || 'Gagal melakukan Approve P2H!', 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = origHtml;
            }
        }
    }

    function openRejectP2hModal(p2hCode) {
        const rec = findP2hRecordByCode(p2hCode);
        if (!rec) return showToast('Data P2H tidak ditemukan.', 'error');
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        if (!canUserApproveP2h(rec, user)) {
            return showToast('Hanya GL yang dipilih yang dapat melakukan Approval / Penolakan P2H ini.', 'error');
        }
        const modal = document.getElementById('p2hRejectModal');
        const codeInput = document.getElementById('p2hRejectTargetCode');
        const infoEl = document.getElementById('p2hRejectInfo');
        const reasonInput = document.getElementById('p2hRejectReasonInput');
        if (codeInput) codeInput.value = p2hCode;
        if (infoEl) infoEl.textContent = `${rec.unit_code} • ${rec.nama_rigger} (${rec.nrp_rigger})`;
        if (reasonInput) reasonInput.value = '';
        if (modal) modal.classList.remove('hidden');
        if (reasonInput) setTimeout(() => reasonInput.focus(), 50);
    }

    function closeRejectP2hModal() {
        const modal = document.getElementById('p2hRejectModal');
        if (modal) modal.classList.add('hidden');
    }

    async function submitRejectP2h(e) {
        e.preventDefault();
        const codeEl = document.getElementById('p2hRejectTargetCode');
        const reasonEl = document.getElementById('p2hRejectReasonInput');
        const p2hCode = codeEl ? codeEl.value : '';
        const reason = reasonEl ? reasonEl.value.trim() : '';
        if (!reason) return showToast('Alasan penolakan wajib diisi!', 'error');

        const rec = findP2hRecordByCode(p2hCode);
        if (!rec) return showToast('Data P2H tidak ditemukan.', 'error');

        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        if (!canUserApproveP2h(rec, user)) {
            return showToast('Hanya GL yang dipilih yang dapat melakukan Approval / Penolakan P2H ini.', 'error');
        }
        const btn = document.getElementById('btnSubmitRejectP2h');
        const origHtml = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Prosess...';
        }

        try {
            const updated = normalizeP2hRecord({
                ...rec,
                approval_status: 'REJECTED',
                approved_by: String(user.nama_lengkap || rec.nama_gl || '').toUpperCase().trim(),
                approved_at: new Date().toISOString(),
                reject_reason: reason
            });

            upsertRecordInAllP2hCaches(updated);
            const patchRes = await updateP2hFieldsInSupabase(updated.p2h_code, {
                approval_status: updated.approval_status,
                approved_by: updated.approved_by,
                approved_at: updated.approved_at,
                reject_reason: updated.reject_reason
            });
            if (!patchRes.ok && !patchRes.skipped) {
                await saveP2hRecordToSupabase(updated);
            }
            closeRejectP2hModal();
            if (window._activeP2hDetailCode === p2hCode) {
                closeP2hDetailModal();
            }

            showToast(`P2H ${updated.unit_code} ditolak dan tercatat alasan penolakannya.`, 'warning');
            renderGlAdminP2hContainer();
            if (typeof updateNotificationBadge === 'function') updateNotificationBadge();
        } catch (err) {
            showToast(err.message || 'Gagal menolak P2H!', 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = origHtml;
            }
        }
    }

    function confirmDeleteP2hRecord(p2hCode) {
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        if (String(user.role || '').toUpperCase().trim() !== 'ADMIN') {
            return showToast('Hanya Admin yang dapat menghapus data P2H.', 'error');
        }
        const rec = findP2hRecordByCode(p2hCode);
        if (!rec) return showToast('Data P2H tidak ditemukan.', 'error');
        const msg = `Hapus permanen data P2H ${rec.unit_code} (${rec.nama_rigger})?`;
        if (typeof openCustomConfirm === 'function') {
            openCustomConfirm('Hapus P2H Tools', msg, () => deleteP2hRecord(p2hCode));
        } else if (confirm(msg)) {
            deleteP2hRecord(p2hCode);
        }
    }

    async function deleteP2hRecord(p2hCode) {
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        if (String(user.role || '').toUpperCase().trim() !== 'ADMIN') {
            return showToast('Hanya Admin yang dapat menghapus data P2H.', 'error');
        }
        const rec = findP2hRecordByCode(p2hCode);
        if (!rec) return showToast('Data P2H tidak ditemukan.', 'error');

        const btn = document.getElementById('p2hDetailDeleteBtn') || document.getElementById(`btnDeleteP2h_${p2hCode}`) || document.getElementById(`btnDetailDeleteP2h_${p2hCode}`);
        const origHtml = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Prosess...';
        }

        try {
            if (hasP2hLogsTableInDb && typeof SUPABASE_KEY !== 'undefined' && SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
                if (typeof supabaseClient !== 'undefined' && supabaseClient) {
                    const { error } = await supabaseClient.from('p2h_logs').delete().eq('p2h_code', p2hCode);
                    if (error && isMissingP2hTableError(error)) hasP2hLogsTableInDb = false;
                } else {
                    const sbRes = await fetch(`${SUPABASE_URL}/rest/v1/p2h_logs?p2h_code=eq.${encodeURIComponent(p2hCode)}`, {
                        method: 'DELETE',
                        headers: {
                            'apikey': SUPABASE_KEY,
                            'Authorization': `Bearer ${SUPABASE_KEY}`
                        }
                    });
                    if (sbRes.status === 404) hasP2hLogsTableInDb = false;
                }
            }

            removeRecordFromAllP2hCaches(p2hCode, rec.nrp_rigger);
            if (window._activeP2hDetailCode === p2hCode) {
                closeP2hDetailModal();
            }

            showToast(`Data P2H ${rec.unit_code} (${rec.nama_rigger}) berhasil dihapus!`, 'success');
            renderGlAdminP2hContainer();
            if (typeof updateNotificationBadge === 'function') updateNotificationBadge();
        } catch (err) {
            showToast(err.message || 'Gagal menghapus data P2H!', 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = origHtml;
            }
        }
    }

    function getFilteredApprovalLogs() {
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const role = String(user.role || '').toUpperCase().trim();
        const f = window._p2hApprovalFilter || { status: 'PENDING', search: '', gl: 'ALL' };
        const visible = getVisibleP2hLogsForUser(user);
        const q = String(f.search || '').toLowerCase().trim();
        const glFilter = String(f.gl || 'ALL');
        const rawStatus = String(f.status || 'PENDING').toUpperCase();
        const stFilter = rawStatus === 'PENDING' ? 'PENDING' : 'HISTORY';

        return visible.filter(rec => {
            const appr = String(rec.approval_status || 'PENDING').toUpperCase();
            if (role === 'PE') {
                if (appr !== 'APPROVED') return false;
            } else {
                if (stFilter === 'PENDING' && appr !== 'PENDING') return false;
                if (stFilter === 'HISTORY' && appr === 'PENDING') return false;
            }
            if ((role === 'ADMIN' || role === 'PE') && glFilter !== 'ALL' && normalizeP2hName(rec.nama_gl) !== normalizeP2hName(glFilter)) return false;
            if (q) {
                const hay = `${rec.unit_code} ${rec.nama_rigger} ${rec.nrp_rigger} ${rec.nama_gl} ${rec.p2h_code}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }

    function buildGlAdminP2hListHtml() {
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const role = String(user.role || '').toUpperCase().trim();
        const isGlRole = role === 'GL';
        const filtered = getFilteredApprovalLogs();
        const colCount = isGlRole ? 9 : 8;

        const rowsHtml = filtered.length === 0 ? `
            <tr>
                <td colspan="${colCount}" class="px-4 py-8 text-center text-slate-400">
                    <i class="fa-solid fa-clipboard-check text-2xl mb-1.5 text-slate-300 block"></i>
                    <span class="text-xs font-semibold text-slate-500">Tidak ada data P2H pada kategori ini.</span>
                </td>
            </tr>` : filtered.map(rec => {
            const appr = String(rec.approval_status || 'PENDING').toUpperCase();
            const kelayakan = String(rec.status_kelayakan || '').toUpperCase();
            const eligBadge = kelayakan === 'SIAP OPERASI'
                ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                : (kelayakan === 'SIAP OPERASI BERSYARAT'
                    ? 'bg-amber-100 text-amber-800 border-amber-200'
                    : 'bg-red-100 text-red-700 border-red-200');
            const apprBadge = appr === 'APPROVED'
                ? `<span class="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded text-[9px] font-bold uppercase inline-block">Approved</span>`
                : (appr === 'REJECTED'
                    ? `<span class="bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded text-[9px] font-bold uppercase inline-block">Rejected</span>`
                    : `<span class="bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded text-[9px] font-bold uppercase inline-block">Waiting</span>`);
            const tglStr = typeof formatDisplayDate === 'function' ? formatDisplayDate(rec.tgl_p2h) : rec.tgl_p2h;
            const canAct = canUserApproveP2h(rec, user);
            const rusakCnt = Number(rec.total_rusak || 0);
            const hilangCnt = Number(rec.total_hilang || 0);

            return `
            <tr class="hover:bg-slate-50/90 transition-colors border-b border-slate-100">
                <td class="px-3 py-2.5 whitespace-nowrap font-semibold text-slate-700">${escapeHtml(tglStr)}</td>
                <td class="px-3 py-2.5 whitespace-nowrap font-mono text-slate-600">${escapeHtml(rec.jam_p2h || '--:--')}</td>
                <td class="px-3 py-2.5 whitespace-nowrap text-slate-700 font-medium">${escapeHtml(rec.shift || '-')}</td>
                <td class="px-3 py-2.5 min-w-[130px] font-bold text-slate-800 uppercase">
                    ${escapeHtml(rec.nama_rigger || '-')}
                </td>
                <td class="px-3 py-2.5 whitespace-nowrap">
                    <button type="button" onclick="openP2hDetailModal('${escapeJsAttr(rec.p2h_code)}')" title="Klik untuk cek detail P2H" class="text-[#0891b2] hover:text-cyan-800 hover:underline font-mono font-bold text-[11px] cursor-pointer">
                        ${escapeHtml(rec.unit_code || '-')}
                    </button>
                </td>
                <td class="px-3 py-2.5 whitespace-nowrap">
                    <span class="${eligBadge} border px-2 py-0.5 rounded text-[9px] font-bold uppercase inline-block">${escapeHtml(kelayakan || '-')}</span>
                    ${(rusakCnt > 0 || hilangCnt > 0) ? `<div class="text-[9px] mt-0.5 font-semibold"><span class="text-amber-700">Rusak: ${rusakCnt}</span> &bull; <span class="text-red-600">Hilang: ${hilangCnt}</span></div>` : ''}
                </td>
                <td class="px-3 py-2.5 whitespace-nowrap font-semibold text-slate-700 uppercase">${escapeHtml(rec.nama_gl || '-')}</td>
                <td class="px-3 py-2.5 whitespace-nowrap">
                    ${apprBadge}
                    ${appr === 'REJECTED' && rec.reject_reason ? `<div class="text-[9px] text-rose-600 max-w-[170px] truncate mt-0.5" title="${escapeHtml(rec.reject_reason)}">${escapeHtml(rec.reject_reason)}</div>` : ''}
                </td>
                ${isGlRole ? `
                <td class="px-3 py-2.5 whitespace-nowrap text-center">
                    ${canAct ? `
                    <div class="inline-flex items-center gap-1.5">
                        <button type="button" id="btnApproveP2h_${escapeHtml(rec.p2h_code)}" onclick="approveP2hRecord('${escapeJsAttr(rec.p2h_code)}')" class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1 px-2.5 rounded text-[10px] cursor-pointer shadow-2xs">
                            Approve
                        </button>
                        <button type="button" onclick="openRejectP2hModal('${escapeJsAttr(rec.p2h_code)}')" class="bg-rose-600 hover:bg-rose-700 text-white font-bold py-1 px-2.5 rounded text-[10px] cursor-pointer shadow-2xs">
                            Reject
                        </button>
                    </div>` : `<span class="text-slate-400 text-[10px]">-</span>`}
                </td>` : ''}
            </tr>`;
        }).join('');

        return `
        <div class="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse text-[11px]">
                    <thead class="bg-slate-100 text-slate-600 border-b border-slate-200 text-[10px] uppercase tracking-wide">
                        <tr>
                            <th class="px-3 py-2.5 font-bold">Tanggal</th>
                            <th class="px-3 py-2.5 font-bold">Waktu</th>
                            <th class="px-3 py-2.5 font-bold">Shift</th>
                            <th class="px-3 py-2.5 font-bold">Nama</th>
                            <th class="px-3 py-2.5 font-bold">Unit</th>
                            <th class="px-3 py-2.5 font-bold">Status</th>
                            <th class="px-3 py-2.5 font-bold">GL</th>
                            <th class="px-3 py-2.5 font-bold">Approval</th>
                            ${isGlRole ? `<th class="px-3 py-2.5 font-bold text-center">Aksi</th>` : ''}
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        ${rowsHtml}
                    </tbody>
                </table>
            </div>
        </div>`;
    }

    function renderGlAdminP2hListOnly() {
        const listEl = document.getElementById('p2hApprovalListContainer');
        if (listEl) {
            listEl.innerHTML = buildGlAdminP2hListHtml();
        }
    }

    function buildGlAdminP2hInnerHtml() {
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const role = String(user.role || '').toUpperCase().trim();
        const p2hOn = typeof isP2hToolsEnabled === 'function' ? isP2hToolsEnabled() : true;
        if (role !== 'ADMIN' && !p2hOn) {
            return `
            <div class="max-w-lg w-full mx-auto py-10 px-4">
                <div class="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-2 shadow-2xs">
                    <div class="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-xl mx-auto">
                        <i class="fa-solid fa-power-off"></i>
                    </div>
                    <div class="text-sm font-black text-slate-800 uppercase">P2H Tools Nonaktif</div>
                    <p class="text-xs text-slate-500">Fitur P2H Tools sedang dinonaktifkan sementara oleh Admin.</p>
                </div>
            </div>`;
        }
        const f = window._p2hApprovalFilter || { status: 'PENDING', search: '', gl: 'ALL', expandedCode: '' };
        const visible = getVisibleP2hLogsForUser(user);

        const cntPending = visible.filter(r => String(r.approval_status || 'PENDING').toUpperCase() === 'PENDING').length;
        const cntHistory = visible.filter(r => String(r.approval_status || 'PENDING').toUpperCase() !== 'PENDING').length;
        const activeTabId = String(f.status || 'PENDING').toUpperCase() === 'PENDING' ? 'PENDING' : 'HISTORY';

        const glList = getP2hGlList();
        const statusTabs = [
            { id: 'PENDING', label: `Menunggu (${cntPending})` },
            { id: 'HISTORY', label: `Riwayat (${cntHistory})` }
        ];

        const headerTitle = role === 'ADMIN'
            ? 'Monitoring P2H Tools'
            : (role === 'PE' ? 'Riwayat P2H Tools (Approved)' : 'P2H Tools — Approval GL');
        const headerSub = role === 'ADMIN'
            ? 'Seluruh pengajuan P2H Rigger lintas GL'
            : (role === 'PE'
                ? 'Daftar P2H alat lifting yang sudah disetujui Group Leader'
                : `Pengajuan P2H Rigger untuk GL: ${escapeHtml(user.nama_lengkap || '-')}`);

        return `
        <div class="w-full pb-6 space-y-3">
            <div class="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                    <div class="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center text-sm shrink-0">
                        <i class="fa-solid fa-screwdriver-wrench"></i>
                    </div>
                    <div>
                        <h2 class="text-xs sm:text-sm font-black text-slate-800 uppercase leading-tight">${headerTitle}</h2>
                        <div class="text-[9px] text-slate-500 font-semibold">${headerSub}</div>
                    </div>
                </div>
                <div class="flex flex-wrap items-center gap-1.5 shrink-0">
                    ${role === 'ADMIN' ? `
                    <button type="button" id="btnToggleP2hHeader" onclick="toggleP2hFeatureEnabled()" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors shrink-0 ${p2hOn ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100' : 'bg-rose-50 border-rose-300 text-rose-700 hover:bg-rose-100'}" title="Aktifkan / Nonaktifkan Fitur P2H Tools">
                        <span class="w-2 h-2 rounded-full ${p2hOn ? 'bg-emerald-500' : 'bg-rose-500'}"></span>
                        <span>P2H: ${p2hOn ? 'ON' : 'OFF'}</span>
                    </button>` : ''}
                    ${['ADMIN', 'PE', 'GL'].includes(role) ? `
                    <button type="button" id="btnExportP2hExcel" onclick="exportP2hToExcel()" class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg text-[10px] flex items-center gap-1.5 cursor-pointer shrink-0 shadow-2xs transition-colors" title="Download Riwayat P2H ke Excel">
                        <i class="fa-solid fa-file-excel"></i> Export Excel
                    </button>` : ''}
                    <button type="button" onclick="fetchP2hLogsForApproval(true)" class="bg-white hover:bg-cyan-50 border border-slate-300 text-cyan-700 font-bold px-3 py-1.5 rounded-lg text-[10px] flex items-center gap-1 cursor-pointer shrink-0">
                        <i class="fa-solid fa-rotate"></i> Sync
                    </button>
                </div>
            </div>

            <div class="bg-white border border-slate-200 rounded-xl p-2.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                ${role === 'PE' ? `
                <div class="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 px-3 py-1.5 rounded-lg text-[10px] font-bold w-fit shrink-0">
                    <i class="fa-solid fa-circle-check"></i> P2H Approved (${visible.length})
                </div>` : `
                <div class="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 w-fit shrink-0">
                    ${statusTabs.map(t => `
                    <button type="button" onclick="setP2hApprovalFilter('status', '${t.id}')" class="px-3.5 py-1.5 rounded-md text-[10px] font-bold whitespace-nowrap transition-colors cursor-pointer ${activeTabId === t.id ? 'bg-[#0891b2] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-800'}">
                        ${t.label}
                    </button>`).join('')}
                </div>`}
                <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                    <input type="text" value="${escapeHtml(f.search || '')}" oninput="setP2hApprovalFilter('search', this.value)" placeholder="Cari unit, nama rigger, atau NRP..." class="w-full sm:w-56 md:w-64 border border-slate-300 rounded-md px-2.5 py-1.5 text-xs focus:outline-none focus:border-cyan-500 bg-white">
                    ${(role === 'ADMIN' || role === 'PE') ? `
                    <select onchange="setP2hApprovalFilter('gl', this.value)" class="w-full sm:w-48 border border-slate-300 rounded-md px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-cyan-500 bg-white cursor-pointer">
                        <option value="ALL" ${f.gl === 'ALL' ? 'selected' : ''}>Semua Group Leader</option>
                        ${glList.map(g => `<option value="${escapeHtml(g)}" ${f.gl === g ? 'selected' : ''}>${escapeHtml(g)}</option>`).join('')}
                    </select>` : ''}
                </div>
            </div>

            <div id="p2hApprovalListContainer" class="space-y-2.5">
                ${buildGlAdminP2hListHtml()}
            </div>

            <!-- Modal Penolakan P2H (GL / Admin) -->
            <div id="p2hRejectModal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[145] hidden p-3">
                <div class="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden flex flex-col">
                    <div class="p-3 border-b border-slate-100 flex justify-between items-center bg-rose-50">
                        <h3 class="font-bold text-rose-700 text-xs uppercase">Tolak Pengajuan P2H Tools</h3>
                        <button type="button" onclick="closeRejectP2hModal()" class="text-slate-400 hover:text-rose-600 cursor-pointer"><i class="fa-solid fa-times text-sm"></i></button>
                    </div>
                    <form onsubmit="submitRejectP2h(event)" class="p-3.5 space-y-2.5">
                        <input type="hidden" id="p2hRejectTargetCode">
                        <div id="p2hRejectInfo" class="text-[11px] font-bold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">-</div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-600 mb-1">Alasan Penolakan *</label>
                            <textarea id="p2hRejectReasonInput" placeholder="Tuliskan alasan mengapa P2H ditolak agar Rigger dapat memperbaiki..." class="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-xs focus:outline-none focus:border-rose-500 h-20" required></textarea>
                        </div>
                        <div class="flex gap-2 pt-1">
                            <button type="button" onclick="closeRejectP2hModal()" class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 rounded-md text-xs cursor-pointer">Batal</button>
                            <button type="submit" id="btnSubmitRejectP2h" class="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2 rounded-md text-xs cursor-pointer shadow-sm">Tolak P2H</button>
                        </div>
                    </form>
                </div>
            </div>
        </div>`;
    }

    function exportP2hToExcel() {
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const role = String(user.role || '').toUpperCase().trim();
        if (!['ADMIN', 'PE', 'GL'].includes(role)) {
            return showToast('Menu Export Excel hanya untuk Admin, PE, dan GL.', 'error');
        }
        const records = getFilteredApprovalLogs();
        if (!records || records.length === 0) {
            return showToast('Tidak ada data P2H untuk diekspor ke Excel.', 'error');
        }

        const rekapRows = [];
        const detailRows = [];

        records.forEach((rec, idx) => {
            const tglStr = typeof formatDisplayDate === 'function' ? formatDisplayDate(rec.tgl_p2h) : (rec.tgl_p2h || '-');
            const items = Array.isArray(rec.items_json) ? rec.items_json : [];
            const findings = items
                .filter(it => {
                    const st = String(it && it.status ? it.status : '').toUpperCase();
                    return st === 'RUSAK' || st === 'HILANG';
                })
                .map(it => `${it.name || '-'} [${String(it.status || '').toUpperCase()}${it.ket ? ': ' + it.ket : ''}]`)
                .join('; ');
            const appr = String(rec.approval_status || 'PENDING').toUpperCase();
            const catLabel = typeof getP2hCategoryLabel === 'function' ? getP2hCategoryLabel(rec.unit_type || '') : (rec.unit_type || '-');

            rekapRows.push({
                'No': idx + 1,
                'Kode P2H': rec.p2h_code || '-',
                'Tanggal': tglStr,
                'Waktu': rec.jam_p2h || '-',
                'Shift': rec.shift || '-',
                'NRP': rec.nrp_rigger || '-',
                'Nama': rec.nama_rigger || '-',
                'Kode Unit': rec.unit_code || '-',
                'Tipe Unit': catLabel,
                'Status Kelayakan': rec.status_kelayakan || '-',
                'Normal': Number(rec.total_normal || 0),
                'Rusak': Number(rec.total_rusak || 0),
                'Hilang': Number(rec.total_hilang || 0),
                'Temuan Rusak / Hilang': findings || '-',
                'Catatan': rec.catatan || '-',
                'Group Leader': rec.nama_gl || '-',
                'Status Approval': appr,
                'Disetujui / Ditolak Oleh': rec.approved_by || '-',
                'Alasan Penolakan': rec.reject_reason || '-',
                'Link PDF': rec.pdf_url || '-'
            });

            items.forEach((it, itemIdx) => {
                detailRows.push({
                    'Kode P2H': rec.p2h_code || '-',
                    'Tanggal': tglStr,
                    'Shift': rec.shift || '-',
                    'Kode Unit': rec.unit_code || '-',
                    'Nama': rec.nama_rigger || '-',
                    'Group Leader': rec.nama_gl || '-',
                    'Status Approval': appr,
                    'No Item': it.no || (itemIdx + 1),
                    'Nama Tools': it.name || '-',
                    'Qty Std': it.qty_std || '-',
                    'Kondisi': String(it.status || '-').toUpperCase(),
                    'Keterangan': it.ket || '-'
                });
            });
        });

        const dateStr = typeof getShiftDateString === 'function' ? getShiftDateString() : new Date().toISOString().substring(0, 10);
        const fileName = `Rekap_P2H_Tools_${role}_${dateStr}.xlsx`;

        if (typeof XLSX !== 'undefined' && XLSX.utils && typeof XLSX.writeFile === 'function') {
            const wb = XLSX.utils.book_new();
            const wsRekap = XLSX.utils.json_to_sheet(rekapRows);
            wsRekap['!cols'] = [
                { wch: 5 }, { wch: 24 }, { wch: 13 }, { wch: 8 }, { wch: 10 },
                { wch: 14 }, { wch: 22 }, { wch: 16 }, { wch: 14 }, { wch: 24 },
                { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 36 }, { wch: 24 },
                { wch: 22 }, { wch: 15 }, { wch: 22 }, { wch: 24 }, { wch: 40 }
            ];
            XLSX.utils.book_append_sheet(wb, wsRekap, 'Rekap P2H Tools');

            if (detailRows.length > 0) {
                const wsDetail = XLSX.utils.json_to_sheet(detailRows);
                wsDetail['!cols'] = [
                    { wch: 24 }, { wch: 13 }, { wch: 10 }, { wch: 16 }, { wch: 22 },
                    { wch: 22 }, { wch: 15 }, { wch: 8 }, { wch: 34 }, { wch: 10 },
                    { wch: 12 }, { wch: 30 }
                ];
                XLSX.utils.book_append_sheet(wb, wsDetail, 'Detail Checklist');
            }

            XLSX.writeFile(wb, fileName);
            showToast(`File Excel ${fileName} berhasil diunduh!`, 'success');
            return;
        }

        const headers = Object.keys(rekapRows[0]);
        const csvLines = [headers.join(',')].concat(
            rekapRows.map(row => headers.map(h => `"${String(row[h] === undefined || row[h] === null ? '' : row[h]).replace(/"/g, '""')}"`).join(','))
        );
        const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = fileName.replace(/\.xlsx$/i, '.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('Export CSV P2H berhasil diunduh!', 'success');
    }

    function getGlAdminP2hView() {
        loadP2hLogoAsset();
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const role = String(user.role || '').toUpperCase().trim();
        const fetchKey = `${role}:${String(user.nrp || '').toUpperCase().trim()}`;
        if (window._p2hApprovalFetchedKey !== fetchKey) {
            setTimeout(() => fetchP2hLogsForApproval(false), 0);
        }
        return `<div id="p2hApprovalRoot">${buildGlAdminP2hInnerHtml()}</div>`;
    }
