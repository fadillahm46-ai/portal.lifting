    /* ========================================================
       SISTEM NOTIFIKASI SUARA (WEB AUDIO API) & HEADS-UP BANNER
       ======================================================== */
    function playNotificationSound(type = 'gl') {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            if (ctx.state === 'suspended') ctx.resume();
            const now = ctx.currentTime;

            if (type === 'gl') {
                // Suara notifikasi lembut ganda untuk GL & Admin saat ada order baru
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(587.33, now); // D5
                osc.frequency.setValueAtTime(880, now + 0.15); // A5
                gain.gain.setValueAtTime(0.3, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.7);
            } else {
                // Nada ceria berurutan (3 nada) untuk Operator & Rigger saat ditugaskan
                const freqs = [523.25, 659.25, 783.99]; // C5, E5, G5
                freqs.forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(freq, now + idx * 0.12);
                    gain.gain.setValueAtTime(0.35, now + idx * 0.12);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.35);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now + idx * 0.12);
                    osc.stop(now + idx * 0.12 + 0.35);
                });
            }
        } catch (e) {
            console.warn("Audio notifikasi:", e);
        }
    }

    /* ========================================================
       WEB PUSH VAPID (NOTIFIKASI BACKGROUND HP TERTUTUP / LOCKED)
       ======================================================== */
    function isWebPushConfigured() {
        return typeof VAPID_PUBLIC_KEY === 'string' &&
            VAPID_PUBLIC_KEY.trim().length > 20 &&
            !VAPID_PUBLIC_KEY.includes('PASTE_VAPID');
    }

    function urlBase64ToUint8Array(base64String) {
        const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
        const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);
        for (let i = 0; i < rawData.length; ++i) {
            outputArray[i] = rawData.charCodeAt(i);
        }
        return outputArray;
    }

    async function syncWebPushSubscriptionToSupabase(interactive = false) {
        try {
            if (!('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined') {
                if (interactive) showToast('Browser ini belum mendukung Web Push Background.', 'error');
                return null;
            }
            if (!isWebPushConfigured()) {
                if (interactive) showToast('VAPID Public Key belum diisi di konfigurasi aplikasi.', 'error');
                return null;
            }
            if (Notification.permission !== 'granted') {
                return null;
            }

            const currentUser = JSON.parse(localStorage.getItem('lifting_user') || 'null');
            if (!currentUser || !currentUser.nrp) return null;

            const reg = await navigator.serviceWorker.ready;
            let sub = await reg.pushManager.getSubscription();
            if (!sub) {
                sub = await reg.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY.trim())
                });
            }

            const json = sub ? sub.toJSON() : null;
            if (!json || !json.endpoint || !json.keys || !json.keys.p256dh || !json.keys.auth) return null;

            const payload = {
                endpoint: json.endpoint,
                user_key: String(currentUser.nrp || '').toUpperCase().trim(),
                nama: String(currentUser.nama_lengkap || '').toUpperCase().trim(),
                role: String(currentUser.role || 'USER').toUpperCase().trim(),
                p256dh: json.keys.p256dh,
                auth: json.keys.auth,
                user_agent: (navigator.userAgent || '').slice(0, 260),
                is_active: true,
                updated_at: new Date().toISOString()
            };

            // Hindari upsert berulang dalam sesi yang sama jika data identik (hemat egress)
            const sig = `${payload.endpoint}|${payload.user_key}|${payload.role}|${payload.nama}`;
            if (!interactive && sessionStorage.getItem('lifting_push_synced_sig') === sig) {
                return json;
            }

            if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
                const res = await fetch(`${SUPABASE_URL}/rest/v1/push_subscriptions?on_conflict=endpoint`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': SUPABASE_KEY,
                        'Authorization': `Bearer ${SUPABASE_KEY}`,
                        'Prefer': 'resolution=merge-duplicates,return=minimal'
                    },
                    body: JSON.stringify(payload)
                });
                if (res.ok) {
                    sessionStorage.setItem('lifting_push_synced_sig', sig);
                    if (interactive) showToast('Notifikasi Background HP aktif!', 'success');
                }
            }
            return json;
        } catch (err) {
            console.warn('[WebPush] Gagal mendaftarkan subscription:', err);
            if (interactive) showToast('Gagal mengaktifkan notifikasi background: ' + (err.message || err), 'error');
            return null;
        }
    }

    async function deactivateWebPushSubscription() {
        try {
            sessionStorage.removeItem('lifting_push_synced_sig');
            if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
            const reg = await navigator.serviceWorker.ready;
            const sub = await reg.pushManager.getSubscription();
            if (!sub || !sub.endpoint) return;

            if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
                await fetch(`${SUPABASE_URL}/rest/v1/push_subscriptions?endpoint=eq.${encodeURIComponent(sub.endpoint)}`, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': SUPABASE_KEY,
                        'Authorization': `Bearer ${SUPABASE_KEY}`,
                        'Prefer': 'return=minimal'
                    },
                    body: JSON.stringify({ is_active: false, updated_at: new Date().toISOString() })
                }).catch(() => {});
            }
        } catch (e) {}
    }

    async function enableBackgroundWebPush() {
        if (typeof Notification === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) {
            showToast('Perangkat/browser ini belum mendukung Web Push. Di iPhone, pastikan sudah Add to Home Screen (iOS 16.4+).', 'error');
            return;
        }
        if (Notification.permission === 'denied') {
            showToast('Izin notifikasi diblokir browser. Buka Pengaturan Situs di Chrome/Safari lalu ubah Notifikasi ke Izinkan (Allow).', 'error');
            return;
        }
        if (Notification.permission === 'default') {
            const perm = await Notification.requestPermission();
            if (perm !== 'granted') {
                showToast('Izin notifikasi belum diizinkan.', 'info');
                return;
            }
        }
        await syncWebPushSubscriptionToSupabase(true);
        if (typeof renderNotificationSettings === 'function') renderNotificationSettings();
    }

    function requestNotificationAccess() {
        if ("Notification" in window) {
            if (Notification.permission === "default") {
                Notification.requestPermission().then((perm) => {
                    if (perm === "granted") {
                        syncWebPushSubscriptionToSupabase(false);
                    }
                }).catch(() => {});
            } else if (Notification.permission === "granted") {
                syncWebPushSubscriptionToSupabase(false);
            }
        }
    }

    /* Notifikasi Mengambang (In-App Heads-Up Banner) */
    function hideInAppFloatingBanner() {
        const banner = document.getElementById('inAppFloatingBanner');
        if (!banner) return;
        banner.classList.remove('translate-y-0', 'opacity-100');
        banner.classList.add('-translate-y-12', 'opacity-0');
        setTimeout(() => {
            banner.classList.add('hidden');
        }, 300);
    }

    function triggerAppNotification(title, message, soundType = 'gl', jobData = null) {
        playNotificationSound(soundType);

        // Getar perangkat HP jika didukung
        if ("vibrate" in navigator) {
            try { navigator.vibrate([200, 100, 200]); } catch(e) {}
        }

        // Tampilkan notifikasi via Web (OS / Desktop & Mobile Service Worker)
        if ("Notification" in window && Notification.permission === "granted") {
            try {
                const targetWo = (jobData && jobData.no_wo) ? String(jobData.no_wo) : '';
                const notifOptions = {
                    body: message,
                    icon: "https://lh3.googleusercontent.com/d/1hQZopiZU-_bQC9aRmyZndlmEF--k4h5U",
                    badge: "https://lh3.googleusercontent.com/d/1hQZopiZU-_bQC9aRmyZndlmEF--k4h5U",
                    tag: targetWo ? ('portal-lifting-notif-' + targetWo) : ('portal-lifting-notif-' + Date.now()),
                    renotify: true,
                    requireInteraction: true,
                    data: { url: './#monitoring', no_wo: targetWo }
                };

                // Di PC Desktop: Panggil Web Notification API langsung agar muncul di notifikasi sistem Windows
                if (window.innerWidth >= 768) {
                    const desktopNotif = new Notification(title, notifOptions);
                    desktopNotif.onclick = function() {
                        window.focus();
                        if (targetWo && typeof viewJobDetail === 'function') {
                            viewJobDetail(targetWo);
                        }
                        this.close();
                    };
                } else if (navigator.serviceWorker && navigator.serviceWorker.ready) {
                    navigator.serviceWorker.ready.then(reg => {
                        reg.showNotification(title, notifOptions);
                    }).catch(() => {
                        new Notification(title, notifOptions);
                    });
                } else {
                    new Notification(title, notifOptions);
                }
            } catch(e) {
                console.warn("Web notification trigger error:", e);
            }
        }
    }

    /* ========================================================
       SISTEM BADGE LONCENG NOTIFIKASI & ORDER BELUM DIBUKA
       ======================================================== */
    function getOpenedOrderIds() {
        try {
            return JSON.parse(localStorage.getItem('lifting_opened_orders') || '[]');
        } catch (e) { return []; }
    }

    function markOrderAsOpened(wo) {
        if (!wo) return;
        let opened = getOpenedOrderIds();
        const woStr = String(wo).trim();
        if (!opened.includes(woStr)) {
            opened.push(woStr);
            localStorage.setItem('lifting_opened_orders', JSON.stringify(opened));
        }
        updateNotificationBadge();
    }

    function markAllOrdersOpened() {
        const orders = getOrders();
        const allWos = orders.map(o => String(o.no_wo || '').trim()).filter(Boolean);
        localStorage.setItem('lifting_opened_orders', JSON.stringify(allWos));
        updateNotificationBadge();
        toggleNotifDropdown(false);
        showToast("Semua order ditandai sudah dibaca", "success");
    }

    function updateNotificationBadge() {
        const currentUser = JSON.parse(localStorage.getItem('lifting_user'));
        if (!currentUser) return;

        const role = String(currentUser.role || '').toUpperCase().trim();
        const isGlOrAdmin = ['ADMIN', 'GL', 'GROUP LEADER', 'LEADER'].includes(role);
        const isMP = ['MANPOWER', 'MP', 'OPERATOR', 'RIGGER'].includes(role);
        const myName = normalizeName(currentUser.nama_lengkap);

        const orders = getOrders();
        const opened = getOpenedOrderIds();
        const todayShiftDate = getShiftDateString();
        const todayIso = new Date().toISOString().substring(0, 10);

        let unread = [];
        if (isGlOrAdmin) {
            unread = orders.filter(j => {
                const isOpened = opened.includes(String(j.no_wo || '').trim());
                const needAction = ['SCHEDULED', 'UNSCHEDULED', 'PENDING'].includes(j.status);
                // Hanya hitung orderan yang terjadwal hari ini atau dibuat hari ini
                const opDate = getJobOperationalDate(j);
                const createdDate = j.timestamp ? String(j.timestamp).substring(0, 10) : '';
                const isToday = (opDate === todayShiftDate || opDate === todayIso || createdDate === todayShiftDate || createdDate === todayIso);
                return !isOpened && needAction && isToday;
            });
        } else if (isMP && myName) {
            unread = orders.filter(j => {
                const isOpened = opened.includes(String(j.no_wo || '').trim());
                const op = normalizeName(j.operator);
                const rg1 = normalizeName(j.rigger);
                const rg2 = normalizeName(j.rigger2);
                const isAssigned = (op === myName || rg1 === myName || rg2 === myName);
                const isActive = ['OPEN', 'ON PROGRESS', 'SCHEDULED', 'PENDING'].includes(j.status);
                // Hanya hitung tugas yang operasional hari ini
                const opDate = getJobOperationalDate(j);
                const isToday = !opDate || opDate === todayShiftDate || opDate === todayIso;
                return !isOpened && isAssigned && isActive && isToday;
            });
        }

        const count = unread.length;
        const badges = document.querySelectorAll('.notif-badge-indicator');
        badges.forEach(b => {
            if (count > 0) {
                b.innerText = count > 99 ? '99+' : count;
                b.classList.remove('hidden');
            } else {
                b.classList.add('hidden');
            }
        });

        // Sinkronisasi badge angka merah langsung ke ikon aplikasi di layar depan HP (PWA Home Screen)
        if ('setAppBadge' in navigator) {
            if (count > 0) {
                navigator.setAppBadge(count).catch(() => {});
            } else {
                navigator.clearAppBadge().catch(() => {});
            }
        }
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({
                type: 'SET_BADGE',
                count: count
            });
        }

        const listEl = document.getElementById('notifDropdownList');
        if (listEl) {
            if (count === 0) {
                listEl.innerHTML = `<div class="p-4 text-center text-slate-400 italic text-[11px]">Semua orderan sudah dibuka</div>`;
            } else {
                listEl.innerHTML = unread.map(o => `
                    <div onclick="viewJobDetail('${escapeJsAttr(o.no_wo)}'); toggleNotifDropdown(false);" class="p-2.5 hover:bg-cyan-50 cursor-pointer flex items-start gap-2 border-b border-slate-100 transition-colors">
                        <span class="w-2 h-2 rounded-full bg-rose-500 mt-1 shrink-0 animate-ping"></span>
                        <div class="flex-1 min-w-0">
                            <div class="flex justify-between items-center text-[10px] font-bold">
                                <span class="font-mono ${getWoColorClass(o, 'text-cyan-700')} truncate">${escapeHtml(o.no_wo)}</span>
                                <span class="text-[9px] bg-slate-100 px-1 rounded text-slate-600">${escapeHtml(o.kategori || '-')}</span>
                            </div>
                            <div class="text-[10px] text-slate-700 font-semibold truncate mt-0.5">${escapeHtml(o.deskripsi || '-')}</div>
                            <div class="text-[9px] text-slate-400 mt-0.5">${o.tgl_pelaksanaan ? escapeHtml(formatDisplayDate(o.tgl_pelaksanaan)) : ''} &bull; ${escapeHtml(o.jam_pelaksanaan || o.shift || '')}</div>
                        </div>
                    </div>
                `).join('');
            }
        }
    }

    function toggleNotifDropdown(forceState = null) {
        const dd = document.getElementById('globalNotifDropdown');
        if (!dd) return;
        if (forceState !== null) {
            if (forceState) dd.classList.remove('hidden'); else dd.classList.add('hidden');
        } else {
            dd.classList.toggle('hidden');
        }
    }

    function getShiftDateString(ref = new Date()) {
        const d = new Date(ref);
        // Filter tanggal tidak berubah ke tanggal berikutnya jika belum menyentuh jam 05.00 (Shift 2 malam masih berjalan)
        if (d.getHours() < 5) {
            d.setDate(d.getDate() - 1);
        }
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    function getWeekRangeSundayToSaturday(ref = new Date()) {
        const d = new Date(ref);
        // Filter mingguan juga mengacu pada cut-off jam 05.00 operasional
        if (d.getHours() < 5) {
            d.setDate(d.getDate() - 1);
        }
        const day = d.getDay(); // 0: Minggu, 1: Senin, ..., 6: Sabtu
        const sun = new Date(d);
        sun.setDate(d.getDate() - day);
        const sat = new Date(sun);
        sat.setDate(sun.getDate() + 6);
        const pad = n => String(n).padStart(2, '0');
        const format = dt => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
        return {
            start: format(sun),
            end: format(sat)
        };
    }

    function getMonthRangeFirstToLast(ref = new Date()) {
        const d = new Date(ref);
        // Filter bulanan mengacu pada cut-off jam 05.00 operasional
        if (d.getHours() < 5) {
            d.setDate(d.getDate() - 1);
        }
        const firstDay = new Date(d.getFullYear(), d.getMonth(), 1);
        const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0);
        const pad = n => String(n).padStart(2, '0');
        const format = dt => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
        return {
            start: format(firstDay),
            end: format(lastDay)
        };
    }

    /* ========================================================
       HELPER MASTER DATA DENGAN OPSI "+ LAINNYA (KETIK MANUAL)"
       ======================================================== */
    function buildSelectOptionsWithOther(list = [], currentVal = '', label = 'Pilih') {
        let items = Array.isArray(list) ? [...list] : [];
        if (currentVal && currentVal !== '__OTHER__' && !items.includes(currentVal)) {
            items.unshift(currentVal);
        }
        let html = `<option value="" disabled ${!currentVal ? 'selected' : ''}>-- ${label} --</option>`;
        items.forEach(item => {
            html += `<option value="${item}" ${currentVal === item ? 'selected' : ''}>${item}</option>`;
        });
        html += `<option value="__OTHER__">+ Lainnya (Ketik Manual)...</option>`;
        return html;
    }

    function handleSelectOther(selectEl, otherInputId) {
        const otherInput = document.getElementById(otherInputId);
        if (!otherInput) return;
        if (selectEl.value === '__OTHER__') {
            otherInput.classList.remove('hidden');
            otherInput.focus();
            otherInput.required = true;
        } else {
            otherInput.classList.add('hidden');
            otherInput.value = '';
            otherInput.required = false;
        }
    }

    function resolveMasterValue(selectId, otherInputId, masterKey) {
        const selectEl = document.getElementById(selectId);
        const otherEl = document.getElementById(otherInputId);
        let finalVal = '';
        if (selectEl && selectEl.value === '__OTHER__') {
            finalVal = otherEl ? otherEl.value.trim().toUpperCase() : '';
        } else if (selectEl) {
            finalVal = selectEl.value.trim().toUpperCase();
        }
        if (finalVal && finalVal !== '__OTHER__') {
            registerNewMasterItem(masterKey, finalVal);
        }
        return finalVal;
    }

    function registerNewMasterItem(masterKey, val) {
        if (!masterKey || !val) return;
        const clean = String(val).trim().toUpperCase();
        if (!clean || clean === '__OTHER__') return;
        let m = getMasterData();
        if (!m[masterKey]) m[masterKey] = [];
        if (!m[masterKey].includes(clean)) {
            m[masterKey].push(clean);
            if (masterKey === 'perusahaan') {
                if (!m.perusahaan_colors) m.perusahaan_colors = {};
                m.perusahaan_colors[clean] = 'biru';
                m.perusahaan_colors[normalizeName(clean)] = 'biru';
            }
            saveMasterData(m);
        }
    }

    window._recentOrderMutationMap = window._recentOrderMutationMap || {};
    function markOrderRecentlyMutated(noWo, status = 'WRITING') {
        const key = String(noWo || '').trim();
        if (!key) return;
        window._recentOrderMutationMap[key] = { ts: Date.now(), status };
    }

    function sanitizeOrderForSupabase(order) {
        const allowedKeys = [
            'no_wo', 'timestamp', 'kategori', 'nrp_pemohon', 'nama_pemohon', 
            'perusahaan', 'departemen', 'section', 'no_wa', 'tgl_pelaksanaan', 
            'jam_pelaksanaan', 'shift', 'durasi_request', 'lokasi_angkat', 
            'lokasi_tujuan', 'deskripsi', 'status', 'gl', 'unit', 'operator', 
            'rigger', 'rigger2', 'jam_start_aktual', 'jam_end_aktual', 
            'durasi_aktual', 'final_inspeksi', 'alasan_telat', 'alasan_overtime'
        ];
        if (typeof hasBerkasColumnsInDb === 'undefined' || hasBerkasColumnsInDb) {
            allowedKeys.push('berkas_pdf_url', 'berkas_pdf_name', 'berkas_pdf_uploaded_at');
        }
        if (typeof hasBerkasBcColumnsInDb === 'undefined' || hasBerkasBcColumnsInDb) {
            allowedKeys.push('berkas_bc_pdf_url', 'berkas_bc_pdf_name', 'berkas_bc_pdf_uploaded_at');
        }
        const clean = {};
        allowedKeys.forEach(k => {
            if (order[k] !== undefined) clean[k] = order[k];
        });
        if ('berkas_pdf_uploaded_at' in clean && clean.berkas_pdf_uploaded_at === '') {
            clean.berkas_pdf_uploaded_at = null;
        }
        if ('berkas_bc_pdf_uploaded_at' in clean && clean.berkas_bc_pdf_uploaded_at === '') {
            clean.berkas_bc_pdf_uploaded_at = null;
        }
        return clean;
    }

    async function syncSingleOrderToSupabase(order) {
        if (!SUPABASE_KEY || SUPABASE_KEY.includes('PASTE_KUNCI')) return { ok: true, skipped: true };
        const targetWo = String(order && order.no_wo || '').trim();
        if (!targetWo) return { ok: false, error: { message: 'no_wo kosong' } };
        markOrderRecentlyMutated(targetWo, 'WRITING');
        try {
            const clean = sanitizeOrderForSupabase(order);
            let sbErr = null;
            if (supabaseClient) {
                const { error } = await supabaseClient.from('orders').upsert(clean, { onConflict: 'no_wo' });
                sbErr = error || null;
            }
            if (!supabaseClient || sbErr) {
                const patchBody = { ...clean };
                delete patchBody.no_wo;
                const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?no_wo=eq.${encodeURIComponent(targetWo)}`, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': SUPABASE_KEY,
                        'Authorization': `Bearer ${SUPABASE_KEY}`,
                        'Prefer': 'return=representation'
                    },
                    body: JSON.stringify(patchBody)
                });
                if (!res.ok) {
                    const errBody = await res.json().catch(() => ({}));
                    // Jika PATCH gagal karena baris belum ada, coba POST upsert
                    const postRes = await fetch(`${SUPABASE_URL}/rest/v1/orders?on_conflict=no_wo`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': SUPABASE_KEY,
                            'Authorization': `Bearer ${SUPABASE_KEY}`,
                            'Prefer': 'resolution=merge-duplicates,return=minimal'
                        },
                        body: JSON.stringify(clean)
                    });
                    if (!postRes.ok) {
                        const msg = errBody.message || (sbErr && sbErr.message) || `HTTP ${res.status}`;
                        console.warn("Gagal simpan single order:", msg);
                        markOrderRecentlyMutated(targetWo, 'ERROR');
                        return { ok: false, error: { message: msg } };
                    }
                }
            }
            markOrderRecentlyMutated(targetWo, 'SAVED');
            return { ok: true };
        } catch(e) {
            console.warn("Gagal simpan single order:", e);
            markOrderRecentlyMutated(targetWo, 'ERROR');
            return { ok: false, error: e };
        }
    }

    function formatDurationHM(minutes) {
        minutes = Math.round(minutes);
        if (isNaN(minutes) || minutes <= 0) return '0 Menit';
        const h = Math.floor(minutes / 60);
        const m = minutes % 60;
        if (h > 0 && m > 0) return `${h} Jam ${m} Menit`;
        if (h > 0) return `${h} Jam`;
        return `${m} Menit`;
    }

    // Pembersih string kendala agar tidak terjadi duplikasi "Telat : Telat" atau "Over : Over"
    function cleanKendalaText(text) {
        if (!text) return '';
        let clean = String(text).trim();
        clean = clean.replace(/^Telat\s*:\s*Telat\b/gi, 'Telat');
        clean = clean.replace(/^Over\s*:\s*Over\b/gi, 'Over');
        return clean.trim();
    }

    /* Helper Pembacaan Tanggal Jadwal Planning Lapangan Secara Presisi */
    function getOrderScheduleDate(j) {
        if (!j) return '';
        let raw = String(j.tgl_pelaksanaan || '').trim();
        if (!raw) return '';
        // Format standar ISO YYYY-MM-DD
        if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
        // Format DD/MM/YYYY atau DD-MM-YYYY
        const m = raw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
        if (m) {
            return `${m[3]}-${String(m[2]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`;
        }
        const d = new Date(raw);
        if (!isNaN(d)) {
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        }
        return raw;
    }

    /* Helper Penarikan Data Operator Langsung dari Akun (Role MANPOWER/MP & Jabatan Operator) */
    function getAccountOperators() {
        const users = getUsers();
        const m = getMasterData();
        const fromUsers = users
            .filter(u => {
                if (u.status_akun !== 'ACTIVE') return false;
                const role = String(u.role || '').toUpperCase().trim();
                const jab = String(u.jabatan || '').toUpperCase().trim();
                const isMPRole = role === 'MANPOWER' || role === 'MP' || role === 'OPERATOR';
                // Validasi jabatan Operator (bukan rigger)
                const isOp = jab.includes('OPERATOR') || jab.includes('OPT') || jab.includes('OPR') || role === 'OPERATOR';
                const isRigger = jab.includes('RIGGER') || jab.includes('RGG') || role === 'RIGGER';
                return isMPRole && isOp && !isRigger;
            })
            .map(u => (u.nama_lengkap || '').trim().toUpperCase())
            .filter(Boolean);
        
        // Sertakan fallback dari master data jika ada
        const fromMaster = (Array.isArray(m.operator) ? m.operator : []).map(o => String(o || '').trim().toUpperCase()).filter(Boolean);
        return [...new Set([...fromUsers, ...fromMaster])].sort();
    }

    /* Helper Penarikan Data Rigger Langsung dari Akun (Role MANPOWER/MP & Jabatan Rigger) */
    function getAccountRiggers() {
        const users = getUsers();
        const m = getMasterData();
        const fromUsers = users
            .filter(u => {
                if (u.status_akun !== 'ACTIVE') return false;
                const role = String(u.role || '').toUpperCase().trim();
                const jab = String(u.jabatan || '').toUpperCase().trim();
                const isMPRole = role === 'MANPOWER' || role === 'MP' || role === 'RIGGER';
                // Validasi jabatan Rigger
                const isRigger = jab.includes('RIGGER') || jab.includes('RGG') || role === 'RIGGER';
                return isMPRole && isRigger;
            })
            .map(u => (u.nama_lengkap || '').trim().toUpperCase())
            .filter(Boolean);
        
        // Sertakan fallback dari master data jika ada
        const fromMaster = (Array.isArray(m.rigger) ? m.rigger : []).map(r => String(r || '').trim().toUpperCase()).filter(Boolean);
        return [...new Set([...fromUsers, ...fromMaster])].sort();
    }

    /* Helper Penarikan Data GL Murni Berdasarkan Role GL (Bukan dari Jabatan) */
    function getAccountGLs() {
        const users = getUsers();
        const m = getMasterData();
        const fromUsers = users
            .filter(u => {
                if (u.status_akun !== 'ACTIVE') return false;
                const role = String(u.role || '').toUpperCase().trim();
                // Hanya mengambil akun yang memiliki role GL / GROUP LEADER murni, tanpa memeriksa kolom jabatan
                return role === 'GL' || role === 'GROUP LEADER';
            })
            .map(u => (u.nama_lengkap || '').trim().toUpperCase())
            .filter(Boolean);
        
        const fromMaster = (Array.isArray(m.gl) ? m.gl : []).map(g => String(g || '').trim().toUpperCase()).filter(Boolean);
        return [...new Set([...fromUsers, ...fromMaster])].sort();
    }

    function getJobOperationalDate(j) {
        return getOrderScheduleDate(j);
    }

    function getJobOperationalShift(j) {
        if (!j) return 'Shift 1';
        if (!j.jam_pelaksanaan) return j.shift || 'Shift 1';
        const parts = j.jam_pelaksanaan.split(':');
        const h = parseInt(parts[0], 10);
        if (isNaN(h)) return j.shift || 'Shift 1';
        // Shift 1: 05:00 - 16:59, Shift 2: 17:00 - 04:59
        return (h >= 5 && h < 17) ? 'Shift 1' : 'Shift 2';
    }

    function formatDisplayDate(dateStr) {
        if (!dateStr) return '-';
        const raw = String(dateStr).trim();
        if (!raw) return '-';
        const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (isoMatch) return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
        const dmyMatch = raw.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
        if (dmyMatch) return `${dmyMatch[1]}-${dmyMatch[2]}-${dmyMatch[3]}`;
        return raw;
    }

    function formatLocalTimestamp(isoString) {
        if (!isoString) return '-';
        let d = new Date(isoString);
        if (isNaN(d)) {
            try { return formatDisplayDate(isoString.split('T')[0]) + ' ' + isoString.split('T')[1].substring(0,5); } 
            catch(e) { return isoString; }
        }
        let date = String(d.getDate()).padStart(2,'0') + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + d.getFullYear();
        let time = String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0');
        return `${date} ${time}`;
    }

    let currentTab = 'monitoring'; 
    let currentMasterTab = 'perusahaan';
    let currentMpPanel = 'ON PROGRESS';
    let userOrderFleetMode = null; 
    let mpFleetMode = null; 
    
    let sortColumn = null;
    let sortDirection = null;
    let orderSearchQuery = '';
    let userSearchQuery = ''; 
    let userRoleFilter = 'ALL'; 
    let userSortCol = 'nama_lengkap'; 
    let userSortDir = 'asc';

    let pendingCancelWo = null;
    let pendingPickupWo = null;
    let currentActionWo = null;
    let currentActionStatus = null;
    let pendingActionData = null;
    let lastFetchTimestamp = Date.now();

    /* ========================================================
       SISTEM PAGINASI DATA ORDER & DETEKSI SCROLL PENGGUNA
       ======================================================== */
    let ORDERS_PER_PAGE = 50;
    let currentOrderPage = 1;
    let lastUserScrollTime = 0;
    window.addEventListener('scroll', () => { lastUserScrollTime = Date.now(); }, { capture: true, passive: true });

    function changeOrdersPerPage(val) {
        ORDERS_PER_PAGE = (val === 'ALL') ? 'ALL' : (parseInt(val, 10) || 50);
        currentOrderPage = 1;
        renderApp(true);
        const tableContainer = document.getElementById('monitoringTableContainer');
        if (tableContainer) tableContainer.scrollTop = 0;
        const mainContent = document.getElementById('mainTabContentArea');
        if (mainContent) mainContent.scrollTop = 0;
    }

    function goToOrderPage(p) {
        currentOrderPage = p;
        renderApp(true);
        const tableContainer = document.getElementById('monitoringTableContainer');
        if (tableContainer) tableContainer.scrollTop = 0;
        const mainContent = document.getElementById('mainTabContentArea');
        if (mainContent) mainContent.scrollTop = 0;
    }

    function generatePaginationButtons(currentPage, totalPages) {
        let html = '';
        const maxButtons = 3;
        let start = Math.max(1, currentPage - Math.floor(maxButtons / 2));
        let end = Math.min(totalPages, start + maxButtons - 1);
        if (end - start + 1 < maxButtons) {
            start = Math.max(1, end - maxButtons + 1);
        }

        if (start > 1) {
            html += `<button type="button" onclick="goToOrderPage(1)" class="min-w-[20px] h-5 px-1 sm:min-w-[28px] sm:h-7 sm:px-2 rounded sm:rounded-lg text-[9px] sm:text-[11px] font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-2xs cursor-pointer transition-colors">1</button>`;
            if (start > 2) {
                html += `<span class="text-slate-400 text-[9px] sm:text-[11px] px-0.5 sm:px-1 font-bold select-none">...</span>`;
            }
        }

        for (let i = start; i <= end; i++) {
            const active = (i === currentPage);
            html += `
                <button type="button" onclick="goToOrderPage(${i})" class="${active ? 'w-5 h-5 sm:w-7 sm:h-7 rounded-full bg-slate-900 text-white border border-slate-900 font-bold shadow-xs' : 'min-w-[20px] h-5 px-1 sm:min-w-[28px] sm:h-7 sm:px-2 rounded sm:rounded-lg bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 font-semibold shadow-2xs'} text-[9px] sm:text-[11px] transition-all cursor-pointer flex items-center justify-center">
                    ${i}
                </button>
            `;
        }

        if (end < totalPages) {
            if (end < totalPages - 1) {
                html += `<span class="text-slate-400 text-[9px] sm:text-[11px] px-0.5 sm:px-1 font-bold select-none">...</span>`;
            }
            html += `<button type="button" onclick="goToOrderPage(${totalPages})" class="min-w-[20px] h-5 px-1 sm:min-w-[28px] sm:h-7 sm:px-2 rounded sm:rounded-lg text-[9px] sm:text-[11px] font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-2xs cursor-pointer transition-colors">${totalPages}</button>`;
        }
        return html;
    }

    function saveAllScrollPositions() {
        const scrolls = {};
        const mainEl = document.getElementById('mainTabContentArea');
        if (mainEl) scrolls.main = mainEl.scrollTop;
        const tableEl = document.getElementById('monitoringTableContainer');
        if (tableEl) {
            scrolls.tableTop = tableEl.scrollTop;
            scrolls.tableLeft = tableEl.scrollLeft;
        }
        scrolls.windowY = window.pageYOffset || document.documentElement.scrollTop || 0;
        return scrolls;
    }

    function restoreAllScrollPositions(scrolls) {
        if (!scrolls) return;
        const mainEl = document.getElementById('mainTabContentArea');
        if (mainEl && scrolls.main !== undefined) mainEl.scrollTop = scrolls.main;
        const tableEl = document.getElementById('monitoringTableContainer');
        if (tableEl) {
            if (scrolls.tableTop !== undefined) tableEl.scrollTop = scrolls.tableTop;
            if (scrolls.tableLeft !== undefined) tableEl.scrollLeft = scrolls.tableLeft;
        }
        if (scrolls.windowY !== undefined) {
            window.scrollTo(0, scrolls.windowY);
        }
    }

    /* ========================================================
       SISTEM PENGATURAN PREFERENSI NOTIFIKASI PENGGUNA
       ======================================================== */
    function getNotificationPrefs() {
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const nrp = user.nrp ? String(user.nrp).toUpperCase().trim() : 'DEFAULT';
        const storageKey = `lifting_notif_prefs_${nrp}`;
        try {
            const saved = JSON.parse(localStorage.getItem(storageKey));
            if (saved && typeof saved === 'object') {
                return {
                    order_masuk: saved.order_masuk !== false,
                    tindakan_validasi: saved.tindakan_validasi !== false,
                    status_order: saved.status_order !== false,
                    notif_umum: saved.notif_umum !== false
                };
            }
        } catch(e) {}
        return { order_masuk: true, tindakan_validasi: true, status_order: true, notif_umum: true };
    }

    function saveNotificationPref(prefKey, value) {
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const nrp = user.nrp ? String(user.nrp).toUpperCase().trim() : 'DEFAULT';
        const storageKey = `lifting_notif_prefs_${nrp}`;
        let prefs = getNotificationPrefs();
        prefs[prefKey] = Boolean(value);
        if (prefKey === 'status_order') {
            prefs['notif_umum'] = Boolean(value);
        }
        localStorage.setItem(storageKey, JSON.stringify(prefs));
        showToast(`Pengaturan notifikasi berhasil diperbarui!`, 'success');
    }

    function renderNotificationSettingsUI() {
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const role = String(user.role || '').toUpperCase().trim();
        const isGlOrAdmin = (role === 'ADMIN' || role === 'GL');
        
        const prefs = getNotificationPrefs();
        const container = document.getElementById('notifSettingsContainer');
        if (!container) return;

        const permState = (typeof Notification !== 'undefined') ? Notification.permission : 'unsupported';
        const pushReady = isWebPushConfigured() && permState === 'granted' && ('PushManager' in window);
        const pushStatusBadge = !isWebPushConfigured()
            ? `<span class="text-[9px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-700 border border-amber-200">VAPID Belum Diset</span>`
            : permState === 'granted'
                ? `<span class="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 border border-emerald-200">AKTIF</span>`
                : permState === 'denied'
                    ? `<span class="text-[9px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-200">DIBLOKIR</span>`
                    : `<span class="text-[9px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-600">BELUM AKTIF</span>`;

        const webPushCardHtml = `
            <div class="bg-cyan-50/70 border border-cyan-200 rounded-xl p-3 space-y-2 shadow-2xs">
                <div class="flex items-center justify-between gap-2">
                    <div class="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <i class="fa-solid fa-mobile-screen-button text-cyan-600"></i> Notifikasi Background (HP Tertutup)
                    </div>
                    ${pushStatusBadge}
                </div>
                <div class="text-[10px] text-slate-600 leading-snug">
                    Aktifkan agar notifikasi order tetap tembus ke layar HP meski aplikasi ditutup atau layar terkunci. (iPhone: wajib iOS 16.4+ & install via <b>Add to Home Screen</b>).
                </div>
                <button type="button" onclick="enableBackgroundWebPush()" class="w-full py-1.5 px-3 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${pushReady ? 'bg-white border border-cyan-300 text-cyan-700 hover:bg-cyan-50' : 'bg-[#0891b2] text-white hover:bg-cyan-700'}">
                    <i class="fa-solid ${pushReady ? 'fa-arrows-rotate' : 'fa-bell'} mr-1"></i>
                    ${pushReady ? 'Sinkronkan Ulang Perangkat Ini' : 'Aktifkan Notifikasi HP Tertutup'}
                </button>
            </div>
        `;

        if (isGlOrAdmin) {
            container.innerHTML = `
                <div class="text-[11px] font-bold text-slate-700 flex items-center justify-between">
                    <span class="flex items-center gap-1.5"><i class="fa-solid fa-bell text-cyan-600"></i> Pengaturan Notifikasi</span>
                    <span class="text-[9px] text-cyan-600 font-bold bg-cyan-50 px-1.5 py-0.5 rounded border border-cyan-200 uppercase">${user.role}</span>
                </div>
                
                <!-- Saklar 1: Notifikasi Order Masuk -->
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3 shadow-2xs">
                    <div class="flex-1 min-w-0">
                        <div class="text-xs font-bold text-slate-800 leading-tight">Notifikasi Order Masuk</div>
                        <div class="text-[10px] text-slate-500 mt-0.5 leading-snug">Pemberitahuan suara & pop-up banner saat user mengirimkan order baru</div>
                    </div>
                    <label class="relative inline-flex items-center cursor-pointer shrink-0">
                        <input type="checkbox" id="pref_order_masuk" ${prefs.order_masuk ? 'checked' : ''} onchange="saveNotificationPref('order_masuk', this.checked)" class="sr-only peer">
                        <div class="w-10 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-5 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#0891b2]"></div>
                    </label>
                </div>

                <!-- Saklar 2: Notifikasi Order Perlu Tindakan Validasi -->
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3 shadow-2xs">
                    <div class="flex-1 min-w-0">
                        <div class="text-xs font-bold text-slate-800 leading-tight">Notifikasi Order Perlu Tindakan Validasi</div>
                        <div class="text-[10px] text-slate-500 mt-0.5 leading-snug">Pemberitahuan order butuh penugasan unit/approval, pending, batal, atau selesai</div>
                    </div>
                    <label class="relative inline-flex items-center cursor-pointer shrink-0">
                        <input type="checkbox" id="pref_tindakan_validasi" ${prefs.tindakan_validasi ? 'checked' : ''} onchange="saveNotificationPref('tindakan_validasi', this.checked)" class="sr-only peer">
                        <div class="w-10 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-5 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#0891b2]"></div>
                    </label>
                </div>
                ${webPushCardHtml}
            `;
        } else if (role === 'USER') {
            container.innerHTML = `
                <div class="text-[11px] font-bold text-slate-700 flex items-center justify-between">
                    <span class="flex items-center gap-1.5"><i class="fa-solid fa-bell text-cyan-600"></i> Pengaturan Notifikasi</span>
                    <span class="text-[9px] text-cyan-600 font-bold bg-cyan-50 px-1.5 py-0.5 rounded border border-cyan-200 uppercase">${user.role}</span>
                </div>
                
                <!-- 1 Tombol Saklar Notifikasi Perubahan Status Order untuk User -->
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3 shadow-2xs">
                    <div class="flex-1 min-w-0">
                        <div class="text-xs font-bold text-slate-800 leading-tight">Notifikasi Perubahan Status Order</div>
                        <div class="text-[10px] text-slate-500 mt-0.5 leading-snug">Pemberitahuan suara & pop-up banner saat status order divalidasi, sedang berjalan, dipending, atau selesai</div>
                    </div>
                    <label class="relative inline-flex items-center cursor-pointer shrink-0">
                        <input type="checkbox" id="pref_status_order" ${prefs.status_order !== false ? 'checked' : ''} onchange="saveNotificationPref('status_order', this.checked)" class="sr-only peer">
                        <div class="w-10 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-5 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#0891b2]"></div>
                    </label>
                </div>
                ${webPushCardHtml}
            `;
        } else {
            // MANPOWER (MP)
            container.innerHTML = `
                <div class="text-[11px] font-bold text-slate-700 flex items-center justify-between">
                    <span class="flex items-center gap-1.5"><i class="fa-solid fa-bell text-cyan-600"></i> Pengaturan Notifikasi</span>
                    <span class="text-[9px] text-cyan-600 font-bold bg-cyan-50 px-1.5 py-0.5 rounded border border-cyan-200 uppercase">${user.role}</span>
                </div>
                
                <!-- 1 Tombol Saklar Notifikasi Penugasan & Tugas untuk MP -->
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3 shadow-2xs">
                    <div class="flex-1 min-w-0">
                        <div class="text-xs font-bold text-slate-800 leading-tight">Notifikasi Penugasan & Tugas</div>
                        <div class="text-[10px] text-slate-500 mt-0.5 leading-snug">Pemberitahuan suara & pop-up banner saat Anda ditugaskan ke job baru atau perubahan status pekerjaan</div>
                    </div>
                    <label class="relative inline-flex items-center cursor-pointer shrink-0">
                        <input type="checkbox" id="pref_notif_umum" ${prefs.notif_umum !== false ? 'checked' : ''} onchange="saveNotificationPref('notif_umum', this.checked)" class="sr-only peer">
                        <div class="w-10 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-5 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#0891b2]"></div>
                    </label>
                </div>
                ${webPushCardHtml}
            `;
        }
    }

    // Membuka kunci AudioContext pada interaksi pertama agar suara notifikasi dapat berbunyi otomatis di HP
    function unlockAudioContext() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                const ctx = new AudioCtx();
                if (ctx.state === 'suspended') ctx.resume();
            }
        } catch(e) {}
        document.removeEventListener('click', unlockAudioContext);
        document.removeEventListener('touchstart', unlockAudioContext);
    }
    document.addEventListener('click', unlockAudioContext);
    document.addEventListener('touchstart', unlockAudioContext);

    /* ========================================================
       SISTEM ANTI-INTERRUPT MODAL & PENUNDAAN RENDER REALTIME
       ======================================================== */
    window._pendingReRender = false;
    let reRenderTimer = null;

    function scheduleReRender(isSilentSync = true) {
        if (reRenderTimer) clearTimeout(reRenderTimer);
        // Tunda render jika pengguna sedang aktif menggeser layar / scroll agar tidak meloncat
        const delay = (Date.now() - lastUserScrollTime < 1200) ? 1200 : 50;
        reRenderTimer = setTimeout(() => {
            reRenderTimer = null;
            if (currentTab !== 'order' && !isAnyModalOpen()) {
                renderApp(isSilentSync);
            } else {
                window._pendingReRender = true;
            }
        }, delay);
    }

