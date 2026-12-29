    function getKalenderBcView() {
        return `
            <div class="bg-white rounded-md shadow-sm border border-slate-200 p-2 sm:p-3">
                <div class="md:hidden flex items-center gap-2 pb-2 mb-2 border-b border-slate-100">
                    <button type="button" onclick="switchTab('profile')" class="w-7 h-7 rounded-md bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer shrink-0" title="Kembali ke Profil">
                        <i class="fa-solid fa-arrow-left text-xs"></i>
                    </button>
                    <h2 class="text-sm font-bold text-slate-800 tracking-tight flex items-center gap-1.5 uppercase">
                        <i class="fa-regular fa-calendar-days text-cyan-600"></i> KALENDER BIG CRANE
                    </h2>
                </div>
                <div id="bcCalendar" class="w-full"></div>
            </div>
        `;
    }

    function initBcCalendar() {
        const el = document.getElementById('bcCalendar');
        if (!el || typeof FullCalendar === 'undefined') return;
        if (el._calendarInstance) {
            try { el._calendarInstance.destroy(); } catch (e) {}
        }

        const currentUser = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const isAdminOrGL = currentUser.role === 'ADMIN' || currentUser.role === 'GL';

        const bcJobs = getOrders().filter(j => {
            if (j.kategori !== 'Big Crane' || j.status === 'CANCELED') return false;
            if (!isAdminOrGL && j.status === 'COMPLETED') return false;
            return !!j.tgl_pelaksanaan;
        });

        const events = bcJobs.map(j => {
            let color = '#64748b';
            if (j.status === 'ON PROGRESS' || j.status === 'OPEN') color = '#2563eb';
            else if (j.status === 'COMPLETED') color = '#059669';
            else if (j.status === 'PENDING') color = '#d97706';

            let endStr = undefined;
            if (j.durasi_request && String(j.durasi_request).toUpperCase().includes('HARI')) {
                const days = parseInt(String(j.durasi_request).split(' ')[0], 10) || 1;
                if (days > 1) {
                    const d = new Date(j.tgl_pelaksanaan);
                    d.setDate(d.getDate() + days);
                    endStr = d.toISOString().substring(0, 10);
                }
            }

            return {
                title: `${j.unit || 'BC'} - ${j.perusahaan || j.no_wo}`,
                start: j.tgl_pelaksanaan,
                end: endStr,
                backgroundColor: color,
                borderColor: color,
                extendedProps: { no_wo: j.no_wo }
            };
        });

        const calendar = new FullCalendar.Calendar(el, {
            locale: 'id',
            initialView: 'dayGridMonth',
            height: 'auto',
            headerToolbar: {
                left: 'prev,next today',
                center: 'title',
                right: ''
            },
            events: events,
            dateClick: (info) => showDayJobsModal(info.dateStr),
            eventClick: (info) => {
                const wo = info.event.extendedProps && info.event.extendedProps.no_wo;
                if (wo) viewJobDetail(wo);
            },
            datesSet: () => {
                const rightChunk = el.querySelector('.fc-toolbar-chunk:nth-child(3)');
                if (rightChunk) {
                    let legendEl = rightChunk.querySelector('#bcCalendarLegend');
                    if (!legendEl) {
                        legendEl = document.createElement('div');
                        legendEl.id = 'bcCalendarLegend';
                        legendEl.className = 'flex items-center gap-1 flex-wrap justify-end';
                        rightChunk.appendChild(legendEl);
                    }
                    if (legendEl) {
                        if (isAdminOrGL) {
                            legendEl.innerHTML = `
                                <span class="inline-flex items-center gap-1 text-[8px] sm:text-[9px] font-bold text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded shadow-2xs" title="Scheduled / Unscheduled">
                                    <span>⚪</span> SCH/UNSC
                                </span>
                                <span class="inline-flex items-center gap-1 text-[8px] sm:text-[9px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded shadow-2xs" title="On Progress">
                                    <span>🔵</span> PROGRES
                                </span>
                                <span class="inline-flex items-center gap-1 text-[8px] sm:text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded shadow-2xs" title="Completed">
                                    <span>🟢</span> COMPLETED
                                </span>
                            `;
                        } else {
                            legendEl.innerHTML = `
                                <span class="inline-flex items-center gap-1 text-[8px] sm:text-[9px] font-bold text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded shadow-2xs" title="Scheduled / Unscheduled">
                                    <span>⚪</span> SCH/UNSC
                                </span>
                                <span class="inline-flex items-center gap-1 text-[8px] sm:text-[9px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded shadow-2xs" title="On Progress">
                                    <span>🔵</span> PROGRES
                                </span>
                            `;
                        }
                    }
                }
            }
        });
        calendar.render();
        el._calendarInstance = calendar;
        window.bcCalendarInstance = calendar;
    }

    function showDayJobsModal(dateStr) {
        let clickDate = new Date(dateStr); clickDate.setHours(0, 0, 0, 0);
        const currentUser = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const isAdminOrGL = currentUser.role === 'ADMIN' || currentUser.role === 'GL';

        const jobs = getOrders().filter(j => {
            if (j.kategori !== 'Big Crane' || j.status === 'CANCELED') return false;
            if (!isAdminOrGL && j.status === 'COMPLETED') return false;

            let startDate = new Date(j.tgl_pelaksanaan); startDate.setHours(0, 0, 0, 0);
            let endDate = new Date(j.tgl_pelaksanaan); endDate.setHours(0, 0, 0, 0);
            if (j.durasi_request && String(j.durasi_request).toUpperCase().includes('HARI')) {
                let days = parseInt(String(j.durasi_request).split(' ')[0], 10) || 1;
                if (days > 1) endDate.setDate(endDate.getDate() + days - 1);
            }
            return clickDate >= startDate && clickDate <= endDate;
        });

        const titleEl = document.getElementById('dayJobsTitle');
        const contentEl = document.getElementById('dayJobsContent');
        if (titleEl) titleEl.innerText = `Jadwal Big Crane - ${formatDisplayDate(dateStr)}`;

        let content = '';
        if (jobs.length === 0) {
            content = `<div class="flex flex-col items-center justify-center p-6 text-center"><i class="fa-regular fa-calendar-xmark text-4xl text-slate-300 mb-2"></i><p class="text-slate-500 font-medium text-[11px]">Jadwal Kosong</p><p class="text-slate-400 text-[9px] mt-1">Tidak ada jadwal aktif Big Crane untuk tanggal ini.</p></div>`;
        } else {
            content = `<div class="space-y-2">` + jobs.map(j => `
                <div onclick="document.getElementById('dayJobsModal').classList.add('hidden'); viewJobDetail('${escapeJsAttr(j.no_wo)}');" class="bg-white border border-slate-200 rounded-md p-2.5 shadow-2xs hover:border-cyan-400 cursor-pointer transition-colors">
                    <div class="flex items-center justify-between gap-2 mb-1">
                        <span class="font-mono text-[10px] font-bold ${getWoColorClass(j, 'text-cyan-700')}">${j.no_wo}</span>
                        <span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 uppercase">${j.status}</span>
                    </div>
                    <div class="text-[11px] font-bold text-slate-800 uppercase">${j.unit || 'Unit Belum Ditentukan'} — ${j.perusahaan || '-'}</div>
                    <div class="text-[10px] text-slate-500 mt-0.5 truncate">${j.lokasi_angkat || '-'} | ${j.deskripsi || '-'}</div>
                </div>
            `).join('') + `</div>`;
        }

        if (contentEl) contentEl.innerHTML = content;
        const modal = document.getElementById('dayJobsModal');
        if (modal) modal.classList.remove('hidden');
    }

    let viewportResizeTimer = null;
    function handleViewportLayoutChange() {
        clearTimeout(viewportResizeTimer);
        viewportResizeTimer = setTimeout(() => {
            const nowIsMobile = window.innerWidth < 768;
            const prevIsMobile = (typeof window._lastLayoutIsMobile === 'boolean')
                ? window._lastLayoutIsMobile
                : !!document.getElementById('mobileNavWrapper');
            if (nowIsMobile === prevIsMobile) return;

            window._lastLayoutIsMobile = nowIsMobile;
            if (!nowIsMobile && typeof hideSplashScreen === 'function') hideSplashScreen();
            const user = JSON.parse(localStorage.getItem('lifting_user'));
            if (!user) return;
            if (typeof isAnyModalOpen === 'function' && isAnyModalOpen()) {
                window._pendingReRender = true;
                return;
            }
            if (currentTab === 'order' && typeof saveOrderDraft === 'function') {
                saveOrderDraft();
            }
            renderApp(false);
        }, 150);
    }
    window.addEventListener('resize', handleViewportLayoutChange);
    window.addEventListener('orientationchange', handleViewportLayoutChange);

    window.addEventListener("beforeunload", () => {
        if (currentTab === 'order') saveOrderDraft();
    });
    window.addEventListener("blur", () => {
        if (currentTab === 'order') saveOrderDraft();
    });

    window.addEventListener('load', () => {
        if (window.innerWidth >= 768) hideSplashScreen();

        // 1. Render aplikasi seketika agar pengguna langsung bisa masuk tanpa tertahan koneksi
        try {
            const user = JSON.parse(localStorage.getItem('lifting_user'));
            if (user) {
                const draft = getOrderDraft();
                if (draft && draft.fleetMode) {
                    userOrderFleetMode = draft.fleetMode;
                }
                const homeTab = (typeof getHomeTabForRole === 'function') ? getHomeTabForRole(user.role) : ((user.role === 'ADMIN' || user.role === 'GL') ? 'dashboard' : (user.role === 'USER' ? 'order' : 'dashboard'));
                if (!window.location.hash) {
                    const initialTab = userOrderFleetMode ? sanitizeTabForRole('order', user.role) : homeTab;
                    history.replaceState(null, null, '#' + initialTab);
                    currentTab = initialTab;
                } else {
                    const rawHash = window.location.hash.substring(1);
                    currentTab = (typeof sanitizeTabForRole === 'function') ? sanitizeTabForRole(rawHash, user.role) : rawHash;
                    if (currentTab !== rawHash) {
                        history.replaceState(null, null, '#' + currentTab);
                    }
                    if (currentTab === 'order' && draft && draft.fleetMode) {
                        userOrderFleetMode = draft.fleetMode;
                    }
                }
            }
            renderApp(false);
        } catch (err) {
            console.error("Initial render error:", err);
        }

        // 2. Muat data terbaru dari Supabase di latar belakang
        fetchFromSupabase(false, true).catch(e => console.warn(e)).finally(() => {
            renderApp(true);
            if (window.innerWidth >= 768) hideSplashScreen();
            // Sinkronkan subscription Web Push otomatis jika user sudah login & izin granted
            syncWebPushSubscriptionToSupabase(false);
            // Jika aplikasi dibuka dari klik notifikasi background (?wo=...), langsung buka detail ordernya
            try {
                const params = new URLSearchParams(window.location.search);
                const targetWo = params.get('wo');
                if (targetWo && typeof viewJobDetail === 'function') {
                    setTimeout(() => viewJobDetail(targetWo), 300);
                    params.delete('wo');
                    const cleanUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '') + window.location.hash;
                    history.replaceState(null, '', cleanUrl);
                }
            } catch (e) {}
        });
    });

    window.addEventListener('hashchange', () => {
        const user = JSON.parse(localStorage.getItem('lifting_user'));
        if (!user) return;
        const homeTab = (typeof getHomeTabForRole === 'function') ? getHomeTabForRole(user.role) : ((user.role === 'ADMIN' || user.role === 'GL') ? 'dashboard' : (user.role === 'USER' ? 'order' : 'dashboard'));

        let hash = window.location.hash.substring(1);
        if (!hash) {
            currentTab = homeTab;
            userOrderFleetMode = null; mpFleetMode = null;
            renderApp(false);
            return;
        }
        const safeHash = (typeof sanitizeTabForRole === 'function') ? sanitizeTabForRole(hash, user.role) : hash;
        if (safeHash !== hash) {
            history.replaceState(null, null, '#' + safeHash);
            hash = safeHash;
        }
        if (currentTab !== hash) {
            currentTab = hash;
            userOrderFleetMode = null; mpFleetMode = null;
            renderApp(false);
        }
    });

    /* ========================================================
       SISTEM AUTO-RESUME, RECONNECT & FOCUS SYNC (HP & DESKTOP)
       Mencegah keharusan membersihkan / swipe-up aplikasi di HP
       ======================================================== */
    let isSyncingOnResume = false;
    async function handleAppResume() {
        if (isSyncingOnResume) return;
        const rtActive = isRealtimeConnected();
        // Jika Realtime WebSocket aktif, cukup sync cadangan tiap 5 menit saat resume (hemat egress);
        // jika WebSocket terputus / di Canvas sandbox, sync tiap 60 detik
        const minResumeInterval = rtActive ? 300000 : 60000;
        if (Date.now() - lastFetchTimestamp < minResumeInterval) return;
        isSyncingOnResume = true;
        try {
            const user = JSON.parse(localStorage.getItem('lifting_user'));
            if (user) {
                // 1. Pulihkan koneksi Realtime WebSocket hanya jika didukung dan belum aktif
                if (!window._isWebSocketBlocked && (!realtimeChannel || realtimeChannel.state === 'closed' || realtimeChannel.state === 'errored')) {
                    initSupabaseRealtime();
                }

                // 2. Tarik delta order 3 hari terakhir + aktif secara hemat egress
                await fetchFromSupabase(false, false);

                // 3. Perbarui badge indikator notifikasi
                updateNotificationBadge();
            }
        } catch (err) {
            console.warn("Auto-resume sync error:", err);
        } finally {
            setTimeout(() => { isSyncingOnResume = false; }, 1200);
        }
    }

    // Deteksi saat layar HP menyala atau aplikasi kembali dibuka dari latar belakang
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") {
            if (currentTab === 'order') saveOrderDraft();
        } else if (document.visibilityState === "visible") {
            handleAppResume();
        }
    });

    // Deteksi fokus peramban mobile (iOS Safari & Android Chrome saat tab kembali aktif)
    window.addEventListener("focus", handleAppResume);
    window.addEventListener("pageshow", handleAppResume);

    // Heartbeat sync cadangan hemat egress:
    // - Saat Realtime WebSocket aktif (joined): safety-net delta sync hanya setiap 15 menit (hemat 10x)
    // - Saat WebSocket tidak aktif / Canvas sandbox: delta sync setiap 90 detik
    setInterval(() => {
        if (document.visibilityState === "visible" && !isAnyModalOpen() && currentTab !== 'order') {
            const rtActive = isRealtimeConnected();
            const threshold = rtActive ? 900000 : 90000;
            if (Date.now() - lastFetchTimestamp > threshold) {
                fetchFromSupabase(false, false);
            }
        }
    }, 60000);

    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js').then((registration) => {
                console.log('PWA ServiceWorker terdaftar:', registration);
                syncWebPushSubscriptionToSupabase(false);
            }).catch((error) => {
                console.log('PWA ServiceWorker gagal:', error);
            });
        });

        // Tangani klik notifikasi background dari Service Worker saat aplikasi sudah terbuka
        navigator.serviceWorker.addEventListener('message', (event) => {
            const msg = event.data;
            if (msg && msg.type === 'APP_NOTIF_CLICK' && msg.no_wo && typeof viewJobDetail === 'function') {
                viewJobDetail(msg.no_wo);
            }
        });
    }

    // Blokir Pull-to-Refresh di Mobile & Shortcut Refresh di Desktop
    window.addEventListener('keydown', function(e) {
        if (e.key === 'F5' || e.keyCode === 116) {
            e.preventDefault();
            showToast('Aplikasi sudah realtime otomatis.', 'success');
            return false;
        }
        if ((e.ctrlKey || e.metaKey) && (e.key === 'r' || e.key === 'R' || e.keyCode === 82)) {
            e.preventDefault();
            showToast('Aplikasi sudah realtime otomatis.', 'success');
            return false;
        }
    });

    let mobileTouchStartY = 0;
    window.addEventListener('touchstart', function(e) {
        if (e.touches.length === 1) {
            mobileTouchStartY = e.touches[0].clientY;
        }
    }, { passive: true });

    window.addEventListener('touchmove', function(e) {
        if (e.touches.length !== 1) return;
        const touchCurrentY = e.touches[0].clientY;
        const diffY = touchCurrentY - mobileTouchStartY;

        let targetEl = e.target;
        let scrollableEl = null;
        while (targetEl && targetEl !== document.body && targetEl !== document.documentElement) {
            const style = window.getComputedStyle(targetEl);
            if ((style.overflowY === 'auto' || style.overflowY === 'scroll') && targetEl.scrollHeight > targetEl.clientHeight) {
                scrollableEl = targetEl;
                break;
            }
            targetEl = targetEl.parentElement;
        }

        const currentScrollTop = scrollableEl ? scrollableEl.scrollTop : (window.pageYOffset || document.documentElement.scrollTop || 0);

        if (currentScrollTop > 0) {
            return;
        }

        if (currentScrollTop <= 0 && diffY > 0) {
            if (e.cancelable) {
                e.preventDefault();
            }
        }
    }, { passive: false });
