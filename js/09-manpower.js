    function getManpowerWorkflow() {
        const settings = getSettings() || {};
        
        const getUnitCard = (type, modeVar, iconUrl, iconClass, label) => {
            const bgStyle = iconUrl ? `style="background-image: url('${iconUrl}'); background-size: cover; background-position: center;"` : '';
            const content = iconUrl 
                ? `<div class="absolute inset-0 bg-slate-900/40 group-hover:bg-slate-900/20 transition-colors"></div><span class="font-bold text-white text-sm sm:text-base uppercase relative z-10 tracking-widest drop-shadow-lg text-center leading-tight px-2">${label}</span>`
                : `<div class="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-slate-50 group-hover:bg-cyan-50 flex items-center justify-center transition-colors"><i class="fa-solid ${iconClass} text-2xl sm:text-3xl text-slate-400 group-hover:text-cyan-600"></i></div><span class="font-bold text-slate-700 text-[11px] sm:text-xs uppercase tracking-wide text-center leading-tight mt-2 px-2">${label}</span>`;
            return `<button onclick="${modeVar}='${type}'; renderApp(false);" class="relative bg-white border border-slate-200 hover:border-cyan-500 hover:shadow-md rounded-xl flex flex-col items-center justify-center shadow-sm transition-all group aspect-square sm:aspect-[4/3] w-full sm:w-44 overflow-hidden" ${bgStyle}>${content}</button>`;
        };

        const btnCT = getUnitCard('Crane Truck', 'mpFleetMode', settings.icon_ct_url, 'fa-truck-moving', 'Crane Truck');
        const btnBC = getUnitCard('Big Crane', 'mpFleetMode', settings.icon_bc_url, 'fa-truck-ramp-box', 'Big Crane');
        const btnLB = getUnitCard('Lowboy', 'mpFleetMode', settings.icon_lb_url, 'fa-trailer', 'Lowboy');

        if (!mpFleetMode) return `<div class="min-h-[70vh] flex flex-col items-center justify-center max-w-[900px] mx-auto w-full px-4 py-8"><h2 class="text-sm sm:text-base font-bold text-slate-800 mb-6 text-center"><i class="fa-solid fa-list-check mr-1.5 text-cyan-600"></i>Pilih Unit Armada</h2><div class="grid grid-cols-2 sm:flex sm:flex-row sm:justify-center gap-4 sm:gap-6 w-full max-w-2xl mx-auto">${btnCT}${btnBC}${btnLB}</div></div>`;

        const m = getMasterData(); let unitOptions = [];
        if (mpFleetMode === 'Crane Truck') unitOptions = m.unit_ct || []; 
        let filterUnit = document.getElementById('mp_filter_unit') ? document.getElementById('mp_filter_unit').value : 'ALL';
        
        let tglMulai = document.getElementById('mp_filter_mulai') ? document.getElementById('mp_filter_mulai').value : getShiftDateString();
        let tglSelesai = document.getElementById('mp_filter_selesai') ? document.getElementById('mp_filter_selesai').value : getShiftDateString();

        let jobs = getOrders().filter(j => j.kategori === mpFleetMode);

        const todayShiftDate = getShiftDateString();

        // Filter tanggal HANYA berlaku untuk tab riwayat (COMPLETED & CANCELED)
        // Untuk tab ON PROGRESS & PENDING: TIDAK ADA filter tanggal sehingga semua job selalu tampil penuh
        const isHistoryPanel = (currentMpPanel === 'COMPLETED' || currentMpPanel === 'CANCELED');
        if (isHistoryPanel) {
            jobs = jobs.filter(j => {
                const opDate = getJobOperationalDate(j);
                return opDate >= tglMulai && opDate <= tglSelesai;
            });
        } else if (currentMpPanel === 'ON PROGRESS') {
            // KHUSUS ON PROGRESS: Hanya tampilkan pekerjaan hari ini atau hari sebelumnya (<= hari ini)
            // Pekerjaan yang dijadwalkan untuk esok hari atau tanggal mendatang otomatis disembunyikan sampai harinya tiba
            jobs = jobs.filter(j => {
                const opDate = getJobOperationalDate(j);
                return !opDate || opDate <= todayShiftDate;
            });
        }
        
        if (currentMpPanel === 'PENDING') {
            jobs = jobs.filter(j => j.status === 'PENDING');
        } else if (currentMpPanel === 'ON PROGRESS') {
            // Tampilkan job yang sudah divalidasi (OPEN - menunggu pickup) maupun yang sedang berjalan (ON PROGRESS)
            jobs = jobs.filter(j => j.status === 'OPEN' || j.status === 'ON PROGRESS');
        } else {
            jobs = jobs.filter(j => j.status === currentMpPanel);
        }
        if (mpFleetMode === 'Crane Truck' && filterUnit !== 'ALL') jobs = jobs.filter(j => j.unit === filterUnit);

        let unitFilterHtml = mpFleetMode === 'Crane Truck' ? `<select id="mp_filter_unit" onchange="renderApp(true)" class="text-[9px] font-bold bg-white border border-slate-300 text-slate-700 rounded-full px-2 py-1 outline-none shadow-sm focus:border-cyan-500 cursor-pointer ml-auto"><option value="ALL">Semua Unit</option>${unitOptions.map(u => `<option value="${u}" ${filterUnit === u ? 'selected' : ''}>${u}</option>`).join('')}</select>` : '';

        // Elemen filter tanggal: Hanya dirender ketika membuka tab COMPLETED atau CANCELED
        let dateFilterHtml = isHistoryPanel ? `
        <div class="flex items-center gap-1.5 text-[10px] shrink-0">
            <div class="flex items-center bg-white border border-slate-200 rounded-full px-3 py-1 shadow-2xs shrink-0">
                <span class="text-[10px] text-slate-500 font-medium mr-1.5 select-none">Dari:</span>
                <input type="date" id="mp_filter_mulai" class="bg-transparent text-slate-700 font-semibold focus:outline-none text-[10px] cursor-pointer" value="${tglMulai}" onchange="renderApp(true)">
            </div>
            <div class="flex items-center bg-white border border-slate-200 rounded-full px-3 py-1 shadow-2xs shrink-0">
                <span class="text-[10px] text-slate-500 font-medium mr-1.5 select-none">Ke:</span>
                <input type="date" id="mp_filter_selesai" class="bg-transparent text-slate-700 font-semibold focus:outline-none text-[10px] cursor-pointer" value="${tglSelesai}" onchange="renderApp(true)">
            </div>
            <button type="button" onclick="resetMpDateFilter()" class="w-7 h-7 rounded-full bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-700 transition-colors shadow-2xs shrink-0 cursor-pointer" title="Reset Filter Tanggal">
                <i class="fa-solid fa-rotate-left text-[10px]"></i>
            </button>
        </div>` : '';

        let html = `
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2 mt-1">
            <div class="flex items-center gap-2">
                <button onclick="mpFleetMode=null; renderApp(false);" class="w-6 h-6 rounded-sm border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 bg-white shadow-sm" title="Kembali">
                    <i class="fa-solid fa-arrow-left text-[10px]"></i>
                </button>
                <h2 class="text-xs font-bold text-slate-800 flex items-center gap-1">
                    Tugas: <span class="text-cyan-600">${mpFleetMode}</span>
                </h2>
                <!-- TOMBOL SYNC REALTIME KHUSUS MP -->
                <button onclick="fetchFromSupabase(true)" class="bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-600 font-bold px-2 py-0.5 rounded text-[9px] flex items-center gap-1 transition-colors shadow-2xs cursor-pointer ml-1" title="Sinkronkan Data Terbaru">
                    <i class="fa-solid fa-rotate"></i> Sync
                </button>
            </div>
            ${dateFilterHtml}
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div class="flex gap-1 overflow-x-auto hide-scrollbar bg-white p-0.5 rounded-full shadow-sm border border-slate-200">${['ON PROGRESS', 'PENDING', 'COMPLETED', 'CANCELED'].map(panel => `<button onclick="currentMpPanel='${panel}'; renderApp(true)" class="px-2.5 py-1 rounded-full text-[9px] font-bold whitespace-nowrap transition-colors ${currentMpPanel === panel ? 'bg-[#0891b2] text-white shadow-sm' : 'text-slate-500 hover:bg-slate-100'}">${panel}</button>`).join('')}</div>
            ${unitFilterHtml}
        </div>
        <div class="space-y-2 pb-4">`;

        if (jobs.length === 0) html += `<div class="bg-white rounded-md p-4 text-center border shadow-sm"><p class="text-slate-400 text-[11px]">Tidak ada tugas pada kategori ini.</p></div>`;

        jobs.forEach(job => {
            const mpBadgeHtml = job.status === 'OPEN'
                ? `<span class="bg-[#dce6f2] text-[#3b5975] border border-[#b4c7dc] text-[9px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider">OPEN</span>`
                : (job.status === 'ON PROGRESS'
                    ? `<span class="bg-blue-100 text-blue-700 border border-blue-200 text-[9px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider">ON PROGRESS</span>`
                    : '');

            html += `
            <div class="bg-white rounded-md p-3 border border-slate-200 shadow-sm relative text-[11px]">
                <div class="flex justify-between items-center mb-2 pb-1.5 border-b border-slate-100">
                    <div class="flex items-center gap-2">
                        <div class="text-xs sm:text-sm font-mono cursor-pointer hover:underline tracking-tight flex items-center gap-1.5 ${getWoColorClass(job, 'text-cyan-700 font-black')}" onclick="viewJobDetail('${escapeHtml(job.no_wo)}')" title="Buka Detail">
                            <i class="fa-solid fa-file-lines text-cyan-500 text-[11px]"></i>
                            <span>${escapeHtml(job.no_wo)}</span>
                        </div>
                        ${mpBadgeHtml}
                    </div>
                    <div class="text-[13px] sm:text-sm bg-cyan-50 text-cyan-700 border border-cyan-200 px-2.5 py-1 rounded-md font-extrabold shadow-xs">
                        Unit: ${escapeHtml(job.unit || '-')}
                    </div>
                </div>
                <div class="font-bold text-slate-800 text-xs mb-1">Req: ${escapeHtml(formatDisplayDate(job.tgl_pelaksanaan))} ${escapeHtml(job.jam_pelaksanaan || '')}</div>
                ${job.kategori !== 'Big Crane' ? `<div class="text-[11px] text-slate-500 mb-3 truncate">Lokasi: ${escapeHtml(job.lokasi_angkat || '-')} ➔ ${escapeHtml(job.lokasi_tujuan || '-')}</div>` : `<div class="text-[11px] text-slate-500 mb-1 truncate"><i class="fa-solid fa-location-dot text-orange-500 mr-1"></i>Lokasi: ${escapeHtml(job.lokasi_angkat || '-')}</div><div class="text-[11px] text-slate-500 mb-3 truncate border-l-2 border-slate-300 pl-1">${escapeHtml(job.deskripsi)}</div>`}
                <div class="flex gap-1.5 flex-wrap">
                    ${job.status === 'OPEN' ? `
                        <button onclick="openPickupModal('${job.no_wo}')" class="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-sm text-[11px] shadow-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
                            <i class="fa-solid fa-hand-pickup fa-hand-holding-hand"></i> Pickup Job
                        </button>
                    ` : ''}
                    ${job.status === 'ON PROGRESS' ? `
                        <button onclick="openManpowerAction('${job.no_wo}', 'COMPLETED')" class="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-1.5 rounded-sm text-[11px] shadow-sm"><i class="fa-solid fa-check"></i> Close Job</button>
                        <button onclick="openManpowerAction('${job.no_wo}', 'PENDING')" class="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-bold py-1.5 rounded-sm text-[11px] shadow-sm"><i class="fa-solid fa-pause"></i> Pending</button>
                        <button onclick="initiateCancelJob('${job.no_wo}')" class="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-1.5 rounded-sm text-[11px] shadow-sm"><i class="fa-solid fa-xmark"></i> Cancel</button>
                        <button onclick="copyJobToWA('${escapeJsAttr(job.no_wo)}', false)" class="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-1.5 px-2 rounded-sm text-[11px] shadow-2xs flex items-center justify-center gap-1 transition-colors shrink-0 whitespace-nowrap" title="Salin Job">
                            <i class="fa-regular fa-copy text-[10px]"></i> Salin Job
                        </button>
                    ` : ''}
                    ${job.status === 'PENDING' ? `
                        <div class="text-[10px] text-orange-600 font-bold w-full text-center bg-orange-50 py-1.5 rounded-sm border border-orange-200 shadow-sm mb-1"><i class="fa-solid fa-clock mr-1"></i> Job Pending - Menunggu Validasi Lanjutan dari GL</div>
                        <button onclick="copyJobToWA('${escapeJsAttr(job.no_wo)}', false)" class="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-1.5 px-2 rounded-sm text-[11px] shadow-2xs flex items-center justify-center gap-1 transition-colors shrink-0 whitespace-nowrap" title="Salin Job">
                            <i class="fa-regular fa-copy text-[10px]"></i> Salin Job
                        </button>
                    ` : ''}
                    ${(job.status === 'COMPLETED' || job.status === 'CANCELED') ? `
                        <button onclick="copyJobToWA('${escapeJsAttr(job.no_wo)}', false)" class="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-1.5 px-2 rounded-sm text-[11px] shadow-2xs flex items-center justify-center gap-1 transition-colors shrink-0 whitespace-nowrap" title="Salin Job">
                            <i class="fa-regular fa-copy text-[10px]"></i> Salin Job
                        </button>
                    ` : ''}
                </div>
            </div>`;
        });

        html += `</div>`;
        return html;
    }

    function openPickupModal(wo) {
        pendingPickupWo = wo;
        const job = getOrders().find(j => j.no_wo === wo);
        if (!job) return;

        const container = document.getElementById('pickupPromptContent');
        if (container) {
            container.innerHTML = `
                <div class="bg-[#dce6f2]/60 border border-[#b4c7dc] rounded-lg p-2.5 mb-4 text-left space-y-1">
                    <div class="flex justify-between items-center">
                        <span class="font-mono font-bold text-[#3b5975] text-xs">${escapeHtml(job.no_wo)}</span>
                        <span class="text-[9px] font-extrabold bg-white text-[#3b5975] px-2 py-0.5 rounded border border-[#b4c7dc]">Unit: ${escapeHtml(job.unit || '-')}</span>
                    </div>
                    <div class="text-[10px] text-slate-700 font-semibold">Req: ${escapeHtml(formatDisplayDate(job.tgl_pelaksanaan))} ${escapeHtml(job.jam_pelaksanaan || '')}</div>
                    ${job.kategori !== 'Big Crane' ? `<div class="text-[10px] text-slate-600 truncate"><i class="fa-solid fa-location-dot text-orange-500 mr-1"></i>${escapeHtml(job.lokasi_angkat || '-')} ➔ ${escapeHtml(job.lokasi_tujuan || '-')}</div>` : `<div class="text-[10px] text-slate-600 truncate"><i class="fa-solid fa-location-dot text-orange-500 mr-1"></i>${escapeHtml(job.lokasi_angkat || '-')}</div>`}
                    <div class="text-[10px] text-slate-600 line-clamp-2 pt-0.5 border-t border-[#b4c7dc]/50">${escapeHtml(job.deskripsi || '-')}</div>
                </div>
                <div class="flex gap-2.5">
                    <button type="button" onclick="handlePickupDecision('${escapeJsAttr(job.no_wo)}', true)" class="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg text-xs transition-colors shadow-sm flex items-center justify-center gap-1.5 cursor-pointer">
                        <i class="fa-solid fa-check"></i> Ambil
                    </button>
                    <button type="button" onclick="handlePickupDecision('${escapeJsAttr(job.no_wo)}', false)" class="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-2.5 rounded-lg text-xs transition-colors shadow-sm flex items-center justify-center gap-1.5 cursor-pointer">
                        <i class="fa-solid fa-xmark"></i> Tidak
                    </button>
                </div>
            `;
        }
        document.getElementById('pickupPromptModal').classList.remove('hidden');
    }

    async function handlePickupDecision(wo, isTaken) {
        const modal = document.getElementById('pickupPromptModal');
        if (modal) modal.classList.add('hidden');

        if (!isTaken) {
            // Jika pilih TIDAK (Merah), arahkan ke modal pembatalan untuk mengisi keterangan cancel
            initiateCancelJob(wo);
            return;
        }

        // Jika pilih AMBIL (Biru), ubah status menjadi ON PROGRESS
        let jobs = getOrders();
        let idx = jobs.findIndex(j => j.no_wo === wo);
        if (idx !== -1) {
            jobs[idx].status = 'ON PROGRESS';
            saveOrders(jobs);
            await syncSingleOrderToSupabase(jobs[idx]);
            showToast(`Job ${wo} berhasil di-pickup (ON PROGRESS)!`, 'success');
            renderApp(true);
        }
        pendingPickupWo = null;
    }

    function openManpowerAction(wo, status) {
        currentActionWo = wo;
        currentActionStatus = status;
        const job = getOrders().find(j => j.no_wo === wo);
        if (!job) return;
        
        const m = getMasterData();
        
        const mTitle = document.getElementById('mpActionTitle');
        if (mTitle) {
            mTitle.innerText = status === 'COMPLETED' ? 'Selesaikan Pekerjaan (Close Job)' : 'Tunda Pekerjaan (Pending)';
        }

        // Daftar unit armada sesuai kategori pekerjaan (hanya unit aktif yang dapat dipilih)
        let unitList = [];
        if (job.kategori === 'Crane Truck') unitList = m.unit_ct || [];
        else if (job.kategori === 'Big Crane') unitList = m.unit_big_crane || [];
        else if (job.kategori === 'Lowboy') unitList = m.unit_lowboy || [];

        const availableUnits = unitList.filter(u => {
            const st = getUnitStatus(u);
            return st.status === 'ACTIVE' || (job.unit && job.unit === u);
        });
        const unitOptions = availableUnits.map(u => `<option value="${u}" ${job.unit === u ? 'selected' : ''}>${u}</option>`).join('');
        
        // Mengambil daftar Operator & Rigger langsung dari Manajemen Akun (users)
        const operatorsList = getAccountOperators();
        if (job.operator && !operatorsList.includes(job.operator)) operatorsList.unshift(job.operator);
        const opOptions = operatorsList.map(o => `<option value="${o}" ${job.operator === o ? 'selected' : ''}>${o}</option>`).join('');

        const riggersList = getAccountRiggers();
        if (job.rigger && !riggersList.includes(job.rigger)) riggersList.unshift(job.rigger);
        const rigOptions1 = riggersList.map(r => `<option value="${r}" ${job.rigger === r ? 'selected' : ''}>${r}</option>`).join('');
        const rigOptions2 = riggersList.map(r => `<option value="${r}" ${job.rigger2 === r ? 'selected' : ''}>${r}</option>`).join('');

        const targetLabel = job.jam_pelaksanaan ? `Jam ${job.jam_pelaksanaan}` : formatDisplayDate(job.tgl_pelaksanaan);
        const durasiReqLabel = job.durasi_request || '-';

        const content = document.getElementById('mpActionContent');
        if (content) {
            content.innerHTML = `
                <!-- Ringkasan Informasi Job Lapangan -->
                <div class="bg-cyan-50/70 border border-cyan-200 rounded-lg p-2.5 mb-3 text-left space-y-1 shadow-2xs">
                    <div class="flex justify-between items-center border-b border-cyan-100 pb-1">
                        <span class="font-mono text-xs sm:text-sm tracking-tight ${getWoColorClass(job, 'text-cyan-800 font-black')}">${escapeHtml(job.no_wo)}</span>
                        <span class="text-[9px] font-bold text-cyan-700 bg-white px-2 py-0.5 rounded border border-cyan-200">${escapeHtml(job.kategori)}</span>
                    </div>
                    <div class="text-[10px] text-slate-700">
                        <span class="text-slate-400 font-normal">Pemohon:</span> <strong class="text-slate-800 uppercase">${escapeHtml(job.nama_pemohon || '-')}</strong> <span class="text-slate-500 font-semibold">(${escapeHtml([job.perusahaan, job.departemen, job.section].filter(Boolean).join(' - ') || '-')})</span>
                    </div>
                    ${job.kategori !== 'Big Crane' ? `
                    <div class="text-[10px] text-slate-700">
                        <span class="text-slate-400 font-normal">Rute:</span> <span class="text-orange-600 font-bold">${escapeHtml(job.lokasi_angkat || '-')}</span> <i class="fa-solid fa-arrow-right text-[8px] text-slate-400 mx-0.5"></i> <span class="text-emerald-600 font-bold">${escapeHtml(job.lokasi_tujuan || '-')}</span>
                    </div>` : (job.lokasi_angkat ? `
                    <div class="text-[10px] text-slate-700">
                        <span class="text-slate-400 font-normal">Lokasi Kerja:</span> <span class="text-orange-600 font-bold">${escapeHtml(job.lokasi_angkat)}</span>
                    </div>` : '')}
                    <div class="text-[10px] text-slate-700 bg-white/90 p-1.5 rounded border border-cyan-100 mt-1">
                        <span class="text-slate-400 font-semibold block text-[8px] uppercase tracking-wider">Deskripsi Pekerjaan:</span>
                        <span class="font-medium text-slate-800 leading-snug">${escapeHtml(job.deskripsi || '-')}</span>
                    </div>
                    <div class="text-[9px] text-blue-700 font-bold pt-1 flex items-center justify-between border-t border-cyan-100/60 mt-1">
                        <span><i class="fa-regular fa-clock mr-0.5"></i> Target: ${targetLabel}</span>
                        <span><i class="fa-solid fa-hourglass-half mr-0.5"></i> Durasi: ${durasiReqLabel}</span>
                    </div>
                </div>

                <form onsubmit="submitManpowerAction(event)" class="space-y-2.5 text-left">
                    <!-- Unit Armada (Dapat ditukar/disesuaikan oleh MP di lapangan) -->
                    <div>
                        <div class="flex items-center justify-between mb-0.5">
                            <label class="block text-[10px] font-bold text-slate-700">Unit Armada (${job.kategori}) *</label>
                            <span class="text-[8px] font-bold text-cyan-600 italic"><i class="fa-solid fa-arrows-rotate mr-0.5"></i>Bisa ubah jika tukar unit</span>
                        </div>
                        <select id="mp_unit" class="w-full border-2 border-cyan-400 bg-cyan-50/40 rounded-md px-2.5 py-1.5 text-xs focus:border-cyan-600 outline-none font-extrabold text-cyan-950 cursor-pointer shadow-2xs" required>
                            <option value="" disabled ${!job.unit ? 'selected' : ''}>-- Pilih Unit --</option>
                            ${unitOptions}
                        </select>
                    </div>

                    <!-- Operator & Rigger 1 (Bisa disesuaikan MP jika ada rolling) -->
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Operator *</label>
                            <select id="mp_operator" class="w-full border border-slate-300 rounded-md px-2 py-1.5 text-xs focus:border-cyan-500 outline-none bg-white font-semibold cursor-pointer" required>
                                <option value="" disabled ${!job.operator ? 'selected' : ''}>-- Operator --</option>
                                ${opOptions}
                            </select>
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Rigger 1 *</label>
                            <select id="mp_rigger" class="w-full border border-slate-300 rounded-md px-2 py-1.5 text-xs focus:border-cyan-500 outline-none bg-white font-semibold cursor-pointer" required>
                                <option value="" disabled ${!job.rigger ? 'selected' : ''}>-- Rigger --</option>
                                ${rigOptions1}
                            </select>
                        </div>
                    </div>

                    ${job.kategori === 'Big Crane' ? `
                    <div>
                        <label class="block text-[10px] font-semibold text-slate-500 mb-0.5">Rigger 2 (Opsional)</label>
                        <select id="mp_rigger2" class="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-xs focus:border-cyan-500 outline-none bg-white font-medium cursor-pointer">
                            <option value="">-- Pilih --</option>
                            ${rigOptions2}
                        </select>
                    </div>` : ''}

                    <!-- Mulai dan Selesai Aktual -->
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Mulai Aktual *</label>
                            <input type="time" id="mp_start_time" value="${job.jam_start_aktual || ''}" class="w-full border border-slate-300 rounded-md px-2 py-1 text-xs focus:border-cyan-500 outline-none text-slate-700 font-bold" required>
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Selesai Aktual *</label>
                            <input type="time" id="mp_end_time" value="${job.jam_end_aktual || ''}" class="w-full border border-slate-300 rounded-md px-2 py-1 text-xs focus:border-cyan-500 outline-none text-slate-700 font-bold" required>
                        </div>
                    </div>

                    <!-- Final Inspeksi -->
                    <div>
                        <label class="block text-[10px] font-bold text-emerald-600 mb-0.5 flex items-center gap-1">
                            <i class="fa-solid fa-check text-[10px]"></i> Final Inspeksi ${status === 'COMPLETED' ? '*' : '(Opsional)'}
                        </label>
                        <input type="time" id="mp_final_insp" value="${job.final_inspeksi || ''}" class="w-full border border-emerald-400 bg-emerald-50/20 rounded-md px-2 py-1 text-xs focus:border-emerald-600 outline-none text-emerald-800 font-semibold" ${status === 'COMPLETED' ? 'required' : ''}>
                    </div>

                    ${status === 'PENDING' ? `
                    <!-- Alasan Pending -->
                    <div>
                        <label class="block text-[10px] font-bold text-orange-500 mb-0.5 flex items-center gap-1">
                            <i class="fa-solid fa-rotate-left text-[10px]"></i> Alasan Pending *
                        </label>
                        <textarea id="mp_pending_reason" class="w-full border border-orange-300 bg-orange-50/20 rounded-md px-2 py-1.5 text-xs focus:border-orange-500 outline-none h-14" placeholder="Ketik alasan pending..." required></textarea>
                    </div>` : ''}

                    <!-- Tombol Aksi -->
                    <div class="pt-2">
                        ${status === 'COMPLETED' ? `
                        <button type="submit" class="w-full bg-[#059669] hover:bg-emerald-700 text-white font-bold py-2.5 rounded-md text-xs transition-colors shadow flex items-center justify-center gap-1.5">
                            <i class="fa-solid fa-check text-xs"></i> PROSES CLOSE JOB
                        </button>` : `
                        <button type="submit" class="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 rounded-md text-xs transition-colors shadow flex items-center justify-center gap-1.5">
                            <i class="fa-solid fa-pause text-xs"></i> SIMPAN PENDING
                        </button>`}
                    </div>
                </form>
            `;
        }
        document.getElementById('mpActionModal').classList.remove('hidden');
    }

    function submitManpowerAction(e) {
        e.preventDefault();
        if (!currentActionWo) return;
        let job = getOrders().find(j => j.no_wo === currentActionWo);
        if (!job) return;

        let unitVal = document.getElementById('mp_unit')?.value || job.unit || '';
        let startTime = document.getElementById('mp_start_time').value;
        let endTime = document.getElementById('mp_end_time').value;
        let finalInsp = document.getElementById('mp_final_insp')?.value || '';
        let operatorVal = document.getElementById('mp_operator')?.value || '';
        let riggerVal = document.getElementById('mp_rigger')?.value || '';
        let rigger2Val = document.getElementById('mp_rigger2')?.value || '';
        let pendingReason = document.getElementById('mp_pending_reason')?.value.trim() || '';

        // Hitung durasi kerja aktual
        let [h1, m1] = startTime.split(':').map(Number);
        let [h2, m2] = endTime.split(':').map(Number);
        let actualMin = (h2 * 60 + m2) - (h1 * 60 + m1);
        if (actualMin < 0) actualMin += 1440; // Lintas tengah malam

        // Evaluasi toleransi waktu keterlambatan datang (> 15 menit)
        let telatMinutes = 0;
        if (job.jam_pelaksanaan && startTime) {
            let [th, tm] = job.jam_pelaksanaan.split(':').map(Number);
            let targetMin = th * 60 + tm;
            let startMin = h1 * 60 + m1;
            let diff = startMin - targetMin;
            if (diff < -720) diff += 1440;
            if (diff > 720) diff -= 1440;
            if (diff > 15) telatMinutes = diff;
        }

        // Evaluasi toleransi durasi pekerjaan overtime (> 15 menit)
        let overMinutes = 0;
        if (job.durasi_request) {
            let reqMin = 0;
            if (job.durasi_request.includes('HARI')) {
                let days = parseFloat(job.durasi_request) || 0;
                reqMin = days * 24 * 60;
            } else {
                let hours = parseFloat(job.durasi_request) || 0;
                reqMin = hours * 60;
            }
            if (reqMin > 0 && (actualMin - reqMin) > 15) {
                overMinutes = actualMin - reqMin;
            }
        }

        pendingActionData = {
            wo: currentActionWo,
            status: currentActionStatus,
            unit: unitVal,
            startTime: startTime,
            endTime: endTime,
            finalInsp: finalInsp,
            operator: operatorVal,
            rigger: riggerVal,
            rigger2: rigger2Val,
            pendingReason: pendingReason,
            actualMinutes: actualMin,
            telatMinutes: telatMinutes,
            overMinutes: overMinutes
        };

        // Jika terdapat toleransi waktu yang terlanggar, buka modal kendala
        if (telatMinutes > 0 || overMinutes > 0) {
            showKendalaModal(telatMinutes, overMinutes);
        } else {
            finalizeJobAction('', '');
        }
    }

    function showKendalaModal(telatMin, overMin) {
        const c = document.getElementById('kendalaContent');
        if (!c) return;

        let telatHtml = '';
        let overHtml = '';

        if (telatMin > 0) {
            const formattedTelat = formatDurationHM(telatMin);
            telatHtml = `
                <div class="mb-3">
                    <label class="block text-[10px] font-bold text-red-600 mb-1 flex items-center gap-1">
                        <i class="fa-solid fa-triangle-exclamation"></i> Alasan Telat Datang (+${formattedTelat}) *
                    </label>
                    <textarea id="kendala_telat_text" class="w-full border border-red-300 bg-red-50/20 rounded-md px-2.5 py-1.5 text-xs focus:border-red-500 outline-none h-14" placeholder="Ketik alasan telat datang..." required></textarea>
                </div>
            `;
        }

        if (overMin > 0) {
            const formattedOver = formatDurationHM(overMin);
            overHtml = `
                <div class="mb-3">
                    <label class="block text-[10px] font-bold text-orange-600 mb-1 flex items-center gap-1">
                        <i class="fa-solid fa-hourglass-half"></i> Alasan Over Job (+${formattedOver}) *
                    </label>
                    <textarea id="kendala_over_text" class="w-full border border-orange-300 bg-orange-50/20 rounded-md px-2.5 py-1.5 text-xs focus:border-orange-500 outline-none h-14" placeholder="Ketik alasan pekerjaan overtime..." required></textarea>
                </div>
            `;
        }

        c.innerHTML = `
            <p class="text-[10px] text-slate-600 mb-3 leading-relaxed">
                Pekerjaan terdeteksi melebihi toleransi waktu (15 menit). Silakan masukkan alasan kendala:
            </p>
            <form onsubmit="submitKendalaAction(event)">
                ${telatHtml}
                ${overHtml}
                <div class="flex gap-2 mt-4">
                    <button type="button" onclick="document.getElementById('kendalaModal').classList.add('hidden')" class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 rounded-md text-xs transition-colors">
                        Batal
                    </button>
                    <button type="submit" class="flex-1 bg-[#0891b2] hover:bg-cyan-700 text-white font-bold py-2 rounded-md text-xs transition-colors shadow">
                        Simpan Kendala
                    </button>
                </div>
            </form>
        `;
        document.getElementById('kendalaModal').classList.remove('hidden');
    }

    function submitKendalaAction(e) {
        e.preventDefault();
        const telatEl = document.getElementById('kendala_telat_text');
        const overEl = document.getElementById('kendala_over_text');

        let telatReason = telatEl ? telatEl.value.trim() : '';
        let overReason = overEl ? overEl.value.trim() : '';

        if (pendingActionData.telatMinutes > 0 && !telatReason) {
            return showToast('Mohon isi alasan telat datang!', 'error');
        }
        if (pendingActionData.overMinutes > 0 && !overReason) {
            return showToast('Mohon isi alasan over job!', 'error');
        }

        document.getElementById('kendalaModal').classList.add('hidden');
        finalizeJobAction(telatReason, overReason);
    }

    function finalizeJobAction(telatReason, overReason) {
        if (!pendingActionData) return;
        let jobs = getOrders();
        let idx = jobs.findIndex(j => j.no_wo === pendingActionData.wo);
        if (idx === -1) return;

        const durasiHours = (pendingActionData.actualMinutes / 60).toFixed(2);

        if (pendingActionData.unit) jobs[idx].unit = pendingActionData.unit;
        jobs[idx].jam_start_aktual = pendingActionData.startTime;
        jobs[idx].jam_end_aktual = pendingActionData.endTime;
        jobs[idx].durasi_aktual = durasiHours;
        jobs[idx].final_inspeksi = pendingActionData.finalInsp;
        jobs[idx].operator = pendingActionData.operator || jobs[idx].operator;
        jobs[idx].rigger = pendingActionData.rigger || jobs[idx].rigger;
        if (pendingActionData.rigger2) jobs[idx].rigger2 = pendingActionData.rigger2;

        if (telatReason) {
            const formattedTelat = formatDurationHM(pendingActionData.telatMinutes);
            jobs[idx].alasan_telat = `Telat (+${formattedTelat}): ${telatReason}`;
        }
        if (overReason) {
            const formattedOver = formatDurationHM(pendingActionData.overMinutes);
            jobs[idx].alasan_overtime = `Over (+${formattedOver}): ${overReason}`;
        }

        if (pendingActionData.status === 'PENDING') {
            // Mekanisme PENDING:
            // 1. Job saat ini diubah statusnya menjadi COMPLETED (pekerjaan shift ini resmi ditutup)
            jobs[idx].status = 'COMPLETED';
            if (pendingActionData.pendingReason) {
                jobs[idx].alasan_telat = (jobs[idx].alasan_telat ? jobs[idx].alasan_telat + ' | ' : '') + 'Dipending: ' + pendingActionData.pendingReason;
            }

            // Simpan salinan objek job lama sebelum array di-unshift agar indeks tidak bergeser
            const completedOldJob = { ...jobs[idx] };
            const originalWo = completedOldJob.no_wo;

            // 2. Tentukan nomor WO lanjutan dengan suffix -L1, -L2, dst.
            let baseWo = originalWo;
            let nextL = 1;
            const matchL = baseWo.match(/^(.*?)-L(\d+)$/i);
            if (matchL) {
                baseWo = matchL[1];
                nextL = parseInt(matchL[2], 10) + 1;
            }
            const newWo = `${baseWo}-L${nextL}`;

            // 3. Buat job lanjutan berstatus PENDING dengan GL kosong, unit, operator, dan rigger sebelumnya tetap terisi
            const rolloverJob = {
                ...completedOldJob,
                no_wo: newWo,
                timestamp: new Date().toISOString(),
                status: 'PENDING',
                gl: '', // GL dikosongkan agar diminta validasi ulang ke GL
                unit: pendingActionData.unit || completedOldJob.unit,
                operator: pendingActionData.operator || completedOldJob.operator,
                rigger: pendingActionData.rigger || completedOldJob.rigger,
                rigger2: pendingActionData.rigger2 || completedOldJob.rigger2 || '',
                jam_start_aktual: '',
                jam_end_aktual: '',
                durasi_aktual: '',
                final_inspeksi: '',
                alasan_telat: pendingActionData.pendingReason ? `Lanjutan pending dari ${originalWo}: ${pendingActionData.pendingReason}` : `Lanjutan pending dari ${originalWo}`,
                alasan_overtime: ''
            };

            // Masukkan tiket lanjutan ke daftar order lokal
            jobs.unshift(rolloverJob);
            saveOrders(jobs);

            // Kirim status COMPLETED job lama ke Supabase
            syncSingleOrderToSupabase(completedOldJob);
            // Kirim tiket lanjutan baru berstatus PENDING ke Supabase
            syncSingleOrderToSupabase(rolloverJob);

            showToast(`Job ${originalWo} selesai. Dibuat tiket lanjutan ${newWo} (Status: PENDING) untuk validasi GL.`);
        } else {
            jobs[idx].status = pendingActionData.status;
            saveOrders(jobs);

            // Sinkronkan status COMPLETED langsung ke Supabase
            syncSingleOrderToSupabase(jobs[idx]);

            showToast('Pekerjaan berhasil diselesaikan!');
        }

        // Otomatis salin laporan progres Manpower ke clipboard
        copyJobToWA(pendingActionData.wo, false);

        document.getElementById('mpActionModal').classList.add('hidden');
        pendingActionData = null;
        renderApp(true);
    }

    function initiateCancelJob(wo) {
        pendingCancelWo = wo;
        const job = getOrders().find(j => j.no_wo === wo);
        if (!job) return;
        const m = getMasterData();
        
        let unitList = [];
        if (job.kategori === 'Crane Truck') unitList = m.unit_ct || [];
        else if (job.kategori === 'Big Crane') unitList = m.unit_big_crane || [];
        else if (job.kategori === 'Lowboy') unitList = m.unit_lowboy || [];

        const unitOptions = unitList.map(u => `<option value="${u}" ${job.unit === u ? 'selected' : ''}>${u}</option>`).join('');
        
        // Mengambil daftar Operator & Rigger langsung dari Manajemen Akun (users)
        const operatorsList = getAccountOperators();
        if (job.operator && !operatorsList.includes(job.operator)) operatorsList.unshift(job.operator);
        const opOptions = operatorsList.map(o => `<option value="${o}" ${job.operator === o ? 'selected' : ''}>${o}</option>`).join('');

        const riggersList = getAccountRiggers();
        if (job.rigger && !riggersList.includes(job.rigger)) riggersList.unshift(job.rigger);
        const rigOptions1 = riggersList.map(r => `<option value="${r}" ${job.rigger === r ? 'selected' : ''}>${r}</option>`).join('');
        const rigOptions2 = riggersList.map(r => `<option value="${r}" ${job.rigger2 === r ? 'selected' : ''}>${r}</option>`).join('');

        const container = document.getElementById('cancelPromptContent');
        if (container) {
            container.innerHTML = `
                <div class="bg-red-50 border border-red-100 rounded-lg p-2.5 mb-3 text-left">
                    <div class="flex justify-between items-center mb-0.5">
                        <span class="font-mono font-bold text-red-700 text-xs">${escapeHtml(job.no_wo)}</span>
                        <span class="text-[9px] font-bold bg-white text-red-600 px-1.5 py-0.5 rounded border border-red-200">${escapeHtml(job.kategori)}</span>
                    </div>
                    <div class="text-[10px] text-slate-600 truncate"><span class="font-semibold text-slate-700">Tugas:</span> ${escapeHtml(job.deskripsi || '-')}</div>
                    ${job.kategori !== 'Big Crane' ? `<div class="text-[10px] text-slate-500 truncate mt-0.5"><i class="fa-solid fa-location-dot text-red-400 mr-1"></i>${escapeHtml(job.lokasi_angkat || '-')} ➔ ${escapeHtml(job.lokasi_tujuan || '-')}</div>` : ''}
                </div>

                <form onsubmit="confirmCancelJob(event)" class="space-y-2.5 text-left">
                    <div>
                        <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Unit Armada (${job.kategori})</label>
                        <select id="cancel_unit" class="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-xs focus:border-red-500 outline-none bg-white font-semibold cursor-pointer">
                            <option value="">-- Pilih Unit --</option>
                            ${unitOptions}
                        </select>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Operator</label>
                            <select id="cancel_operator" class="w-full border border-slate-300 rounded-md px-2 py-1.5 text-xs focus:border-red-500 outline-none bg-white font-semibold cursor-pointer">
                                <option value="">-- Operator --</option>
                                ${opOptions}
                            </select>
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Rigger 1</label>
                            <select id="cancel_rigger" class="w-full border border-slate-300 rounded-md px-2 py-1.5 text-xs focus:border-red-500 outline-none bg-white font-semibold cursor-pointer">
                                <option value="">-- Rigger --</option>
                                ${rigOptions1}
                            </select>
                        </div>
                    </div>
                    ${job.kategori === 'Big Crane' ? `
                    <div>
                        <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Rigger 2 (Opsional)</label>
                        <select id="cancel_rigger2" class="w-full border border-slate-300 rounded-md px-2 py-1.5 text-xs focus:border-red-500 outline-none bg-white font-semibold cursor-pointer">
                            <option value="">-- Rigger 2 --</option>
                            ${rigOptions2}
                        </select>
                    </div>` : ''}
                    <div>
                        <label class="block text-[10px] font-bold text-red-600 mb-0.5 flex items-center gap-1">
                            <i class="fa-solid fa-circle-exclamation text-[10px]"></i> Alasan Pembatalan *
                        </label>
                        <textarea id="cancelReasonInput" class="w-full border border-red-300 bg-red-50/20 rounded-md px-2.5 py-1.5 text-xs focus:border-red-500 outline-none h-16" placeholder="Ketik alasan pembatalan pekerjaan..." required></textarea>
                    </div>
                    <div class="flex gap-2 pt-1 mt-2">
                        <button type="button" onclick="document.getElementById('cancelPromptModal').classList.add('hidden')" class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 rounded-md text-xs transition-colors">Tutup</button>
                        <button type="submit" class="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded-md text-xs transition-colors shadow">Konfirmasi Batal</button>
                    </div>
                </form>
            `;
        }
        document.getElementById('cancelPromptModal').classList.remove('hidden');
    }

    function confirmCancelJob(e) {
        if (e) e.preventDefault();
        if (!pendingCancelWo) return;
        const reason = document.getElementById('cancelReasonInput')?.value.trim();
        if (!reason) {
            return showToast('Mohon isi alasan pembatalan!', 'error');
        }
        const cancelUnit = document.getElementById('cancel_unit')?.value || '';
        const cancelOp = document.getElementById('cancel_operator')?.value || '';
        const cancelRig = document.getElementById('cancel_rigger')?.value || '';
        const cancelRig2 = document.getElementById('cancel_rigger2')?.value || '';

        const curUser = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const curRole = String(curUser.role || '').toUpperCase().trim();
        const editGlVal = document.getElementById('edit_gl')?.value || '';

        let jobs = getOrders();
        let idx = jobs.findIndex(j => j.no_wo === pendingCancelWo);
        if (idx !== -1) {
            if (String(jobs[idx].status || '').toUpperCase().trim() === 'COMPLETED') {
                pendingCancelWo = null;
                document.getElementById('cancelPromptModal')?.classList.add('hidden');
                return showToast('Job yang sudah COMPLETED tidak dapat dibatalkan.', 'error');
            }
            jobs[idx].status = 'CANCELED';
            if (cancelUnit) jobs[idx].unit = cancelUnit;
            if (cancelOp) jobs[idx].operator = cancelOp;
            if (cancelRig) jobs[idx].rigger = cancelRig;
            if (cancelRig2) jobs[idx].rigger2 = cancelRig2;
            if (!jobs[idx].gl) {
                if (editGlVal) jobs[idx].gl = editGlVal;
                else if (curRole === 'GL' && curUser.nama_lengkap) jobs[idx].gl = curUser.nama_lengkap;
            }

            jobs[idx].alasan_telat = (jobs[idx].alasan_telat ? jobs[idx].alasan_telat + ' | ' : '') + 'Batal: ' + reason;
            saveOrders(jobs);

            // Sinkronkan pembatalan job langsung ke Supabase
            syncSingleOrderToSupabase(jobs[idx]);

            showToast('Job ' + pendingCancelWo + ' berhasil dibatalkan');
            document.getElementById('cancelPromptModal').classList.add('hidden');
            const editModal = document.getElementById('editJobModal');
            if (editModal) editModal.classList.add('hidden');
            if (typeof updateNotificationBadge === 'function') updateNotificationBadge();
            renderApp(true);
        }
        pendingCancelWo = null;
    }

