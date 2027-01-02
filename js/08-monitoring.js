    function openUnitStatusModal(unitName) {
        const uStatus = getUnitStatus(unitName);
        document.getElementById('unitStatusModalTitle').innerText = `Status Unit: ${unitName}`;
        document.getElementById('targetUnitName').value = unitName;
        document.getElementById('unitStatusSelect').value = uStatus.status || 'ACTIVE';
        document.getElementById('unitStatusReason').value = uStatus.reason || '';
        toggleUnitReasonField();
        document.getElementById('unitStatusModal').classList.remove('hidden');
    }

    function toggleUnitReasonField() {
        const status = document.getElementById('unitStatusSelect')?.value;
        const wrapper = document.getElementById('unitReasonWrapper');
        if (wrapper) {
            if (status === 'INACTIVE') {
                wrapper.classList.remove('hidden');
            } else {
                wrapper.classList.add('hidden');
            }
        }
    }

    async function submitUnitStatusChange(e) {
        e.preventDefault();
        const unitName = document.getElementById('targetUnitName').value;
        const status = document.getElementById('unitStatusSelect').value;
        const reason = document.getElementById('unitStatusReason').value.trim();

        if (status === 'INACTIVE' && !reason) {
            return showToast('Mohon isi keterangan alasan non-aktif!', 'error');
        }

        const submitBtn = e.target.querySelector('button[type="submit"]');
        const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Menyimpan...';
        }

        try {
            const success = await saveUnitStatus(unitName, status, reason);
            if (success) {
                showToast(`Status unit ${unitName} berhasil tersimpan di Supabase!`, 'success');
            } else {
                showToast(`Gagal memperbarui ke Supabase. Periksa koneksi jaringan.`, 'error');
            }
        } catch(err) {
            console.error("Gagal simpan status unit:", err);
            showToast(`Gagal menyimpan ke Supabase: ${err.message || 'Error'}`, 'error');
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnHtml;
            }
            document.getElementById('unitStatusModal').classList.add('hidden');
            renderApp(true);
        }
    }

    window._futureJobsExpanded = window._futureJobsExpanded === true;

    function toggleFutureJobsPanel(forceState) {
        const next = typeof forceState === 'boolean' ? forceState : !window._futureJobsExpanded;
        window._futureJobsExpanded = next;
        const bodyEl = document.getElementById('futureJobsCollapseBody');
        const lblEl = document.getElementById('futureJobsToggleLabel');
        const chevEl = document.getElementById('futureJobsChevron');
        const btnEl = document.getElementById('btnToggleFutureJobs');
        if (bodyEl) bodyEl.classList.toggle('is-open', next);
        if (lblEl) lblEl.textContent = next ? 'Sembunyikan' : 'Lihat selengkapnya';
        if (chevEl) chevEl.classList.toggle('rotate-180', next);
        if (btnEl) btnEl.setAttribute('aria-expanded', next ? 'true' : 'false');
    }

    function computeInitialOrderStatus(job) {
        if (!job) return 'SCHEDULED';
        const cat = String(job.kategori || '').trim();
        const tgl = String(job.tgl_pelaksanaan || '').trim();
        const jam = String(job.jam_pelaksanaan || '').trim();
        if (!tgl) return 'SCHEDULED';

        const createdDate = job.timestamp ? new Date(job.timestamp) : new Date();
        const refNow = isNaN(createdDate.getTime()) ? new Date() : createdDate;

        if (cat === 'Big Crane') {
            const reqDate = new Date(`${tgl}T00:00:00`);
            const refDay = new Date(refNow.getTime());
            refDay.setHours(0, 0, 0, 0);
            const diffDays = (reqDate - refDay) / (1000 * 60 * 60 * 24);
            return diffDays < 3 ? 'UNSCHEDULED' : 'SCHEDULED';
        }
        if (cat === 'Crane Truck' && jam) {
            const reqTime = new Date(`${tgl}T${jam}:00`);
            if (!isNaN(reqTime.getTime())) {
                const diffHours = (reqTime - refNow) / (1000 * 60 * 60);
                return diffHours < 4 ? 'UNSCHEDULED' : 'SCHEDULED';
            }
        }
        return 'SCHEDULED';
    }

    function openAdminStatusModal(wo) {
        const curUser = JSON.parse(localStorage.getItem('lifting_user')) || {};
        if (String(curUser.role || '').toUpperCase().trim() !== 'ADMIN') {
            return showToast('Fitur ubah status & reset job hanya untuk Admin.', 'error');
        }
        const job = getOrders().find(j => j.no_wo === wo);
        if (!job) return showToast('Order tidak ditemukan.', 'error');

        const safeWo = escapeHtml(job.no_wo);
        const curStatus = String(job.status || '').toUpperCase().trim();
        if (curStatus === 'SCHEDULED' || curStatus === 'UNSCHEDULED') {
            return showToast('Job sudah berada pada status awal.', 'info');
        }
        const initialStatus = computeInitialOrderStatus(job);

        const contentEl = document.getElementById('adminStatusContent');
        if (!contentEl) return;

        contentEl.innerHTML = `
            <div class="space-y-3">
                <div class="bg-cyan-50/70 border border-cyan-200 rounded-md p-2.5 text-[10px]">
                    <div class="flex items-center justify-between gap-2">
                        <span class="font-mono font-bold text-cyan-800">${safeWo}</span>
                        <span class="bg-white border border-cyan-200 text-cyan-700 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase">${escapeHtml(job.kategori || '-')}</span>
                    </div>
                    <div class="text-slate-700 font-semibold mt-1 truncate uppercase">${escapeHtml(job.nama_pemohon || '-')}</div>
                    <div class="text-slate-500 mt-0.5">Status saat ini: <strong class="text-slate-800">${escapeHtml(curStatus || '-')}</strong></div>
                </div>

                <div class="bg-amber-50 border border-amber-200 rounded-md p-2.5 space-y-2">
                    <div class="text-[10px] font-bold text-amber-900 flex items-center gap-1.5">
                        <i class="fa-solid fa-rotate-left text-amber-600"></i>
                        <span>Reset Job (Salah Plotting)</span>
                    </div>
                    <p class="text-[9px] text-amber-800 leading-snug">
                        Mengembalikan job ke orderan awal berstatus <strong>${initialStatus}</strong> tanpa penugasan (GL, Unit, Operator, Rigger, dan waktu/kendala lapangan akan dikosongkan).
                    </p>
                    <button type="button" id="btnResetJobInitial" onclick="confirmResetJobToInitial('${escapeJsAttr(job.no_wo)}')" class="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-2 px-3 rounded-md text-[10px] shadow-xs cursor-pointer transition-colors flex items-center justify-center gap-1.5">
                        <i class="fa-solid fa-rotate-left"></i>
                        <span>Reset Job ke Awal (&rarr; ${initialStatus})</span>
                    </button>
                </div>
            </div>
        `;
        document.getElementById('adminStatusModal')?.classList.remove('hidden');
    }

    async function persistAdminOrderChange(woOrOrderObj, partialFields = null) {
        if (typeof SUPABASE_KEY === 'undefined' || !SUPABASE_KEY || SUPABASE_KEY.includes('PASTE_KUNCI')) {
            return { ok: true, skipped: true };
        }
        const targetWo = String(typeof woOrOrderObj === 'string' ? woOrOrderObj : (woOrOrderObj && woOrOrderObj.no_wo) || '').trim();
        if (!targetWo) return { ok: false, message: 'Nomor WO tidak valid.' };

        let payload = {};
        if (partialFields && typeof partialFields === 'object') {
            payload = { ...partialFields };
        } else if (woOrOrderObj && typeof woOrOrderObj === 'object') {
            payload = typeof sanitizeOrderForSupabase === 'function' ? sanitizeOrderForSupabase(woOrOrderObj) : { ...woOrOrderObj };
        }
        delete payload.no_wo;
        if ('berkas_pdf_uploaded_at' in payload && payload.berkas_pdf_uploaded_at === '') payload.berkas_pdf_uploaded_at = null;
        if ('berkas_bc_pdf_uploaded_at' in payload && payload.berkas_bc_pdf_uploaded_at === '') payload.berkas_bc_pdf_uploaded_at = null;

        if (typeof markOrderRecentlyMutated === 'function') markOrderRecentlyMutated(targetWo, 'WRITING');

        try {
            let lastErrMsg = '';
            if (typeof supabaseClient !== 'undefined' && supabaseClient) {
                const { data, error } = await supabaseClient
                    .from('orders')
                    .update(payload)
                    .eq('no_wo', targetWo)
                    .select('no_wo,status');
                if (!error && Array.isArray(data) && data.length > 0) {
                    if (typeof markOrderRecentlyMutated === 'function') markOrderRecentlyMutated(targetWo, 'SAVED');
                    return { ok: true, row: data[0] };
                }
                if (error) lastErrMsg = error.message || error.code || 'Supabase update error';
                else lastErrMsg = 'Data order tidak ditemukan atau ditolak server.';
            }

            // Fallback direct REST PATCH dengan return=representation untuk memastikan baris benar-benar berubah
            const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?no_wo=eq.${encodeURIComponent(targetWo)}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': SUPABASE_KEY,
                    'Authorization': `Bearer ${SUPABASE_KEY}`,
                    'Prefer': 'return=representation'
                },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                const rows = await res.json().catch(() => []);
                if (Array.isArray(rows) && rows.length > 0) {
                    if (typeof markOrderRecentlyMutated === 'function') markOrderRecentlyMutated(targetWo, 'SAVED');
                    return { ok: true, row: rows[0] };
                }
                lastErrMsg = 'Tidak ada baris order yang diperbarui di server.';
            } else {
                const errJson = await res.json().catch(() => ({}));
                lastErrMsg = errJson.message || errJson.details || `HTTP ${res.status}`;
            }

            if (typeof markOrderRecentlyMutated === 'function') markOrderRecentlyMutated(targetWo, 'ERROR');
            console.warn('Gagal update status order ke Supabase:', lastErrMsg);
            return { ok: false, message: lastErrMsg };
        } catch (err) {
            if (typeof markOrderRecentlyMutated === 'function') markOrderRecentlyMutated(targetWo, 'ERROR');
            console.warn('Gagal update status order ke Supabase:', err);
            return { ok: false, message: (err && err.message) || 'Koneksi ke server terputus.' };
        }
    }

    function confirmResetJobToInitial(wo) {
        const curUser = JSON.parse(localStorage.getItem('lifting_user')) || {};
        if (String(curUser.role || '').toUpperCase().trim() !== 'ADMIN') {
            return showToast('Fitur reset job hanya untuk Admin.', 'error');
        }
        const job = getOrders().find(j => j.no_wo === wo);
        if (!job) return;
        const initialStatus = computeInitialOrderStatus(job);
        const msg = `Reset order ${wo} kembali ke status awal (${initialStatus})? Semua penugasan (GL, Unit, Operator, Rigger) dan data progres lapangan akan dikosongkan.`;
        if (typeof openCustomConfirm === 'function') {
            openCustomConfirm('Reset Job?', msg, () => executeResetJobToInitial(wo));
        } else if (confirm(msg)) {
            executeResetJobToInitial(wo);
        }
    }

    async function executeResetJobToInitial(wo) {
        const curUser = JSON.parse(localStorage.getItem('lifting_user')) || {};
        if (String(curUser.role || '').toUpperCase().trim() !== 'ADMIN') {
            return showToast('Fitur reset job hanya untuk Admin.', 'error');
        }
        const jobs = getOrders();
        const idx = jobs.findIndex(j => j.no_wo === wo);
        if (idx === -1) return;

        const prevJob = { ...jobs[idx] };
        const initialStatus = computeInitialOrderStatus(jobs[idx]);
        const resetFields = {
            status: initialStatus,
            gl: '',
            unit: '',
            operator: '',
            rigger: '',
            rigger2: '',
            jam_start_aktual: '',
            jam_end_aktual: '',
            durasi_aktual: '',
            final_inspeksi: '',
            alasan_telat: '',
            alasan_overtime: ''
        };

        const btn = document.getElementById('btnResetJobInitial');
        const origBtnHtml = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>Menyimpan...</span>';
        }

        try {
            Object.assign(jobs[idx], resetFields);
            window.globalOrdersCache = jobs;
            saveOrders(jobs);

            const persistRes = await persistAdminOrderChange(wo, resetFields);
            if (persistRes && persistRes.ok === false) {
                const rollbackJobs = getOrders();
                const rIdx = rollbackJobs.findIndex(j => j.no_wo === wo);
                if (rIdx !== -1) {
                    rollbackJobs[rIdx] = prevJob;
                    window.globalOrdersCache = rollbackJobs;
                    saveOrders(rollbackJobs);
                }
                showToast(`Gagal menyimpan Reset Job ke server: ${persistRes.message || 'Coba lagi'}`, 'error');
                renderApp(true);
                return;
            }

            document.getElementById('adminStatusModal')?.classList.add('hidden');
            showToast(`Job ${wo} berhasil di-reset ke status awal (${initialStatus}) tanpa penugasan!`, 'success');
            if (typeof updateNotificationBadge === 'function') updateNotificationBadge();
            renderApp(true);
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = origBtnHtml;
            }
        }
    }

    function getMonitoringView(viewMode = 'all') {
        let currentUser = JSON.parse(localStorage.getItem('lifting_user'));
        let jobs = getOrders();
        const isRekapan = (viewMode === 'rekapan_rental' || viewMode === 'rekapan_bigcrane');
        const isRiwayat = (viewMode === 'riwayat_selesai');
        const showAktualCols = (isRiwayat || isRekapan);
        const isAdminRole = String((currentUser && currentUser.role) || '').toUpperCase().trim() === 'ADMIN';
        
        if (currentUser.role === 'ADMIN' || currentUser.role === 'GL') {
            if (viewMode === 'all') {
                // Job yang belum selesai tetap di Data Order; jika COMPLETED / CANCELED otomatis masuk Riwayat Selesai
                jobs = jobs.filter(j => !['COMPLETED', 'CANCELED'].includes(String(j.status || '').toUpperCase()));
            } else if (isRiwayat) {
                jobs = jobs.filter(j => ['COMPLETED', 'CANCELED'].includes(String(j.status || '').toUpperCase()));
            } else if (viewMode === 'rekapan_rental') {
                jobs = jobs.filter(j => String(j.status || '').toUpperCase() === 'COMPLETED' && getCompanyWoColor(j) === 'merah');
            } else if (viewMode === 'rekapan_bigcrane') {
                jobs = jobs.filter(j => String(j.status || '').toUpperCase() === 'COMPLETED' && (String(j.no_wo || '').toUpperCase().startsWith('BC') || j.kategori === 'Big Crane'));
            }

            const isSwitchingTab = (window._resetMonitoringFiltersOnce === true);
            if (isSwitchingTab) window._resetMonitoringFiltersOnce = false;
            const defaultRange = isRekapan
                ? (typeof getMonthRangeFirstToLast === 'function' ? getMonthRangeFirstToLast() : getWeekRangeSundayToSaturday())
                : (isRiwayat ? getWeekRangeSundayToSaturday() : { start: '', end: '' });
            const hasDomDate = !isSwitchingTab && !!document.getElementById('filter_tgl_mulai') && !!document.getElementById('filter_tgl_selesai');
            let tglMulai = hasDomDate ? document.getElementById('filter_tgl_mulai').value : defaultRange.start;
            let tglSelesai = hasDomDate ? document.getElementById('filter_tgl_selesai').value : defaultRange.end;
            if (isSwitchingTab && isRekapan && defaultRange.start && typeof ensureOrdersDateRangeLoaded === 'function') {
                setTimeout(() => ensureOrdersDateRangeLoaded(defaultRange.start), 0);
            }
            let filterShift = (!isRekapan && !isSwitchingTab && document.getElementById('filter_shift')) ? document.getElementById('filter_shift').value : 'ALL';
            let filterKategori = (isRekapan || isSwitchingTab || !document.getElementById('filter_admin_kategori'))
                ? 'ALL'
                : document.getElementById('filter_admin_kategori').value;
            let filterBerkas = 'ALL';

            // Filter tanggal mengacu pada Jadwal Pekerjaan / Planning (tgl_pelaksanaan)
            if (tglMulai && tglSelesai) {
                jobs = jobs.filter(j => {
                    const schedDate = getOrderScheduleDate(j);
                    return schedDate >= tglMulai && schedDate <= tglSelesai;
                });
            } else if (tglMulai) {
                jobs = jobs.filter(j => getOrderScheduleDate(j) >= tglMulai);
            } else if (tglSelesai) {
                jobs = jobs.filter(j => getOrderScheduleDate(j) <= tglSelesai);
            }

            if (filterShift !== 'ALL') {
                jobs = jobs.filter(j => {
                    if (!j.jam_pelaksanaan && (!j.shift || j.shift === '-')) return true;
                    return getJobOperationalShift(j) === filterShift;
                });
            }

            if (filterKategori !== 'ALL') jobs = jobs.filter(j => j.kategori === filterKategori);

            const totalSudahBerkas = jobs.filter(j => !!getDrivePdfViewUrl(getJobBerkasByMode(j, viewMode).url)).length;
            const totalBelumBerkas = jobs.length - totalSudahBerkas;

            if (isRekapan && filterBerkas !== 'ALL') {
                jobs = jobs.filter(j => {
                    const hasPdf = !!getDrivePdfViewUrl(getJobBerkasByMode(j, viewMode).url);
                    return filterBerkas === 'UPLOADED' ? hasPdf : !hasPdf;
                });
            }

            if (orderSearchQuery) {
                const q = orderSearchQuery.toLowerCase();
                jobs = jobs.filter(j => {
                    return (
                        (j.no_wo && j.no_wo.toLowerCase().includes(q)) ||
                        (j.nama_pemohon && j.nama_pemohon.toLowerCase().includes(q)) ||
                        (j.nrp_pemohon && j.nrp_pemohon.toLowerCase().includes(q)) ||
                        (j.perusahaan && j.perusahaan.toLowerCase().includes(q)) ||
                        (j.departemen && j.departemen.toLowerCase().includes(q)) ||
                        (j.section && j.section.toLowerCase().includes(q)) ||
                        (j.kategori && j.kategori.toLowerCase().includes(q)) ||
                        (j.unit && j.unit.toLowerCase().includes(q)) ||
                        (j.gl && j.gl.toLowerCase().includes(q)) ||
                        (j.operator && j.operator.toLowerCase().includes(q)) ||
                        (j.rigger && j.rigger.toLowerCase().includes(q)) ||
                        (j.rigger2 && j.rigger2.toLowerCase().includes(q)) ||
                        (j.lokasi_angkat && j.lokasi_angkat.toLowerCase().includes(q)) ||
                        (j.lokasi_tujuan && j.lokasi_tujuan.toLowerCase().includes(q)) ||
                        (j.deskripsi && j.deskripsi.toLowerCase().includes(q)) ||
                        (j.status && j.status.toLowerCase().includes(q)) ||
                        (j.alasan_telat && j.alasan_telat.toLowerCase().includes(q)) ||
                        (j.alasan_overtime && j.alasan_overtime.toLowerCase().includes(q))
                    );
                });
            }

            if (sortColumn && sortDirection) {
                jobs.sort((a, b) => {
                    let valA = (a[sortColumn] || '').toString().toLowerCase(); 
                    let valB = (b[sortColumn] || '').toString().toLowerCase();
                    let comparison = valA.localeCompare(valB, undefined, {numeric: true});
                    if (comparison < 0) return sortDirection === 'asc' ? -1 : 1; 
                    if (comparison > 0) return sortDirection === 'asc' ? 1 : -1; 
                    return 0;
                });

                if (sortColumn === 'status' || sortColumn === 'timestamp') {
                   jobs.sort((a,b) => {
                       let aNeed = (a.status === 'SCHEDULED' || a.status === 'UNSCHEDULED' || (a.status === 'PENDING' && !a.gl)) ? 1 : 0;
                       let bNeed = (b.status === 'SCHEDULED' || b.status === 'UNSCHEDULED' || (b.status === 'PENDING' && !b.gl)) ? 1 : 0;
                       return bNeed - aNeed;
                   });
                }
            } else {
                // Non-aktif (Urutan default: Prioritas order butuh validasi di paling atas, lalu urut waktu terbaru)
                jobs.sort((a, b) => {
                    let aNeed = (a.status === 'SCHEDULED' || a.status === 'UNSCHEDULED' || (a.status === 'PENDING' && !a.gl)) ? 1 : 0;
                    let bNeed = (b.status === 'SCHEDULED' || b.status === 'UNSCHEDULED' || (b.status === 'PENDING' && !b.gl)) ? 1 : 0;
                    if (bNeed !== aNeed) return bNeed - aNeed;
                    return new Date(b.timestamp || 0) - new Date(a.timestamp || 0);
                });
            }

            let pendingCount = jobs.filter(j => j.status === 'SCHEDULED' || j.status === 'UNSCHEDULED' || (j.status === 'PENDING' && (!j.gl || !j.operator || !j.rigger))).length;

            // Pisahkan job dengan jadwal di atas tanggal hari ini khusus pada menu Data Order
            const todayDateStr = typeof getShiftDateString === 'function' ? getShiftDateString() : new Date().toISOString().substring(0, 10);
            const futureJobs = (viewMode === 'all') ? jobs.filter(j => { const sd = getOrderScheduleDate(j); return !!(sd && sd > todayDateStr); }) : [];
            const mainJobs = (viewMode === 'all') ? jobs.filter(j => { const sd = getOrderScheduleDate(j); return !(sd && sd > todayDateStr); }) : jobs;
            const futurePendingCount = futureJobs.filter(j => j.status === 'SCHEDULED' || j.status === 'UNSCHEDULED' || (j.status === 'PENDING' && (!j.gl || !j.operator || !j.rigger))).length;
            const autoExpandFuture = futureJobs.length > 0 && ((tglMulai && tglMulai > todayDateStr) || (!!orderSearchQuery && mainJobs.length === 0));
            const isFutureOpen = !!(window._futureJobsExpanded || autoExpandFuture);

            // Kalkulasi Paginasi Fleksibel (25, 50, 100, 250, 500, Semua)
            const totalJobsCount = mainJobs.length;
            const effectivePerPage = (ORDERS_PER_PAGE === 'ALL') ? (totalJobsCount || 1) : (Number(ORDERS_PER_PAGE) || 50);
            const totalPages = Math.ceil(totalJobsCount / effectivePerPage) || 1;
            if (currentOrderPage > totalPages) currentOrderPage = totalPages;
            if (currentOrderPage < 1) currentOrderPage = 1;
            const startIndex = (currentOrderPage - 1) * effectivePerPage;
            const endIndex = Math.min(startIndex + effectivePerPage, totalJobsCount);
            const displayedJobs = (ORDERS_PER_PAGE === 'ALL' || totalJobsCount <= effectivePerPage) ? mainJobs : mainJobs.slice(startIndex, endIndex);

            const buildOrderRowHtml = (job) => {
                let statusColor = job.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                                  (job.status === 'ON PROGRESS' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                                  (job.status === 'OPEN' ? 'bg-[#dce6f2] text-[#3b5975] border-[#b4c7dc]' :
                                  (job.status === 'PENDING' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                                  (job.status === 'CANCELED' ? 'bg-red-100 text-red-700 border-red-200' : 'bg-slate-100 text-slate-700 border-slate-200'))));

                let isNeedValidation = (job.status === 'SCHEDULED' || job.status === 'UNSCHEDULED' || (job.status === 'PENDING' && !job.gl));

                let btnAksiHtml = isNeedValidation
                    ? `<button onclick="openAdminEditJob('${escapeJsAttr(job.no_wo)}')" class="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-[10px] px-2 py-1 rounded-sm shadow-sm w-full md:w-auto flex justify-center items-center gap-1 font-bold cursor-pointer" title="Validasi Job"><i class="fa-solid fa-clipboard-check"></i> <span class="hidden md:inline">Validasi</span></button>`
                    : `<button onclick="openAdminEditJob('${escapeJsAttr(job.no_wo)}')" class="bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 text-[10px] px-2 py-1 rounded-sm shadow-sm w-full md:w-auto flex justify-center items-center gap-1 font-bold cursor-pointer" title="Edit Job"><i class="fa-solid fa-pen"></i> <span class="hidden md:inline">Edit</span></button>`;

                let kendalaHtml = '';
                if(job.final_inspeksi) kendalaHtml += `<div class="text-[9px] bg-green-50 text-green-700 border border-green-200 rounded-sm px-1 py-0.5 mb-0.5 w-full"><i class="fa-solid fa-check-circle mr-0.5"></i>Insp: ${escapeHtml(job.final_inspeksi)}</div>`;
                if(job.alasan_telat) kendalaHtml += `<div class="text-[9px] bg-red-50 text-red-600 border border-red-200 rounded-sm px-1 py-0.5 mb-0.5 whitespace-normal leading-tight w-full"><i class="fa-solid fa-circle-exclamation mr-0.5"></i>${escapeHtml(job.alasan_telat)}</div>`;
                if(job.alasan_overtime) kendalaHtml += `<div class="text-[9px] bg-red-50 text-red-600 border border-red-200 rounded-sm px-1 py-0.5 mb-0.5 whitespace-normal leading-tight w-full"><i class="fa-solid fa-circle-exclamation mr-0.5"></i>${escapeHtml(job.alasan_overtime)}</div>`;
                if(!job.final_inspeksi && !job.alasan_telat && !job.alasan_overtime) kendalaHtml = '<span class="text-slate-400">-</span>';

                const berkasInfo = getJobBerkasByMode(job, viewMode);
                const pdfViewUrl = getDrivePdfViewUrl(berkasInfo.url);
                const hasBerkasPdf = !!pdfViewUrl;
                const berkasCellHtml = isRekapan ? `
                    <td class="px-2 md:px-2.5 py-2 text-center align-top">
                        <div class="flex items-center justify-center gap-1">
                            <button type="button" onclick="openUploadBerkasModal('${escapeJsAttr(job.no_wo)}', '${viewMode}')" class="${hasBerkasPdf ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-300' : 'bg-red-50 hover:bg-red-100 text-red-600 border-red-300'} border text-[9px] md:text-[10px] px-2 py-1 rounded-sm shadow-xs inline-flex items-center gap-1 font-bold cursor-pointer whitespace-nowrap transition-colors" title="${hasBerkasPdf ? 'Berkas PDF sudah ter-upload (Klik untuk lihat / ganti)' : 'Belum upload berkas PDF (Klik untuk upload)'}">
                                <i class="fa-solid ${hasBerkasPdf ? 'fa-file-circle-check text-emerald-600' : 'fa-file-pdf text-red-500'}"></i>
                                <span>${hasBerkasPdf ? 'Sudah' : 'Belum'}</span>
                            </button>
                            ${hasBerkasPdf ? `
                            <a href="${escapeHtml(pdfViewUrl)}" target="_blank" rel="noopener noreferrer" class="bg-emerald-600 hover:bg-emerald-700 text-white text-[9px] px-1.5 py-1 rounded-sm shadow-xs inline-flex items-center justify-center transition-colors" title="Buka PDF di Google Drive">
                                <i class="fa-solid fa-up-right-from-square"></i>
                            </a>` : ''}
                        </div>
                    </td>` : '';

                const rigDisplay = [job.rigger, job.rigger2].map(r => String(r || '').trim()).filter(Boolean).join(' & ') || '-';
                const safeWoRow = escapeHtml(job.no_wo);
                const safeWoJs = escapeJsAttr(job.no_wo);
                const rowStatusUpper = String(job.status || '').toUpperCase().trim();
                const canAdminResetStatus = isAdminRole && !['SCHEDULED', 'UNSCHEDULED'].includes(rowStatusUpper);
                const mobileStatusBadgeHtml = canAdminResetStatus
                    ? `<button type="button" onclick="openAdminStatusModal('${safeWoJs}')" title="Klik untuk Reset Job" class="${statusColor} border text-[7px] px-1 py-0.5 rounded-sm font-bold leading-none whitespace-nowrap inline-block cursor-pointer hover:brightness-95 active:scale-95 transition-all">${escapeHtml(job.status)}</button>`
                    : `<span class="${statusColor} border text-[7px] px-1 py-0.5 rounded-sm font-bold leading-none whitespace-nowrap inline-block">${escapeHtml(job.status)}</span>`;
                const desktopStatusBadgeHtml = canAdminResetStatus
                    ? `<button type="button" onclick="openAdminStatusModal('${safeWoJs}')" title="Klik untuk Reset Job" class="${statusColor} border text-[9px] px-1.5 py-0.5 rounded-sm font-semibold whitespace-nowrap inline-flex items-center gap-1 cursor-pointer hover:brightness-95 active:scale-95 transition-all">${escapeHtml(job.status)}</button>`
                    : `<span class="${statusColor} border text-[9px] px-1.5 py-0.5 rounded-sm font-semibold whitespace-nowrap inline-block">${escapeHtml(job.status)}</span>`;
                return `
                <tr class="hover:bg-slate-50 transition-colors">
                    ${!isRekapan ? `<td class="px-1 md:px-2 py-2 text-center align-top"><div class="flex items-center justify-center relative z-10">${btnAksiHtml}</div></td>` : ''}
                    <td class="px-2 md:px-2.5 py-2 align-top relative z-10"><div class="cursor-pointer hover:underline leading-tight inline-block ${getWoColorClass(job, 'text-cyan-600 font-bold')} text-[9px] md:text-[10px]" onclick="viewJobDetail('${safeWoJs}')">${safeWoRow}</div><div class="text-[8px] md:text-[9px] text-slate-500 mb-1 leading-tight">${escapeHtml(formatLocalTimestamp(job.timestamp))}</div><div class="md:hidden">${mobileStatusBadgeHtml}</div></td>
                    <td class="px-2 md:px-2.5 py-2 align-top"><div class="font-semibold text-slate-800 text-[9px] md:text-[10px] uppercase truncate max-w-[72px] sm:max-w-[95px] md:max-w-none w-full leading-tight" title="${escapeHtml(job.nama_pemohon)}">${escapeHtml(job.nama_pemohon)}</div><div class="text-[8px] md:text-[9px] text-slate-500 truncate max-w-[72px] sm:max-w-[95px] md:max-w-none w-full leading-tight uppercase" title="${escapeHtml([job.perusahaan, job.departemen, job.section].filter(Boolean).join(' - ') || '-')}">${escapeHtml([job.perusahaan, job.departemen, job.section].filter(Boolean).join(' - ') || '-')}</div></td>
                    <td class="px-2 md:px-2.5 py-2 align-top hidden md:table-cell"><div class="font-bold text-slate-700 text-[10px] whitespace-nowrap leading-tight">${escapeHtml(formatDisplayDate(job.tgl_pelaksanaan))}</div><div class="text-[9px] text-slate-500 truncate leading-tight" title="${escapeHtml(job.shift)} | Req: ${escapeHtml(job.jam_pelaksanaan || '-')} (${escapeHtml(job.durasi_request)})">${escapeHtml(job.shift)} | Req: ${escapeHtml(job.jam_pelaksanaan || '-')} (${escapeHtml(job.durasi_request)})</div></td>
                    <td class="px-2 md:px-2.5 py-2 align-top max-w-[120px] sm:max-w-[180px] md:max-w-none">${job.kategori !== 'Big Crane' ? `<div class="text-[9px] md:text-[10px] text-orange-600 font-semibold flex items-start gap-1 mb-0.5 leading-tight"><i class="fa-solid fa-location-dot mt-0.5 shrink-0"></i> <span class="truncate">${escapeHtml(job.lokasi_angkat || '-')} <i class="fa-solid fa-arrow-right text-[7px] mx-0.5 text-slate-400"></i> ${escapeHtml(job.lokasi_tujuan || '-')}</span></div>` : (job.lokasi_angkat ? `<div class="text-[9px] md:text-[10px] text-orange-600 font-semibold flex items-start gap-1 mb-0.5 leading-tight"><i class="fa-solid fa-location-dot mt-0.5 shrink-0"></i> <span class="truncate">${escapeHtml(job.lokasi_angkat)}</span></div>` : '')}<div class="text-[9px] text-emerald-700 flex items-start gap-1 min-w-0"><i class="fa-solid fa-flag-checkered mt-0.5 shrink-0"></i> <span class="leading-tight line-clamp-2 break-words min-w-0 flex-1" title="${escapeHtml(job.deskripsi)}">${escapeHtml(job.deskripsi)}</span></div></td>
                    <td class="px-2 md:px-2.5 py-2 text-center align-top hidden md:table-cell">${desktopStatusBadgeHtml}</td>
                    <td class="px-2 md:px-2.5 py-2 text-[9px] align-top text-slate-600 leading-tight hidden md:table-cell"><div class="grid grid-cols-2 gap-x-2.5 gap-y-0.5 w-full"><div class="truncate" title="${escapeHtml(job.gl || '-')}"><span class="text-slate-400">Nama GL:</span> <span class="font-semibold text-slate-800">${escapeHtml(job.gl || '-')}</span></div><div class="truncate" title="${escapeHtml(job.operator || '-')}"><span class="text-slate-400">Opt:</span> <span class="font-semibold text-slate-800">${escapeHtml(job.operator || '-')}</span></div><div class="truncate" title="${escapeHtml(job.unit || '-')}"><span class="text-slate-400">Unit:</span> <span class="font-semibold text-slate-800">${escapeHtml(job.unit || '-')}</span></div><div class="truncate" title="${escapeHtml(rigDisplay)}"><span class="text-slate-400">Rig:</span> <span class="font-semibold text-slate-800">${escapeHtml(rigDisplay)}</span></div></div></td>
                    ${showAktualCols ? `<td class="px-2 md:px-2.5 py-2 text-[9px] align-top text-slate-600 font-mono tracking-tighter hidden md:table-cell whitespace-nowrap">${escapeHtml(job.jam_start_aktual || '--:--')} s/d ${escapeHtml(job.jam_end_aktual || '--:--')}</td>
                    <td class="px-2 md:px-2.5 py-2 text-center text-[10px] font-semibold text-slate-800 align-top hidden md:table-cell whitespace-nowrap">${job.durasi_aktual ? formatDurationHM(parseFloat(job.durasi_aktual) * 60) : '-'}</td>` : ''}
                    <td class="px-2 md:px-2.5 py-2 align-top hidden md:table-cell"><div class="flex flex-col">${kendalaHtml}</div></td>
                    ${berkasCellHtml}
                </tr>`;
            };

            const futureJobsSectionHtml = (viewMode === 'all') ? `
                <div id="futureJobsBar" class="bg-amber-50/80 border-b border-amber-200 px-3 py-1.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 shrink-0 select-none">
                    <div class="inline-flex items-center flex-wrap justify-center gap-1.5 text-[10px] sm:text-[11px] font-bold text-amber-900">
                        <span class="inline-flex items-center gap-1.5">
                            <i class="fa-regular fa-calendar-plus text-amber-600"></i>
                            <span>Job di atas tanggal hari ini</span>
                        </span>
                        <span class="bg-amber-200/80 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-full text-[9px] font-black">${futureJobs.length} Job</span>
                        ${futurePendingCount > 0 ? `<span class="bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded-full text-[9px] font-bold">Validasi: ${futurePendingCount}</span>` : ''}
                    </div>
                    ${futureJobs.length > 0 ? `
                    <button type="button" id="btnToggleFutureJobs" onclick="toggleFutureJobsPanel()" aria-expanded="${isFutureOpen ? 'true' : 'false'}" class="inline-flex items-center gap-1 text-[10px] font-bold text-cyan-700 hover:text-cyan-900 hover:underline focus:outline-none cursor-pointer transition-colors whitespace-nowrap">
                        <span id="futureJobsToggleLabel">${isFutureOpen ? 'Sembunyikan' : 'Lihat selengkapnya'}</span>
                        <i id="futureJobsChevron" class="fa-solid fa-chevron-down text-[9px] transition-transform duration-300 ${isFutureOpen ? 'rotate-180' : ''}"></i>
                    </button>` : `
                    <span class="text-[9px] text-amber-700/80 font-medium">Belum ada jadwal di atas tanggal hari ini</span>`}
                </div>
                ${futureJobs.length > 0 ? `
                <div id="futureJobsCollapseBody" class="future-jobs-collapse ${isFutureOpen ? 'is-open' : ''} border-b border-amber-200 bg-amber-50/20 shrink-0">
                    <div class="future-jobs-collapse-inner">
                        <div class="overflow-x-auto max-h-[42vh] overflow-y-auto">
                            <table class="w-full md:table-fixed md:min-w-[1120px] text-left border-collapse">
                                <thead class="bg-amber-100/80 text-amber-900 text-[10px] border-b border-amber-200 uppercase sticky top-0 z-10">
                                    <tr>
                                        <th class="px-1 md:px-2 py-1.5 text-center font-semibold w-10 md:w-[82px]">Aksi</th>
                                        <th class="px-2 md:px-2.5 py-1.5 font-semibold w-24 md:w-[128px]">No LIFT & Waktu</th>
                                        <th class="px-2 md:px-2.5 py-1.5 font-semibold w-20 md:w-[148px]">Pemohon</th>
                                        <th class="px-2 md:px-2.5 py-1.5 font-semibold hidden md:table-cell md:w-[142px]">Jadwal</th>
                                        <th class="px-2 md:px-2.5 py-1.5 font-semibold w-1/3 md:w-auto">Lokasi / Tugas</th>
                                        <th class="px-2 md:px-2.5 py-1.5 text-center font-semibold hidden md:table-cell md:w-[104px]">Status</th>
                                        <th class="px-2 md:px-2.5 py-1.5 font-semibold hidden md:table-cell md:w-[235px]">Penugasan</th>
                                        <th class="px-2 md:px-2.5 py-1.5 font-semibold hidden md:table-cell md:w-[125px]">Kendala</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-amber-100 bg-white text-[11px]">
                                    ${futureJobs.map(buildOrderRowHtml).join('')}
                                </tbody>
                            </table>
                        </div>
                        <div class="py-1.5 px-3 bg-amber-50/70 border-t border-amber-200/70 flex justify-center">
                            <button type="button" onclick="toggleFutureJobsPanel(false)" class="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 hover:text-slate-900 cursor-pointer">
                                <i class="fa-solid fa-chevron-up text-[9px]"></i> Sembunyikan
                            </button>
                        </div>
                    </div>
                </div>` : ''}
            ` : '';

            // Daftar unit armada master
            const m = getMasterData();
            let allUnitsList = [];
            if (filterKategori === 'Crane Truck') allUnitsList = m.unit_ct || [];
            else if (filterKategori === 'Big Crane') allUnitsList = m.unit_big_crane || [];
            else if (filterKategori === 'Lowboy') allUnitsList = m.unit_lowboy || [];
            else allUnitsList = [...(m.unit_ct || []), ...(m.unit_big_crane || []), ...(m.unit_lowboy || [])];

            const allOrdersNow = getOrders();
            const headerTitle = isRiwayat
                ? 'RIWAYAT SELESAI'
                : (viewMode === 'rekapan_rental'
                    ? 'REKAPAN RENTAL'
                    : (viewMode === 'rekapan_bigcrane' ? 'REKAPAN BIG CRANE' : 'DATA ORDER'));
            const headerIcon = isRiwayat
                ? 'fa-solid fa-circle-check text-emerald-600'
                : (viewMode === 'rekapan_rental'
                    ? 'fa-solid fa-file-invoice text-rose-600'
                    : (viewMode === 'rekapan_bigcrane' ? 'fa-solid fa-file-contract text-indigo-600' : 'fa-solid fa-database text-cyan-600'));

            return `
            <div class="bg-white rounded-md shadow-sm border border-slate-200 flex flex-col shrink-0 md:shrink md:flex-1 md:min-h-0 md:h-full mt-2 md:mt-0">
                <!-- Sticky Header Container: Di desktop menempel saat tabel di-scroll, di HP ikut scroll agar area job luas -->
                <div class="relative md:sticky md:top-0 z-30 bg-white border-b border-slate-200 shadow-xs">
                    <!-- BARIS 1: Header Utama (Kiri: Judul & Sync, Kanan: Validasi & Export) -->
                    <div class="px-3 py-2 flex items-center justify-between bg-slate-50/70 border-b border-slate-100">
                        <div class="flex items-center gap-2">
                            ${isRekapan ? `
                            <button type="button" onclick="switchTab('profile')" class="md:hidden w-7 h-7 rounded-md bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer shrink-0" title="Kembali ke Profil">
                                <i class="fa-solid fa-arrow-left text-xs"></i>
                            </button>` : ''}
                            <h2 class="text-sm font-bold text-slate-800 tracking-tight flex items-center gap-1.5 uppercase">
                                <i class="${headerIcon}"></i> ${headerTitle}
                            </h2>
                            <button onclick="fetchFromSupabase(true)" class="bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-600 font-bold px-2 py-0.5 rounded text-[9px] flex items-center gap-1 transition-colors shadow-2xs cursor-pointer">
                                <i class="fa-solid fa-rotate"></i> Sync
                            </button>
                        </div>
                        <div class="flex items-center gap-1.5 sm:gap-2">
                            ${isRekapan ? `
                            <div class="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-bold text-[10px] shadow-2xs" title="Berkas PDF Sudah Di-upload">
                                <i class="fa-solid fa-check-circle mr-0.5"></i> Sudah: ${totalSudahBerkas}
                            </div>
                            <div class="bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded font-bold text-[10px] shadow-2xs" title="Berkas PDF Belum Di-upload">
                                <i class="fa-solid fa-file-circle-xmark mr-0.5"></i> Belum: ${totalBelumBerkas}
                            </div>` : (isRiwayat ? `
                            <div class="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-bold text-[10px] shadow-2xs" title="Total Job Completed">
                                <i class="fa-solid fa-circle-check mr-0.5"></i> Selesai: ${totalJobsCount}
                            </div>` : `
                            <div class="bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded font-bold text-[10px] shadow-2xs" title="Order Butuh Validasi / Penugasan">
                                <i class="fa-solid fa-bell mr-0.5"></i> Validasi: ${pendingCount}
                            </div>`)}
                            <button onclick="downloadCSVBlob()" class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 py-1 rounded text-[10px] transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer">
                                <i class="fa-solid fa-file-excel"></i> Export
                            </button>
                        </div>
                    </div>

                    <!-- BARIS 2: Search Box Hijau Toska & Filter Simetris -->
                    <div class="px-3 py-2 flex flex-col md:flex-row items-center justify-between gap-2 bg-white">
                        <!-- Sisi Kiri: Search Input dengan Tombol Hijau Toska -->
                        <div class="w-full md:w-auto flex-1 max-w-md">
                            <div class="flex items-stretch border border-slate-300 rounded-md overflow-hidden shadow-2xs focus-within:border-teal-600 focus-within:ring-1 focus-within:ring-teal-600 bg-white">
                                <div class="flex items-center pl-2.5 text-slate-400">
                                    <i class="fa-solid fa-magnifying-glass text-xs"></i>
                                </div>
                                <input 
                                    type="text" 
                                    id="orderSearchInput" 
                                    value="${escapeHtml(orderSearchQuery)}"
                                    placeholder="Search with keyword..." 
                                    class="w-full px-2.5 py-1.5 text-xs text-slate-700 bg-transparent outline-none"
                                    onkeydown="if(event.key === 'Enter') executeOrderSearch();"
                                >
                                ${orderSearchQuery ? `
                                <button onclick="clearOrderSearch()" class="px-2 text-slate-400 hover:text-slate-600 text-xs cursor-pointer" title="Hapus pencarian">
                                    <i class="fa-solid fa-times"></i>
                                </button>` : ''}
                                <button 
                                    type="button" 
                                    onclick="executeOrderSearch()" 
                                    class="bg-teal-600 hover:bg-teal-700 text-white font-bold px-4 py-1.5 text-xs transition-colors flex items-center justify-center shrink-0 cursor-pointer"
                                >
                                    Search
                                </button>
                            </div>
                        </div>

                        <!-- Sisi Kanan / Center: Filter Tanggal, Shift, dan Armada -->
                        <div class="w-full md:w-auto flex items-center justify-start md:justify-end gap-1.5 overflow-x-auto hide-scrollbar text-[10px] pb-0.5 md:pb-0">
                            <!-- Filter Rentang Tanggal Jadwal Planning: Dari & Ke -->
                            <div class="flex items-center bg-white border border-slate-200 rounded-full px-3 py-1 shadow-2xs shrink-0" title="Filter Jadwal Planning">
                                <span class="text-[10px] text-slate-500 font-medium mr-1.5 select-none">Jadwal:</span>
                                <input type="date" id="filter_tgl_mulai" class="bg-transparent text-slate-700 font-semibold focus:outline-none text-[10px] cursor-pointer" value="${tglMulai}" onchange="onDateFilterChange('filter_tgl_mulai', true);">
                            </div>
                            <div class="flex items-center bg-white border border-slate-200 rounded-full px-3 py-1 shadow-2xs shrink-0" title="Filter Jadwal Planning">
                                <span class="text-[10px] text-slate-500 font-medium mr-1.5 select-none">s/d</span>
                                <input type="date" id="filter_tgl_selesai" class="bg-transparent text-slate-700 font-semibold focus:outline-none text-[10px] cursor-pointer" value="${tglSelesai}" onchange="onDateFilterChange('filter_tgl_selesai', true);">
                            </div>
                            <button type="button" onclick="resetMonitoringFilter()" class="w-7 h-7 rounded-full bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-700 transition-colors shadow-2xs shrink-0 cursor-pointer" title="Reset Filter Tanggal Jadwal">
                                <i class="fa-solid fa-rotate-left text-[10px]"></i>
                            </button>

                            ${!isRekapan ? `
                            <!-- Filter Shift Kerja -->
                            <select id="filter_shift" class="bg-white border border-slate-200 text-slate-700 font-semibold rounded-full px-3 py-1 focus:outline-none focus:border-teal-600 cursor-pointer shadow-2xs shrink-0" onchange="currentOrderPage=1; renderApp(true);">
                                <option value="ALL" ${filterShift === 'ALL' ? 'selected' : ''}>Semua Shift</option>
                                <option value="Shift 1" ${filterShift === 'Shift 1' ? 'selected' : ''}>Shift 1</option>
                                <option value="Shift 2" ${filterShift === 'Shift 2' ? 'selected' : ''}>Shift 2</option>
                            </select>

                            <!-- Filter Armada -->
                            <select id="filter_admin_kategori" class="bg-white border border-slate-200 text-slate-700 font-semibold rounded-full px-3 py-1 focus:outline-none focus:border-teal-600 cursor-pointer shadow-2xs shrink-0" onchange="currentOrderPage=1; renderApp(true);">
                                <option value="ALL" ${filterKategori === 'ALL' ? 'selected' : ''}>Semua Armada</option>
                                <option value="Crane Truck" ${filterKategori === 'Crane Truck' ? 'selected' : ''}>Crane Truck</option>
                                <option value="Big Crane" ${filterKategori === 'Big Crane' ? 'selected' : ''}>Big Crane</option>
                                <option value="Lowboy" ${filterKategori === 'Lowboy' ? 'selected' : ''}>Lowboy</option>
                            </select>` : ''}
                        </div>
                    </div>

                    <!-- BARIS 3: Ketersediaan Unit & Beban Job On Progress (Hanya tampil di Data Order) -->
                    ${viewMode === 'all' ? `
                    <div class="px-3 py-1.5 bg-slate-50/70 border-t border-slate-100 flex flex-col gap-1">
                        <div class="flex flex-wrap items-center justify-start gap-2.5 sm:gap-4">
                            <span class="text-[9px] sm:text-[10px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                                <i class="fa-solid fa-truck-pickup text-cyan-600 text-[10px]"></i> Ketersediaan Unit & Beban Job:
                                <span class="text-[8px] text-slate-400 font-normal hidden sm:inline">(Klik kartu unit untuk ubah status)</span>
                            </span>
                            <div class="text-[10px] sm:text-xs font-bold flex items-center gap-2 sm:gap-3 select-none">
                                <span class="inline-flex items-center gap-1 text-[#059669]">
                                    <span class="text-sm leading-none">●</span> Aktif
                                </span>
                                <span class="inline-flex items-center gap-1 text-[#e11d48]">
                                    <span class="text-sm leading-none">●</span> Crowded
                                </span>
                                <span class="inline-flex items-center gap-1 text-[#64748b]">
                                    <span class="text-sm leading-none">●</span> Non-Aktif
                                </span>
                            </div>
                        </div>
                        <div class="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
                            ${allUnitsList.map(u => {
                                const uStatus = getUnitStatus(u);
                                const isActive = uStatus.status === 'ACTIVE';
                                const workload = getUnitWorkload(u, allOrdersNow);
                                const progCount = allOrdersNow.filter(j => j.unit === u && j.status === 'ON PROGRESS').length;

                                if (isActive) {
                                    if (workload.isCrowded) {
                                        return `
                                        <div onclick="openUnitStatusModal('${escapeJsAttr(u)}')" class="bg-red-50/80 border border-red-300 hover:border-red-500 text-slate-800 rounded-md px-2 py-1 shadow-2xs flex flex-col justify-center shrink-0 cursor-pointer active:scale-95 transition-all select-none min-w-[76px]" title="Unit CROWDED (${workload.count} order, ${workload.hours} jam). Klik untuk ubah status">
                                            <div class="flex items-center justify-between gap-1">
                                                <span class="font-bold text-[10px] text-red-900 tracking-tight leading-none">${u}</span>
                                                <span class="text-[7px] bg-red-200 text-red-800 font-black px-1 rounded leading-none">CROWDED</span>
                                            </div>
                                            <div class="flex items-center gap-1 mt-1">
                                                <span class="relative flex h-1.5 w-1.5 shrink-0">
                                                    <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                                    <span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-600"></span>
                                                </span>
                                                <span class="text-[8px] font-bold text-red-700 whitespace-nowrap leading-none">
                                                    ${workload.count} Job Progres (${workload.hours}J)
                                                </span>
                                            </div>
                                        </div>`;
                                    } else {
                                        return `
                                        <div onclick="openUnitStatusModal('${u}')" class="bg-emerald-50/50 border border-emerald-200 hover:border-emerald-400 text-slate-800 rounded-md px-2 py-1 shadow-2xs flex flex-col justify-center shrink-0 cursor-pointer active:scale-95 transition-all group select-none min-w-[76px]" title="Klik untuk ubah status ${u}">
                                            <div class="flex items-center justify-between gap-1">
                                                <span class="font-bold text-[10px] text-slate-800 tracking-tight leading-none">${u}</span>
                                                <i class="fa-solid fa-pen-to-square text-[7px] text-emerald-500 group-hover:text-emerald-700"></i>
                                            </div>
                                            <div class="flex items-center gap-1 mt-1">
                                                <span class="relative flex h-1.5 w-1.5 shrink-0">
                                                    ${progCount > 0 ? '<span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>' : ''}
                                                    <span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                                                </span>
                                                <span class="text-[8px] font-bold ${progCount > 0 ? 'text-emerald-700' : 'text-slate-500'} whitespace-nowrap leading-none">
                                                    ${progCount} Job Progres
                                                </span>
                                            </div>
                                        </div>`;
                                    }
                                } else {
                                    return `
                                    <div onclick="openUnitStatusModal('${u}')" class="bg-slate-100 border border-slate-300 hover:border-slate-400 text-slate-400 rounded-md px-2 py-1 shadow-2xs flex flex-col justify-center shrink-0 cursor-pointer active:scale-95 transition-all select-none min-w-[76px]" title="Unit Non-Aktif: ${uStatus.reason || 'Off'}">
                                        <div class="flex items-center justify-between gap-1">
                                            <span class="font-bold text-[10px] text-slate-400 line-through tracking-tight leading-none">${u}</span>
                                            <span class="text-[7px] bg-red-100 text-red-600 font-extrabold px-1 rounded leading-none">OFF</span>
                                        </div>
                                        <div class="text-[8px] text-slate-400 truncate max-w-[76px] mt-1 leading-none font-medium" title="${uStatus.reason}">
                                            ${uStatus.reason || 'Non-Aktif'}
                                        </div>
                                    </div>`;
                                }
                            }).join('')}
                        </div>
                    </div>` : ''}
                </div>

                ${futureJobsSectionHtml}

                <!-- Table Container: Sticky thead menempel di atas saat di-scroll di HP maupun desktop -->
                <div id="monitoringTableContainer" class="overflow-x-clip md:overflow-x-auto w-full relative z-0 md:flex-1 md:overflow-y-auto border-t border-slate-100">
                    <table class="w-full md:table-fixed ${showAktualCols ? 'md:min-w-[1320px]' : 'md:min-w-[1120px]'} text-left border-collapse">
                        <thead class="bg-slate-100 text-slate-600 text-[10px] border-b border-slate-200 table-sticky-header uppercase">
                            <tr>
                                ${!isRekapan ? `<th class="px-1 md:px-2 py-2 text-center font-semibold w-10 md:w-[82px] cursor-pointer hover:bg-slate-200 select-none" onclick="handleSort('status')">Aksi ${getSortIcon('status')}</th>` : ''}
                                <th class="px-2 md:px-2.5 py-2 font-semibold w-24 md:w-[128px] cursor-pointer hover:bg-slate-200 select-none transition-colors" onclick="handleSort('no_wo')">No LIFT & Waktu ${getSortIcon('no_wo')}</th>
                                <th class="px-2 md:px-2.5 py-2 font-semibold w-20 md:w-[148px] cursor-pointer hover:bg-slate-200 select-none transition-colors" onclick="handleSort('nama_pemohon')">Pemohon ${getSortIcon('nama_pemohon')}</th>
                                <th class="px-2 md:px-2.5 py-2 font-semibold hidden md:table-cell md:w-[142px] cursor-pointer hover:bg-slate-200 select-none transition-colors" onclick="handleSort('tgl_pelaksanaan')">Jadwal ${getSortIcon('tgl_pelaksanaan')}</th>
                                <th class="px-2 md:px-2.5 py-2 font-semibold w-1/3 md:w-auto cursor-pointer hover:bg-slate-200 select-none transition-colors" onclick="handleSort('lokasi_angkat')">Lokasi / Tugas ${getSortIcon('lokasi_angkat')}</th>
                                <th class="px-2 md:px-2.5 py-2 text-center font-semibold hidden md:table-cell md:w-[104px] cursor-pointer hover:bg-slate-200 select-none transition-colors" onclick="handleSort('status')">Status ${getSortIcon('status')}</th>
                                <th class="px-2 md:px-2.5 py-2 font-semibold hidden md:table-cell md:w-[235px] cursor-pointer hover:bg-slate-200 select-none transition-colors" onclick="handleSort('unit')">Penugasan ${getSortIcon('unit')}</th>
                                ${showAktualCols ? `<th class="px-2 md:px-2.5 py-2 font-semibold hidden md:table-cell md:w-[102px] cursor-pointer hover:bg-slate-200 select-none transition-colors whitespace-nowrap" onclick="handleSort('jam_start_aktual')">Waktu Aktual ${getSortIcon('jam_start_aktual')}</th>
                                <th class="px-2 md:px-2.5 py-2 text-center font-semibold hidden md:table-cell md:w-[76px] cursor-pointer hover:bg-slate-200 select-none transition-colors" onclick="handleSort('durasi_aktual')">Durasi ${getSortIcon('durasi_aktual')}</th>` : ''}
                                <th class="px-2 md:px-2.5 py-2 font-semibold hidden md:table-cell md:w-[125px]">Kendala</th>
                                ${isRekapan ? `<th class="px-2 md:px-2.5 py-2 text-center font-semibold w-24 md:w-[104px]">Berkas</th>` : ''}
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-100 text-[11px]">
                            ${displayedJobs.map(buildOrderRowHtml).join('')}
                        </tbody>
                    </table>
                </div>

                <!-- BARIS FOOTER PAGINASI MODERN & PILIHAN JUMLAH TAMPILAN -->
                ${totalJobsCount > 0 ? `
                <div class="px-2 py-1 sm:px-3 sm:py-2 bg-emerald-50/40 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-1 sm:gap-2 shrink-0 select-none">
                    <div class="text-[9px] sm:text-[10px] leading-tight text-slate-600 font-medium">
                        Menampilkan <span class="font-bold text-slate-800">${startIndex + 1}</span> - <span class="font-bold text-slate-800">${endIndex}</span> dari <span class="font-bold text-cyan-700">${totalJobsCount}</span> order <span class="hidden sm:inline">(Halaman ${currentOrderPage} dari ${totalPages})</span>
                    </div>
                    <div class="flex items-center gap-1 sm:gap-1.5 overflow-x-auto hide-scrollbar py-0 sm:py-0.5 flex-wrap justify-center">
                        <button type="button" onclick="goToOrderPage(1)" ${currentOrderPage === 1 ? 'disabled' : ''} class="w-5 h-5 sm:w-7 sm:h-7 rounded sm:rounded-lg text-[9px] sm:text-[11px] font-bold border transition-colors flex items-center justify-center ${currentOrderPage === 1 ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 cursor-pointer shadow-2xs'}" title="Halaman Pertama">
                            &laquo;
                        </button>
                        <button type="button" onclick="goToOrderPage(${currentOrderPage - 1})" ${currentOrderPage === 1 ? 'disabled' : ''} class="px-1.5 h-5 sm:px-2.5 sm:h-7 rounded sm:rounded-lg text-[9px] sm:text-[11px] font-semibold border transition-colors flex items-center justify-center ${currentOrderPage === 1 ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 cursor-pointer shadow-2xs'}">
                            Prev
                        </button>
                        ${generatePaginationButtons(currentOrderPage, totalPages)}
                        <button type="button" onclick="goToOrderPage(${currentOrderPage + 1})" ${currentOrderPage === totalPages ? 'disabled' : ''} class="px-1.5 h-5 sm:px-2.5 sm:h-7 rounded sm:rounded-lg text-[9px] sm:text-[11px] font-semibold border transition-colors flex items-center justify-center ${currentOrderPage === totalPages ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 cursor-pointer shadow-2xs'}">
                            Next
                        </button>
                        <button type="button" onclick="goToOrderPage(${totalPages})" ${currentOrderPage === totalPages ? 'disabled' : ''} class="w-5 h-5 sm:w-7 sm:h-7 rounded sm:rounded-lg text-[9px] sm:text-[11px] font-bold border transition-colors flex items-center justify-center ${currentOrderPage === totalPages ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 cursor-pointer shadow-2xs'}" title="Halaman Terakhir">
                            &raquo;
                        </button>
                        <select onchange="changeOrdersPerPage(this.value)" class="h-5 px-1.5 sm:h-7 sm:px-3 rounded-full bg-white border border-slate-200 text-slate-700 text-[9px] sm:text-[11px] font-semibold focus:outline-none focus:border-cyan-600 cursor-pointer shadow-2xs ml-0.5 sm:ml-1" title="Jumlah baris per halaman">
                            <option value="25" ${Number(ORDERS_PER_PAGE) === 25 ? 'selected' : ''}>Tampilkan 25</option>
                            <option value="50" ${Number(ORDERS_PER_PAGE) === 50 ? 'selected' : ''}>Tampilkan 50</option>
                            <option value="100" ${Number(ORDERS_PER_PAGE) === 100 ? 'selected' : ''}>Tampilkan 100</option>
                            <option value="250" ${Number(ORDERS_PER_PAGE) === 250 ? 'selected' : ''}>Tampilkan 250</option>
                            <option value="500" ${Number(ORDERS_PER_PAGE) === 500 ? 'selected' : ''}>Tampilkan 500</option>
                            <option value="ALL" ${ORDERS_PER_PAGE === 'ALL' ? 'selected' : ''}>Tampilkan Semua</option>
                        </select>
                    </div>
                </div>
                ` : ''}
            </div>`;
        }

        jobs = jobs.filter(j => j.nrp_pemohon === currentUser.nrp);
        
        let html = `<h2 class="text-sm font-bold text-slate-800 mb-2 uppercase"><i class="fa-solid fa-list-check mr-1.5 text-cyan-600"></i>DATA ORDER PEKERJAAN SAYA</h2>`;

        if (jobs.length === 0) {
            html += `<div class="bg-white rounded-md p-6 text-center border border-slate-200 shadow-sm"><i class="fa-solid fa-folder-open text-3xl text-slate-300 mb-2"></i><p class="text-slate-400 text-xs">Belum ada order pekerjaan yang diajukan.</p></div>`;
            return html;
        }

        // Paginasi Khusus Tampilan Pengguna Biasa (User)
        const userTotalJobs = jobs.length;
        const uPerPage = (ORDERS_PER_PAGE === 'ALL') ? (userTotalJobs || 1) : (Number(ORDERS_PER_PAGE) || 50);
        const userTotalPages = Math.ceil(userTotalJobs / uPerPage) || 1;
        if (currentOrderPage > userTotalPages) currentOrderPage = userTotalPages;
        if (currentOrderPage < 1) currentOrderPage = 1;
        const uStartIndex = (currentOrderPage - 1) * uPerPage;
        const uEndIndex = Math.min(uStartIndex + uPerPage, userTotalJobs);
        const displayedUserJobs = (ORDERS_PER_PAGE === 'ALL' || userTotalJobs <= uPerPage) ? jobs : jobs.slice(uStartIndex, uEndIndex);

        displayedUserJobs.forEach(job => {
            let statusColor = job.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' :
                              (job.status === 'ON PROGRESS' ? 'bg-blue-50 text-blue-600 border-blue-200' :
                              (job.status === 'OPEN' ? 'bg-[#dce6f2] text-[#3b5975] border-[#b4c7dc]' :
                              (job.status === 'PENDING' ? 'bg-orange-50 text-orange-600 border-orange-200' :
                              (job.status === 'CANCELED' ? 'bg-red-50 text-red-600 border-red-200' : 'bg-slate-50 text-slate-600 border-slate-200'))));

            const isRollover = job.no_wo && job.no_wo.includes('-L');

            html += `
            <div class="bg-white rounded-md p-2.5 mb-2 border border-slate-200 shadow-sm relative text-[11px] cursor-pointer hover:shadow-md transition-shadow relative z-10" onclick="viewJobDetail('${escapeHtml(job.no_wo)}')">
                <div class="absolute top-2 right-2 flex items-center gap-1">
                    ${isRollover ? '<span class="bg-purple-100 text-purple-700 border border-purple-200 px-1.5 py-0.5 rounded-sm text-[8px] font-bold">Lanjutan</span>' : ''}
                    <div class="${statusColor} border px-1.5 py-0.5 rounded-sm text-[8px] font-bold tracking-wider">${escapeHtml(job.status)}</div>
                </div>
                <div class="text-[9px] font-mono mb-1 hover:underline ${getWoColorClass(job, 'text-cyan-600 font-bold')}">${escapeHtml(job.no_wo)}</div>
                ${job.status === 'PENDING' && isRollover ? '<div class="text-[9px] text-amber-700 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5 mb-1.5 font-medium"><i class="fa-solid fa-clock-rotate-left mr-1"></i>Order lanjutan otomatis dari pekerjaan sebelumnya (Menunggu validasi GL)</div>' : ''}
                <div class="flex items-center gap-1.5 mb-1.5"><span class="font-bold text-slate-800 text-xs">${escapeHtml(job.kategori)}</span><span class="text-slate-300">|</span><span class="text-slate-500 text-[10px]">${escapeHtml(formatDisplayDate(job.tgl_pelaksanaan))} ${escapeHtml(job.jam_pelaksanaan || '')}</span></div>
                <div class="bg-slate-50 rounded-sm border border-slate-100 p-1.5 grid grid-cols-3 gap-1.5 mb-1.5 text-[10px]">
                    <div><div class="text-slate-400 text-[9px]">Durasi Req</div><div class="font-bold text-slate-700">${escapeHtml(job.durasi_request)}</div></div>
                    <div><div class="text-slate-400 text-[9px]">Lokasi</div><div class="font-medium text-slate-600 truncate">${job.kategori === 'Big Crane' ? escapeHtml(job.lokasi_angkat || '-') : `${escapeHtml(job.lokasi_angkat || '-')} <i class="fa-solid fa-arrow-right text-[8px] text-slate-400 mx-0.5"></i> ${escapeHtml(job.lokasi_tujuan || '-')}`}</div></div>
                    <div><div class="text-slate-400 text-[9px]">Unit</div><div class="font-bold text-cyan-600">${escapeHtml(job.unit || 'Belum ada')}</div></div>
                </div>
                <div class="text-[10px] text-slate-500 mb-2 pl-1 border-l-2 border-slate-300 truncate">${escapeHtml(job.deskripsi)}</div>
                <div class="pt-1.5 border-t border-slate-100 flex items-center justify-between"><div class="text-[9px] text-slate-400"><i class="fa-solid fa-user-circle mr-1"></i>${escapeHtml(job.nama_pemohon)}</div><div class="text-cyan-600 text-[9px] font-semibold">Klik untuk Detail</div></div>
            </div>`;
        });

        if (userTotalJobs > 0) {
            html += `
            <div class="p-1.5 sm:p-2.5 bg-emerald-50/40 border border-slate-200 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-1 sm:gap-2 mt-2 select-none shadow-2xs">
                <div class="text-[9px] sm:text-[10px] leading-tight text-slate-600">
                    Menampilkan <span class="font-bold text-slate-800">${uStartIndex + 1}</span> - <span class="font-bold text-slate-800">${uEndIndex}</span> dari <span class="font-bold text-cyan-700">${userTotalJobs}</span> order <span class="hidden sm:inline">(Halaman ${currentOrderPage} dari ${userTotalPages})</span>
                </div>
                <div class="flex items-center gap-1 sm:gap-1.5 overflow-x-auto hide-scrollbar py-0 sm:py-0.5 flex-wrap justify-center">
                    <button type="button" onclick="goToOrderPage(1)" ${currentOrderPage === 1 ? 'disabled' : ''} class="w-5 h-5 sm:w-7 sm:h-7 rounded sm:rounded-lg text-[9px] sm:text-[11px] font-bold border transition-colors flex items-center justify-center ${currentOrderPage === 1 ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 cursor-pointer shadow-2xs'}">&laquo;</button>
                    <button type="button" onclick="goToOrderPage(${currentOrderPage - 1})" ${currentOrderPage === 1 ? 'disabled' : ''} class="px-1.5 h-5 sm:px-2.5 sm:h-7 rounded sm:rounded-lg text-[9px] sm:text-[11px] font-semibold border transition-colors flex items-center justify-center ${currentOrderPage === 1 ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 cursor-pointer shadow-2xs'}">
                        Prev
                    </button>
                    ${generatePaginationButtons(currentOrderPage, userTotalPages)}
                    <button type="button" onclick="goToOrderPage(${currentOrderPage + 1})" ${currentOrderPage === userTotalPages ? 'disabled' : ''} class="px-1.5 h-5 sm:px-2.5 sm:h-7 rounded sm:rounded-lg text-[9px] sm:text-[11px] font-semibold border transition-colors flex items-center justify-center ${currentOrderPage === userTotalPages ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 cursor-pointer shadow-2xs'}">
                        Next
                    </button>
                    <button type="button" onclick="goToOrderPage(${userTotalPages})" ${currentOrderPage === userTotalPages ? 'disabled' : ''} class="w-5 h-5 sm:w-7 sm:h-7 rounded sm:rounded-lg text-[9px] sm:text-[11px] font-bold border transition-colors flex items-center justify-center ${currentOrderPage === userTotalPages ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 cursor-pointer shadow-2xs'}">&raquo;</button>
                    <select onchange="changeOrdersPerPage(this.value)" class="h-5 px-1.5 sm:h-7 sm:px-3 rounded-full bg-white border border-slate-200 text-slate-700 text-[9px] sm:text-[11px] font-semibold focus:outline-none focus:border-cyan-600 cursor-pointer shadow-2xs ml-0.5 sm:ml-1">
                        <option value="25" ${Number(ORDERS_PER_PAGE) === 25 ? 'selected' : ''}>Tampilkan 25</option>
                        <option value="50" ${Number(ORDERS_PER_PAGE) === 50 ? 'selected' : ''}>Tampilkan 50</option>
                        <option value="100" ${Number(ORDERS_PER_PAGE) === 100 ? 'selected' : ''}>Tampilkan 100</option>
                        <option value="250" ${Number(ORDERS_PER_PAGE) === 250 ? 'selected' : ''}>Tampilkan 250</option>
                        <option value="500" ${Number(ORDERS_PER_PAGE) === 500 ? 'selected' : ''}>Tampilkan 500</option>
                        <option value="ALL" ${ORDERS_PER_PAGE === 'ALL' ? 'selected' : ''}>Tampilkan Semua</option>
                    </select>
                </div>
            </div>`;
        }

        return html;
    }

    /* ========================================================
       UPLOAD & LINK BERKAS PDF REKAPAN (RENTAL & BIGCRANE)
       PDF disimpan di Google Drive via GAS, hanya link disimpan di Supabase
       ======================================================== */
    function sanitizeFileNamePart(val, maxLen = 45) {
        const cleaned = String(val || '')
            .replace(/[\\/:*?"<>|\r\n]+/g, '-')
            .replace(/\s+/g, ' ')
            .trim();
        if (!cleaned) return '-';
        return cleaned.length > maxLen ? cleaned.substring(0, maxLen).trim() : cleaned;
    }

    function generateBerkasPdfFileName(job, mode) {
        if (!job) return `BERKAS_${Date.now()}.pdf`;
        if (mode === 'rekapan_rental') {
            // Format Rental: tgl_No Armada_Deskripsi job_nama yg order_perusahaan_departemen-Section
            const deptSect = job.section
                ? `${sanitizeFileNamePart(job.departemen, 20)}-${sanitizeFileNamePart(job.section, 20)}`
                : sanitizeFileNamePart(job.departemen, 30);
            const parts = [
                sanitizeFileNamePart(formatDisplayDate(job.tgl_pelaksanaan), 15),
                sanitizeFileNamePart(job.unit || 'TANPA-UNIT', 25),
                sanitizeFileNamePart(job.deskripsi || '-', 45),
                sanitizeFileNamePart(job.nama_pemohon || '-', 30),
                sanitizeFileNamePart(job.perusahaan || '-', 25),
                deptSect
            ];
            return `${parts.join('_')}.pdf`;
        }
        // Format Bigcrane: tgl_No WO_no armada_deskripsi job_Lokasi/tujuan
        const lokTujuan = job.lokasi_tujuan
            ? `${sanitizeFileNamePart(job.lokasi_angkat, 25)}-${sanitizeFileNamePart(job.lokasi_tujuan, 25)}`
            : sanitizeFileNamePart(job.lokasi_angkat || '-', 40);
        const parts = [
            sanitizeFileNamePart(formatDisplayDate(job.tgl_pelaksanaan), 15),
            sanitizeFileNamePart(job.no_wo || '-', 25),
            sanitizeFileNamePart(job.unit || 'TANPA-UNIT', 25),
            sanitizeFileNamePart(job.deskripsi || '-', 45),
            lokTujuan
        ];
        return `${parts.join('_')}.pdf`;
    }

    function getJobBerkasByMode(job, mode) {
        if (!job) return { url: '', name: '', uploadedAt: '' };
        if (mode === 'rekapan_bigcrane') {
            return {
                url: job.berkas_bc_pdf_url || '',
                name: job.berkas_bc_pdf_name || '',
                uploadedAt: job.berkas_bc_pdf_uploaded_at || ''
            };
        }
        return {
            url: job.berkas_pdf_url || '',
            name: job.berkas_pdf_name || '',
            uploadedAt: job.berkas_pdf_uploaded_at || ''
        };
    }

    function openUploadBerkasModal(wo, mode) {
        const job = getOrders().find(j => j.no_wo === wo);
        if (!job) return;
        const resolvedMode = mode || (currentTab === 'rekapan_bigcrane' ? 'rekapan_bigcrane' : 'rekapan_rental');

        const modal = document.getElementById('uploadBerkasModal');
        if (!modal) return;

        document.getElementById('berkasTargetWo').value = job.no_wo;
        document.getElementById('berkasTargetMode').value = resolvedMode;
        document.getElementById('berkasModalTitle').innerText = resolvedMode === 'rekapan_bigcrane'
            ? 'Berkas PDF Rekapan Big Crane'
            : 'Berkas PDF Rekapan Rental';
        document.getElementById('berkasInfoWo').innerText = job.no_wo || '-';
        document.getElementById('berkasInfoUnit').innerText = job.unit || 'Belum ada unit';
        document.getElementById('berkasInfoPemohon').innerText = `${job.nama_pemohon || '-'} (${job.perusahaan || '-'})`;

        const autoName = generateBerkasPdfFileName(job, resolvedMode);
        document.getElementById('berkasAutoFileName').innerText = autoName;

        const fileInput = document.getElementById('berkasPdfFileInput');
        if (fileInput) fileInput.value = '';

        const berkasInfo = getJobBerkasByMode(job, resolvedMode);
        const statusBox = document.getElementById('berkasCurrentStatusBox');
        const pdfViewUrl = getDrivePdfViewUrl(berkasInfo.url);
        const hasPdf = !!pdfViewUrl;
        if (hasPdf) {
            const displayPdfName = berkasInfo.name || autoName;
            statusBox.className = 'rounded-lg p-2.5 text-[10px] border bg-emerald-50 border-emerald-200 text-emerald-800 space-y-1.5';
            statusBox.innerHTML = `
                <div class="flex items-center justify-between gap-2">
                    <span class="font-bold flex items-center gap-1"><i class="fa-solid fa-circle-check text-emerald-600"></i> Berkas PDF Sudah Ter-upload</span>
                    <a href="${escapeHtml(pdfViewUrl)}" target="_blank" rel="noopener noreferrer" class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 py-1 rounded text-[10px] inline-flex items-center gap-1 shadow-xs shrink-0">
                        <i class="fa-solid fa-up-right-from-square"></i> Buka PDF
                    </a>
                </div>
                <a href="${escapeHtml(pdfViewUrl)}" target="_blank" rel="noopener noreferrer" class="block font-mono text-[9px] text-emerald-700 hover:underline font-semibold break-all">${escapeHtml(displayPdfName)}</a>
            `;
        } else {
            statusBox.className = 'rounded-lg p-2.5 text-[10px] border bg-red-50 border-red-200 text-red-700 flex items-center gap-1.5 font-bold';
            statusBox.innerHTML = `<i class="fa-solid fa-circle-exclamation text-red-500"></i> Belum ada berkas PDF yang di-upload untuk order ini.`;
        }

        modal.classList.remove('hidden');
    }

    async function submitUploadBerkasPdf(e) {
        e.preventDefault();
        const wo = document.getElementById('berkasTargetWo')?.value;
        const mode = document.getElementById('berkasTargetMode')?.value || 'rekapan_rental';
        const fileInput = document.getElementById('berkasPdfFileInput');
        const btn = document.getElementById('btnSubmitBerkasPdf');

        const file = fileInput && fileInput.files ? fileInput.files[0] : null;
        if (!file) return showToast('Pilih file PDF terlebih dahulu!', 'error');

        const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        if (!isPdf) return showToast('Format berkas wajib file PDF (.pdf)!', 'error');
        if (file.size > 15 * 1024 * 1024) return showToast('Ukuran file PDF maksimal 15 MB!', 'error');

        let jobs = getOrders();
        const idx = jobs.findIndex(j => j.no_wo === wo);
        if (idx === -1) return showToast('Data order tidak ditemukan!', 'error');
        const job = jobs[idx];

        const uploadScriptUrl = (typeof GOOGLE_PDF_SCRIPT_URL !== 'undefined' && GOOGLE_PDF_SCRIPT_URL && GOOGLE_PDF_SCRIPT_URL.startsWith('http'))
            ? GOOGLE_PDF_SCRIPT_URL
            : GOOGLE_SCRIPT_URL;

        if (!uploadScriptUrl || !uploadScriptUrl.startsWith('http')) {
            return showToast('URL Google Apps Script belum dikonfigurasi!', 'error');
        }

        const targetFileName = generateBerkasPdfFileName(job, mode);
        const origBtnHtml = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Mengunggah PDF ke Drive...';
        }

        try {
            const base64Data = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => {
                    const result = String(reader.result || '');
                    const commaIdx = result.indexOf(',');
                    resolve(commaIdx !== -1 ? result.slice(commaIdx + 1) : result);
                };
                reader.onerror = () => reject(new Error('Gagal membaca file PDF'));
                reader.readAsDataURL(file);
            });

            const gasRes = await fetch(uploadScriptUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify({
                    token: GAS_API_SECRET,
                    action: 'upload_pdf',
                    category: mode === 'rekapan_bigcrane' ? 'bigcrane' : 'rental',
                    no_wo: job.no_wo,
                    fileName: targetFileName,
                    mimeType: 'application/pdf',
                    base64Data: base64Data
                })
            });

            if (!gasRes.ok) throw new Error('HTTP ' + gasRes.status);
            const resJson = await gasRes.json();

            if (!resJson || !resJson.url || (resJson.status && resJson.status !== 'success')) {
                throw new Error((resJson && resJson.message) || 'Google Apps Script belum mengembalikan URL PDF. Pastikan script GAS sudah di-update & re-deploy.');
            }

            const normalizedPdfUrl = resJson.fileId
                ? `https://drive.google.com/file/d/${resJson.fileId}/view`
                : getDrivePdfViewUrl(resJson.url);

            const isOldGasVersion = (resJson.type !== 'pdf') || /^FOTO_/i.test(String(resJson.fileName || ''));
            const savedPdfName = (!isOldGasVersion && resJson.fileName) ? resJson.fileName : targetFileName;

            if (btn) btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menyimpan link ke Supabase...';

            const uploadedAt = new Date().toISOString();
            const isBigCraneBerkas = (mode === 'rekapan_bigcrane');
            const updatePayload = isBigCraneBerkas
                ? {
                    berkas_bc_pdf_url: normalizedPdfUrl,
                    berkas_bc_pdf_name: savedPdfName,
                    berkas_bc_pdf_uploaded_at: uploadedAt
                }
                : {
                    berkas_pdf_url: normalizedPdfUrl,
                    berkas_pdf_name: savedPdfName,
                    berkas_pdf_uploaded_at: uploadedAt
                };

            if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
                if (supabaseClient) {
                    const { error } = await supabaseClient
                        .from('orders')
                        .update(updatePayload)
                        .eq('no_wo', wo);
                    if (error) {
                        const msg = String(error.message || '').toLowerCase();
                        if (msg.includes('berkas_bc_pdf') || (isBigCraneBerkas && msg.includes('column'))) {
                            throw new Error('Kolom berkas_bc_pdf_url belum ada di Supabase. Jalankan ulang file SQL setup_berkas_rekapan.sql di Supabase SQL Editor!');
                        }
                        if (msg.includes('berkas_pdf') || msg.includes('column')) {
                            throw new Error('Kolom berkas_pdf_url belum ada di Supabase. Jalankan file SQL setup_berkas_rekapan.sql di Supabase SQL Editor!');
                        }
                        throw new Error(error.message || 'Gagal menyimpan link PDF ke Supabase');
                    }
                } else {
                    const sbRes = await fetch(`${SUPABASE_URL}/rest/v1/orders?no_wo=eq.${encodeURIComponent(wo)}`, {
                        method: 'PATCH',
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': SUPABASE_KEY,
                            'Authorization': `Bearer ${SUPABASE_KEY}`,
                            'Prefer': 'return=minimal'
                        },
                        body: JSON.stringify(updatePayload)
                    });
                    if (!sbRes.ok) {
                        const errText = await sbRes.text().catch(() => '');
                        if (errText.toLowerCase().includes('berkas_bc_pdf')) {
                            throw new Error('Kolom berkas_bc_pdf_url belum ada di Supabase. Jalankan ulang file SQL setup_berkas_rekapan.sql di Supabase SQL Editor!');
                        }
                        if (errText.toLowerCase().includes('berkas_pdf')) {
                            throw new Error('Kolom berkas_pdf_url belum ada di Supabase. Jalankan file SQL setup_berkas_rekapan.sql di Supabase SQL Editor!');
                        }
                        throw new Error('Gagal simpan ke Supabase: HTTP ' + sbRes.status);
                    }
                }
            }

            if (isBigCraneBerkas) {
                jobs[idx].berkas_bc_pdf_url = updatePayload.berkas_bc_pdf_url;
                jobs[idx].berkas_bc_pdf_name = updatePayload.berkas_bc_pdf_name;
                jobs[idx].berkas_bc_pdf_uploaded_at = updatePayload.berkas_bc_pdf_uploaded_at;
            } else {
                jobs[idx].berkas_pdf_url = updatePayload.berkas_pdf_url;
                jobs[idx].berkas_pdf_name = updatePayload.berkas_pdf_name;
                jobs[idx].berkas_pdf_uploaded_at = updatePayload.berkas_pdf_uploaded_at;
            }
            window.globalOrdersCache = jobs;
            saveOrders(jobs);

            const modal = document.getElementById('uploadBerkasModal');
            if (modal) modal.classList.add('hidden');
            if (isOldGasVersion) {
                showToast('Link tersimpan, namun GAS belum diperbarui ke New Version (nama file di Drive masih format lama).', 'error');
            } else {
                showToast('Berkas PDF berhasil di-upload ke Drive & link tersimpan!', 'success');
            }
            renderApp(true);
        } catch (err) {
            console.error('Upload berkas PDF gagal:', err);
            showToast(err.message || 'Gagal mengunggah berkas PDF!', 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = origBtnHtml;
            }
        }
    }

