    function isAnyModalOpen() {
        const modalIds = [
            'mpActionModal', 'kendalaModal', 'cancelPromptModal', 'pickupPromptModal',
            'editJobModal', 'detailJobModal', 'adminStatusModal', 'unitStatusModal', 'uploadBerkasModal',
            'assignedJobModal', 'dayJobsModal', 'globalConfirmModal', 
            'resetPwdModal', 'profileBiodataModal', 'profileSettingsModal', 
            'createUserModal', 'editUserModal', 'imageViewerModal', 'successModal', 'p2hRejectModal', 'p2hDetailModal'
        ];
        for (let i = 0; i < modalIds.length; i++) {
            const el = document.getElementById(modalIds[i]);
            if (el && !el.classList.contains('hidden')) {
                return true;
            }
        }
        // Hanya cegah render jika user sedang mengetik di formulir Buat Order atau P2H Tools
        const active = document.activeElement;
        if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA') && (currentTab === 'order' || currentTab === 'p2h')) {
            return true;
        }
        return false;
    }

    // Deteksi interaksi klik untuk mengeksekusi render yang tertunda setelah semua modal ditutup
    document.addEventListener('click', function() {
        if (window._pendingReRender) {
            setTimeout(function() {
                if (!isAnyModalOpen() && currentTab !== 'order') {
                    window._pendingReRender = false;
                    scheduleReRender(true);
                }
            }, 120);
        }
    });

    /* Logika Notifikasi Terpadu Real-time untuk Semua Role (Admin, GL, MP, dan User) */
    function notifyRolesOnOrderChange(newRecord, oldRecord, eventType = 'UPDATE') {
        const currentUser = JSON.parse(localStorage.getItem('lifting_user'));
        if (!currentUser || !newRecord || !newRecord.no_wo) return;

        // Validasi Waktu: Notifikasi HANYA diproses untuk pekerjaan hari ini.
        // Jika aplikasi baru dibuka setelah seminggu, seluruh order lampau diabaikan agar tidak delay / macet.
        const todayShiftDate = getShiftDateString();
        const todayIso = new Date().toISOString().substring(0, 10);
        const opDate = getJobOperationalDate(newRecord);
        const createdDate = newRecord.timestamp ? String(newRecord.timestamp).substring(0, 10) : '';
        const isTodayJob = (opDate === todayShiftDate || opDate === todayIso || createdDate === todayShiftDate || createdDate === todayIso);
        if (!isTodayJob) {
            return;
        }

        const curRole = String(currentUser.role || '').toUpperCase().trim();
        const curName = normalizeName(currentUser.nama_lengkap);
        const curNrp = String(currentUser.nrp || '').toUpperCase().trim();

        const orderNrp = String(newRecord.nrp_pemohon || '').toUpperCase().trim();
        const orderName = normalizeName(newRecord.nama_pemohon);

        const isGlOrAdmin = (curRole === 'ADMIN' || curRole === 'GL');
        const isMP = (curRole === 'MANPOWER' || curRole === 'MP');
        const isOrderOwner = (orderNrp && orderNrp === curNrp) || (orderName && orderName === curName);

        const newOp = normalizeName(newRecord.operator);
        const newRig1 = normalizeName(newRecord.rigger);
        const newRig2 = normalizeName(newRecord.rigger2);

        const oldOp = oldRecord ? normalizeName(oldRecord.operator) : '';
        const oldRig1 = oldRecord ? normalizeName(oldRecord.rigger) : '';
        const oldRig2 = oldRecord ? normalizeName(oldRecord.rigger2) : '';

        const isAssignedToMe = (newOp === curName || newRig1 === curName || newRig2 === curName);
        const newlyAssigned = (newOp === curName && newOp !== oldOp) ||
                              (newRig1 === curName && newRig1 !== oldRig1) ||
                              (newRig2 === curName && newRig2 !== oldRig2);

        const statusChanged = oldRecord ? (oldRecord.status !== newRecord.status) : true;

        // Baca preferensi notifikasi pengguna yang tersimpan
        const prefs = getNotificationPrefs();

        // 1. NOTIFIKASI UNTUK ADMIN & GROUP LEADER (GL)
        if (isGlOrAdmin) {
            if (eventType === 'INSERT') {
                if (!prefs.order_masuk) return;
                triggerAppNotification(
                    "Ada Orderan Masuk!",
                    `Order ${newRecord.no_wo} dari ${newRecord.nama_pemohon || 'User'} (${newRecord.kategori || 'Armada'}) siap divalidasi.`,
                    'gl',
                    newRecord
                );
            } else if (statusChanged) {
                if (!prefs.tindakan_validasi) return;
                if (newRecord.status === 'COMPLETED') {
                    triggerAppNotification(
                        "Job Selesai Dikerjakan!",
                        `Job ${newRecord.no_wo} (${newRecord.unit || '-'}) telah diselesaikan oleh ${newRecord.operator || 'MP'}.`,
                        'gl',
                        newRecord
                    );
                } else if (newRecord.status === 'PENDING') {
                    triggerAppNotification(
                        "Job Dipending di Lapangan!",
                        `Job ${newRecord.no_wo} dipending. Memerlukan penanganan atau validasi shift berikutnya.`,
                        'gl',
                        newRecord
                    );
                } else if (newRecord.status === 'CANCELED') {
                    triggerAppNotification(
                        "Job Dibatalkan!",
                        `Job ${newRecord.no_wo} telah dibatalkan oleh lapangan.`,
                        'gl',
                        newRecord
                    );
                } else if (newRecord.status === 'ON PROGRESS' && oldRecord && oldRecord.status === 'OPEN') {
                    triggerAppNotification(
                        "Job Di-Pickup Lapangan!",
                        `Job ${newRecord.no_wo} (${newRecord.unit || '-'}) telah diambil dan mulai dikerjakan oleh kru.`,
                        'gl',
                        newRecord
                    );
                } else if (['SCHEDULED', 'UNSCHEDULED'].includes(newRecord.status)) {
                    triggerAppNotification(
                        "Order Butuh Validasi!",
                        `Order ${newRecord.no_wo} memerlukan penugasan unit atau approval GL.`,
                        'gl',
                        newRecord
                    );
                }
            }
        }

        // 2. NOTIFIKASI UNTUK MANPOWER (OPERATOR & RIGGER)
        if (isMP && isAssignedToMe) {
            if (!prefs.notif_umum) return;

            // Pekerjaan bertanggal masa depan (besok/lusa) tidak memicu notifikasi sampai harinya tiba
            const opDate = getJobOperationalDate(newRecord);
            const todayShift = getShiftDateString();
            if (opDate && opDate > todayShift) {
                return;
            }

            const isActiveState = ['OPEN', 'ON PROGRESS', 'SCHEDULED'].includes(newRecord.status);
            if ((eventType === 'INSERT' || newlyAssigned || (statusChanged && isActiveState)) && isActiveState) {
                triggerAppNotification(
                    "Penugasan Job Baru!",
                    `Job ${newRecord.no_wo} (${newRecord.kategori || 'Armada'}) ditugaskan kepada Anda (Unit: ${newRecord.unit || '-'}). Segera lakukan Pickup Job.`,
                    'mp',
                    newRecord
                );
                // Hanya buka modal alert jika MP sedang tidak membuka modal lain
                if (!isAnyModalOpen()) {
                    openAssignedJobAlert(newRecord);
                }
            } else if (statusChanged && newRecord.status === 'CANCELED') {
                triggerAppNotification(
                    "Job Dibatalkan",
                    `Job ${newRecord.no_wo} yang ditugaskan kepada Anda telah dibatalkan.`,
                    'gl',
                    newRecord
                );
            } else if (statusChanged && newRecord.status === 'PENDING') {
                triggerAppNotification(
                    "Job Dipending",
                    `Job ${newRecord.no_wo} telah ditandai pending. Menunggu validasi GL.`,
                    'gl',
                    newRecord
                );
            }
        }

        // 3. NOTIFIKASI UNTUK USER (PEMOHON)
        if (isOrderOwner) {
            if (prefs.status_order === false || prefs.notif_umum === false) return;
            if (eventType === 'INSERT' && newRecord.no_wo && newRecord.no_wo.includes('-L')) {
                triggerAppNotification(
                    "Order Lanjutan Diterbitkan!",
                    `Order ${newRecord.no_wo} otomatis dibuat untuk melanjutkan pekerjaan sebelumnya.`,
                    'gl',
                    newRecord
                );
            } else if (statusChanged) {
                let userMsg = '';
                if (newRecord.status === 'OPEN') {
                    userMsg = `Order ${newRecord.no_wo} telah divalidasi (OPEN) dengan unit ${newRecord.unit || '-'}. Menunggu pickup tim lapangan.`;
                } else if (newRecord.status === 'ON PROGRESS') {
                    userMsg = `Order ${newRecord.no_wo} telah di-pickup dan sedang dikerjakan oleh unit ${newRecord.unit || '-'} (${newRecord.operator || 'Operator'}).`;
                } else if (newRecord.status === 'COMPLETED') {
                    userMsg = `Order ${newRecord.no_wo} telah selesai dikerjakan (COMPLETED). Terima kasih.`;
                } else if (newRecord.status === 'PENDING') {
                    userMsg = `Order ${newRecord.no_wo} dipending. Menunggu penanganan shift berikutnya.`;
                } else if (newRecord.status === 'CANCELED') {
                    userMsg = `Order ${newRecord.no_wo} telah dibatalkan: ${cleanKendalaText(newRecord.alasan_telat || '') || 'Dibatalkan'}.`;
                } else if (newRecord.status === 'SCHEDULED' && oldRecord && oldRecord.status === 'UNSCHEDULED') {
                    userMsg = `Order ${newRecord.no_wo} telah dijadwalkan untuk ${formatDisplayDate(newRecord.tgl_pelaksanaan)}.`;
                }

                if (userMsg) {
                    triggerAppNotification(
                        `Update Order: ${newRecord.status}`,
                        userMsg,
                        newRecord.status === 'COMPLETED' || newRecord.status === 'ON PROGRESS' || newRecord.status === 'OPEN' ? 'mp' : 'gl',
                        newRecord
                    );
                }
            }
        }
    }

    // Handler Realtime Presisi: Memperbarui data lokal secara instan dari payload tanpa re-query PostgREST
    function handleRealtimeOrderChange(payload) {
        try {
            let orders = getOrders();
            const { eventType, new: newRecord, old: oldRecord } = payload;
            if (newRecord && newRecord.foto_evidence) delete newRecord.foto_evidence;
            let changed = false;

            if (eventType === 'INSERT' && newRecord && newRecord.no_wo) {
                const existingIdx = orders.findIndex(o => o.no_wo === newRecord.no_wo);
                if (existingIdx === -1) {
                    orders.unshift(newRecord);
                    changed = true;
                    notifyRolesOnOrderChange(newRecord, null, 'INSERT');
                } else {
                    const prev = orders[existingIdx];
                    orders[existingIdx] = newRecord;
                    changed = true;
                    notifyRolesOnOrderChange(newRecord, prev, 'UPDATE');
                }
            } else if (eventType === 'UPDATE' && newRecord && newRecord.no_wo) {
                const mut = window._recentOrderMutationMap && window._recentOrderMutationMap[String(newRecord.no_wo).trim()];
                if (mut && mut.status === 'WRITING') {
                    return;
                }
                const idx = orders.findIndex(o => o.no_wo === newRecord.no_wo);
                const prev = idx !== -1 ? orders[idx] : oldRecord;
                if (idx !== -1) {
                    orders[idx] = newRecord;
                } else {
                    orders.unshift(newRecord);
                }
                changed = true;
                notifyRolesOnOrderChange(newRecord, prev, 'UPDATE');
            } else if (eventType === 'DELETE' && oldRecord) {
                const targetWo = oldRecord.no_wo;
                const prevLen = orders.length;
                orders = orders.filter(o => o.no_wo !== targetWo);
                if (orders.length !== prevLen) {
                    changed = true;
                }
            }

            if (changed) {
                window.globalOrdersCache = orders;
                localStorage.setItem('lifting_orders', JSON.stringify(orders));
                updateNotificationBadge();
                
                // JANGAN re-render jika user sedang membuka modal / mengetik laporan
                if (currentTab !== 'order' && !isAnyModalOpen()) {
                    scheduleReRender(true);
                } else {
                    window._pendingReRender = true;
                }
            }
        } catch (err) {
            console.warn("Gagal memproses realtime order:", err);
        }
    }

    function openAssignedJobAlert(job) {
        const m = document.getElementById('assignedJobModal');
        if (!m || !job) return;
        const woEl = document.getElementById('assignModalWo');
        if (woEl) {
            woEl.innerText = job.no_wo || '';
            woEl.className = `font-mono ${getWoColorClass(job, 'text-cyan-700 font-black')}`;
        }
        document.getElementById('assignModalUnit').innerText = job.unit || '-';
        document.getElementById('assignModalDeskripsi').innerText = job.deskripsi || '-';
        document.getElementById('assignModalBtnDetail').onclick = () => {
            m.classList.add('hidden');
            viewJobDetail(job.no_wo);
        };
        m.classList.remove('hidden');
    }

    function handleRealtimeSettingsChange(payload) {
        try {
            if (payload.new && payload.new.id === 1) {
                localStorage.setItem('lifting_settings', JSON.stringify(payload.new));
                if (currentTab !== 'order' && !isAnyModalOpen()) renderApp(true);
                else window._pendingReRender = true;
            }
        } catch (e) {}
    }

    function handleRealtimeUsersChange(payload) {
        try {
            let users = getUsers();
            const safeNew = payload.new ? (() => { const c = { ...payload.new }; delete c.password_hash; return c; })() : null;
            if (payload.eventType === 'INSERT' && safeNew) {
                if (!users.some(u => u.nrp === safeNew.nrp)) {
                    users.push(safeNew);
                    localStorage.setItem('lifting_users', JSON.stringify(users));
                }
            } else if (payload.eventType === 'UPDATE' && safeNew) {
                const idx = users.findIndex(u => u.nrp === safeNew.nrp);
                if (idx !== -1) {
                    users[idx] = safeNew;
                    localStorage.setItem('lifting_users', JSON.stringify(users));
                }
            } else if (payload.eventType === 'DELETE' && payload.old) {
                users = users.filter(u => u.nrp !== payload.old.nrp);
                localStorage.setItem('lifting_users', JSON.stringify(users));
            }
            if (currentTab === 'master' && !isAnyModalOpen()) renderApp(true);
            else if (currentTab === 'master') window._pendingReRender = true;
        } catch (e) {}
    }

    function handleRealtimeMasterChange(payload) {
        try {
            if (payload.new && payload.new.id === 1) {
                const prevEnabled = typeof isP2hToolsEnabled === 'function' ? isP2hToolsEnabled() : true;
                const updatedMaster = { ...payload.new };
                const mergedColors = { ...(updatedMaster.perusahaan_colors || {}) };
                try {
                    const rawComps = JSON.parse(localStorage.getItem('lifting_raw_comp_status') || '[]');
                    if (Array.isArray(rawComps)) {
                        rawComps.forEach(row => {
                            const cName = row.nama_perusahaan || row.name;
                            const cColor = (row.warna_wo || 'BLUE').toUpperCase() === 'RED' ? 'merah' : 'biru';
                            if (cName) {
                                const norm = normalizeName(cName);
                                mergedColors[cName] = cColor;
                                mergedColors[norm] = cColor;
                            }
                        });
                    }
                } catch (e2) {}
                updatedMaster.perusahaan_colors = mergedColors;
                const rawIncomingP2h = updatedMaster.p2h_tools;
                const hasServerP2h = (Array.isArray(rawIncomingP2h) && rawIncomingP2h.length > 0)
                    || (rawIncomingP2h && typeof rawIncomingP2h === 'object' && !Array.isArray(rawIncomingP2h) && Object.keys(rawIncomingP2h).length > 0);
                if (hasServerP2h) {
                    updatedMaster.p2h_tools = normalizeP2hToolsMap(rawIncomingP2h);
                } else {
                    const prevMaster = getMasterData();
                    updatedMaster.p2h_tools = normalizeP2hToolsMap(prevMaster.p2h_tools);
                }
                localStorage.setItem('lifting_master_data', JSON.stringify(updatedMaster));
                const nextEnabled = typeof isP2hToolsEnabled === 'function' ? isP2hToolsEnabled(updatedMaster) : true;
                if (prevEnabled !== nextEnabled) {
                    if (!isAnyModalOpen()) renderApp(false);
                    else window._pendingReRender = true;
                } else if ((currentTab === 'master' || currentTab === 'p2h') && !isAnyModalOpen()) renderApp(true);
                else if (currentTab === 'master' || currentTab === 'p2h') window._pendingReRender = true;
            }
        } catch (e) {}
    }

    function handleRealtimeUnitStatusChange(payload) {
        try {
            const u = payload.new;
            if (u) {
                const uName = u.unit_code || u.unit_name || u.nama_unit || u.name;
                if (uName) {
                    const rawIsActive = u.is_active;
                    const isActive = (rawIsActive === true || rawIsActive === 'true' || rawIsActive === 1 || rawIsActive === '1');
                    const reason = isActive ? '' : (u.alasan_off || u.alasan || u.reason || 'Non-Aktif');
                    
                    let unitStatusMap = getUnitStatusMap();
                    unitStatusMap[uName] = {
                        status: isActive ? 'ACTIVE' : 'INACTIVE',
                        reason: reason,
                        updated_at: u.updated_at || new Date().toISOString()
                    };
                    const norm = normalizeUnitKey(uName);
                    unitStatusMap[norm] = unitStatusMap[uName];
                    localStorage.setItem('lifting_unit_status', JSON.stringify(unitStatusMap));

                    const m = getMasterData();
                    if (!m.unit_status_map) m.unit_status_map = {};
                    m.unit_status_map[uName] = unitStatusMap[uName];
                    m.unit_status_map[norm] = unitStatusMap[uName];
                    localStorage.setItem('lifting_master_data', JSON.stringify(m));

                    // Update juga rawSupabaseUnits
                    let rawUnits = [];
                    try { rawUnits = JSON.parse(localStorage.getItem('lifting_raw_unit_status')) || []; } catch(e) {}
                    const idx = rawUnits.findIndex(r => normalizeUnitKey(r.unit_code || r.unit_name || r.name) === norm);
                    if (idx !== -1) rawUnits[idx] = u; else rawUnits.push(u);
                    localStorage.setItem('lifting_raw_unit_status', JSON.stringify(rawUnits));

                    if (currentTab !== 'order' && !isAnyModalOpen()) {
                        renderApp(true);
                    } else {
                        window._pendingReRender = true;
                    }
                }
            }
        } catch (e) {}
    }

    let realtimeChannel = null;
    let realtimeReconnectTimer = null;

    function initSupabaseRealtime() {
        if (!supabaseClient || window._isWebSocketBlocked) {
            if (window._isWebSocketBlocked) {
                console.info("[Realtime] Running in Canvas sandbox: WebSocket disabled, HTTP sync active.");
            }
            return;
        }
        try {
            // Hindari inisialisasi ganda jika channel sudah aktif terhubung
            if (realtimeChannel && (realtimeChannel.state === 'joined' || realtimeChannel.state === 'joining')) {
                return;
            }
            if (realtimeChannel) {
                supabaseClient.removeChannel(realtimeChannel);
                realtimeChannel = null;
            }
            realtimeChannel = supabaseClient.channel('portal-lifting-realtime-all')
                .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, handleRealtimeOrderChange)
                .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, handleRealtimeSettingsChange)
                .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, handleRealtimeUsersChange)
                .on('postgres_changes', { event: '*', schema: 'public', table: 'master_data' }, handleRealtimeMasterChange)
                .on('postgres_changes', { event: '*', schema: 'public', table: 'unit_status' }, handleRealtimeUnitStatusChange)
                .on('postgres_changes', { event: '*', schema: 'public', table: 'p2h_logs' }, (payload) => {
                    if (typeof handleRealtimeP2hChange === 'function') handleRealtimeP2hChange(payload);
                })
                .on('postgres_changes', { event: '*', schema: 'public', table: 'company_status' }, (payload) => {
                    try {
                        const rec = payload.new;
                        if (rec && rec.nama_perusahaan) {
                            const norm = normalizeName(rec.nama_perusahaan);
                            const col = (rec.warna_wo || 'BLUE').toUpperCase() === 'RED' ? 'merah' : 'biru';
                            if (!window.companyColorMap) window.companyColorMap = {};
                            window.companyColorMap[norm] = col;
                            let m = getMasterData();
                            if (!m.perusahaan_colors) m.perusahaan_colors = {};
                            m.perusahaan_colors[rec.nama_perusahaan] = col;
                            m.perusahaan_colors[norm] = col;
                            localStorage.setItem('lifting_master_data', JSON.stringify(m));
                            if (currentTab !== 'order' && !isAnyModalOpen()) {
                                renderApp(true);
                            } else {
                                window._pendingReRender = true;
                            }
                        }
                    } catch(e) {}
                })
                .subscribe((status, err) => {
                    console.log("Supabase Realtime Status:", status);
                    // HANYA rekoneksi saat terjadi error nyata atau timeout jaringan di luar Canvas.
                    if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
                        realtimeChannel = null;
                        if (window._isWebSocketBlocked) return;
                        if (!realtimeReconnectTimer) {
                            realtimeReconnectTimer = setTimeout(() => {
                                realtimeReconnectTimer = null;
                                initSupabaseRealtime();
                            }, 5000);
                        }
                    }
                });
        } catch(e) {
            console.warn("Koneksi realtime Supabase:", e);
        }
    }

    function disconnectSupabaseRealtime() {
        try {
            if (realtimeReconnectTimer) {
                clearTimeout(realtimeReconnectTimer);
                realtimeReconnectTimer = null;
            }
            if (realtimeChannel && supabaseClient) {
                supabaseClient.removeChannel(realtimeChannel);
            }
        } catch (e) {}
        realtimeChannel = null;
    }

    // Aktifkan Realtime WebSocket hanya jika user sudah login dan bukan akun perusahaan merah (redirect)
    if (!window._isWebSocketBlocked) {
        try {
            const bootUser = JSON.parse(localStorage.getItem('lifting_user'));
            if (bootUser && !isRedCompanyUser(bootUser)) {
                initSupabaseRealtime();
            }
        } catch (e) {}
    }

    /* ========================================================
       KONFIGURASI HEMAT EGRESS SUPABASE (KOLOM EKSPLISIT, WINDOWED & DELTA SYNC)
       - Hanya menarik kolom yang dipakai UI (tanpa foto_evidence / kolom ekstra)
       - Initial load: 45 hari terakhir + semua order aktif
       - Background / Resume: Delta 3 hari terakhir + order aktif
       - Arsip lebih lama dari 45 hari ditarik on-demand saat filter tanggal mundur
       ======================================================== */
    const ORDER_SELECT_COLUMNS_BASE = [
        'no_wo', 'timestamp', 'kategori', 'nrp_pemohon', 'nama_pemohon',
        'perusahaan', 'departemen', 'section', 'no_wa', 'tgl_pelaksanaan',
        'jam_pelaksanaan', 'shift', 'durasi_request', 'lokasi_angkat',
        'lokasi_tujuan', 'deskripsi', 'status', 'gl', 'unit', 'operator',
        'rigger', 'rigger2', 'jam_start_aktual', 'jam_end_aktual',
        'durasi_aktual', 'final_inspeksi', 'alasan_telat', 'alasan_overtime'
    ].join(',');
    const ORDER_SELECT_COLUMNS_RENTAL = `${ORDER_SELECT_COLUMNS_BASE},berkas_pdf_url,berkas_pdf_name,berkas_pdf_uploaded_at`;
    const ORDER_SELECT_COLUMNS = `${ORDER_SELECT_COLUMNS_RENTAL},berkas_bc_pdf_url,berkas_bc_pdf_name,berkas_bc_pdf_uploaded_at`;
    let hasBerkasColumnsInDb = true;
    let hasBerkasBcColumnsInDb = true;

    function getOrderSelectColumns() {
        if (hasBerkasColumnsInDb && hasBerkasBcColumnsInDb) return ORDER_SELECT_COLUMNS;
        if (hasBerkasColumnsInDb) return ORDER_SELECT_COLUMNS_RENTAL;
        return ORDER_SELECT_COLUMNS_BASE;
    }
    const USER_SELECT_COLUMNS = 'nrp,nama_lengkap,jabatan,perusahaan,departemen,section,no_wa,role,status_akun';
    const UNIT_STATUS_SELECT_COLUMNS = 'unit_code,is_active,alasan_off,updated_at';
    const COMPANY_STATUS_SELECT_COLUMNS = 'id,nama_perusahaan,warna_wo';
    const ACTIVE_ORDER_STATUSES = ['OPEN', 'PENDING', 'ON PROGRESS', 'SCHEDULED', 'UNSCHEDULED'];
    const INITIAL_ORDER_WINDOW_DAYS = 45;
    const DELTA_ORDER_WINDOW_DAYS = 3;
    const STATIC_CACHE_TTL_MS = 30 * 60 * 1000; // 30 menit
    const UNIT_STATUS_TTL_MS = 15 * 60 * 1000;  // 15 menit
    const MANUAL_SYNC_COOLDOWN_MS = 15000;      // 15 detik

    let isFetchingSupabase = false;
    let lastManualSyncTs = 0;
    window._oldestLoadedOrderDate = null;

    function getPastDateISO(daysAgo) {
        const d = new Date();
        d.setDate(d.getDate() - daysAgo);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function isRealtimeConnected() {
        return !window._isWebSocketBlocked && !!(realtimeChannel && realtimeChannel.state === 'joined');
    }

    function isStaticCacheFresh(ttlMs = STATIC_CACHE_TTL_MS) {
        try {
            const ts = parseInt(localStorage.getItem('lifting_static_sync_ts') || '0', 10);
            if (!ts || (Date.now() - ts) > ttlMs) return false;
            const hasUsers = !!localStorage.getItem('lifting_users');
            const hasMaster = !!localStorage.getItem('lifting_master_data');
            const hasSettings = !!localStorage.getItem('lifting_settings');
            return hasUsers && hasMaster && hasSettings;
        } catch (e) { return false; }
    }

    function isUsersCacheFresh(ttlMs = STATIC_CACHE_TTL_MS) {
        try {
            const ts = parseInt(localStorage.getItem('lifting_users_sync_ts') || '0', 10);
            if (!ts || (Date.now() - ts) > ttlMs) return false;
            const parsed = JSON.parse(localStorage.getItem('lifting_users') || '[]');
            const minDefaultLen = typeof defaultUsers !== 'undefined' && Array.isArray(defaultUsers) ? defaultUsers.length : 4;
            return Array.isArray(parsed) && parsed.length > minDefaultLen;
        } catch (e) { return false; }
    }

    function isUnitStatusCacheFresh(ttlMs = UNIT_STATUS_TTL_MS) {
        try {
            const ts = parseInt(localStorage.getItem('lifting_unit_sync_ts') || '0', 10);
            if (!ts || (Date.now() - ts) > ttlMs) return false;
            return !!localStorage.getItem('lifting_raw_unit_status');
        } catch (e) { return false; }
    }

    function filterCleanOrders(list) {
        if (!Array.isArray(list)) return [];
        return list.filter(item => {
            if (!item || !item.no_wo) return false;
            if (item.foto_evidence) delete item.foto_evidence;
            const wo = String(item.no_wo || '').toUpperCase();
            const pemohon = String(item.nama_pemohon || '').toUpperCase();
            return !(wo === 'CT-20260917-18' || pemohon.includes('TOHA'));
        });
    }

    function mergeOrdersIntoCache(incomingOrders, options = {}) {
        const { replaceWindowFromDate = null, replaceActive = false, fetchStartedAt = 0 } = options;
        const incomingClean = filterCleanOrders(incomingOrders);
        const existing = Array.isArray(window.globalOrdersCache) && window.globalOrdersCache.length > 0
            ? window.globalOrdersCache
            : (() => {
                try { return JSON.parse(localStorage.getItem('lifting_orders') || '[]'); } catch(e) { return []; }
            })();
        const existingMap = new Map(existing.filter(o => o && o.no_wo).map(o => [String(o.no_wo).trim(), o]));
        const mutMap = window._recentOrderMutationMap || {};

        const resolvedIncoming = incomingClean.map(item => {
            const wo = String(item.no_wo).trim();
            const mut = mutMap[wo];
            if (mut && existingMap.has(wo) && (mut.status === 'WRITING' || (fetchStartedAt > 0 && mut.ts >= (fetchStartedAt - 1500)))) {
                return existingMap.get(wo);
            }
            return item;
        });
        const incomingMap = new Map(resolvedIncoming.map(o => [String(o.no_wo).trim(), o]));

        const keptExisting = existing.filter(item => {
            if (!item || !item.no_wo) return false;
            const wo = String(item.no_wo).trim();
            if (incomingMap.has(wo)) return false; // Akan diganti versi terbaru dari server (atau dipertahankan bila mutasi lokal baru)

            const mut = mutMap[wo];
            if (mut && (mut.status === 'WRITING' || (fetchStartedAt > 0 && mut.ts >= (fetchStartedAt - 1500)))) {
                return true;
            }

            if (replaceWindowFromDate) {
                const schedDate = getOrderScheduleDate(item);
                const createdDate = item.timestamp ? String(item.timestamp).substring(0, 10) : '';
                const inDateWindow = (schedDate && schedDate >= replaceWindowFromDate) || (createdDate && createdDate >= replaceWindowFromDate);
                const isActive = replaceActive && ACTIVE_ORDER_STATUSES.includes(String(item.status || '').toUpperCase());
                // Jika berada di window yang sedang di-sync tapi tidak ada lagi di server -> berarti sudah dihapus di server
                if (inDateWindow || isActive) return false;
            }
            return true;
        });

        const merged = [...resolvedIncoming, ...keptExisting];
        merged.sort((a, b) => {
            const ta = a.timestamp || '';
            const tb = b.timestamp || '';
            return tb.localeCompare(ta);
        });
        return merged;
    }

    /* ========================================================
       FUNGSI PENARIKAN DATA ORDER HEMAT EGRESS (WINDOWED / DELTA / ARCHIVE)
       ======================================================== */
    async function fetchOrdersWindowFromSupabase({ startDate = null, endDate = null, includeActive = true, userRole = null, userNrp = null } = {}) {
        let fetchedOrders = [];
        let querySucceeded = false;
        const pageSize = 1000;
        let from = 0;
        const safeNrpFilter = userNrp ? String(userNrp).replace(/["(),]/g, '').trim() : '';
        let orFilter = null;
        if (String(userRole || '').toUpperCase().trim() === 'USER' && safeNrpFilter && includeActive) {
            orFilter = `nrp_pemohon.eq.${safeNrpFilter},status.in.("OPEN","PENDING","ON PROGRESS","SCHEDULED","UNSCHEDULED")`;
        } else if (startDate && includeActive) {
            orFilter = `tgl_pelaksanaan.gte.${startDate},status.in.("OPEN","PENDING","ON PROGRESS","SCHEDULED","UNSCHEDULED")`;
        }

        // Metode 1: Penarikan bertahap dengan Supabase Client (.range())
        if (supabaseClient) {
            try {
                let useSimpleFallback = false;
                while (true) {
                    const selectCols = getOrderSelectColumns();
                    let query = supabaseClient
                        .from('orders')
                        .select(selectCols)
                        .order('timestamp', { ascending: false })
                        .range(from, from + pageSize - 1);

                    if (orFilter && !useSimpleFallback) {
                        query = query.or(orFilter);
                    } else {
                        if (startDate) query = query.gte('tgl_pelaksanaan', startDate);
                        if (endDate) query = query.lte('tgl_pelaksanaan', endDate);
                    }

                    const { data, error } = await query;
                    if (error) {
                        const errStr = String(error.message || error.code || error || '').toLowerCase();
                        // Fallback bertingkat jika kolom berkas_bc_pdf_* atau berkas_pdf_* belum ditambahkan via SQL
                        if (hasBerkasBcColumnsInDb && errStr.includes('berkas_bc_pdf')) {
                            console.warn("Kolom berkas_bc_pdf_* belum ada di Supabase, fallback ke kolom Rental.");
                            hasBerkasBcColumnsInDb = false;
                            continue;
                        }
                        if (hasBerkasColumnsInDb && errStr.includes('berkas_pdf')) {
                            console.warn("Kolom berkas_pdf_* belum ada di Supabase, fallback ke kolom dasar.");
                            hasBerkasColumnsInDb = false;
                            continue;
                        }
                        if ((hasBerkasBcColumnsInDb || hasBerkasColumnsInDb) && (errStr.includes('does not exist') || errStr.includes('42703') || errStr.includes('pgrst204'))) {
                            if (hasBerkasBcColumnsInDb) {
                                hasBerkasBcColumnsInDb = false;
                            } else {
                                hasBerkasColumnsInDb = false;
                            }
                            continue;
                        }
                        // Jika filter .or() ditolak skema DB, ulangi sekali dengan filter sederhana tgl_pelaksanaan
                        if (orFilter && !useSimpleFallback && from === 0) {
                            console.warn("Filter .or() ditolak, beralih ke filter tgl_pelaksanaan:", error.message || error);
                            useSimpleFallback = true;
                            continue;
                        }
                        console.warn("Error fetchOrdersWindow via SDK:", error.message || error);
                        break;
                    }
                    if (!Array.isArray(data)) break;
                    querySucceeded = true;
                    if (data.length === 0) break;
                    fetchedOrders.push(...data);
                    if (data.length < pageSize) break;
                    from += pageSize;
                }
            } catch(e) {
                console.warn("Gagal fetchOrdersWindow via SDK:", e);
            }
        }

        // Metode 2: Fallback REST API jika SDK tidak tersedia atau gagal
        if (!querySucceeded) {
            from = 0;
            let filterParams = '';
            if (orFilter) {
                filterParams = `&or=(${encodeURIComponent(orFilter)})`;
            } else {
                if (startDate) filterParams += `&tgl_pelaksanaan=gte.${encodeURIComponent(startDate)}`;
                if (endDate) filterParams += `&tgl_pelaksanaan=lte.${encodeURIComponent(endDate)}`;
            }
            while (true) {
                try {
                    const selectCols = getOrderSelectColumns();
                    const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?select=${selectCols}${filterParams}&order=timestamp.desc&limit=${pageSize}&offset=${from}`, {
                        headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
                    });
                    if (!res.ok) {
                        const errBody = await res.text().catch(() => '');
                        const lowerBody = errBody.toLowerCase();
                        if (hasBerkasBcColumnsInDb && lowerBody.includes('berkas_bc_pdf')) {
                            hasBerkasBcColumnsInDb = false;
                            continue;
                        }
                        if (hasBerkasColumnsInDb && lowerBody.includes('berkas_pdf')) {
                            hasBerkasColumnsInDb = false;
                            continue;
                        }
                        if ((hasBerkasBcColumnsInDb || hasBerkasColumnsInDb) && res.status === 400) {
                            if (hasBerkasBcColumnsInDb) hasBerkasBcColumnsInDb = false;
                            else hasBerkasColumnsInDb = false;
                            continue;
                        }
                        break;
                    }
                    const data = await res.json();
                    if (!Array.isArray(data)) break;
                    querySucceeded = true;
                    if (data.length === 0) break;
                    fetchedOrders.push(...data);
                    if (data.length < pageSize) break;
                    from += pageSize;
                } catch(e) {
                    console.warn("Gagal fetchOrdersWindow via REST:", e);
                    break;
                }
            }
        }

        return querySucceeded ? fetchedOrders : null;
    }

    // On-Demand Archive Loader: Tarik data lama HANYA saat user memilih filter tanggal sebelum batas cache
    async function ensureOrdersDateRangeLoaded(requestedStartDate) {
        if (!requestedStartDate || !SUPABASE_KEY || SUPABASE_KEY.includes('PASTE_KUNCI')) return;
        let currentUser = null;
        try { currentUser = JSON.parse(localStorage.getItem('lifting_user')); } catch(e) {}
        if (!currentUser || isRedCompanyUser(currentUser)) return;
        const currentOldest = window._oldestLoadedOrderDate || getPastDateISO(INITIAL_ORDER_WINDOW_DAYS);
        if (requestedStartDate >= currentOldest) return;

        try {
            showToast(`Memuat arsip order sejak ${requestedStartDate}...`, 'info');
            const archiveOrders = await fetchOrdersWindowFromSupabase({
                startDate: requestedStartDate,
                endDate: currentOldest,
                includeActive: false,
                userRole: currentUser.role,
                userNrp: currentUser.nrp
            });
            window._oldestLoadedOrderDate = requestedStartDate;
            if (Array.isArray(archiveOrders) && archiveOrders.length > 0) {
                const merged = mergeOrdersIntoCache(archiveOrders);
                window.globalOrdersCache = merged;
                saveOrders(merged);
                showToast(`${archiveOrders.length} data arsip berhasil dimuat.`, 'success');
                renderApp(true);
            }
        } catch (e) {
            console.warn("Gagal memuat arsip order:", e);
        }
    }

    function onDateFilterChange(inputId, resetPage = false) {
        if (resetPage) currentOrderPage = 1;
        const el = document.getElementById(inputId);
        const val = el ? el.value : '';
        renderApp(true);
        if (val) {
            ensureOrdersDateRangeLoaded(val);
        }
    }

    /* ========================================================
       SINKRONISASI DATA SUPABASE HEMAT EGRESS & BANDWIDTH
       - isManual: Klik tombol "Sync" (cooldown 15 dtk, tarik 45 hari + statis)
       - forceFull: Load awal aplikasi (tarik 45 hari + statis hanya jika TTL habis)
       - Background/resume: Hanya Delta 3 hari terakhir + order aktif
       ======================================================== */
    async function fetchFromSupabase(isManual = false, forceFull = false) {
        if (!SUPABASE_KEY || SUPABASE_KEY.includes('PASTE_KUNCI')) return;

        let currentUser = null;
        try { currentUser = JSON.parse(localStorage.getItem('lifting_user')); } catch(e) {}
        const currentRole = currentUser ? String(currentUser.role || '').toUpperCase().trim() : '';
        if (currentUser && isRedCompanyUser(currentUser)) return;

        const now = Date.now();
        if (isManual && (now - lastManualSyncTs < MANUAL_SYNC_COOLDOWN_MS)) {
            showToast("Data sudah terbaru (tunggu beberapa detik untuk sync ulang).", "info");
            return;
        }
        if (isFetchingSupabase) return;

        isFetchingSupabase = true;
        if (isManual) lastManualSyncTs = now;
        lastFetchTimestamp = now;

        const isLoggedIn = !!currentUser;
        const isPeRole = currentRole === 'PE';
        const isWindowFull = isManual || forceFull;
        const windowDays = isWindowFull ? INITIAL_ORDER_WINDOW_DAYS : DELTA_ORDER_WINDOW_DAYS;
        const windowStartDate = getPastDateISO(windowDays);

        const shouldFetchStatic = isLoggedIn ? (isManual || (forceFull && !isStaticCacheFresh())) : !isStaticCacheFresh();
        const shouldFetchUsers = isLoggedIn && !isPeRole && currentRole !== 'USER' && (isManual || !isUsersCacheFresh());
        const shouldFetchUnits = isLoggedIn && !isPeRole && (isManual || !isRealtimeConnected() || !isUnitStatusCacheFresh());
        const shouldFetchCompanyStatus = isLoggedIn && !isPeRole && shouldFetchStatic;

        try {
            const fetchStartedAt = Date.now();
            const [serverOrdersData, resSettings, resUsers, resMaster, resUnitStatus, resCompanyStatus] = await Promise.all([
                (isLoggedIn && !isPeRole) ? fetchOrdersWindowFromSupabase({ startDate: windowStartDate, includeActive: true, userRole: currentRole, userNrp: currentUser.nrp }) : Promise.resolve(null),
                shouldFetchStatic ? fetch(`${SUPABASE_URL}/rest/v1/settings?id=eq.1&select=*`, { headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` } }).catch(() => null) : Promise.resolve(null),
                shouldFetchUsers ? fetch(`${SUPABASE_URL}/rest/v1/users?select=${USER_SELECT_COLUMNS}`, { headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` } }).catch(() => null) : Promise.resolve(null),
                shouldFetchStatic ? fetch(`${SUPABASE_URL}/rest/v1/master_data?id=eq.1&select=*`, { headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` } }).catch(() => null) : Promise.resolve(null),
                shouldFetchUnits ? fetch(`${SUPABASE_URL}/rest/v1/unit_status?select=${UNIT_STATUS_SELECT_COLUMNS}`, { headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` } }).catch(() => null) : Promise.resolve(null),
                shouldFetchCompanyStatus ? fetch(`${SUPABASE_URL}/rest/v1/company_status?select=${COMPANY_STATUS_SELECT_COLUMNS}`, { headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` } }).catch(() => null) : Promise.resolve(null)
            ]);

            if (isLoggedIn && isWindowFull && (!window._oldestLoadedOrderDate || windowStartDate < window._oldestLoadedOrderDate)) {
                window._oldestLoadedOrderDate = windowStartDate;
            }

            let shouldRender = false;
            let p2hEnabledChanged = false;
            
            // 1. Sinkronisasi Data Order (Merge presisi per-window, tetap anti-zombie & simpan arsip lokal)
            if (Array.isArray(serverOrdersData)) {
                const prevOrders = window.globalOrdersCache || [];
                const mergedOrders = mergeOrdersIntoCache(serverOrdersData, {
                    replaceWindowFromDate: windowStartDate,
                    replaceActive: true,
                    fetchStartedAt
                });

                const currentStoredOrders = localStorage.getItem('lifting_orders') || '[]';
                const newOrdersSerialized = JSON.stringify(mergedOrders);

                if (currentStoredOrders !== newOrdersSerialized || window.globalOrdersCache.length !== mergedOrders.length) {
                    // Deteksi pekerjaan baru / perubahan penugasan hari ini saja
                    if (prevOrders.length > 0 && mergedOrders.length > 0) {
                        const prevMap = new Map(prevOrders.map(o => [String(o.no_wo || '').trim(), o]));
                        const todayShift = getShiftDateString();
                        const todayIso = new Date().toISOString().substring(0, 10);

                        const todayOrders = mergedOrders.filter(newRec => {
                            const sDate = getOrderScheduleDate(newRec);
                            const cDate = newRec.timestamp ? String(newRec.timestamp).substring(0, 10) : '';
                            return sDate === todayShift || sDate === todayIso || cDate === todayShift || cDate === todayIso;
                        });

                        let newInsertsToday = [];
                        todayOrders.forEach(newRec => {
                            const targetWo = String(newRec.no_wo || '').trim();
                            if (!targetWo) return;
                            const oldRec = prevMap.get(targetWo);
                            if (!oldRec) {
                                newInsertsToday.push(newRec);
                            } else if (oldRec.status !== newRec.status || oldRec.unit !== newRec.unit || oldRec.operator !== newRec.operator || oldRec.rigger !== newRec.rigger || oldRec.rigger2 !== newRec.rigger2) {
                                notifyRolesOnOrderChange(newRec, oldRec, 'UPDATE');
                            }
                        });

                        if (newInsertsToday.length > 3) {
                            const currentUser = JSON.parse(localStorage.getItem('lifting_user'));
                            const curRole = currentUser ? String(currentUser.role || '').toUpperCase().trim() : '';
                            if (curRole === 'ADMIN' || curRole === 'GL') {
                                const prefs = getNotificationPrefs();
                                if (prefs.order_masuk) {
                                    triggerAppNotification(
                                        "Orderan Baru Hari Ini",
                                        `Ada ${newInsertsToday.length} order baru hari ini yang siap divalidasi.`,
                                        'gl',
                                        newInsertsToday[0]
                                    );
                                }
                            }
                        } else {
                            newInsertsToday.forEach(newRec => {
                                notifyRolesOnOrderChange(newRec, null, 'INSERT');
                            });
                        }
                    }

                    window.globalOrdersCache = mergedOrders;
                    saveOrders(mergedOrders);
                    updateNotificationBadge();
                    shouldRender = true;
                } else if (!window.globalOrdersCache || window.globalOrdersCache.length === 0) {
                    window.globalOrdersCache = mergedOrders;
                }
            }

            // 2. Sinkronisasi Master Data, Settings, dan Users TERLEBIH DAHULU sebelum overlay Company Status
            if (resSettings && resSettings.ok) { const data = await resSettings.json(); if(data && data.length > 0) { let ds = JSON.stringify(data[0]); if(localStorage.getItem('lifting_settings') !== ds) { localStorage.setItem('lifting_settings', ds); shouldRender = true; } } }
            if (resUsers && resUsers.ok) {
                const data = await resUsers.json();
                if (Array.isArray(data) && data.length > 0) {
                    try { localStorage.setItem('lifting_users_sync_ts', String(Date.now())); } catch (e) {}
                    let ds = JSON.stringify(data);
                    if (localStorage.getItem('lifting_users') !== ds) {
                        localStorage.setItem('lifting_users', ds);
                        shouldRender = true;
                        if (currentTab === 'p2h' && typeof refreshP2hGlSelectOptions === 'function') {
                            refreshP2hGlSelectOptions();
                        }
                    }
                }
            }
            if (resMaster && resMaster.ok) {
                const data = await resMaster.json();
                if (data && data.length > 0) {
                    const incomingMaster = { ...data[0] };
                    const prevMaster = getMasterData();
                    // Pertahankan warna perusahaan terbaru dari company_status & daftar P2H tools jika belum ada di server
                    incomingMaster.perusahaan_colors = {
                        ...(incomingMaster.perusahaan_colors || {}),
                        ...(prevMaster.perusahaan_colors || {})
                    };
                    const rawIncomingP2h = incomingMaster.p2h_tools;
                    const hasServerP2h = (Array.isArray(rawIncomingP2h) && rawIncomingP2h.length > 0)
                        || (rawIncomingP2h && typeof rawIncomingP2h === 'object' && !Array.isArray(rawIncomingP2h) && Object.keys(rawIncomingP2h).length > 0);
                    incomingMaster.p2h_tools = hasServerP2h
                        ? normalizeP2hToolsMap(rawIncomingP2h)
                        : normalizeP2hToolsMap(prevMaster.p2h_tools);
                    const prevEnabled = typeof isP2hToolsEnabled === 'function' ? isP2hToolsEnabled(prevMaster) : true;
                    const nextEnabled = typeof isP2hToolsEnabled === 'function' ? isP2hToolsEnabled(incomingMaster) : true;
                    let ds = JSON.stringify(incomingMaster);
                    if (localStorage.getItem('lifting_master_data') !== ds) {
                        localStorage.setItem('lifting_master_data', ds);
                        shouldRender = true;
                        if (prevEnabled !== nextEnabled) p2hEnabledChanged = true;
                    }
                }
            }

            // 3. Sinkronisasi Warna Perusahaan dari tabel company_status (selalu menang di atas master_data)
            if (resCompanyStatus && resCompanyStatus.ok) {
                const compData = await resCompanyStatus.json();
                if (Array.isArray(compData) && compData.length > 0) {
                    const currentCompStr = localStorage.getItem('lifting_raw_comp_status') || '[]';
                    const newCompStr = JSON.stringify(compData);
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
                    if (currentCompStr !== newCompStr) {
                        localStorage.setItem('lifting_raw_comp_status', newCompStr);
                        shouldRender = true;
                    }
                }
            }

            if (isLoggedIn && shouldFetchStatic && ((resUsers && resUsers.ok) || (resMaster && resMaster.ok) || (resSettings && resSettings.ok))) {
                try { localStorage.setItem('lifting_static_sync_ts', String(Date.now())); } catch(e) {}
            }
            
            // Sinkronisasi Tabel unit_status
            if (resUnitStatus && resUnitStatus.ok) {
                try { localStorage.setItem('lifting_unit_sync_ts', String(Date.now())); } catch(e) {}
                const unitsData = await resUnitStatus.json();
                if (Array.isArray(unitsData) && unitsData.length > 0) {
                    const currentUnitsStr = localStorage.getItem('lifting_raw_unit_status') || '[]';
                    const newUnitsStr = JSON.stringify(unitsData);
                    if (currentUnitsStr !== newUnitsStr) {
                        localStorage.setItem('lifting_raw_unit_status', newUnitsStr);
                        window._rawSupabaseUnits = unitsData;
                        
                        let unitStatusMap = {};
                        try {
                            unitStatusMap = JSON.parse(localStorage.getItem('lifting_unit_status')) || {};
                        } catch(e) { unitStatusMap = {}; }

                        unitsData.forEach(u => {
                            const uName = u.unit_code || u.unit_name || u.nama_unit || u.name;
                            if (uName) {
                                const rawIsActive = u.is_active;
                                const isActive = (rawIsActive === true || rawIsActive === 'true' || rawIsActive === 1 || rawIsActive === '1');
                                const reason = isActive ? '' : (u.alasan_off || u.alasan || u.reason || 'Non-Aktif');
                                unitStatusMap[uName] = {
                                    status: isActive ? 'ACTIVE' : 'INACTIVE',
                                    reason: reason,
                                    updated_at: u.updated_at || new Date().toISOString()
                                };
                                const norm = normalizeUnitKey(uName);
                                unitStatusMap[norm] = unitStatusMap[uName];
                            }
                        });
                        localStorage.setItem('lifting_unit_status', JSON.stringify(unitStatusMap));
                        
                        const m = getMasterData();
                        m.unit_status_map = unitStatusMap;
                        localStorage.setItem('lifting_master_data', JSON.stringify(m));
                        shouldRender = true;
                    }
                }
            }

            if (isLoggedIn && ['ADMIN', 'GL', 'PE'].includes(currentRole) && typeof fetchP2hLogsForApproval === 'function') {
                fetchP2hLogsForApproval(isManual);
            }

            if(isManual) { 
                showToast("Data berhasil disinkronkan!", "success"); 
                scheduleReRender(false); 
            } else if(shouldRender) { 
                if (currentTab !== 'order' && !isAnyModalOpen()) {
                    scheduleReRender(!p2hEnabledChanged); 
                } else {
                    window._pendingReRender = true;
                }
            }
        } catch(e) {
            console.warn("Gagal mengambil data:", e);
        } finally {
            isFetchingSupabase = false;
        }
    }

    async function syncMasterToSupabase(data) {
        if (!SUPABASE_KEY || SUPABASE_KEY.includes('PASTE_KUNCI')) return;
        try {
            if (!data) return;
            const basePayload = {
                id: 1,
                perusahaan: data.perusahaan || [],
                departemen: data.departemen || [],
                section: data.section || [],
                unit_ct: data.unit_ct || [],
                unit_big_crane: data.unit_big_crane || [],
                unit_lowboy: data.unit_lowboy || [],
                gl: [],
                operator: [],
                rigger: [],
                perusahaan_colors: data.perusahaan_colors || {},
                unit_status_map: data.unit_status_map || {},
                updated_at: new Date().toISOString()
            };
            const fullPayload = {
                ...basePayload,
                p2h_tools: normalizeP2hToolsMap(data.p2h_tools)
            };
            if (supabaseClient) {
                const { error } = await supabaseClient.from('master_data').upsert(fullPayload, { onConflict: 'id' });
                if (error && String(error.message || '').toLowerCase().includes('p2h_tools')) {
                    await supabaseClient.from('master_data').upsert(basePayload, { onConflict: 'id' });
                }
            } else {
                const res = await fetch(`${SUPABASE_URL}/rest/v1/master_data?id=eq.1`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': SUPABASE_KEY,
                        'Authorization': `Bearer ${SUPABASE_KEY}`,
                        'Prefer': 'resolution=merge-duplicates'
                    },
                    body: JSON.stringify(fullPayload)
                });
                if (!res.ok) {
                    await fetch(`${SUPABASE_URL}/rest/v1/master_data?id=eq.1`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': SUPABASE_KEY,
                            'Authorization': `Bearer ${SUPABASE_KEY}`,
                            'Prefer': 'resolution=merge-duplicates'
                        },
                        body: JSON.stringify(basePayload)
                    });
                }
            }
        } catch (e) {}
    }

    function getOrders() { 
        if (Array.isArray(window.globalOrdersCache) && window.globalOrdersCache.length > 0) {
            return window.globalOrdersCache.filter(o => {
                let wo = String(o.no_wo || '').toUpperCase();
                let pemohon = String(o.nama_pemohon || '').toUpperCase();
                return !(wo === 'CT-20260917-18' || pemohon.includes('TOHA'));
            });
        }
        let raw = localStorage.getItem('lifting_orders');
        let orders = [];
        try { orders = Array.isArray(JSON.parse(raw)) ? JSON.parse(raw) : []; } catch(e) { orders = []; }
        orders = orders.filter(o => {
            let wo = String(o.no_wo || '').toUpperCase();
            let pemohon = String(o.nama_pemohon || '').toUpperCase();
            return !(wo === 'CT-20260917-18' || pemohon.includes('TOHA'));
        });
        window.globalOrdersCache = orders;
        return orders; 
    }
    function saveOrders(orders) { 
        window.globalOrdersCache = orders;
        try {
            localStorage.setItem('lifting_orders', JSON.stringify(orders)); 
        } catch(e) {
            // Jika memori localStorage HP mendekati batas kuota, amankan dengan memotong cache lokal riwayat lama
            try {
                const trimmed = orders.slice(0, 800);
                localStorage.setItem('lifting_orders', JSON.stringify(trimmed));
            } catch(e2) {}
        }
    }

    function clearOrderSearch() {
        orderSearchQuery = '';
        currentOrderPage = 1;
        renderApp(true);
    }

    function executeOrderSearch() {
        const input = document.getElementById('orderSearchInput');
        if (input) {
            orderSearchQuery = input.value.trim();
            currentOrderPage = 1;
            renderApp(true);
        }
    }

    function handleSort(col) {
        if (sortColumn === col) {
            if (sortDirection === 'asc') sortDirection = 'desc';
            else if (sortDirection === 'desc') { sortColumn = null; sortDirection = null; }
            else sortDirection = 'asc';
        } else {
            sortColumn = col;
            sortDirection = 'asc';
        }
        renderApp(true);
    }

    function getSortIcon(col) {
        if (sortColumn !== col) return '<i class="fa-solid fa-sort text-slate-300 ml-1 text-[8px]"></i>';
        if (sortDirection === 'asc') return '<i class="fa-solid fa-sort-up text-cyan-600 ml-1 text-[8px]"></i>';
        if (sortDirection === 'desc') return '<i class="fa-solid fa-sort-down text-cyan-600 ml-1 text-[8px]"></i>';
        return '<i class="fa-solid fa-sort text-slate-300 ml-1 text-[8px]"></i>';
    }

    function resetMonitoringFilter() {
        const isRekapanTab = ['rekapan_rental', 'rekapan_bigcrane'].includes(currentTab);
        const defRange = isRekapanTab
            ? (typeof getMonthRangeFirstToLast === 'function' ? getMonthRangeFirstToLast() : getWeekRangeSundayToSaturday())
            : (currentTab === 'riwayat_selesai' ? getWeekRangeSundayToSaturday() : { start: '', end: '' });
        const elStart = document.getElementById('filter_tgl_mulai');
        const elEnd = document.getElementById('filter_tgl_selesai');
        if (elStart) elStart.value = defRange.start;
        if (elEnd) elEnd.value = defRange.end;
        const elShift = document.getElementById('filter_shift');
        if (elShift) elShift.value = 'ALL';
        const elCat = document.getElementById('filter_admin_kategori');
        if (elCat) elCat.value = 'ALL';
        orderSearchQuery = '';
        const elSearch = document.getElementById('orderSearchInput');
        if (elSearch) elSearch.value = '';
        sortColumn = null;
        sortDirection = null;
        currentOrderPage = 1;
        renderApp(true);
    }

    function resetDashFilter() {
        const defWeek = getWeekRangeSundayToSaturday();
        const elStart = document.getElementById('dash_tgl_mulai');
        const elEnd = document.getElementById('dash_tgl_selesai');
        if (elStart) elStart.value = defWeek.start;
        if (elEnd) elEnd.value = defWeek.end;
        const elShift = document.getElementById('dash_shift');
        if (elShift) elShift.value = 'ALL';
        const elUnit = document.getElementById('dash_unit');
        if (elUnit) elUnit.value = 'ALL';
        renderApp(true);
    }

    function resetMpDateFilter() {
        const shiftDate = getShiftDateString();
        const elStart = document.getElementById('mp_filter_mulai');
        const elEnd = document.getElementById('mp_filter_selesai');
        if (elStart) elStart.value = shiftDate;
        if (elEnd) elEnd.value = shiftDate;
        const elUnit = document.getElementById('mp_filter_unit');
        if (elUnit) elUnit.value = 'ALL';
        renderApp(true);
    }
    
    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `fixed top-3 right-3 z-[250] px-3.5 py-2 rounded-lg shadow-xl text-white text-xs font-semibold transition-all duration-300 flex items-center gap-2 ${type === 'success' ? 'bg-emerald-600' : 'bg-red-600'}`;
        toast.innerHTML = `<i class="fa-solid ${type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'}"></i><span>${escapeHtml(message)}</span>`;
        document.body.appendChild(toast);
        setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, 3000);
    }

    function togglePassword(inputId, iconId) {
        let input = document.getElementById(inputId);
        let icon = document.getElementById(iconId);
        if (input.type === "password") { input.type = "text"; icon.classList.replace('fa-eye', 'fa-eye-slash'); } 
        else { input.type = "password"; icon.classList.replace('fa-eye-slash', 'fa-eye'); }
    }

    function copyText(text, label) {
        const el = document.createElement('textarea');
        el.value = text; el.setAttribute('readonly', ''); el.style.position = 'absolute'; el.style.left = '-9999px';
        document.body.appendChild(el); el.select();
        try { 
            document.execCommand('copy'); 
            showToast(label === 'Laporan' ? 'Laporan berhasil disalin!' : label + ' disalin!'); 
        } catch (err) { 
            showToast('Gagal menyalin', 'error'); 
        }
        document.body.removeChild(el);
    }

    function openImageViewer(src) {
        const modal = document.getElementById('imageViewerModal');
        const img = document.getElementById('viewerImage');
        if (modal && img) {
            img.src = src;
            modal.classList.remove('hidden');
        }
    }

    function updateShiftField() {
        const jamEl = document.getElementById('req_jam');
        const shiftEl = document.getElementById('req_shift');
        if (!jamEl || !shiftEl) return;
        const val = jamEl.value;
        if (!val) return;
        const h = parseInt(val.split(':')[0], 10);
        shiftEl.value = (h >= 5 && h < 17) ? 'Shift 1' : 'Shift 2';
    }

    function copyJobToWA(wo, forceDetail = false) {
        let job = getOrders().find(j => j.no_wo === wo);
        if(!job) return;
        
        let currentUser = JSON.parse(localStorage.getItem('lifting_user'));
        let waText = '';
        
        let statusEmoji = job.status || '-';
        if (job.status === 'COMPLETED') statusEmoji += ' ✅';
        else if (job.status === 'PENDING') statusEmoji += ' ⏸️';
        else if (job.status === 'CANCELED') statusEmoji += ' ❌';
        else if (job.status === 'ON PROGRESS') statusEmoji += ' 🔄';
        else if (job.status === 'OPEN') statusEmoji += ' 🟦';
        
        let unitText = job.kategori || '-';
        if (job.unit) unitText += ` (${job.unit})`;

        let detailFormat = `*DETAIL JOB LIFTING*
- *NO WO :* ${job.no_wo || '-'}
- *ORDER UNIT :* ${unitText}
- *STATUS :* ${statusEmoji}
- *PEMOHON :* ${job.nama_pemohon || '-'}
- *PERUSAHAAN :* ${job.perusahaan || '-'}
- *DEPARTEMEN :* ${job.departemen || '-'}
- *SECTION :* ${job.section || '-'}
- *KONTAK WA :* ${job.no_wa || '-'}
- *TGL EKSEKUSI :* ${formatDisplayDate(job.tgl_pelaksanaan)}
- *JAM EKSEKUSI :* ${job.jam_pelaksanaan || '-'}
- *DURASI JOB :* ${job.durasi_request || '-'}
- *LOKASI ANGKAT/ANGKUT :* ${job.lokasi_angkat || '-'}
- *LOKASI TUJUAN :* ${job.lokasi_tujuan || '-'}
- *DESKRIPSI PEKERJAAN :* ${job.deskripsi || '-'}`;

        let telatClean = cleanKendalaText(job.alasan_telat || '');
        let overClean = cleanKendalaText(job.alasan_overtime || '');
        let kendalaStr = '';
        if (telatClean && overClean) kendalaStr = `${telatClean} | ${overClean}`;
        else if (telatClean) kendalaStr = telatClean;
        else if (overClean) kendalaStr = overClean;
        else kendalaStr = '-';

        let mpFormat = `*PELAPORAN PROGRES JOB LIFTING*
- *NO WO :* ${job.no_wo || '-'}
- *STATUS :* ${statusEmoji}
- *NAMA JOB :* ${job.deskripsi || '-'}
- *JAM START :* ${job.jam_start_aktual || '-'}
- *JAM FINISH :* ${job.jam_end_aktual || '-'}
- *NO. UNIT :* ${job.unit || '-'}
- *NAMA OPERATOR :* ${job.operator || '-'}
- *NAMA RIGGER :* ${job.rigger || '-'}${job.rigger2 ? ', ' + job.rigger2 : ''}
- *FINAL INSPEKSI :* ${job.final_inspeksi || '-'}
- *KENDALA :* ${kendalaStr}`;

        if (forceDetail || (currentUser && currentUser.role === 'USER') || job.status === 'SCHEDULED' || job.status === 'UNSCHEDULED' || job.status === 'OPEN') {
            waText = detailFormat;
        } else {
            waText = mpFormat; 
        }
        copyText(waText, 'Laporan');
    }

    function generateWO(kategori, extraWoList = []) {
        const date = new Date();
        const yyyy = date.getFullYear(); const mm = String(date.getMonth() + 1).padStart(2, '0'); const dd = String(date.getDate()).padStart(2, '0');
        let prefix = kategori === 'Big Crane' ? 'BC-' : (kategori === 'Lowboy' ? 'LB-' : 'CT-');
        const datePrefix = `${prefix}${yyyy}${mm}${dd}-`;
        
        let maxNumber = 0;
        const allWos = [
            ...getOrders().map(j => j.no_wo),
            ...extraWoList
        ];
        allWos.forEach(wo => {
            if (wo && String(wo).startsWith(datePrefix)) {
                const parts = String(wo).split('-');
                if (parts.length >= 3) {
                    const cleanNumStr = parts[2].split('-P')[0].split('-L')[0];
                    const num = parseInt(cleanNumStr, 10);
                    if (!isNaN(num) && num > maxNumber) maxNumber = num;
                }
            }
        });
        return `${datePrefix}${maxNumber + 1}`;
    }

    // Penarikan nomor urut WO langsung dari server Supabase agar tidak bentrok walau cache HP kosong
    async function generateSafeWO(kategori) {
        const date = new Date();
        const yyyy = date.getFullYear(); const mm = String(date.getMonth() + 1).padStart(2, '0'); const dd = String(date.getDate()).padStart(2, '0');
        let prefix = kategori === 'Big Crane' ? 'BC-' : (kategori === 'Lowboy' ? 'LB-' : 'CT-');
        const datePrefix = `${prefix}${yyyy}${mm}${dd}-`;
        let serverWos = [];

        if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
            try {
                if (supabaseClient) {
                    const { data } = await supabaseClient
                        .from('orders')
                        .select('no_wo')
                        .ilike('no_wo', `${datePrefix}%`);
                    if (Array.isArray(data)) {
                        serverWos = data.map(r => r.no_wo);
                    }
                } else {
                    const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?select=no_wo&no_wo=ilike.${encodeURIComponent(datePrefix + '*')}`, {
                        headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
                    });
                    if (res.ok) {
                        const data = await res.json();
                        if (Array.isArray(data)) serverWos = data.map(r => r.no_wo);
                    }
                }
            } catch (e) {
                console.warn("Gagal cek nomor WO terakhir dari server, menggunakan cache lokal:", e);
            }
        }
        return generateWO(kategori, serverWos);
    }

    function showSuccessAnim(type, title, msg) {
        const m = document.getElementById('successModal');
        const icon = document.getElementById('successIcon');
        document.getElementById('successTitle').innerText = title;
        document.getElementById('successMessage').innerText = msg;
        
        if (type === 'check') {
            icon.className = "w-16 h-16 rounded-full flex items-center justify-center text-3xl mb-3 text-white bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]";
            icon.innerHTML = '<i class="fa-solid fa-check"></i>';
        } else if (type === 'thumb') {
            icon.className = "w-16 h-16 rounded-full flex items-center justify-center text-3xl mb-3 text-white bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.5)]";
            icon.innerHTML = '<i class="fa-solid fa-thumbs-up"></i>';
        }
        
        m.classList.remove('hidden');
        setTimeout(() => { m.classList.add('hidden'); }, 2500);
    }

    function getMpDashboardView() {
        return `
        <div class="max-w-md w-full mx-auto pt-6 pb-8 px-4 flex flex-col items-center justify-center min-h-[60vh] text-center">
            <div class="w-16 h-16 bg-cyan-50 border border-cyan-200 text-cyan-600 rounded-2xl flex items-center justify-center text-2xl mb-4 shadow-xs">
                <i class="fa-solid fa-chart-pie"></i>
            </div>
            <h2 class="text-sm sm:text-base font-bold text-slate-800 tracking-tight uppercase">Dashboard Manpower</h2>
            <p class="text-xs text-slate-500 font-medium mt-1.5 max-w-xs leading-relaxed">
                Ringkasan performa jam kerja dan statistik operasional lapangan segera hadir.
            </p>
            <div class="mt-4 px-3 py-1 bg-cyan-50 border border-cyan-200 rounded-full text-[10px] font-bold text-cyan-700 shadow-2xs">
                <i class="fa-solid fa-clock-rotate-left mr-1"></i> Segera Hadir
            </div>
        </div>`;
    }

