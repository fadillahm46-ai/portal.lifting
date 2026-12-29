    function getHomeTabForRole(role) {
        const r = String(role || '').toUpperCase().trim();
        if (r === 'PE') return 'p2h';
        if (r === 'USER') return 'order';
        return 'dashboard';
    }

    function getAllowedTabsForRole(role) {
        const r = String(role || '').toUpperCase().trim();
        const p2hOn = typeof isP2hToolsEnabled === 'function' ? isP2hToolsEnabled() : true;
        if (r === 'ADMIN') return ['dashboard', 'monitoring', 'riwayat_selesai', 'order', 'rekapan_rental', 'rekapan_bigcrane', 'p2h', 'jadwal', 'master', 'profile'];
        if (r === 'GL') return p2hOn
            ? ['dashboard', 'monitoring', 'riwayat_selesai', 'order', 'rekapan_rental', 'rekapan_bigcrane', 'p2h', 'jadwal', 'profile']
            : ['dashboard', 'monitoring', 'riwayat_selesai', 'order', 'rekapan_rental', 'rekapan_bigcrane', 'jadwal', 'profile'];
        if (r === 'PE') return ['p2h', 'profile'];
        if (r === 'MANPOWER' || r === 'MP') return p2hOn
            ? ['dashboard', 'monitoring', 'p2h', 'profile']
            : ['dashboard', 'monitoring', 'profile'];
        return ['order', 'monitoring', 'profile'];
    }

    function sanitizeTabForRole(tab, role) {
        const allowed = getAllowedTabsForRole(role);
        return allowed.includes(tab) ? tab : getHomeTabForRole(role);
    }

    function renderApp(isSilentSync = false) {
        const app = document.getElementById('app');
        const user = JSON.parse(localStorage.getItem('lifting_user'));
        const settings = getSettings();

        if (!user) { app.innerHTML = getAuthView(); return; }
        // Jika akun USER berasal dari perusahaan bertanda MERAH, langsung arahkan ke link tujuan
        if (isRedCompanyUser(user)) {
            app.innerHTML = renderRedCompanyRedirectView(user);
            triggerRedCompanyRedirect();
            return;
        }
        const safeTab = sanitizeTabForRole(currentTab, user.role);
        if (safeTab !== currentTab) {
            currentTab = safeTab;
            try { history.replaceState(null, null, '#' + safeTab); } catch (e) {}
        }
        const isMobile = window.innerWidth < 768;

        const mainContentEl = document.getElementById('mainTabContentArea');
        const mobileNavEl = document.getElementById('mobileNavWrapper');
        const desktopSidebarEl = document.getElementById('desktopSidebarWrapper');
        const shellMatchesViewport = isMobile ? (!!mobileNavEl && !desktopSidebarEl) : (!!desktopSidebarEl && !mobileNavEl);

        /* ========================================================
           OPTIMASI SILENT SYNC BEBAS KEDIP & BEBAS MACET
           Jika pembaruan data masuk (order baru/status berubah):
           JANGAN pernah hancurkan navbar, header, atau modal.
           Hanya perbarui konten tabel/dashboard di mainTabContentArea
           ======================================================== */
        if (isSilentSync && mainContentEl && shellMatchesViewport) {
            if (currentTab === 'order' || currentTab === 'p2h' || isAnyModalOpen()) {
                window._pendingReRender = true;
                return;
            }

            // Pertahankan posisi scroll pengguna secara presisi (kontainer utama & tabel monitoring)
            const scrolls = saveAllScrollPositions();

            let tabContentHtml = '';
            if (currentTab === 'dashboard') {
                tabContentHtml = (user.role === 'MANPOWER' ? getMpDashboardView() : ((user.role === 'ADMIN' || user.role === 'GL') ? getDashboardView() : ''));
            } else if (currentTab === 'monitoring') {
                tabContentHtml = (user.role === 'MANPOWER' ? getManpowerWorkflow() : getMonitoringView());
            } else if (currentTab === 'riwayat_selesai' && (user.role === 'ADMIN' || user.role === 'GL')) {
                tabContentHtml = getMonitoringView('riwayat_selesai');
            } else if (currentTab === 'rekapan_rental' && (user.role === 'ADMIN' || user.role === 'GL')) {
                tabContentHtml = getMonitoringView('rekapan_rental');
            } else if (currentTab === 'rekapan_bigcrane' && (user.role === 'ADMIN' || user.role === 'GL')) {
                tabContentHtml = getMonitoringView('rekapan_bigcrane');
            } else if (currentTab === 'p2h' && (user.role === 'MANPOWER' || user.role === 'ADMIN' || user.role === 'GL' || user.role === 'PE')) {
                tabContentHtml = user.role === 'MANPOWER' ? getMpP2hView() : getGlAdminP2hView();
            } else if (currentTab === 'jadwal' && (user.role === 'ADMIN' || user.role === 'GL')) {
                tabContentHtml = getKalenderBcView();
            } else if (currentTab === 'master' && user.role === 'ADMIN') {
                tabContentHtml = getMasterDataView();
            } else if (currentTab === 'profile') {
                tabContentHtml = getProfileView();
            }

            mainContentEl.innerHTML = tabContentHtml;
            restoreAllScrollPositions(scrolls);
            requestAnimationFrame(() => restoreAllScrollPositions(scrolls));

            setTimeout(() => {
                mainContentEl.querySelectorAll('.chart-bar').forEach(bar => {
                    const w = bar.getAttribute('data-width');
                    if (w) bar.style.width = w;
                });
            }, 30);

            if (currentTab === 'dashboard' && (user.role === 'ADMIN' || user.role === 'GL')) {
                setTimeout(initDashboardCharts, 50);
            }

            if (currentTab === 'jadwal') {
                setTimeout(initBcCalendar, 50);
            }

            updateNotificationBadge();
            window._lastLayoutIsMobile = isMobile;
            return;
        }
        
        const animClass = '';
        const logoHtmlMobile = settings.logo_url ? `<img src="${settings.logo_url}" alt="Logo" class="w-8 h-8 sm:w-10 sm:h-10 object-contain">` : `<div class="bg-cyan-600 text-white p-2 rounded-sm flex items-center justify-center shadow-sm"><i class="fa-solid fa-truck-moving text-base"></i></div>`;
        const isAdminTableTab = (user.role === 'ADMIN' || user.role === 'GL') && ['monitoring', 'riwayat_selesai', 'rekapan_rental', 'rekapan_bigcrane'].includes(currentTab);

        app.innerHTML = `
            <div class="flex h-screen bg-slate-50 overflow-hidden">
                ${!isMobile ? getDesktopSidebar(user, settings) : ''}
                <div class="flex-1 flex flex-col h-screen overflow-hidden relative">
                    ${isMobile ? `
                    <div class="bg-white shadow-sm px-4 py-3 flex items-center justify-between shrink-0 z-10 border-b border-slate-200">
                        <div class="flex items-center gap-2 text-cyan-700 font-bold text-base sm:text-lg uppercase tracking-tight">
                            ${logoHtmlMobile}
                            <div class="flex flex-col leading-none">
                                <span>${user.role === 'PE' ? 'RIWAYAT P2H TOOLS' : (user.role === 'MANPOWER' ? 'PANEL LAPANGAN' : 'SUPPORT EQUIPMENT')}</span>
                                <span class="text-[9px] text-cyan-500 mt-0.5 font-semibold">PT Putra Perkasa Abadi</span>
                            </div>
                        </div>
                        <div class="flex items-center gap-2">
                            ${user.role !== 'PE' ? `
                            <!-- TOMBOL LONCENG NOTIFIKASI MOBILE -->
                            <button onclick="toggleNotifDropdown()" class="relative p-1.5 text-slate-600 hover:text-cyan-700 rounded-full hover:bg-slate-100 transition-colors focus:outline-none" title="Notifikasi Pekerjaan">
                                <i class="fa-solid fa-bell text-base"></i>
                                <span class="notif-badge-indicator hidden absolute -top-0.5 -right-0.5 bg-rose-600 text-white text-[9px] font-black px-1 min-w-[16px] h-[16px] rounded-full flex items-center justify-center border-2 border-white shadow-xs animate-pulse">0</span>
                            </button>` : ''}
                            <span class="text-[10px] sm:text-xs font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-1 rounded-md">${user.nama_lengkap}</span>
                        </div>
                    </div>` : ''}
                    
                    <div id="mainTabContentArea" class="flex-1 overflow-y-auto ${isAdminTableTab ? 'px-2 pt-0 sm:px-3 pb-24 md:p-3' : 'p-2 sm:p-3 pb-24 md:pb-3'} relative w-full flex flex-col min-h-0 hide-scrollbar ${animClass}">
                        ${currentTab === 'dashboard' ? (user.role === 'MANPOWER' ? getMpDashboardView() : ((user.role === 'ADMIN' || user.role === 'GL') ? getDashboardView() : '')) : ''}
                        ${currentTab === 'monitoring' ? (user.role === 'MANPOWER' ? getManpowerWorkflow() : getMonitoringView()) : ''}
                        ${currentTab === 'riwayat_selesai' && (user.role === 'ADMIN' || user.role === 'GL') ? getMonitoringView('riwayat_selesai') : ''}
                        ${currentTab === 'rekapan_rental' && (user.role === 'ADMIN' || user.role === 'GL') ? getMonitoringView('rekapan_rental') : ''}
                        ${currentTab === 'rekapan_bigcrane' && (user.role === 'ADMIN' || user.role === 'GL') ? getMonitoringView('rekapan_bigcrane') : ''}
                        ${currentTab === 'p2h' ? (user.role === 'MANPOWER' ? getMpP2hView() : ((user.role === 'ADMIN' || user.role === 'GL' || user.role === 'PE') ? getGlAdminP2hView() : '')) : ''}
                        ${currentTab === 'order' && (user.role === 'USER' || user.role === 'ADMIN' || user.role === 'GL') ? getOrderFormView() : ''}
                        ${currentTab === 'jadwal' && (user.role === 'ADMIN' || user.role === 'GL') ? getKalenderBcView() : ''}
                        ${currentTab === 'master' && user.role === 'ADMIN' ? getMasterDataView() : ''}
                        ${currentTab === 'profile' ? getProfileView() : ''}
                    </div>
                    ${isMobile ? getMobileNav(user) : ''}
                </div>
            </div>

            <!-- DROPDOWN GLOBAL LONCENG NOTIFIKASI -->
            <div id="globalNotifDropdown" class="hidden fixed top-14 right-4 w-80 max-w-[90vw] bg-white rounded-xl shadow-2xl border border-slate-200 z-[160] overflow-hidden">
                <div class="p-3 bg-cyan-700 text-white flex justify-between items-center text-xs font-bold">
                    <span><i class="fa-solid fa-inbox mr-1"></i> Orderan Belum Dibuka</span>
                    <button onclick="markAllOrdersOpened()" class="text-[10px] text-cyan-200 hover:underline font-normal cursor-pointer">Tandai sudah dibaca</button>
                </div>
                <div id="notifDropdownList" class="max-h-64 overflow-y-auto divide-y divide-slate-100 text-xs">
                    <div class="p-4 text-center text-slate-400 italic">Semua orderan sudah dibuka</div>
                </div>
            </div>

            <!-- IN-APP FLOATING HEADS-UP NOTIFICATION BANNER -->
            <div id="inAppFloatingBanner" class="fixed top-3 left-1/2 -translate-x-1/2 z-[300] hidden max-w-[92vw] w-88 bg-slate-900/95 text-white backdrop-blur-md px-4 py-3 rounded-2xl shadow-2xl border border-slate-700/80 transition-all duration-300 transform -translate-y-12 opacity-0 flex items-center gap-3 select-none">
                <div class="w-10 h-10 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 text-lg border border-cyan-500/30">
                    <i class="fa-solid fa-bell animate-bounce"></i>
                </div>
                <div class="flex-1 min-w-0">
                    <div class="text-[11px] font-black uppercase tracking-wider text-cyan-400 leading-tight" id="inAppBannerTitle">Ada Orderan Masuk!</div>
                    <div class="text-[10px] text-slate-200 font-medium truncate mt-0.5" id="inAppBannerDesc">Order baru siap divalidasi.</div>
                </div>
                <button id="inAppBannerAction" class="bg-cyan-600 hover:bg-cyan-500 text-white text-[9px] font-bold px-2.5 py-1.5 rounded-lg shrink-0 transition-colors shadow-sm hidden">
                    Lihat
                </button>
                <button onclick="hideInAppFloatingBanner()" class="text-slate-400 hover:text-white p-1 text-xs shrink-0 transition-colors">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>

            <!-- ALL GLOBAL MODALS -->
            <div id="imageViewerModal" class="fixed inset-0 bg-black/95 z-[150] hidden flex items-center justify-center p-2" onclick="this.classList.add('hidden')">
                <img id="viewerImage" src="" class="max-w-full max-h-[90vh] object-contain cursor-zoom-out rounded-sm shadow-2xl transition-transform duration-300" onclick="event.stopPropagation()">
                <button class="absolute top-4 right-4 text-white text-3xl opacity-70 hover:opacity-100 transition-opacity"><i class="fa-solid fa-times"></i></button>
            </div>

            <!-- MODAL UBAH STATUS OPERASIONAL UNIT (ADMIN / GL) -->
            <div id="unitStatusModal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[140] hidden p-3">
                <div class="bg-white rounded-xl shadow-2xl w-full max-w-[320px] overflow-hidden flex flex-col">
                    <div class="p-3.5 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
                        <h3 class="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            <i class="fa-solid fa-truck-pickup text-cyan-600"></i>
                            <span id="unitStatusModalTitle">Status Unit: -</span>
                        </h3>
                        <button onclick="document.getElementById('unitStatusModal').classList.add('hidden')" class="text-slate-400 hover:text-red-500"><i class="fa-solid fa-times text-sm"></i></button>
                    </div>
                    <form onsubmit="submitUnitStatusChange(event)" class="p-4 space-y-3">
                        <input type="hidden" id="targetUnitName">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-600 mb-1">Status Operasi</label>
                            <select id="unitStatusSelect" class="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-xs focus:outline-none focus:border-cyan-500 font-semibold bg-white cursor-pointer" onchange="toggleUnitReasonField()">
                                <option value="ACTIVE">Aktif (Siap Beroperasi)</option>
                                <option value="INACTIVE">Non-Aktif / Breakdown</option>
                            </select>
                        </div>
                        <div id="unitReasonWrapper">
                            <label class="block text-[10px] font-bold text-red-600 mb-1">Keterangan / Alasan Non-Aktif *</label>
                            <textarea id="unitStatusReason" class="w-full border border-red-300 bg-red-50/20 rounded-md px-2.5 py-1.5 text-xs focus:outline-none focus:border-red-500 h-16" placeholder="Ketik alasan (contoh: Breakdown boom, servis berkala, dll)..."></textarea>
                        </div>
                        <div class="flex gap-2 pt-1">
                            <button type="button" onclick="document.getElementById('unitStatusModal').classList.add('hidden')" class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 rounded-md text-xs transition-colors">Batal</button>
                            <button type="submit" class="flex-1 bg-[#0891b2] hover:bg-cyan-700 text-white font-bold py-2 rounded-md text-xs transition-colors shadow">Simpan Status</button>
                        </div>
                    </form>
                </div>
            </div>

            <!-- MODAL UPLOAD & LIHAT BERKAS PDF REKAPAN (ADMIN / GL) -->
            <div id="uploadBerkasModal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[145] hidden p-3">
                <div class="bg-white rounded-xl shadow-2xl w-full max-w-[440px] max-h-[92vh] overflow-hidden flex flex-col">
                    <div class="p-3.5 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
                        <h3 class="font-bold text-slate-800 text-xs flex items-center gap-1.5 uppercase">
                            <i class="fa-solid fa-file-pdf text-rose-600"></i>
                            <span id="berkasModalTitle">Berkas PDF Rekapan</span>
                        </h3>
                        <button type="button" onclick="document.getElementById('uploadBerkasModal').classList.add('hidden')" class="text-slate-400 hover:text-red-500 cursor-pointer"><i class="fa-solid fa-times text-sm"></i></button>
                    </div>
                    <form onsubmit="submitUploadBerkasPdf(event)" class="p-4 space-y-3 overflow-y-auto hide-scrollbar">
                        <input type="hidden" id="berkasTargetWo">
                        <input type="hidden" id="berkasTargetMode">

                        <div class="bg-slate-50 border border-slate-200 rounded-lg p-2.5 space-y-1 text-[10px]">
                            <div class="flex items-center justify-between gap-2">
                                <span class="text-slate-500 font-semibold">No WO:</span>
                                <span id="berkasInfoWo" class="font-mono font-bold text-slate-800">-</span>
                            </div>
                            <div class="flex items-center justify-between gap-2">
                                <span class="text-slate-500 font-semibold">No Armada / Unit:</span>
                                <span id="berkasInfoUnit" class="font-bold text-cyan-700">-</span>
                            </div>
                            <div class="flex items-center justify-between gap-2">
                                <span class="text-slate-500 font-semibold">Pemohon:</span>
                                <span id="berkasInfoPemohon" class="font-semibold text-slate-700 truncate max-w-[230px]">-</span>
                            </div>
                        </div>

                        <div id="berkasCurrentStatusBox" class="rounded-lg p-2.5 text-[10px] border"></div>

                        <div class="bg-cyan-50/70 border border-cyan-200 rounded-lg p-2.5">
                            <div class="text-[9px] font-bold text-cyan-700 uppercase tracking-wider mb-1">
                                <i class="fa-solid fa-tag mr-1"></i> Format Nama File Otomatis di Drive
                            </div>
                            <div id="berkasAutoFileName" class="font-mono text-[10px] text-slate-800 font-bold break-all leading-snug bg-white border border-cyan-100 rounded p-1.5">-</div>
                        </div>

                        <div>
                            <label class="block text-[10px] font-bold text-slate-600 mb-1">Pilih File Berkas PDF (Maks. 15 MB) *</label>
                            <input type="file" id="berkasPdfFileInput" accept="application/pdf,.pdf" required class="w-full text-[11px] text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-[10px] file:font-bold file:bg-cyan-50 file:text-cyan-700 hover:file:bg-cyan-100 border border-slate-300 rounded-md p-1 bg-white cursor-pointer">
                        </div>

                        <div class="flex gap-2 pt-1">
                            <button type="button" onclick="document.getElementById('uploadBerkasModal').classList.add('hidden')" class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 rounded-md text-xs transition-colors cursor-pointer">Batal</button>
                            <button type="submit" id="btnSubmitBerkasPdf" class="flex-1 bg-[#0891b2] hover:bg-cyan-700 text-white font-bold py-2 rounded-md text-xs transition-colors shadow cursor-pointer flex items-center justify-center gap-1.5">
                                <i class="fa-solid fa-cloud-arrow-up"></i> Upload PDF ke Drive
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            <!-- MODAL ALERT PENUGASAN BARU KHUSUS KRU MP (OPERATOR & RIGGER) -->
            <div id="assignedJobModal" class="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex justify-center items-center z-[160] hidden p-4">
                <div class="bg-white rounded-2xl shadow-2xl w-full max-w-[320px] p-5 text-center animate-pop-in flex flex-col items-center border border-cyan-100">
                    <div class="w-14 h-14 rounded-full bg-cyan-100 text-cyan-600 flex items-center justify-center text-2xl mb-3 shadow-inner">
                        <i class="fa-solid fa-bell animate-bounce"></i>
                    </div>
                    <h3 class="text-sm font-black text-slate-800 uppercase tracking-tight">Penugasan Job Baru!</h3>
                    <p class="text-[11px] text-slate-600 mt-1 font-medium leading-relaxed">
                        Anda mendapatkan job baru, segera selesaikan. Terimakasih.
                    </p>
                    <div class="w-full bg-cyan-50/80 border border-cyan-200 rounded-lg p-2.5 my-3 text-left">
                        <div class="text-[10px] text-slate-500 font-bold">NO WO: <span id="assignModalWo" class="font-mono text-cyan-700 font-black"></span></div>
                        <div class="text-[10px] text-slate-700 font-bold mt-0.5">Unit: <span id="assignModalUnit" class="text-cyan-800"></span></div>
                        <div class="text-[9px] text-slate-500 truncate mt-0.5" id="assignModalDeskripsi"></div>
                    </div>
                    <button id="assignModalBtnDetail" class="w-full bg-[#0891b2] hover:bg-cyan-700 text-white font-bold py-2 rounded-lg text-xs transition-colors shadow-md flex items-center justify-center gap-1.5">
                        <i class="fa-solid fa-eye text-xs"></i> Buka Rincian Job
                    </button>
                </div>
            </div>

            <div id="dayJobsModal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[130] hidden p-3">
                <div class="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden flex flex-col max-h-[90vh]">
                    <div class="p-3 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
                        <h3 class="font-bold text-slate-800 text-xs" id="dayJobsTitle">Jadwal Tanggal</h3>
                        <button onclick="document.getElementById('dayJobsModal').classList.add('hidden')" class="text-slate-400 hover:text-red-500"><i class="fa-solid fa-times text-base"></i></button>
                    </div>
                    <div class="p-3 overflow-y-auto hide-scrollbar bg-slate-50/50 min-h-[100px]" id="dayJobsContent"></div>
                </div>
            </div>

            <div id="globalConfirmModal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[140] hidden p-3">
                <div class="bg-white rounded-md shadow-xl w-full max-w-[280px] overflow-hidden flex flex-col">
                    <div class="p-4 text-center border-b border-slate-100 shrink-0">
                        <div class="w-10 h-10 rounded-full border-[3px] border-orange-200 text-orange-500 flex items-center justify-center mx-auto mb-2 text-xl font-bold"><i class="fa-solid fa-question"></i></div>
                        <h2 class="text-xs font-bold text-slate-700" id="confirmTitle">Konfirmasi</h2>
                        <p class="text-[10px] text-slate-500 mt-1" id="confirmMessage">Apakah Anda yakin?</p>
                    </div>
                    <div class="flex gap-0" id="confirmButtons"></div>
                </div>
            </div>

            <div id="editJobModal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[120] hidden p-3">
                <div class="bg-white rounded-md shadow-xl w-full max-w-sm overflow-hidden flex flex-col max-h-[90vh]">
                    <div class="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50 shrink-0">
                        <h3 class="font-bold text-slate-800 text-xs"><i class="fa-solid fa-pen-to-square mr-1.5 text-cyan-600"></i>Edit / Validasi Job</h3>
                        <button onclick="document.getElementById('editJobModal').classList.add('hidden')" class="text-slate-400 hover:text-red-500"><i class="fa-solid fa-times text-sm"></i></button>
                    </div>
                    <div class="p-3 overflow-y-auto hide-scrollbar" id="editJobContent"></div>
                </div>
            </div>

            <div id="detailJobModal" onclick="if(event.target === this) this.classList.add('hidden')" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[120] hidden p-3">
                <div class="bg-white rounded-md shadow-xl w-full max-w-sm overflow-hidden flex flex-col max-h-[90vh]">
                    <div class="p-2 border-b border-slate-200 flex justify-between items-center shrink-0">
                        <h3 class="font-bold text-slate-800 text-xs">Detail Pekerjaan</h3>
                        <button onclick="document.getElementById('detailJobModal').classList.add('hidden'); event.stopPropagation();" class="text-slate-400 hover:text-red-500"><i class="fa-solid fa-times text-sm"></i></button>
                    </div>
                    <div class="p-3 overflow-y-auto hide-scrollbar" id="detailJobContent"></div>
                </div>
            </div>

            <div id="adminStatusModal" onclick="if(event.target === this) this.classList.add('hidden')" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[125] hidden p-3">
                <div class="bg-white rounded-lg shadow-xl w-full max-w-xs overflow-hidden flex flex-col max-h-[90vh]">
                    <div class="p-2.5 border-b border-slate-200 flex justify-between items-center bg-slate-50 shrink-0">
                        <h3 class="font-bold text-slate-800 text-xs flex items-center gap-1.5"><i class="fa-solid fa-rotate-left text-rose-600"></i> Reset Job</h3>
                        <button type="button" onclick="document.getElementById('adminStatusModal').classList.add('hidden'); event.stopPropagation();" class="text-slate-400 hover:text-red-500 cursor-pointer"><i class="fa-solid fa-times text-sm"></i></button>
                    </div>
                    <div class="p-3 overflow-y-auto hide-scrollbar" id="adminStatusContent"></div>
                </div>
            </div>

            <div id="mpActionModal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[120] hidden p-3">
                <div class="bg-white rounded-xl shadow-2xl w-full max-w-sm sm:max-w-md overflow-hidden flex flex-col max-h-[92vh]">
                    <div class="p-3 text-center border-b border-slate-100 shrink-0 relative bg-slate-50">
                        <button onclick="document.getElementById('mpActionModal').classList.add('hidden')" class="absolute top-3 right-3 text-slate-400 hover:text-red-500"><i class="fa-solid fa-times text-sm"></i></button>
                        <h2 class="text-sm font-bold text-slate-800 tracking-tight mt-0.5" id="mpActionTitle">Progres Pekerjaan</h2>
                    </div>
                    <div class="p-3.5 overflow-y-auto hide-scrollbar" id="mpActionContent"></div>
                </div>
            </div>

            <div id="kendalaModal" class="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex justify-center items-center z-[130] hidden p-3">
                <div class="bg-white rounded-xl shadow-2xl w-full max-w-[320px] overflow-hidden flex flex-col">
                    <div class="p-4 border-b border-slate-100 text-center shrink-0">
                        <h2 class="text-sm font-bold text-slate-800 tracking-tight">Kendala Waktu Terdeteksi!</h2>
                        <p class="text-[10px] text-slate-500 mt-0.5">Waktu aktual melebihi batas toleransi yang ditentukan.</p>
                    </div>
                    <div class="p-4 overflow-y-auto hide-scrollbar" id="kendalaContent"></div>
                </div>
            </div>

            <div id="cancelPromptModal" class="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex justify-center items-center z-[130] hidden p-3">
                <div class="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden flex flex-col max-h-[92vh]">
                    <div class="p-3 text-center border-b border-slate-100 shrink-0 relative bg-slate-50">
                        <button onclick="document.getElementById('cancelPromptModal').classList.add('hidden')" class="absolute top-3 right-3 text-slate-400 hover:text-red-500"><i class="fa-solid fa-times text-sm"></i></button>
                        <h2 class="text-sm font-bold text-red-600 tracking-tight flex items-center justify-center gap-1.5">
                            <i class="fa-solid fa-triangle-exclamation"></i> Batalkan Job
                        </h2>
                    </div>
                    <div class="p-3.5 overflow-y-auto hide-scrollbar" id="cancelPromptContent"></div>
                </div>
            </div>

            <!-- MODAL KONFIRMASI PICKUP JOB (AMBIL / TIDAK) KHUSUS MP -->
            <div id="pickupPromptModal" class="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex justify-center items-center z-[135] hidden p-3">
                <div class="bg-white rounded-xl shadow-2xl w-full max-w-[320px] overflow-hidden flex flex-col animate-pop-in">
                    <div class="p-3.5 text-center border-b border-slate-100 shrink-0 relative bg-slate-50">
                        <button onclick="document.getElementById('pickupPromptModal').classList.add('hidden')" class="absolute top-3 right-3 text-slate-400 hover:text-red-500"><i class="fa-solid fa-times text-sm"></i></button>
                        <div class="w-11 h-11 rounded-full bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center mx-auto mb-2 text-lg shadow-2xs">
                            <i class="fa-solid fa-hand-holding-hand"></i>
                        </div>
                        <h2 class="text-sm font-bold text-slate-800 tracking-tight">Konfirmasi Pickup Job</h2>
                        <p class="text-[10px] text-slate-500 mt-0.5">Apakah Anda siap mengambil dan mengerjakan tugas ini?</p>
                    </div>
                    <div class="p-4" id="pickupPromptContent"></div>
                </div>
            </div>

            <div id="resetPwdModal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[140] hidden p-3">
                <div class="bg-white rounded-md shadow-xl w-full max-w-[260px] overflow-hidden">
                    <div class="p-2 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                        <h3 class="font-bold text-slate-800 text-xs">Reset Password Pengguna</h3>
                        <button onclick="document.getElementById('resetPwdModal').classList.add('hidden')" class="text-slate-400 hover:text-red-500"><i class="fa-solid fa-times text-xs"></i></button>
                    </div>
                    <form onsubmit="processResetPassword(event)" class="p-3 space-y-2">
                        <p class="text-[9px] text-slate-500 mb-1">NRP Target: <strong id="resetNrpLabel" class="text-slate-800"></strong></p>
                        <input type="hidden" id="resetNrpVal">
                        <div class="relative">
                            <input type="password" id="resetPwdInput" placeholder="Password Baru" class="w-full border border-slate-300 rounded-sm px-2 py-1 pr-6 text-[10px] focus:outline-none focus:border-cyan-500" required>
                            <i id="toggleResetPwd" class="fa-regular fa-eye absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer pwd-toggle text-[9px]" onclick="togglePassword('resetPwdInput', 'toggleResetPwd')"></i>
                        </div>
                        <button type="submit" class="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-1.5 rounded-sm text-[10px] mt-1">Simpan Password</button>
                    </form>
                </div>
            </div>

            <!-- Profile Biodata Modal -->
            <div id="profileBiodataModal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[140] hidden p-3">
                <div class="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden flex flex-col max-h-[90vh]">
                    <div class="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
                        <h3 class="font-bold text-slate-800 text-sm"><i class="fa-solid fa-id-card mr-2 text-emerald-600"></i>Identitas Saya</h3>
                        <button onclick="document.getElementById('profileBiodataModal').classList.add('hidden')" class="text-slate-400 hover:text-red-500"><i class="fa-solid fa-times text-base"></i></button>
                    </div>
                    <div class="p-4 overflow-y-auto hide-scrollbar">
                        <form onsubmit="saveProfile(event)" class="space-y-3">
                            <div class="grid grid-cols-2 gap-2">
                                <div>
                                    <label class="block text-[10px] font-bold text-slate-500 mb-1">NRP</label>
                                    <input type="text" id="profNrp" value="${user.nrp || ''}" class="w-full border border-slate-200 bg-slate-50 rounded-md px-3 py-2 text-[10px] text-slate-500 cursor-not-allowed font-semibold" readonly>
                                </div>
                                <div>
                                    <label class="block text-[10px] font-bold text-slate-500 mb-1">Nama Lengkap</label>
                                    <input type="text" id="profName" value="${user.nama_lengkap || ''}" oninput="this.value = this.value.toUpperCase()" class="w-full border border-slate-300 rounded-md px-3 py-2 text-[10px] focus:outline-none focus:border-cyan-500" required>
                                </div>
                            </div>
                            
                            <div class="grid grid-cols-2 gap-2">
                                <div>
                                    <label class="block text-[10px] font-bold text-slate-500 mb-1">Jabatan</label>
                                    <input type="text" id="profJabatan" value="${user.jabatan || ''}" oninput="this.value = this.value.toUpperCase()" class="w-full border border-slate-300 rounded-md px-3 py-2 text-[10px] focus:outline-none focus:border-cyan-500" required>
                                </div>
                                <div>
                                    <label class="block text-[10px] font-bold text-slate-500 mb-1">No WhatsApp</label>
                                    <input type="number" id="profWa" value="${user.no_wa || ''}" class="w-full border border-slate-300 rounded-md px-3 py-2 text-[10px] focus:outline-none focus:border-cyan-500" required>
                                </div>
                            </div>
                            
                            <div class="space-y-2">
                                <div>
                                    <label class="block text-[10px] font-bold text-slate-500 mb-1">Perusahaan</label>
                                    <select id="profPerusahaan" onchange="handleSelectOther(this, 'profPerusahaanOther')" class="w-full border border-slate-300 rounded-md px-3 py-2 text-[10px] focus:outline-none focus:border-cyan-500 bg-white cursor-pointer" required></select>
                                    <input type="text" id="profPerusahaanOther" oninput="this.value = this.value.toUpperCase()" placeholder="Ketik nama perusahaan..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded-md px-2 py-1 text-xs mt-1 outline-none">
                                </div>
                                <div>
                                    <label class="block text-[10px] font-bold text-slate-500 mb-1">Departemen</label>
                                    <select id="profDepartemen" onchange="handleSelectOther(this, 'profDepartemenOther')" class="w-full border border-slate-300 rounded-md px-3 py-2 text-[10px] focus:outline-none focus:border-cyan-500 bg-white cursor-pointer" required></select>
                                    <input type="text" id="profDepartemenOther" oninput="this.value = this.value.toUpperCase()" placeholder="Ketik departemen..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded-md px-2 py-1 text-xs mt-1 outline-none">
                                </div>
                                <div>
                                    <label class="block text-[10px] font-bold text-slate-500 mb-1">Section</label>
                                    <select id="profSection" onchange="handleSelectOther(this, 'profSectionOther')" class="w-full border border-slate-300 rounded-md px-3 py-2 text-[10px] focus:outline-none focus:border-cyan-500 bg-white cursor-pointer" required></select>
                                    <input type="text" id="profSectionOther" oninput="this.value = this.value.toUpperCase()" placeholder="Ketik section..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded-md px-2 py-1 text-xs mt-1 outline-none">
                                </div>
                            </div>
                            
                            <button type="submit" class="w-full bg-[#0891b2] hover:bg-cyan-700 text-white font-bold py-2.5 rounded-md text-xs mt-4 transition-colors shadow-md">Simpan Perubahan Profil</button>
                        </form>
                    </div>
                </div>
            </div>

            <!-- Profile Settings & Password Modal -->
            <div id="profileSettingsModal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[140] hidden p-3">
                <div class="bg-white rounded-xl shadow-xl w-full max-w-[340px] overflow-hidden flex flex-col max-h-[92vh]">
                    <div class="p-3.5 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
                        <h3 class="font-bold text-slate-800 text-sm flex items-center gap-2">
                            <i class="fa-solid fa-gear text-cyan-600"></i>Pengaturan Aplikasi
                        </h3>
                        <button onclick="closeProfileSettingsModal()" class="text-slate-400 hover:text-red-500"><i class="fa-solid fa-times text-base"></i></button>
                    </div>
                    <div class="overflow-y-auto hide-scrollbar divide-y divide-slate-100">
                        <!-- Bagian 1: Slider Garis Ukuran Teks (Tanpa Border Biru + Konfirmasi Simpan) -->
                        <div class="p-4 space-y-3">
                            <div class="bg-slate-50 border border-slate-200 rounded-xl p-3.5 shadow-2xs">
                                <div class="text-[11px] font-bold text-slate-800 mb-2 select-none">Font size</div>
                                
                                <!-- Baris Slider: A kecil, Garis + 4 Titik + Indikator Biru, A besar -->
                                <div class="flex items-center gap-3">
                                    <span class="text-xs font-black text-slate-800 select-none">A</span>
                                    
                                    <div class="relative flex-1 flex items-center py-2.5 px-2">
                                        <!-- Garis Abu-abu di Belakang -->
                                        <div class="w-full h-0.5 bg-slate-300 rounded-full"></div>
                                        
                                        <!-- 4 Titik Diskret Sesuai Posisi 0%, 33.33%, 66.67%, 100% -->
                                        <div class="absolute inset-x-2 flex justify-between items-center pointer-events-none">
                                            <span class="w-2 h-2 rounded-full bg-slate-400"></span>
                                            <span class="w-2 h-2 rounded-full bg-slate-400"></span>
                                            <span class="w-2 h-2 rounded-full bg-slate-400"></span>
                                            <span class="w-2 h-2 rounded-full bg-slate-400"></span>
                                        </div>
                                        
                                        <!-- Lingkaran Thumb Biru Aktif (Berpindah Halus) -->
                                        <div class="absolute inset-x-2 pointer-events-none">
                                            <div id="fontSizeThumb" class="w-5 h-5 rounded-full bg-blue-600 shadow-md border-2 border-white transition-all duration-150 absolute top-1/2 -translate-y-1/2 -translate-x-1/2" style="left: 0%;"></div>
                                        </div>
                                        
                                        <!-- Input Range Transparan Agar Bisa Disentuh / Digeser di HP & Desktop -->
                                        <input type="range" id="fontSizeRange" min="0" max="3" step="1" value="0" oninput="handleFontSizeSlider(this.value)" class="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10">
                                    </div>
                                    
                                    <span class="text-lg font-black text-slate-800 select-none">A</span>
                                </div>

                                <!-- Label 4 Tingkat Ukuran -->
                                <div class="grid grid-cols-4 text-[9px] pt-2.5 mt-1 border-t border-slate-200 select-none">
                                    <div id="fontStepLbl0" onclick="setAppFontSizeLevel(0)" class="cursor-pointer text-center font-bold text-blue-600 leading-tight">
                                        Original<br><span class="text-[8px] font-normal text-slate-400">Kecil</span>
                                    </div>
                                    <div id="fontStepLbl1" onclick="setAppFontSizeLevel(1)" class="cursor-pointer text-center font-medium text-slate-500 hover:text-blue-600 leading-tight">
                                        Sedang<br><span class="text-[8px] font-normal text-slate-400">(+12%)</span>
                                    </div>
                                    <div id="fontStepLbl2" onclick="setAppFontSizeLevel(2)" class="cursor-pointer text-center font-medium text-slate-500 hover:text-blue-600 leading-tight">
                                        Besar<br><span class="text-[8px] font-normal text-slate-400">(+25%)</span>
                                    </div>
                                    <div id="fontStepLbl3" onclick="setAppFontSizeLevel(3)" class="cursor-pointer text-center font-medium text-slate-500 hover:text-blue-600 leading-tight">
                                        Sangat Besar<br><span class="text-[8px] font-normal text-slate-400">(+50%)</span>
                                    </div>
                                </div>
                            </div>

                            <!-- Kotak Pratinjau Teks -->
                            <div class="bg-white border border-slate-200 rounded-lg p-2.5 text-center shadow-2xs">
                                <span id="fontSizePreviewText" class="text-xs text-slate-600 font-medium leading-relaxed block transition-all duration-150">
                                    Contoh Teks: Ukuran Original Kecil (100%). Standar antarmuka sistem.
                                </span>
                            </div>

                            <!-- Tombol Konfirmasi Simpan Ukuran Font -->
                            <button id="btnSaveFontSize" type="button" onclick="saveAppFontSize()" class="w-full bg-[#0891b2] hover:bg-cyan-700 text-white font-bold py-2 rounded-md text-xs transition-colors shadow-sm flex items-center justify-center gap-1.5">
                                <i class="fa-solid fa-floppy-disk"></i> Simpan Ukuran Font
                            </button>
                        </div>

                        <!-- Bagian 2: Pengaturan Notifikasi Pemberitahuan (Dinamis Sesuai Role Pengguna) -->
                        <div id="notifSettingsContainer" class="p-4 space-y-3"></div>

                        <!-- Bagian 3: Ubah Kata Sandi -->
                        <form onsubmit="savePassword(event)" class="p-4 space-y-3">
                            <div class="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                                <i class="fa-solid fa-lock text-slate-500"></i> Ubah Kata Sandi
                            </div>
                            <div>
                                <label class="block text-[10px] font-bold text-slate-500 mb-1">Kata Sandi Lama</label>
                                <div class="relative">
                                    <input type="password" id="profOldPwd" class="w-full border border-slate-300 rounded-md px-3 py-2 pr-8 text-xs focus:outline-none focus:border-cyan-500" required>
                                    <i id="toggleProfOldPwd" class="fa-regular fa-eye absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer pwd-toggle text-[10px]" onclick="togglePassword('profOldPwd', 'toggleProfOldPwd')"></i>
                                </div>
                            </div>
                            <div>
                                <label class="block text-[10px] font-bold text-slate-500 mb-1">Kata Sandi Baru</label>
                                <div class="relative">
                                    <input type="password" id="profPwd1" class="w-full border border-slate-300 rounded-md px-3 py-2 pr-8 text-xs focus:outline-none focus:border-cyan-500" required>
                                    <i id="toggleProfPwd1" class="fa-regular fa-eye absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer pwd-toggle text-[10px]" onclick="togglePassword('profPwd1', 'toggleProfPwd1')"></i>
                                </div>
                            </div>
                            <div>
                                <label class="block text-[10px] font-bold text-slate-500 mb-1">Konfirmasi Sandi Baru</label>
                                <div class="relative">
                                    <input type="password" id="profPwd2" class="w-full border border-slate-300 rounded-md px-3 py-2 pr-8 text-xs focus:outline-none focus:border-cyan-500" required>
                                    <i id="toggleProfPwd2" class="fa-regular fa-eye absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer pwd-toggle text-[10px]" onclick="togglePassword('profPwd2', 'toggleProfPwd2')"></i>
                                </div>
                            </div>
                            <button type="submit" class="w-full bg-[#0891b2] hover:bg-cyan-700 text-white font-bold py-2 rounded-md text-xs mt-2 transition-colors shadow-md">Perbarui Kata Sandi</button>
                        </form>
                    </div>
                </div>
            </div>

            <!-- MODAL TAMBAH PENGGUNA BARU (OPERATOR / RIGGER / USER) -->
            <div id="createUserModal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[140] hidden p-3">
                <div class="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden flex flex-col max-h-[92vh]">
                    <div class="p-3.5 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
                        <h3 class="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            <i class="fa-solid fa-user-plus text-cyan-600"></i> Tambah Akun Pengguna Baru
                        </h3>
                        <button onclick="document.getElementById('createUserModal').classList.add('hidden')" class="text-slate-400 hover:text-red-500"><i class="fa-solid fa-times text-sm"></i></button>
                    </div>
                    <form onsubmit="handleCreateUserByAdmin(event)" class="p-4 space-y-2.5 overflow-y-auto hide-scrollbar text-left">
                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-[10px] font-bold text-slate-600 mb-0.5">NRP *</label>
                                <input type="text" id="newAccNrp" oninput="this.value = this.value.toUpperCase()" placeholder="NRP/ID" class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500" required>
                            </div>
                            <div>
                                <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Role Akun *</label>
                                <select id="newAccRole" class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500 bg-white font-semibold cursor-pointer" required>
                                    <option value="MANPOWER">MANPOWER (MP)</option>
                                    <option value="USER">USER</option>
                                    <option value="GL">GROUP LEADER (GL)</option>
                                    <option value="PE">PE (PLANT ENGINEER)</option>
                                    <option value="ADMIN">ADMIN</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Nama Lengkap *</label>
                            <input type="text" id="newAccName" oninput="this.value = this.value.toUpperCase()" placeholder="Nama Lengkap" class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500" required>
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Jabatan *</label>
                                <input type="text" id="newAccJabatan" oninput="this.value = this.value.toUpperCase()" placeholder="OPERATOR / RIGGER" class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500 font-semibold" required>
                            </div>
                            <div>
                                <label class="block text-[10px] font-bold text-slate-600 mb-0.5">No WhatsApp *</label>
                                <input type="number" id="newAccWa" placeholder="08..." class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500" required>
                            </div>
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Perusahaan *</label>
                            <select id="newAccPerusahaan" onchange="handleSelectOther(this, 'newAccPerusahaanOther')" class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500 bg-white font-medium cursor-pointer" required>
                                ${buildSelectOptionsWithOther(getMasterData().perusahaan, 'PPA', 'Pilih Perusahaan')}
                            </select>
                            <input type="text" id="newAccPerusahaanOther" oninput="this.value = this.value.toUpperCase()" placeholder="Ketik nama perusahaan..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded px-2 py-1 text-xs mt-1 outline-none">
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Departemen *</label>
                                <select id="newAccDept" onchange="handleSelectOther(this, 'newAccDeptOther')" class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500 bg-white font-medium cursor-pointer" required>
                                    ${buildSelectOptionsWithOther(getMasterData().departemen, 'OPERATION', 'Pilih Departemen')}
                                </select>
                                <input type="text" id="newAccDeptOther" oninput="this.value = this.value.toUpperCase()" placeholder="Ketik departemen..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded px-2 py-1 text-xs mt-1 outline-none">
                            </div>
                            <div>
                                <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Section *</label>
                                <select id="newAccSection" onchange="handleSelectOther(this, 'newAccSectionOther')" class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500 bg-white font-medium cursor-pointer" required>
                                    ${buildSelectOptionsWithOther(getMasterData().section, 'LIFTING', 'Pilih Section')}
                                </select>
                                <input type="text" id="newAccSectionOther" oninput="this.value = this.value.toUpperCase()" placeholder="Ketik section..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded px-2 py-1 text-xs mt-1 outline-none">
                            </div>
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Password Awal *</label>
                            <input type="text" id="newAccPwd" value="123456" class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500 font-mono" required>
                        </div>
                        <div class="pt-2 flex gap-2">
                            <button type="button" onclick="document.getElementById('createUserModal').classList.add('hidden')" class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 rounded text-xs transition-colors">Batal</button>
                            <button type="submit" class="flex-1 bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 rounded text-xs transition-colors shadow-md">Simpan Akun</button>
                        </div>
                    </form>
                </div>
            </div>

            <div id="editUserModal" onclick="if(event.target === this) this.classList.add('hidden')" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[140] hidden p-3">
                <div class="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden flex flex-col max-h-[92vh]">
                    <div class="p-3.5 border-b border-slate-100 flex justify-between items-center bg-amber-50 shrink-0">
                        <h3 class="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            <i class="fa-solid fa-user-pen text-amber-600"></i> Edit Akun Pengguna
                        </h3>
                        <button type="button" onclick="document.getElementById('editUserModal').classList.add('hidden')" class="text-slate-400 hover:text-red-500 cursor-pointer"><i class="fa-solid fa-times text-sm"></i></button>
                    </div>
                    <form onsubmit="handleEditUserByAdmin(event)" class="p-4 space-y-2.5 overflow-y-auto hide-scrollbar text-left">
                        <input type="hidden" id="editAccOrigNrp">
                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-[10px] font-bold text-slate-600 mb-0.5">NRP *</label>
                                <input type="text" id="editAccNrp" oninput="this.value = this.value.toUpperCase()" placeholder="NRP/ID" class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500 font-mono" required>
                            </div>
                            <div>
                                <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Role Akun *</label>
                                <select id="editAccRole" class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500 bg-white font-semibold cursor-pointer" required>
                                    <option value="MANPOWER">MANPOWER (MP)</option>
                                    <option value="USER">USER</option>
                                    <option value="GL">GROUP LEADER (GL)</option>
                                    <option value="PE">PE (PLANT ENGINEER)</option>
                                    <option value="ADMIN">ADMIN</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Nama Lengkap *</label>
                            <input type="text" id="editAccName" oninput="this.value = this.value.toUpperCase()" placeholder="Nama Lengkap" class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500" required>
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Jabatan *</label>
                                <input type="text" id="editAccJabatan" oninput="this.value = this.value.toUpperCase()" placeholder="OPERATOR / RIGGER" class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500 font-semibold" required>
                            </div>
                            <div>
                                <label class="block text-[10px] font-bold text-slate-600 mb-0.5">No WhatsApp</label>
                                <input type="text" id="editAccWa" placeholder="08..." class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500">
                            </div>
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Perusahaan *</label>
                            <select id="editAccPerusahaan" onchange="handleSelectOther(this, 'editAccPerusahaanOther')" class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500 bg-white font-medium cursor-pointer" required></select>
                            <input type="text" id="editAccPerusahaanOther" oninput="this.value = this.value.toUpperCase()" placeholder="Ketik nama perusahaan..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded px-2 py-1 text-xs mt-1 outline-none">
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Departemen *</label>
                                <select id="editAccDept" onchange="handleSelectOther(this, 'editAccDeptOther')" class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500 bg-white font-medium cursor-pointer" required></select>
                                <input type="text" id="editAccDeptOther" oninput="this.value = this.value.toUpperCase()" placeholder="Ketik departemen..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded px-2 py-1 text-xs mt-1 outline-none">
                            </div>
                            <div>
                                <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Section *</label>
                                <select id="editAccSection" onchange="handleSelectOther(this, 'editAccSectionOther')" class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500 bg-white font-medium cursor-pointer" required></select>
                                <input type="text" id="editAccSectionOther" oninput="this.value = this.value.toUpperCase()" placeholder="Ketik section..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded px-2 py-1 text-xs mt-1 outline-none">
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Status Akun *</label>
                                <select id="editAccStatus" class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500 bg-white font-semibold cursor-pointer" required>
                                    <option value="ACTIVE">ACTIVE</option>
                                    <option value="INACTIVE">INACTIVE</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Password Baru (Opsional)</label>
                                <input type="text" id="editAccPwd" placeholder="Kosongkan jika tetap" class="w-full border border-slate-300 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500 font-mono">
                            </div>
                        </div>
                        <div class="pt-2 grid grid-cols-2 gap-2">
                            <button type="button" onclick="document.getElementById('editUserModal').classList.add('hidden')" class="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 rounded text-xs transition-colors cursor-pointer">Batal</button>
                            <button type="submit" id="btnSaveEditUser" class="bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 rounded text-xs transition-colors shadow-md cursor-pointer">Simpan Perubahan</button>
                        </div>
                    </form>
                </div>
            </div>

            <div id="p2hDetailModal" class="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex justify-center items-center z-[142] hidden p-2 sm:p-4">
                <div class="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[94vh] overflow-hidden flex flex-col">
                    <div class="p-3 border-b border-slate-200 flex justify-between items-center gap-2 bg-slate-50 shrink-0">
                        <div class="flex items-center gap-2 min-w-0">
                            <div class="w-7 h-7 rounded-lg bg-cyan-50 border border-cyan-200 text-cyan-700 flex items-center justify-center shrink-0">
                                <i class="fa-solid fa-file-lines text-xs"></i>
                            </div>
                            <h3 class="font-bold text-slate-800 text-xs sm:text-sm truncate">Detail Formulir P2H (PPA-F-PLANT-171d)</h3>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <button type="button" id="p2hDetailDownloadBtn" title="Download PDF" class="w-8 h-8 rounded-lg bg-[#0891b2] hover:bg-cyan-700 text-white flex items-center justify-center cursor-pointer shadow-xs transition-colors">
                                <i class="fa-solid fa-download text-xs"></i>
                            </button>
                            <button type="button" id="p2hDetailDeleteBtn" title="Hapus P2H" class="hidden w-8 h-8 rounded-lg bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center cursor-pointer shadow-xs transition-colors">
                                <i class="fa-solid fa-trash-can text-xs"></i>
                            </button>
                            <a id="p2hDetailDriveBtn" target="_blank" rel="noopener noreferrer" title="Buka di Google Drive" class="hidden w-8 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow-xs transition-colors">
                                <i class="fa-solid fa-up-right-from-square text-xs"></i>
                            </a>
                            <button type="button" onclick="closeP2hDetailModal()" title="Tutup" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-red-50 text-slate-500 hover:text-red-600 flex items-center justify-center cursor-pointer transition-colors">
                                <i class="fa-solid fa-times text-sm"></i>
                            </button>
                        </div>
                    </div>
                    <div id="p2hDetailModalBody" class="flex-1 overflow-auto p-2.5 sm:p-4 bg-slate-100/70"></div>
                    <div id="p2hDetailModalFooter" class="hidden p-3 border-t border-slate-200 bg-white flex items-center justify-end gap-2 shrink-0"></div>
                </div>
            </div>

            <div id="successModal" class="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex justify-center items-center z-[150] hidden">
                <div class="bg-white rounded-xl shadow-2xl w-full max-w-[250px] p-6 text-center animate-pop-in flex flex-col items-center">
                    <div id="successIcon" class="w-16 h-16 rounded-full flex items-center justify-center text-3xl mb-3 text-white"></div>
                    <h2 id="successTitle" class="text-sm font-bold text-slate-800 mb-1">Berhasil</h2>
                    <p id="successMessage" class="text-[10px] text-slate-500">Tersimpan.</p>
                    <button onclick="document.getElementById('successModal').classList.add('hidden')" class="mt-4 w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 rounded-lg text-[10px] transition-colors">Tutup</button>
                </div>
            </div>
        `;

        setTimeout(() => { document.querySelectorAll('.chart-bar').forEach(bar => { const w = bar.getAttribute('data-width'); if(w) bar.style.width = w; }); }, 50);

        if (currentTab === 'dashboard' && (user.role === 'ADMIN' || user.role === 'GL')) {
            setTimeout(initDashboardCharts, 100);
        }
        
        if (currentTab === 'jadwal' || (currentTab === 'order' && userOrderFleetMode === 'Big Crane' && user.role === 'USER')) {
            setTimeout(initBcCalendar, 100);
        }

        setTimeout(updateNotificationBadge, 80);
        setTimeout(updateMobileBubblePosition, 25);
        window._resetMonitoringFiltersOnce = false;
        window._lastLayoutIsMobile = isMobile;
    }

    function switchTab(tab) {
        const user = JSON.parse(localStorage.getItem('lifting_user'));
        if (user && typeof sanitizeTabForRole === 'function') {
            const safe = sanitizeTabForRole(tab, user.role);
            if (safe !== tab) {
                showToast('Menu tidak tersedia untuk akses akun Anda.', 'error');
                tab = safe;
            }
        }
        if (currentTab !== tab) {
            window._isUserTabSwitch = true;
            const tableTabs = ['monitoring', 'riwayat_selesai', 'rekapan_rental', 'rekapan_bigcrane'];
            if (tableTabs.includes(tab)) {
                window._resetMonitoringFiltersOnce = true;
            }
            if (tableTabs.includes(tab) || tableTabs.includes(currentTab)) {
                orderSearchQuery = '';
            }
        }
        currentOrderPage = 1;
        if(tab === 'order') {
            const draft = getOrderDraft();
            if (draft && draft.fleetMode) {
                userOrderFleetMode = draft.fleetMode;
            } else {
                userOrderFleetMode = null;
            }
        } 
        if(tab === 'monitoring') mpFleetMode = null;
        currentTab = tab;
        window.location.hash = tab;
        renderApp(false); 
    }

    function getDesktopSidebar(user, settings) {
        const isAdmin = user.role === 'ADMIN'; const isGL = user.role === 'GL'; const isUSER = user.role === 'USER'; const isMP = user.role === 'MANPOWER'; const isPE = user.role === 'PE';
        const p2hOn = typeof isP2hToolsEnabled === 'function' ? isP2hToolsEnabled() : true;
        const p2hPendingCnt = (isAdmin || isGL) && typeof getPendingP2hCountForUser === 'function' ? getPendingP2hCountForUser(user) : 0;
        const logoHtmlDesktop = settings.logo_url ? `<img src="${settings.logo_url}" alt="Logo" class="w-6 h-6 object-contain rounded-sm shadow-sm">` : `<div class="bg-cyan-600 text-white p-1.5 rounded shadow-sm flex items-center justify-center"><i class="fa-solid fa-truck-moving text-[10px]"></i></div>`;

        return `
        <div id="desktopSidebarWrapper" class="w-48 bg-white border-r border-slate-200 flex flex-col h-full shrink-0 z-20 relative shadow-[2px_0_10px_rgba(0,0,0,0.02)]">
            <div class="p-3 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
                <div class="flex items-center gap-2">
                    ${logoHtmlDesktop} 
                    <div class="flex flex-col">
                        <h1 class="font-bold text-slate-800 tracking-tight text-[11px] leading-tight uppercase">Support Equipment</h1>
                        <span class="text-[9px] text-cyan-500 font-bold mt-0.5">PT Putra Perkasa Abadi</span>
                    </div>
                </div>
                ${!isPE ? `
                <!-- TOMBOL LONCENG NOTIFIKASI DESKTOP -->
                <button onclick="toggleNotifDropdown()" class="relative p-1 text-slate-600 hover:text-cyan-700 rounded-full hover:bg-slate-100 transition-colors focus:outline-none" title="Notifikasi Pekerjaan">
                    <i class="fa-solid fa-bell text-sm"></i>
                    <span class="notif-badge-indicator hidden absolute -top-1 -right-1 bg-rose-600 text-white text-[8px] font-black px-1 min-w-[14px] h-[14px] rounded-full flex items-center justify-center border border-white shadow-xs animate-pulse">0</span>
                </button>` : ''}
            </div>
            
            <div class="flex-1 overflow-y-auto py-3 px-2 flex flex-col gap-1 hide-scrollbar">
                <div class="text-[9px] font-bold text-slate-400 tracking-wider mb-1 ml-1 uppercase">${isMP ? 'Panel Lapangan' : 'Menu Utama'}</div>
                
                ${(isAdmin || isGL || isMP) ? `<button onclick="switchTab('dashboard')" class="w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold transition-all duration-300 flex items-center gap-2 ${currentTab === 'dashboard' ? 'nav-active shadow-sm' : 'text-slate-600 hover:bg-slate-50'}"><i class="fa-solid fa-chart-pie w-5 text-center text-sm"></i> Dashboard</button>` : ''}
                
                ${!isPE ? `<button onclick="switchTab('monitoring')" class="w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold transition-all duration-300 flex items-center gap-2 ${currentTab === 'monitoring' ? 'nav-active shadow-sm' : 'text-slate-600 hover:bg-slate-50'}"><i class="fa-solid ${isMP ? 'fa-hard-hat' : 'fa-list-check'} w-5 text-center text-sm"></i> ${isMP ? 'Tugas Aktif' : 'Data Order'}</button>` : ''}
                ${(isAdmin || isGL) ? `<button onclick="switchTab('riwayat_selesai')" class="w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold transition-all duration-300 flex items-center gap-2 ${currentTab === 'riwayat_selesai' ? 'nav-active shadow-sm' : 'text-slate-600 hover:bg-slate-50'}"><i class="fa-solid fa-circle-check w-5 text-center text-sm"></i> Riwayat Selesai</button>` : ''}
                
                ${(isMP && p2hOn) ? `<button onclick="switchTab('p2h')" class="w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold transition-all duration-300 flex items-center gap-2 ${currentTab === 'p2h' ? 'nav-active shadow-sm' : 'text-slate-600 hover:bg-slate-50'}"><i class="fa-solid fa-screwdriver-wrench w-5 text-center text-sm"></i> P2H Tools</button>` : ''}
                ${isPE ? `<button onclick="switchTab('p2h')" class="w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold transition-all duration-300 flex items-center gap-2 ${currentTab === 'p2h' ? 'nav-active shadow-sm' : 'text-slate-600 hover:bg-slate-50'}"><i class="fa-solid fa-screwdriver-wrench w-5 text-center text-sm"></i> P2H Tools</button>` : ''}

                ${(isUSER || isAdmin || isGL) ? `<button onclick="switchTab('order')" class="w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold transition-all duration-300 flex items-center gap-2 ${currentTab === 'order' ? 'nav-active shadow-sm' : 'text-slate-600 hover:bg-slate-50'}"><i class="fa-solid fa-plus w-5 text-center text-sm"></i> Buat Order</button>` : ''}
                
                ${(isAdmin || isGL) ? `<button onclick="switchTab('rekapan_rental')" class="w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold transition-all duration-300 flex items-center gap-2 ${currentTab === 'rekapan_rental' ? 'nav-active shadow-sm' : 'text-slate-600 hover:bg-slate-50'}"><i class="fa-solid fa-file-invoice w-5 text-center text-sm"></i> Rekapan Rental</button>` : ''}
                ${(isAdmin || isGL) ? `<button onclick="switchTab('rekapan_bigcrane')" class="w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold transition-all duration-300 flex items-center gap-2 ${currentTab === 'rekapan_bigcrane' ? 'nav-active shadow-sm' : 'text-slate-600 hover:bg-slate-50'}"><i class="fa-solid fa-file-contract w-5 text-center text-sm"></i> Rekapan Big Crane</button>` : ''}
                ${(isAdmin || (isGL && p2hOn)) ? `<button onclick="switchTab('p2h')" class="w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold transition-all duration-300 flex items-center justify-between gap-1 ${currentTab === 'p2h' ? 'nav-active shadow-sm' : 'text-slate-600 hover:bg-slate-50'}"><span class="flex items-center gap-2"><i class="fa-solid fa-screwdriver-wrench w-5 text-center text-sm"></i> P2H Tools</span>${(isAdmin && !p2hOn) ? `<span class="bg-slate-200 text-slate-600 text-[8px] font-black px-1.5 py-0.5 rounded-full leading-none">OFF</span>` : (p2hPendingCnt > 0 ? `<span class="bg-rose-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full leading-none">${p2hPendingCnt}</span>` : '')}</button>` : ''}
                ${(isAdmin || isGL) ? `<button onclick="switchTab('jadwal')" class="w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold transition-all duration-300 flex items-center gap-2 ${currentTab === 'jadwal' ? 'nav-active shadow-sm' : 'text-slate-600 hover:bg-slate-50'}"><i class="fa-regular fa-calendar-days w-5 text-center text-sm"></i> Kalender Big Crane</button>` : ''}

                <div class="text-[9px] font-bold text-slate-400 tracking-wider mt-4 mb-1 ml-1 uppercase">Akun</div>
                
                <button onclick="switchTab('profile')" class="w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold transition-all duration-300 flex items-center gap-2 ${currentTab === 'profile' ? 'nav-active shadow-sm' : 'text-slate-600 hover:bg-slate-50'}"><i class="fa-solid fa-user w-5 text-center text-sm"></i> Profil Saya</button>
            </div>
            
            <div class="p-3 border-t border-slate-200 mt-auto shrink-0 flex items-center justify-between bg-slate-50">
                <div class="overflow-hidden pr-1"><div class="text-xs font-bold text-slate-800 leading-tight truncate">${user.nama_lengkap}</div><div class="text-[9px] font-bold text-slate-400 tracking-wider mt-0.5">${user.role}</div></div>
            </div>
        </div>`;
    }

    window._lastNavIndex = 0;
    window._isUserTabSwitch = false;

    function getMobileNav(user) {
        const p2hOn = typeof isP2hToolsEnabled === 'function' ? isP2hToolsEnabled() : true;
        let tabs = [];
        if (user.role === 'ADMIN' || user.role === 'GL') {
            tabs = [
                { id: 'dashboard', label: 'Dashboard', icon: 'fa-solid fa-chart-pie' },
                { id: 'monitoring', label: 'Data', icon: 'fa-solid fa-list-check' },
                { id: 'order', label: 'Order', icon: 'fa-solid fa-plus' },
                { id: 'riwayat_selesai', label: 'Riwayat', icon: 'fa-solid fa-circle-check' },
                { id: 'profile', label: 'Profil', icon: 'fa-solid fa-user' }
            ];
        } else if (user.role === 'PE') {
            tabs = [
                { id: 'p2h', label: 'P2H Tools', icon: 'fa-solid fa-screwdriver-wrench' },
                { id: 'profile', label: 'Profil', icon: 'fa-solid fa-user' }
            ];
        } else if (user.role === 'USER') {
            tabs = [
                { id: 'monitoring', label: 'Data', icon: 'fa-solid fa-list-check' },
                { id: 'order', label: 'Order', icon: 'fa-solid fa-plus' },
                { id: 'profile', label: 'Profil', icon: 'fa-solid fa-user' }
            ];
        } else {
            // MANPOWER (MP): 4 Menu berurutan (Dashboard, Tugas Aktif, P2H Tools jika aktif, Profil)
            tabs = [
                { id: 'dashboard', label: 'Dashboard', icon: 'fa-solid fa-chart-pie' },
                { id: 'monitoring', label: 'Tugas Aktif', icon: 'fa-solid fa-hard-hat' },
                ...(p2hOn ? [{ id: 'p2h', label: 'P2H Tools', icon: 'fa-solid fa-screwdriver-wrench' }] : []),
                { id: 'profile', label: 'Profil', icon: 'fa-solid fa-user' }
            ];
        }

        const isAdminOrGl = user.role === 'ADMIN' || user.role === 'GL';
        const navTargetTab = ((isAdminOrGl && ['jadwal', 'rekapan_rental', 'rekapan_bigcrane', 'master', 'p2h'].includes(currentTab)) || (!isAdminOrGl && ['jadwal', 'rekapan_rental', 'rekapan_bigcrane', 'master'].includes(currentTab))) ? 'profile' : currentTab;
        let activeIdx = tabs.findIndex(t => t.id === navTargetTab);
        if (activeIdx === -1) activeIdx = 0;
        const count = tabs.length;
        const tabWidthPct = 100 / count;

        if (typeof window._lastNavIndex !== 'number') {
            window._lastNavIndex = activeIdx;
        }

        const isUserClick = (window._isUserTabSwitch === true);
        const initialTranslateX = isUserClick ? window._lastNavIndex * 100 : activeIdx * 100;

        let tabsHtml = tabs.map((tab, idx) => {
            const isActive = idx === activeIdx;
            return `
            <button type="button" onclick="switchTab('${tab.id}')" class="curved-nav-item flex-1 focus:outline-none" style="width: ${tabWidthPct}%;">
                <div class="flex flex-col items-center justify-center transition-all duration-300 ${isActive ? 'opacity-0 scale-75 -translate-y-2' : 'opacity-100 scale-100 translate-y-0'}">
                    <i class="${tab.icon} text-lg mb-1 text-slate-400"></i>
                    <span class="text-[9px] font-semibold text-slate-500 leading-none">${tab.label}</span>
                </div>
                ${isActive ? `
                <span class="absolute bottom-1.5 text-[9px] font-bold text-cyan-600 tracking-tight leading-none ${isUserClick ? 'animate-water-drop' : ''}">
                    ${tab.label}
                </span>` : ''}
            </button>`;
        }).join('');

        const activeTab = tabs[activeIdx] || tabs[0];

        return `
        <div id="mobileNavWrapper" class="curved-nav-wrapper md:hidden pb-safe">
            <!-- Cekungan Gelombang Air Meluncur Halus (Tanpa Garis Luar) -->
            <div id="mobileCurvedCradle" class="curved-notch-cradle" style="width: ${tabWidthPct}%; transform: translateX(${initialTranslateX}%); ${!isUserClick ? 'transition: none;' : ''}">
                <!-- Notch Dip SVG Menyatu Alami dengan Body #f8fafc -->
                <svg class="water-notch-svg" viewBox="0 0 84 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M 0 0 C 14 0 19 14 27 20 C 33 24 51 24 57 20 C 65 14 70 0 84 0 L 84 24 L 0 24 Z" fill="#f8fafc" />
                </svg>

                <!-- Riak Gelombang Air Konsentris -->
                <div id="waterRippleWave" class="water-ripple-wave ${isUserClick ? 'ripple-active' : ''}"></div>

                <!-- Tetesan Air Aktif Mengambang dengan Pantulan Cahaya 3D -->
                <div id="mobileActiveBubble" class="curved-active-bubble">
                    <i class="${activeTab.icon} text-xl ${isUserClick ? 'animate-water-drop' : ''}"></i>
                </div>
            </div>

            <!-- Baris Tombol Menu Navigasi -->
            <div class="relative flex justify-around items-center w-full h-[60px] z-40">
                ${tabsHtml}
            </div>
        </div>`;
    }

    function updateMobileBubblePosition() {
        const cradle = document.getElementById('mobileCurvedCradle');
        const bubble = document.getElementById('mobileActiveBubble');
        const ripple = document.getElementById('waterRippleWave');
        if (!cradle || !bubble) {
            window._isUserTabSwitch = false;
            return;
        }

        const user = JSON.parse(localStorage.getItem('lifting_user'));
        if (!user) return;

        const p2hOn = typeof isP2hToolsEnabled === 'function' ? isP2hToolsEnabled() : true;
        let tabs = [];
        if (user.role === 'ADMIN' || user.role === 'GL') {
            tabs = ['dashboard', 'monitoring', 'order', 'riwayat_selesai', 'profile'];
        } else if (user.role === 'PE') {
            tabs = ['p2h', 'profile'];
        } else if (user.role === 'USER') {
            tabs = ['monitoring', 'order', 'profile'];
        } else {
            // MANPOWER (MP): Menghitung posisi tab (Dashboard, Monitoring/Tugas, P2H jika aktif, Profile)
            tabs = p2hOn ? ['dashboard', 'monitoring', 'p2h', 'profile'] : ['dashboard', 'monitoring', 'profile'];
        }

        const isAdminOrGl = user.role === 'ADMIN' || user.role === 'GL';
        const navTargetTab = ((isAdminOrGl && ['jadwal', 'rekapan_rental', 'rekapan_bigcrane', 'master', 'p2h'].includes(currentTab)) || (!isAdminOrGl && ['jadwal', 'rekapan_rental', 'rekapan_bigcrane', 'master'].includes(currentTab))) ? 'profile' : currentTab;
        let newIdx = tabs.indexOf(navTargetTab);
        if (newIdx === -1) newIdx = 0;
        const count = tabs.length;
        const tabWidthPct = 100 / count;

        const isUserClick = (window._isUserTabSwitch === true);
        const prevIdx = (typeof window._lastNavIndex === 'number') ? window._lastNavIndex : newIdx;

        cradle.style.width = tabWidthPct + '%';

        // Jika order baru masuk atau sinkronisasi background: JANGAN gerakkan animasi
        if (!isUserClick) {
            cradle.style.transition = 'none';
            cradle.style.transform = `translateX(${newIdx * 100}%)`;
            bubble.classList.remove('bubble-moving-right', 'bubble-moving-left');
            if (ripple) ripple.classList.remove('ripple-active');
            window._lastNavIndex = newIdx;
            return;
        }

        // Jika pengguna sendiri yang mengetuk menu: jalankan fisika aliran cairan (Directional Lean)
        cradle.style.transition = 'transform 0.48s cubic-bezier(0.34, 1.35, 0.52, 1)';
        cradle.style.transform = `translateX(${newIdx * 100}%)`;

        bubble.classList.remove('bubble-moving-right', 'bubble-moving-left');
        void bubble.offsetWidth; // Force reflow agar animasi fluida berjalan sempurna

        if (newIdx > prevIdx) {
            bubble.classList.add('bubble-moving-right');
        } else if (newIdx < prevIdx) {
            bubble.classList.add('bubble-moving-left');
        }

        // Pemicu riak gelombang air
        if (ripple) {
            ripple.classList.remove('ripple-active');
            void ripple.offsetWidth;
            ripple.classList.add('ripple-active');
        }

        // Getar halus haptik menyerupai tetesan air
        if (newIdx !== prevIdx && "vibrate" in navigator) {
            try { navigator.vibrate(15); } catch(e) {}
        }

        window._lastNavIndex = newIdx;
        window._isUserTabSwitch = false; // Reset status setelah perpindahan selesai
    }

