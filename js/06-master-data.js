    let currentP2hToolCategory = 'crane_truck';
    let editingMasterItem = null; // { key, idx }
    let accountSearchQuery = '';
    let accountSortKey = '';
    let accountSortDir = 'asc';

    function getAccountSortValue(u, key) {
        switch (key) {
            case 'nrp': return String(u.nrp || '');
            case 'nama_lengkap': return String(u.nama_lengkap || '');
            case 'jabatan': return String(u.jabatan || '');
            case 'perusahaan_dept': return `${u.perusahaan || ''} ${u.departemen || ''}`.trim();
            case 'role': return String(u.role || '');
            case 'status_akun': return String(u.status_akun || '');
            default: return '';
        }
    }

    function getFilteredSortedUsers() {
        const allUsers = getUsers() || [];
        const q = String(accountSearchQuery || '').trim().toLowerCase();
        let list = q ? allUsers.filter(u => {
            const hay = [
                u.nrp,
                u.nama_lengkap,
                u.jabatan,
                u.perusahaan,
                u.departemen,
                u.role,
                u.status_akun
            ].map(v => String(v || '').toLowerCase()).join(' ');
            return hay.includes(q);
        }) : allUsers.slice();

        if (accountSortKey) {
            const dir = accountSortDir === 'desc' ? -1 : 1;
            list = list.slice().sort((a, b) => {
                const va = getAccountSortValue(a, accountSortKey);
                const vb = getAccountSortValue(b, accountSortKey);
                return va.localeCompare(vb, 'id', { numeric: true, sensitivity: 'base' }) * dir;
            });
        }
        return { total: allUsers.length, list };
    }

    function buildAccountTheadHtml() {
        const cols = [
            { key: 'nrp', label: 'NRP', align: 'left' },
            { key: 'nama_lengkap', label: 'Nama', align: 'left' },
            { key: 'jabatan', label: 'Jabatan', align: 'left' },
            { key: 'perusahaan_dept', label: 'Perusahaan / Dept', align: 'left' },
            { key: 'role', label: 'Role', align: 'left' },
            { key: 'status_akun', label: 'Status', align: 'center' }
        ];
        return `
                            <tr>
                                ${cols.map(c => {
                                    const isActive = accountSortKey === c.key;
                                    const iconClass = isActive
                                        ? (accountSortDir === 'asc' ? 'fa-sort-up text-cyan-600' : 'fa-sort-down text-cyan-600')
                                        : 'fa-sort text-slate-300';
                                    const justifyClass = c.align === 'center' ? 'justify-center' : 'justify-start';
                                    return `
                                <th onclick="toggleAccountSort('${c.key}')" class="px-2 py-2 cursor-pointer select-none hover:bg-slate-200/70 transition-colors ${c.align === 'center' ? 'text-center' : ''}" title="Urutkan berdasarkan ${c.label}">
                                    <div class="inline-flex items-center ${justifyClass} gap-1 ${isActive ? 'text-cyan-700' : ''}">
                                        <span>${c.label}</span>
                                        <i class="fa-solid ${iconClass} text-[10px]"></i>
                                    </div>
                                </th>`;
                                }).join('')}
                                <th class="px-2 py-2 text-center">Aksi</th>
                            </tr>`;
    }

    function buildAccountRowsHtml(list) {
        if (!list || list.length === 0) {
            return `<tr><td colspan="7" class="px-3 py-6 text-center text-[11px] text-slate-400 italic">Tidak ada akun yang cocok dengan pencarian.</td></tr>`;
        }
        return list.map(u => `
                            <tr class="hover:bg-slate-50 transition-colors">
                                <td class="px-2 py-2 font-mono font-bold text-cyan-600">${escapeHtml(u.nrp)}</td>
                                <td class="px-2 py-2 font-semibold text-slate-800">${escapeHtml(u.nama_lengkap)}</td>
                                <td class="px-2 py-2 text-slate-600 font-semibold">${escapeHtml(u.jabatan || '-')}</td>
                                <td class="px-2 py-2 text-slate-500">${escapeHtml(u.perusahaan)} &bull; ${escapeHtml(u.departemen)}</td>
                                <td class="px-2 py-2"><span class="bg-slate-100 text-slate-700 border border-slate-200 px-1.5 py-0.5 rounded font-semibold text-[9px]">${escapeHtml(u.role)}</span></td>
                                <td class="px-2 py-2 text-center"><span class="${u.status_akun === 'ACTIVE' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-red-50 text-red-600 border-red-200'} border px-1.5 py-0.5 rounded text-[9px] font-bold">${escapeHtml(u.status_akun)}</span></td>
                                <td class="px-2 py-2 text-center">
                                    <div class="flex items-center justify-center gap-1">
                                        <button type="button" onclick="openEditUserModal('${escapeJsAttr(u.nrp)}')" class="bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded text-[9px] font-semibold cursor-pointer" title="Edit Akun"><i class="fa-solid fa-pen-to-square"></i></button>
                                        <button onclick="openResetPasswordModal('${escapeJsAttr(u.nrp)}')" class="bg-cyan-50 hover:bg-cyan-100 text-cyan-700 border border-cyan-200 px-1.5 py-0.5 rounded text-[9px] font-semibold cursor-pointer" title="Reset Sandi"><i class="fa-solid fa-key"></i></button>
                                        <button onclick="toggleUserStatus('${escapeJsAttr(u.nrp)}')" class="bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 px-1.5 py-0.5 rounded text-[9px] font-semibold cursor-pointer" title="Ubah Status Aktif"><i class="fa-solid fa-power-off"></i></button>
                                        <button onclick="deleteUserAccount('${escapeJsAttr(u.nrp)}')" class="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-1.5 py-0.5 rounded text-[9px] font-semibold cursor-pointer" title="Hapus User"><i class="fa-solid fa-trash"></i></button>
                                    </div>
                                </td>
                            </tr>`).join('');
    }

    function updateAccountTableOnly() {
        const { total, list } = getFilteredSortedUsers();
        const theadEl = document.getElementById('accountTableHead');
        const tbodyEl = document.getElementById('accountTableBody');
        const badgeEl = document.getElementById('accountCountBadge');
        const clearBtn = document.getElementById('btnClearAccountSearch');
        if (theadEl) theadEl.innerHTML = buildAccountTheadHtml();
        if (tbodyEl) tbodyEl.innerHTML = buildAccountRowsHtml(list);
        if (badgeEl) badgeEl.innerText = `Menampilkan ${list.length} dari ${total} akun`;
        if (clearBtn) clearBtn.classList.toggle('hidden', String(accountSearchQuery || '').trim().length === 0);
    }

    function handleAccountSearch(val) {
        accountSearchQuery = String(val || '');
        updateAccountTableOnly();
    }

    function clearAccountSearch() {
        accountSearchQuery = '';
        const inputEl = document.getElementById('accountSearchInput');
        if (inputEl) {
            inputEl.value = '';
            inputEl.focus();
        }
        updateAccountTableOnly();
    }

    function toggleAccountSort(key) {
        if (accountSortKey === key) {
            accountSortDir = accountSortDir === 'asc' ? 'desc' : 'asc';
        } else {
            accountSortKey = key;
            accountSortDir = 'asc';
        }
        updateAccountTableOnly();
    }

    function getMasterDataView() {
        const m = getMasterData();
        const users = getUsers();
        const settings = getSettings();

        if (currentMasterTab === 'gl') currentMasterTab = 'perusahaan';

        // Mengalihkan pengelolaan GL, Operator, dan Rigger langsung ke Manajemen Akun
        const tabs = [
            { id: 'perusahaan', label: 'Perusahaan' },
            { id: 'departemen', label: 'Departemen' },
            { id: 'section', label: 'Section' },
            { id: 'unit_ct', label: 'Unit CT' },
            { id: 'unit_big_crane', label: 'Unit BC' },
            { id: 'unit_lowboy', label: 'Unit Lowboy' },
            { id: 'p2h_tools', label: 'P2H Tools' },
            { id: 'users', label: 'Manajemen Akun' },
            { id: 'branding', label: 'Branding & Tampilan' }
        ];

        let contentHtml = '';

        if (currentMasterTab === 'branding') {
            contentHtml = `
            <form onsubmit="saveBrandingSettings(event)" class="space-y-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>
                    <label class="block text-[10px] font-bold text-slate-600 mb-1">URL Logo Aplikasi</label>
                    <input type="url" id="sett_logo_url" value="${settings.logo_url || ''}" class="w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs outline-none focus:border-cyan-500 bg-white" placeholder="https://...">
                </div>
                <div>
                    <label class="block text-[10px] font-bold text-slate-600 mb-1">URL Background Login</label>
                    <input type="url" id="sett_bg_url" value="${settings.bg_url || ''}" class="w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs outline-none focus:border-cyan-500 bg-white" placeholder="https://...">
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                        <label class="block text-[10px] font-bold text-slate-600 mb-1">Icon Card CT</label>
                        <input type="url" id="sett_ct_url" value="${settings.icon_ct_url || ''}" class="w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs outline-none focus:border-cyan-500 bg-white" placeholder="https://...">
                    </div>
                    <div>
                        <label class="block text-[10px] font-bold text-slate-600 mb-1">Icon Card BC</label>
                        <input type="url" id="sett_bc_url" value="${settings.icon_bc_url || ''}" class="w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs outline-none focus:border-cyan-500 bg-white" placeholder="https://...">
                    </div>
                    <div>
                        <label class="block text-[10px] font-bold text-slate-600 mb-1">Icon Card Lowboy</label>
                        <input type="url" id="sett_lb_url" value="${settings.icon_lb_url || ''}" class="w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs outline-none focus:border-cyan-500 bg-white" placeholder="https://...">
                    </div>
                </div>
                <button type="submit" class="bg-[#0891b2] hover:bg-cyan-700 text-white font-bold px-4 py-2 rounded text-xs transition-colors shadow-sm mt-2"><i class="fa-solid fa-floppy-disk mr-1"></i> Simpan Pengaturan Branding</button>
            </form>`;
        } else if (currentMasterTab === 'users') {
            const { total: totalUsersCount, list: filteredUsers } = getFilteredSortedUsers();
            contentHtml = `
            <div class="space-y-3">
                <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 bg-cyan-50/70 border border-cyan-200 p-2.5 rounded-lg">
                    <div class="text-[10px] text-cyan-800 font-semibold">
                        <i class="fa-solid fa-users mr-1 text-cyan-600"></i> Sumber penugasan Operator & Rigger kini langsung terhubung dengan akun pengguna aktif (Push Notification).
                    </div>
                    <button onclick="document.getElementById('createUserModal').classList.remove('hidden')" class="bg-cyan-600 hover:bg-cyan-700 text-white font-bold px-3 py-1.5 rounded-md text-[10px] flex items-center gap-1.5 shadow-sm transition-colors shrink-0">
                        <i class="fa-solid fa-user-plus"></i> Tambah Akun (MP / User)
                    </button>
                </div>
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div class="relative w-full sm:w-72 md:w-80">
                        <i class="fa-solid fa-magnifying-glass text-slate-400 text-[11px] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
                        <input type="text" id="accountSearchInput" value="${escapeHtml(accountSearchQuery)}" oninput="handleAccountSearch(this.value)" placeholder="Cari NRP, nama, jabatan, dept, role, status..." class="w-full border border-slate-300 rounded-md pl-7 pr-7 py-1.5 text-xs focus:outline-none focus:border-cyan-500 bg-white">
                        <button type="button" id="btnClearAccountSearch" onclick="clearAccountSearch()" class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 ${String(accountSearchQuery || '').trim().length === 0 ? 'hidden' : ''}" title="Bersihkan pencarian">
                            <i class="fa-solid fa-xmark text-xs"></i>
                        </button>
                    </div>
                    <div id="accountCountBadge" class="text-[10px] font-semibold text-slate-500">Menampilkan ${filteredUsers.length} dari ${totalUsersCount} akun</div>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                        <thead id="accountTableHead" class="bg-slate-100 text-slate-600 text-[10px] border-b border-slate-200 uppercase">
                            ${buildAccountTheadHtml()}
                        </thead>
                        <tbody id="accountTableBody" class="divide-y divide-slate-100 text-[10px]">
                            ${buildAccountRowsHtml(filteredUsers)}
                        </tbody>
                    </table>
                </div>
            </div>`;
        } else if (currentMasterTab === 'perusahaan') {
            const list = m.perusahaan || [];
            contentHtml = `
            <div class="space-y-3">
                <div class="bg-cyan-50/70 border border-cyan-200 p-2.5 rounded-lg text-[10px] text-cyan-900 font-medium flex items-center justify-between shadow-2xs">
                    <span class="flex items-center gap-1.5">
                        <i class="fa-solid fa-palette text-cyan-700"></i>
                        Pilih <strong>Biru</strong> atau <strong>Merah</strong> pada dropdown di sebelah nama perusahaan untuk menentukan warna nomor WO.
                    </span>
                </div>
                <form onsubmit="addCompanyMasterItem(event)" class="flex gap-2 items-center">
                    <input type="text" id="newMasterItemInput" oninput="this.value = this.value.toUpperCase()" placeholder="Tambah nama perusahaan baru..." class="flex-1 border border-slate-300 rounded px-2.5 py-1.5 text-xs outline-none focus:border-cyan-500" required>
                    <select id="newCompanyColorInput" class="border border-slate-300 rounded px-2 py-1.5 text-xs font-bold text-slate-700 bg-white cursor-pointer outline-none shadow-2xs">
                        <option value="biru">🔵 Biru</option>
                        <option value="merah">🔴 Merah</option>
                    </select>
                    <button type="submit" class="bg-[#0891b2] hover:bg-cyan-700 text-white font-bold px-3 py-1.5 rounded text-xs transition-colors shadow-sm flex items-center gap-1 shrink-0">
                        <i class="fa-solid fa-plus"></i> Tambah
                    </button>
                </form>
                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    ${list.map((item, idx) => {
                        const col = getCompanyWoColor(item);
                        const isRed = col === 'merah';
                        const isEditing = editingMasterItem && editingMasterItem.key === 'perusahaan' && editingMasterItem.idx === idx;
                        if (isEditing) {
                            return `
                        <form onsubmit="saveEditMasterItem(event, 'perusahaan', ${idx})" class="flex items-center gap-1.5 p-1.5 bg-white border border-cyan-400 rounded-md shadow-2xs">
                            <input type="text" id="editMasterItemInput_perusahaan_${idx}" value="${escapeHtml(item)}" oninput="this.value = this.value.toUpperCase()" onkeydown="if(event.key==='Escape'){event.preventDefault();cancelEditMasterItem();}" class="flex-1 min-w-0 border border-slate-300 focus:border-cyan-500 rounded px-2 py-1 text-[11px] font-bold text-slate-800 outline-none bg-white" required>
                            <button type="submit" class="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2 py-1 rounded text-[10px] font-bold cursor-pointer shrink-0" title="Simpan perubahan"><i class="fa-solid fa-check"></i></button>
                            <button type="button" onclick="cancelEditMasterItem()" class="bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 px-2 py-1 rounded text-[10px] font-bold cursor-pointer shrink-0" title="Batal"><i class="fa-solid fa-xmark"></i></button>
                        </form>`;
                        }
                        return `
                        <div class="flex items-center justify-between p-2 bg-slate-50 border ${isRed ? 'border-red-200 bg-red-50/30' : 'border-slate-200'} rounded-md gap-2 shadow-2xs">
                            <div class="flex items-center gap-1.5 min-w-0 flex-1">
                                <span class="w-2 h-2 rounded-full ${isRed ? 'bg-red-500' : 'bg-cyan-600'} shrink-0"></span>
                                <span class="font-bold text-slate-800 text-[11px] truncate" title="${escapeHtml(item)}">${escapeHtml(item)}</span>
                            </div>
                            <div class="flex items-center gap-1.5 shrink-0">
                                <select onchange="setCompanyWoColor('${escapeJsAttr(item)}', this.value)" class="text-[9px] font-bold rounded px-1.5 py-1 border ${isRed ? 'border-red-300 bg-white text-red-600' : 'border-cyan-200 bg-white text-cyan-700'} cursor-pointer outline-none shadow-2xs" title="Ubah warna No WO untuk ${escapeHtml(item)}">
                                    <option value="biru" ${!isRed ? 'selected' : ''}>🔵 Biru</option>
                                    <option value="merah" ${isRed ? 'selected' : ''}>🔴 Merah</option>
                                </select>
                                <button type="button" onclick="startEditMasterItem('perusahaan', ${idx})" class="text-slate-400 hover:text-amber-600 text-xs cursor-pointer ml-1" title="Edit Nama Perusahaan"><i class="fa-solid fa-pen-to-square"></i></button>
                                <button type="button" onclick="deleteMasterDataItem('perusahaan', ${idx})" class="text-slate-400 hover:text-red-500 text-xs ml-0.5 cursor-pointer" title="Hapus Perusahaan"><i class="fa-solid fa-trash"></i></button>
                            </div>
                        </div>`;
                    }).join('')}
                </div>
            </div>`;
        } else if (currentMasterTab === 'p2h_tools') {
            const toolsMap = normalizeP2hToolsMap(m.p2h_tools);
            const catList = typeof P2H_TOOL_CATEGORIES !== 'undefined'
                ? P2H_TOOL_CATEGORIES
                : [
                    { id: 'crane_truck', label: 'Crane Truck' },
                    { id: 'gr501', label: 'GR501' },
                    { id: 'mc7001', label: 'MC7001' },
                    { id: 'lowboy', label: 'Lowboy' }
                ];
            if (!catList.some(c => c.id === currentP2hToolCategory)) {
                currentP2hToolCategory = 'crane_truck';
            }
            const activeCatLabel = typeof getP2hCategoryLabel === 'function' ? getP2hCategoryLabel(currentP2hToolCategory) : currentP2hToolCategory;
            const tools = Array.isArray(toolsMap[currentP2hToolCategory]) ? toolsMap[currentP2hToolCategory] : [];
            const p2hOn = typeof isP2hToolsEnabled === 'function' ? isP2hToolsEnabled(m) : true;
            contentHtml = `
            <div class="space-y-3">
                <div class="border ${p2hOn ? 'border-emerald-200 bg-emerald-50/60' : 'border-rose-200 bg-rose-50/60'} rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs">
                    <div class="flex items-start sm:items-center gap-2.5">
                        <div class="w-8 h-8 rounded-lg ${p2hOn ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-rose-100 text-rose-700 border-rose-200'} border flex items-center justify-center text-sm shrink-0">
                            <i class="fa-solid fa-power-off"></i>
                        </div>
                        <div>
                            <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="text-xs font-extrabold text-slate-800">Status Fitur P2H Tools</span>
                                <span class="px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${p2hOn ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'}">${p2hOn ? 'AKTIF (ON)' : 'NONAKTIF (OFF)'}</span>
                            </div>
                            <div class="text-[10px] text-slate-600 mt-0.5">Saat OFF, menu P2H Tools disembunyikan dari Manpower, GL, dan PE.</div>
                        </div>
                    </div>
                    <button type="button" id="btnToggleP2hMaster" onclick="toggleP2hFeatureEnabled()" class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border font-bold text-[10px] cursor-pointer transition-colors shrink-0 ${p2hOn ? 'bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700' : 'bg-slate-600 border-slate-700 text-white hover:bg-slate-700'}" title="Aktifkan / Nonaktifkan Fitur P2H Tools">
                        <span class="relative inline-flex items-center w-8 h-4 rounded-full bg-white/25 p-0.5 transition-all">
                            <span class="w-3 h-3 rounded-full bg-white shadow-xs transition-transform ${p2hOn ? 'translate-x-4' : 'translate-x-0'}"></span>
                        </span>
                        <span>${p2hOn ? 'ON' : 'OFF'}</span>
                    </button>
                </div>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200">
                    ${catList.map(cat => {
                        const cnt = Array.isArray(toolsMap[cat.id]) ? toolsMap[cat.id].length : 0;
                        const isActive = currentP2hToolCategory === cat.id;
                        return `
                        <button type="button" onclick="currentP2hToolCategory='${cat.id}'; renderApp(true)" class="px-2.5 py-1.5 rounded-md font-bold text-[10px] sm:text-[11px] transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${isActive ? 'bg-[#0891b2] text-white shadow-2xs' : 'text-slate-600 hover:bg-white hover:text-slate-800'}">
                            <span>${escapeHtml(cat.label)}</span>
                            <span class="px-1.5 py-0.5 rounded-full text-[9px] leading-none ${isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'}">${cnt}</span>
                        </button>`;
                    }).join('')}
                </div>
                <div class="bg-amber-50/70 border border-amber-200 p-2.5 rounded-lg text-[10px] text-amber-900 font-medium flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
                    <span class="flex items-center gap-1.5">
                        <i class="fa-solid fa-screwdriver-wrench text-amber-600"></i>
                        Standar P2H Tools &amp; Qty untuk tipe unit <strong class="text-cyan-800">${escapeHtml(activeCatLabel)}</strong> (Form PPA-F-PLANT-171d).
                    </span>
                </div>
                <form onsubmit="addP2hToolItem(event)" class="flex flex-col sm:flex-row gap-2">
                    <input type="text" id="newP2hToolName" placeholder="Tambah tool ${escapeHtml(activeCatLabel)} (misal: Shackle 8 ton)..." class="flex-1 border border-slate-300 rounded px-2.5 py-1.5 text-xs outline-none focus:border-cyan-500" required>
                    <input type="text" id="newP2hToolQty" placeholder="Qty Std (opsional, mis: 2)" class="w-full sm:w-44 border border-slate-300 rounded px-2.5 py-1.5 text-xs outline-none focus:border-cyan-500">
                    <button type="submit" class="bg-[#0891b2] hover:bg-cyan-700 text-white font-bold px-3 py-1.5 rounded text-xs transition-colors shadow-sm flex items-center justify-center gap-1 shrink-0 cursor-pointer">
                        <i class="fa-solid fa-plus"></i> Tambah Tool
                    </button>
                </form>
                <div class="overflow-x-auto border border-slate-200 rounded-md">
                    <table class="w-full text-left border-collapse">
                        <thead class="bg-slate-100 text-slate-600 text-[10px] border-b border-slate-200 uppercase">
                            <tr>
                                <th class="px-2 py-2 text-center w-14">No</th>
                                <th class="px-2 py-2">Nama Tools (${escapeHtml(activeCatLabel)})</th>
                                <th class="px-2 py-2 w-24 text-center">Qty Std</th>
                                <th class="px-2 py-2 w-24 text-center">Aksi</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-100 text-[11px]">
                            ${tools.length === 0 ? `<tr><td colspan="4" class="p-4 text-center text-slate-400 italic">Belum ada daftar tools P2H untuk ${escapeHtml(activeCatLabel)}.</td></tr>` : tools.map((t, idx) => `
                            <tr data-p2h-idx="${idx}" draggable="true" ondragstart="handleP2hToolDragStart(event, ${idx})" ondragover="handleP2hToolDragOver(event, ${idx})" ondragleave="handleP2hToolDragLeave(event)" ondrop="handleP2hToolDrop(event, ${idx})" ondragend="handleP2hToolDragEnd(event)" class="p2h-tool-row hover:bg-slate-50 transition-colors cursor-grab active:cursor-grabbing">
                                <td class="px-2 py-1.5 text-center">
                                    <span class="inline-flex items-center justify-center gap-1.5 select-none text-slate-400 hover:text-cyan-600" title="Tarik (drag) ke atas/bawah untuk mengubah urutan">
                                        <i class="fa-solid fa-grip-vertical text-[10px]"></i>
                                        <span class="font-bold text-slate-500">${idx + 1}</span>
                                    </span>
                                </td>
                                <td class="px-2 py-1.5">
                                    <input type="text" id="p2h_tool_name_${idx}" value="${escapeHtml(t.name || '')}" onfocus="this.closest('tr')?.setAttribute('draggable','false')" onblur="this.closest('tr')?.setAttribute('draggable','true')" class="w-full border border-slate-200 focus:border-cyan-500 rounded px-2 py-1 text-xs font-semibold text-slate-800 outline-none bg-white cursor-text">
                                </td>
                                <td class="px-2 py-1.5">
                                    <input type="text" id="p2h_tool_qty_${idx}" value="${escapeHtml(t.qty_std || '')}" placeholder="-" onfocus="this.closest('tr')?.setAttribute('draggable','false')" onblur="this.closest('tr')?.setAttribute('draggable','true')" class="w-full border border-slate-200 focus:border-cyan-500 rounded px-2 py-1 text-xs font-bold text-center text-cyan-700 outline-none bg-white cursor-text">
                                </td>
                                <td class="px-2 py-1.5 text-center">
                                    <div class="flex items-center justify-center gap-1">
                                        <button type="button" onclick="updateP2hToolItem(${idx})" class="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2 py-1 rounded text-[10px] font-bold cursor-pointer" title="Simpan perubahan">
                                            <i class="fa-solid fa-check"></i>
                                        </button>
                                        <button type="button" onclick="deleteP2hToolItem(${idx})" class="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-2 py-1 rounded text-[10px] font-bold cursor-pointer" title="Hapus tool">
                                            <i class="fa-solid fa-trash"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>`).join('')}
                        </tbody>
                    </table>
                </div>
            </div>`;
        } else {
            const list = m[currentMasterTab] || [];
            contentHtml = `
            <div class="space-y-3">
                <form onsubmit="addMasterDataItem(event, '${currentMasterTab}')" class="flex gap-2">
                    <input type="text" id="newMasterItemInput" oninput="this.value = this.value.toUpperCase()" placeholder="Tambah item baru..." class="flex-1 border border-slate-300 rounded px-2.5 py-1.5 text-xs outline-none focus:border-cyan-500" required>
                    <button type="submit" class="bg-[#0891b2] hover:bg-cyan-700 text-white font-bold px-3 py-1.5 rounded text-xs transition-colors shadow-sm flex items-center gap-1"><i class="fa-solid fa-plus"></i> Tambah</button>
                </form>
                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    ${list.map((item, idx) => {
                        const isEditing = editingMasterItem && editingMasterItem.key === currentMasterTab && editingMasterItem.idx === idx;
                        if (isEditing) {
                            return `
                        <form onsubmit="saveEditMasterItem(event, '${currentMasterTab}', ${idx})" class="flex items-center gap-1.5 p-1.5 bg-white border border-cyan-400 rounded-md shadow-2xs">
                            <input type="text" id="editMasterItemInput_${currentMasterTab}_${idx}" value="${escapeHtml(item)}" oninput="this.value = this.value.toUpperCase()" onkeydown="if(event.key==='Escape'){event.preventDefault();cancelEditMasterItem();}" class="flex-1 min-w-0 border border-slate-300 focus:border-cyan-500 rounded px-2 py-1 text-[11px] font-bold text-slate-800 outline-none bg-white" required>
                            <button type="submit" class="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2 py-1 rounded text-[10px] font-bold cursor-pointer shrink-0" title="Simpan perubahan"><i class="fa-solid fa-check"></i></button>
                            <button type="button" onclick="cancelEditMasterItem()" class="bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 px-2 py-1 rounded text-[10px] font-bold cursor-pointer shrink-0" title="Batal"><i class="fa-solid fa-xmark"></i></button>
                        </form>`;
                        }
                        return `
                    <div class="flex items-center justify-between p-2 bg-slate-50 border border-slate-200 rounded-md gap-2">
                        <span class="font-semibold text-slate-700 text-[11px] truncate flex-1 min-w-0" title="${escapeHtml(item)}">${escapeHtml(item)}</span>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <button type="button" onclick="startEditMasterItem('${currentMasterTab}', ${idx})" class="text-slate-400 hover:text-amber-600 text-xs cursor-pointer" title="Edit Nama"><i class="fa-solid fa-pen-to-square"></i></button>
                            <button type="button" onclick="deleteMasterDataItem('${currentMasterTab}', ${idx})" class="text-slate-400 hover:text-red-500 text-xs cursor-pointer" title="Hapus Item"><i class="fa-solid fa-trash"></i></button>
                        </div>
                    </div>`;
                    }).join('')}
                </div>
            </div>`;
        }

        return `
        <div class="bg-white rounded-md shadow-sm border border-slate-200 p-4 space-y-4">
            <div class="flex items-center justify-between border-b border-slate-100 pb-3">
                <div class="flex items-center gap-2">
                    <button onclick="switchTab('profile')" class="w-6 h-6 rounded-sm border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-100 bg-white shadow-sm transition-colors" title="Kembali ke Profil">
                        <i class="fa-solid fa-arrow-left text-[10px]"></i>
                    </button>
                    <h2 class="text-sm font-bold text-slate-800"><i class="fa-solid fa-database mr-1.5 text-cyan-600"></i>Kelola Master Data & Konfigurasi</h2>
                </div>
            </div>
            <div class="flex gap-1 overflow-x-auto hide-scrollbar pb-1 border-b border-slate-200">
                ${tabs.map(t => `<button onclick="editingMasterItem=null; currentMasterTab='${t.id}'; renderApp(true)" class="px-3 py-1.5 rounded-t font-bold text-[10px] whitespace-nowrap transition-colors ${currentMasterTab === t.id ? 'bg-[#0891b2] text-white' : 'text-slate-500 hover:bg-slate-100'}">${t.label}</button>`).join('')}
            </div>
            <div>${contentHtml}</div>
        </div>`;
    }

    function addP2hToolItem(e) {
        e.preventDefault();
        const nameInput = document.getElementById('newP2hToolName');
        const qtyInput = document.getElementById('newP2hToolQty');
        const nameVal = nameInput ? nameInput.value.trim() : '';
        const qtyVal = qtyInput ? qtyInput.value.trim() : '';
        if (!nameVal) return showToast('Nama tools wajib diisi!', 'error');

        const m = getMasterData();
        m.p2h_tools = normalizeP2hToolsMap(m.p2h_tools);
        const list = Array.isArray(m.p2h_tools[currentP2hToolCategory]) ? m.p2h_tools[currentP2hToolCategory] : [];
        const duplicate = list.some(t => String(t.name || '').trim().toLowerCase() === nameVal.toLowerCase());
        if (duplicate) return showToast('Nama tools tersebut sudah ada di kategori ini!', 'error');

        list.push({ name: nameVal, qty_std: qtyVal });
        m.p2h_tools[currentP2hToolCategory] = list;
        saveMasterData(m);
        showToast(`Tool "${nameVal}" ditambahkan ke ${getP2hCategoryLabel(currentP2hToolCategory)}!`);
        renderApp(true);
    }

    function updateP2hToolItem(idx) {
        const nameEl = document.getElementById(`p2h_tool_name_${idx}`);
        const qtyEl = document.getElementById(`p2h_tool_qty_${idx}`);
        const nameVal = nameEl ? nameEl.value.trim() : '';
        const qtyVal = qtyEl ? qtyEl.value.trim() : '';
        if (!nameVal) return showToast('Nama tools tidak boleh kosong!', 'error');

        const m = getMasterData();
        m.p2h_tools = normalizeP2hToolsMap(m.p2h_tools);
        const list = m.p2h_tools[currentP2hToolCategory];
        if (!Array.isArray(list) || !list[idx]) return;
        list[idx] = { name: nameVal, qty_std: qtyVal };
        saveMasterData(m);
        showToast(`Data tool ${getP2hCategoryLabel(currentP2hToolCategory)} diperbarui!`);
        renderApp(true);
    }

    function deleteP2hToolItem(idx) {
        const m = getMasterData();
        m.p2h_tools = normalizeP2hToolsMap(m.p2h_tools);
        const list = m.p2h_tools[currentP2hToolCategory];
        if (!Array.isArray(list) || list[idx] === undefined) return;
        const removed = list[idx];
        list.splice(idx, 1);
        saveMasterData(m);
        showToast(`Tool "${removed.name || ''}" dihapus dari ${getP2hCategoryLabel(currentP2hToolCategory)}`);
        renderApp(true);
    }

    window._p2hDragFromIdx = null;
    window._p2hDragInsertPos = 'before';

    function clearP2hDragIndicators() {
        document.querySelectorAll('.p2h-tool-row').forEach(row => {
            row.classList.remove('border-t-2', 'border-t-cyan-500', 'border-b-2', 'border-b-cyan-500', 'bg-cyan-50/40', 'opacity-40');
        });
    }

    function handleP2hToolDragStart(e, idx) {
        window._p2hDragFromIdx = idx;
        if (e && e.dataTransfer) {
            e.dataTransfer.effectAllowed = 'move';
            try { e.dataTransfer.setData('text/plain', String(idx)); } catch (err) {}
        }
        if (e && e.currentTarget) {
            e.currentTarget.classList.add('opacity-40');
        }
    }

    function handleP2hToolDragOver(e, idx) {
        if (e) {
            e.preventDefault();
            if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        }
        if (window._p2hDragFromIdx === null || window._p2hDragFromIdx === idx) return;
        const row = e && e.currentTarget;
        if (!row) return;
        const rect = row.getBoundingClientRect();
        const mid = rect.top + rect.height / 2;
        const isBefore = e.clientY < mid;
        window._p2hDragInsertPos = isBefore ? 'before' : 'after';

        document.querySelectorAll('.p2h-tool-row').forEach(r => {
            r.classList.remove('border-t-2', 'border-t-cyan-500', 'border-b-2', 'border-b-cyan-500', 'bg-cyan-50/40');
        });
        row.classList.add('bg-cyan-50/40', isBefore ? 'border-t-2' : 'border-b-2', isBefore ? 'border-t-cyan-500' : 'border-b-cyan-500');
    }

    function handleP2hToolDragLeave(e) {
        const row = e && e.currentTarget;
        if (row) {
            row.classList.remove('border-t-2', 'border-t-cyan-500', 'border-b-2', 'border-b-cyan-500', 'bg-cyan-50/40');
        }
    }

    function handleP2hToolDrop(e, targetIdx) {
        if (e) e.preventDefault();
        let fromIdx = window._p2hDragFromIdx;
        if (fromIdx === null && e && e.dataTransfer) {
            const raw = parseInt(e.dataTransfer.getData('text/plain'), 10);
            if (!isNaN(raw)) fromIdx = raw;
        }
        const pos = window._p2hDragInsertPos || 'before';
        clearP2hDragIndicators();
        window._p2hDragFromIdx = null;
        if (fromIdx === null || fromIdx === undefined || fromIdx === targetIdx) return;
        reorderP2hToolItem(fromIdx, targetIdx, pos);
    }

    function handleP2hToolDragEnd() {
        clearP2hDragIndicators();
        window._p2hDragFromIdx = null;
    }

    function reorderP2hToolItem(fromIdx, targetIdx, position = 'before') {
        const m = getMasterData();
        m.p2h_tools = normalizeP2hToolsMap(m.p2h_tools);
        const list = m.p2h_tools[currentP2hToolCategory];
        if (!Array.isArray(list) || fromIdx < 0 || fromIdx >= list.length || targetIdx < 0 || targetIdx >= list.length || fromIdx === targetIdx) return;

        // Sinkronkan nilai input yang sedang diedit agar tidak hilang saat urutan berubah
        list.forEach((item, i) => {
            const nameEl = document.getElementById(`p2h_tool_name_${i}`);
            const qtyEl = document.getElementById(`p2h_tool_qty_${i}`);
            if (item && nameEl && nameEl.value.trim()) {
                list[i] = {
                    name: nameEl.value.trim(),
                    qty_std: qtyEl ? qtyEl.value.trim() : (item.qty_std || '')
                };
            }
        });

        const [moved] = list.splice(fromIdx, 1);
        let dest = targetIdx;
        if (position === 'after') dest += 1;
        if (fromIdx < dest) dest -= 1;
        dest = Math.max(0, Math.min(list.length, dest));
        if (dest === fromIdx) {
            list.splice(fromIdx, 0, moved);
            return;
        }
        list.splice(dest, 0, moved);
        m.p2h_tools[currentP2hToolCategory] = list;
        saveMasterData(m);
        renderApp(true);
    }

    function toggleP2hFeatureEnabled() {
        const curUser = JSON.parse(localStorage.getItem('lifting_user')) || {};
        if (String(curUser.role || '').toUpperCase().trim() !== 'ADMIN') {
            return showToast('Hanya Admin yang dapat mengubah status fitur P2H Tools.', 'error');
        }
        const m = getMasterData();
        m.p2h_tools = normalizeP2hToolsMap(m.p2h_tools);
        const currentlyOn = typeof isP2hToolsEnabled === 'function' ? isP2hToolsEnabled(m) : true;
        const nextState = !currentlyOn;
        m.p2h_tools._enabled = nextState;
        saveMasterData(m);
        showToast(nextState ? 'Fitur P2H Tools diaktifkan (ON)' : 'Fitur P2H Tools dinonaktifkan (OFF)', nextState ? 'success' : 'info');
        renderApp(false);
    }

    function startEditMasterItem(key, idx) {
        editingMasterItem = { key, idx };
        renderApp(true);
        setTimeout(() => {
            const inp = document.getElementById(`editMasterItemInput_${key}_${idx}`);
            if (inp) {
                inp.focus();
                inp.select();
            }
        }, 0);
    }

    function cancelEditMasterItem() {
        editingMasterItem = null;
        renderApp(true);
    }

    async function saveEditMasterItem(e, key, idx) {
        if (e) e.preventDefault();
        const input = document.getElementById(`editMasterItemInput_${key}_${idx}`);
        const newVal = input ? input.value.trim().toUpperCase() : '';
        if (!newVal) return showToast('Nama tidak boleh kosong!', 'error');

        const m = getMasterData();
        if (!Array.isArray(m[key]) || m[key][idx] === undefined) return;
        const oldVal = String(m[key][idx] || '').trim();
        if (newVal === oldVal.toUpperCase()) {
            editingMasterItem = null;
            renderApp(true);
            return;
        }
        const duplicate = m[key].some((item, i) => i !== idx && String(item || '').trim().toUpperCase() === newVal);
        if (duplicate) return showToast(`"${newVal}" sudah ada di daftar ini!`, 'error');

        m[key][idx] = newVal;

        if (key === 'perusahaan') {
            const prevColor = typeof getCompanyWoColor === 'function' ? getCompanyWoColor(oldVal) : 'biru';
            const oldNorm = typeof normalizeName === 'function' ? normalizeName(oldVal) : oldVal.toUpperCase();
            const newNorm = typeof normalizeName === 'function' ? normalizeName(newVal) : newVal.toUpperCase();
            if (!m.perusahaan_colors) m.perusahaan_colors = {};
            delete m.perusahaan_colors[oldVal];
            delete m.perusahaan_colors[oldNorm];
            m.perusahaan_colors[newVal] = prevColor;
            m.perusahaan_colors[newNorm] = prevColor;
            if (window.companyColorMap) {
                delete window.companyColorMap[oldVal];
                delete window.companyColorMap[oldNorm];
                window.companyColorMap[newVal] = prevColor;
                window.companyColorMap[newNorm] = prevColor;
            }
            if (typeof SUPABASE_KEY !== 'undefined' && SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
                try {
                    if (typeof supabaseClient !== 'undefined' && supabaseClient) {
                        await supabaseClient.from('company_status').delete().ilike('nama_perusahaan', oldVal);
                    } else {
                        await fetch(`${SUPABASE_URL}/rest/v1/company_status?nama_perusahaan=ilike.${encodeURIComponent(oldVal)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
                        });
                    }
                } catch (err) {
                    console.warn('Gagal hapus nama lama company_status:', err);
                }
            }
            saveMasterData(m);
            editingMasterItem = null;
            if (typeof setCompanyWoColor === 'function') {
                await setCompanyWoColor(newVal, prevColor);
            }
            showToast(`Berhasil mengubah "${oldVal}" menjadi "${newVal}"`, 'success');
            renderApp(true);
            return;
        }

        if (['unit_ct', 'unit_big_crane', 'unit_lowboy'].includes(key)) {
            const normKey = typeof normalizeUnitKey === 'function' ? normalizeUnitKey : (s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
            const oldNorm = normKey(oldVal);
            const newNorm = normKey(newVal);
            const migrateMap = (obj) => {
                if (!obj || typeof obj !== 'object') return obj;
                const entry = obj[oldVal] || obj[oldNorm];
                if (entry) {
                    delete obj[oldVal];
                    delete obj[oldNorm];
                    obj[newVal] = entry;
                    obj[newNorm] = entry;
                }
                return obj;
            };
            m.unit_status_map = migrateMap(m.unit_status_map);
            try {
                const rawLocal = localStorage.getItem('lifting_unit_status');
                if (rawLocal) {
                    const localMap = migrateMap(JSON.parse(rawLocal));
                    localStorage.setItem('lifting_unit_status', JSON.stringify(localMap));
                }
            } catch (e2) {}
            if (typeof SUPABASE_KEY !== 'undefined' && SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
                try {
                    if (typeof supabaseClient !== 'undefined' && supabaseClient) {
                        await supabaseClient.from('unit_status').update({ unit_code: newVal }).eq('unit_code', oldVal);
                    } else {
                        await fetch(`${SUPABASE_URL}/rest/v1/unit_status?unit_code=eq.${encodeURIComponent(oldVal)}`, {
                            method: 'PATCH',
                            headers: {
                                'Content-Type': 'application/json',
                                'apikey': SUPABASE_KEY,
                                'Authorization': `Bearer ${SUPABASE_KEY}`,
                                'Prefer': 'return=minimal'
                            },
                            body: JSON.stringify({ unit_code: newVal })
                        });
                    }
                } catch (err) {
                    console.warn('Gagal update unit_status:', err);
                }
            }
        }

        saveMasterData(m);
        editingMasterItem = null;
        showToast(`Berhasil mengubah "${oldVal}" menjadi "${newVal}"`, 'success');
        renderApp(true);
    }

    function addMasterDataItem(e, key) {
        e.preventDefault();
        const input = document.getElementById('newMasterItemInput');
        const val = input.value.trim().toUpperCase();
        if (!val) return;
        const m = getMasterData();
        if (!m[key]) m[key] = [];
        if (!m[key].includes(val)) {
            m[key].push(val);
            saveMasterData(m);
            showToast('Item berhasil ditambahkan');
            renderApp(true);
        } else {
            showToast('Item sudah ada!', 'error');
        }
    }

    async function addCompanyMasterItem(e) {
        e.preventDefault();
        const input = document.getElementById('newMasterItemInput');
        const colorInput = document.getElementById('newCompanyColorInput');
        const val = input.value.trim().toUpperCase();
        const color = colorInput ? colorInput.value : 'biru';
        if (!val) return;
        const m = getMasterData();
        if (!m.perusahaan) m.perusahaan = [];
        if (!m.perusahaan.includes(val)) {
            m.perusahaan.push(val);
        }
        if (!m.perusahaan_colors) m.perusahaan_colors = {};
        m.perusahaan_colors[val] = color;
        m.perusahaan_colors[normalizeName(val)] = color;
        saveMasterData(m);

        // Sinkronkan langsung ke tabel company_status di Supabase via setCompanyWoColor
        await setCompanyWoColor(val, color);
    }

    async function deleteMasterDataItem(key, idx) {
        const m = getMasterData();
        if (m[key] && m[key][idx] !== undefined) {
            const removedItem = m[key][idx];
            m[key].splice(idx, 1);
            if (key === 'perusahaan') {
                if (m.perusahaan_colors) {
                    delete m.perusahaan_colors[removedItem];
                    delete m.perusahaan_colors[normalizeName(removedItem)];
                }
                if (window.companyColorMap) {
                    delete window.companyColorMap[removedItem];
                    delete window.companyColorMap[normalizeName(removedItem)];
                }
                // Hapus langsung dari tabel company_status di Supabase
                if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
                    try {
                        if (supabaseClient) {
                            await supabaseClient.from('company_status').delete().ilike('nama_perusahaan', removedItem);
                        } else {
                            await fetch(`${SUPABASE_URL}/rest/v1/company_status?nama_perusahaan=ilike.${encodeURIComponent(removedItem)}`, {
                                method: 'DELETE',
                                headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
                            });
                        }
                    } catch(err) {
                        console.warn("Gagal hapus company_status dari Supabase:", err);
                    }
                }
            }
            saveMasterData(m);
            showToast('Item dihapus');
            renderApp(true);
        }
    }

    async function saveBrandingSettings(e) {
        e.preventDefault();
        const s = getSettings();
        s.logo_url = document.getElementById('sett_logo_url').value.trim();
        s.bg_url = document.getElementById('sett_bg_url').value.trim();
        s.icon_ct_url = document.getElementById('sett_ct_url').value.trim();
        s.icon_bc_url = document.getElementById('sett_bc_url').value.trim();
        s.icon_lb_url = document.getElementById('sett_lb_url').value.trim();
        localStorage.setItem('lifting_settings', JSON.stringify(s));
        
        if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
            try {
                if (supabaseClient) {
                    await supabaseClient.from('settings').upsert({ id: 1, ...s }, { onConflict: 'id' });
                } else {
                    await fetch(`${SUPABASE_URL}/rest/v1/settings?id=eq.1`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}`, 'Prefer': 'resolution=merge-duplicates' },
                        body: JSON.stringify(s)
                    });
                }
            } catch(e) { console.warn(e); }
        }
        showToast('Pengaturan branding tersimpan!');
        renderApp(false);
    }

    function openResetPasswordModal(nrp) {
        document.getElementById('resetNrpLabel').innerText = nrp;
        document.getElementById('resetNrpVal').value = nrp;
        document.getElementById('resetPwdInput').value = '';
        document.getElementById('resetPwdModal').classList.remove('hidden');
    }

    async function processResetPassword(e) {
        e.preventDefault();
        const nrp = document.getElementById('resetNrpVal').value;
        const newPwd = document.getElementById('resetPwdInput').value;
        let users = getUsers();
        let idx = users.findIndex(u => u.nrp === nrp);
        if (idx !== -1) {
            if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
                const curAdmin = JSON.parse(localStorage.getItem('lifting_user') || '{}');
                let resetViaRpc = false;
                try {
                    const rpcRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/admin_reset_portal_password`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` },
                        body: JSON.stringify({ p_admin_nrp: curAdmin.nrp || '', p_target_nrp: nrp, p_new_password: newPwd })
                    });
                    if (rpcRes.ok) {
                        const rpcData = await rpcRes.json().catch(() => null);
                        if (rpcData && rpcData.ok) resetViaRpc = true;
                    }
                } catch(e) {}

                if (!resetViaRpc) {
                    try {
                        if (supabaseClient) {
                            await supabaseClient.from('users').update({ password_hash: newPwd }).eq('nrp', nrp);
                        } else {
                            await fetch(`${SUPABASE_URL}/rest/v1/users?nrp=eq.${encodeURIComponent(nrp)}`, {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}`, 'Prefer': 'return=minimal' },
                                body: JSON.stringify({ password_hash: newPwd })
                            });
                        }
                    } catch(e) {}
                }
            }

            showToast('Password untuk ' + nrp + ' berhasil direset');
            document.getElementById('resetPwdModal').classList.add('hidden');
            renderApp(true);
        }
    }

    async function toggleUserStatus(nrp) {
        let users = getUsers();
        let idx = users.findIndex(u => u.nrp === nrp);
        if (idx !== -1) {
            users[idx].status_akun = users[idx].status_akun === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
            saveUsers(users);

            if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
                try {
                    if (supabaseClient) {
                        await supabaseClient.from('users').update({ status_akun: users[idx].status_akun }).eq('nrp', nrp);
                    } else {
                        await fetch(`${SUPABASE_URL}/rest/v1/users?nrp=eq.${encodeURIComponent(nrp)}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` },
                            body: JSON.stringify({ status_akun: users[idx].status_akun })
                        });
                    }
                } catch(e) {}
            }

            showToast('Status user diperbarui');
            renderApp(true);
        }
    }

    function deleteUserAccount(nrp) {
        openCustomConfirm('Hapus Akun', `Hapus pengguna ${nrp} dari sistem?`, async () => {
            let users = getUsers().filter(u => u.nrp !== nrp);
            saveUsers(users);

            if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
                try {
                    if (supabaseClient) {
                        await supabaseClient.from('users').delete().eq('nrp', nrp);
                    } else {
                        await fetch(`${SUPABASE_URL}/rest/v1/users?nrp=eq.${encodeURIComponent(nrp)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
                        });
                    }
                } catch(e) {}
            }

            showToast('Pengguna dihapus');
            renderApp(true);
        });
    }

    async function handleCreateUserByAdmin(e) {
        e.preventDefault();
        const curAdmin = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const nrp = document.getElementById('newAccNrp').value.trim().toUpperCase();
        let users = getUsers();
        if (!nrp) return showToast('NRP wajib diisi!', 'error');
        if (users.some(u => (u.nrp || '').toUpperCase() === nrp)) {
            return showToast('NRP sudah terdaftar!', 'error');
        }

        const finalPerusahaan = resolveMasterValue('newAccPerusahaan', 'newAccPerusahaanOther', 'perusahaan') || 'PPA';
        const finalDept = resolveMasterValue('newAccDept', 'newAccDeptOther', 'departemen') || 'OPERATION';
        const finalSection = resolveMasterValue('newAccSection', 'newAccSectionOther', 'section') || 'LIFTING';
        const pwd = document.getElementById('newAccPwd').value.trim() || '123456';
        if (pwd.length < 3) {
            return showToast('Password minimal 3 karakter!', 'error');
        }

        const newUser = {
            nrp: nrp,
            nama_lengkap: document.getElementById('newAccName').value.trim().toUpperCase(),
            jabatan: document.getElementById('newAccJabatan').value.trim().toUpperCase(),
            perusahaan: finalPerusahaan,
            departemen: finalDept,
            section: finalSection,
            no_wa: document.getElementById('newAccWa').value.trim(),
            password_hash: pwd,
            role: document.getElementById('newAccRole').value,
            status_akun: 'ACTIVE'
        };

        let createdUser = null;
        if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
            try {
                let rpcMissing = false;
                const rpcRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/admin_create_portal_user`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': SUPABASE_KEY,
                        'Authorization': `Bearer ${SUPABASE_KEY}`
                    },
                    body: JSON.stringify({
                        p_admin_nrp: curAdmin.nrp || '',
                        p_nrp: newUser.nrp,
                        p_nama_lengkap: newUser.nama_lengkap,
                        p_jabatan: newUser.jabatan,
                        p_perusahaan: newUser.perusahaan,
                        p_departemen: newUser.departemen,
                        p_section: newUser.section,
                        p_no_wa: newUser.no_wa,
                        p_password: newUser.password_hash,
                        p_role: newUser.role
                    })
                });

                if (rpcRes.ok) {
                    const rpcData = await rpcRes.json().catch(() => null);
                    if (rpcData && rpcData.ok === true) {
                        createdUser = rpcData.user || newUser;
                    } else {
                        return showToast((rpcData && rpcData.message) || 'Gagal menambahkan akun!', 'error');
                    }
                } else if (rpcRes.status === 404) {
                    rpcMissing = true;
                } else {
                    const errBody = await rpcRes.text().catch(() => '');
                    if (errBody.includes('PGRST202') || errBody.toLowerCase().includes('admin_create_portal_user')) {
                        rpcMissing = true;
                    } else {
                        return showToast('Gagal menambahkan akun ke server. Coba lagi.', 'error');
                    }
                }

                // Fallback INSERT murni (tanpa upsert / on_conflict) bila RPC belum terpasang
                if (rpcMissing) {
                    const insRes = await fetch(`${SUPABASE_URL}/rest/v1/users`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': SUPABASE_KEY,
                            'Authorization': `Bearer ${SUPABASE_KEY}`,
                            'Prefer': 'return=minimal'
                        },
                        body: JSON.stringify(newUser)
                    });
                    if (!insRes.ok) {
                        const errJson = await insRes.json().catch(() => ({}));
                        if (insRes.status === 409 || String(errJson.code || '') === '23505') {
                            return showToast('NRP sudah terdaftar!', 'error');
                        }
                        return showToast(`Gagal menambahkan akun ke server: ${errJson.message || 'HTTP ' + insRes.status}`, 'error');
                    }
                    createdUser = newUser;
                }
            } catch (err) {
                console.warn('Create user sync error:', err);
                return showToast('Gagal terhubung ke server. Periksa koneksi internet Anda.', 'error');
            }
        } else {
            createdUser = newUser;
        }

        const safeLocalUser = { ...(createdUser || newUser) };
        delete safeLocalUser.password_hash;
        users.push(safeLocalUser);
        saveUsers(users);

        showToast(`Akun ${safeLocalUser.nama_lengkap} (${safeLocalUser.jabatan}) berhasil ditambahkan!`, 'success');
        document.getElementById('createUserModal').classList.add('hidden');
        renderApp(true);
    }

    function openEditUserModal(nrp) {
        const curUser = JSON.parse(localStorage.getItem('lifting_user')) || {};
        if (String(curUser.role || '').toUpperCase().trim() !== 'ADMIN') {
            return showToast('Hanya Admin yang dapat mengedit akun pengguna.', 'error');
        }
        const targetNrp = String(nrp || '').toUpperCase().trim();
        const u = (getUsers() || []).find(item => String(item.nrp || '').toUpperCase().trim() === targetNrp);
        if (!u) return showToast('Data akun tidak ditemukan.', 'error');

        const m = getMasterData();
        document.getElementById('editAccOrigNrp').value = u.nrp || '';
        document.getElementById('editAccNrp').value = u.nrp || '';
        document.getElementById('editAccRole').value = u.role || 'USER';
        document.getElementById('editAccName').value = u.nama_lengkap || '';
        document.getElementById('editAccJabatan').value = u.jabatan || '';
        document.getElementById('editAccWa').value = u.no_wa || '';
        document.getElementById('editAccStatus').value = u.status_akun === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE';
        document.getElementById('editAccPwd').value = '';

        const selPerusahaan = document.getElementById('editAccPerusahaan');
        const selDept = document.getElementById('editAccDept');
        const selSection = document.getElementById('editAccSection');
        if (selPerusahaan) selPerusahaan.innerHTML = buildSelectOptionsWithOther(m.perusahaan, u.perusahaan || '', 'Pilih Perusahaan');
        if (selDept) selDept.innerHTML = buildSelectOptionsWithOther(m.departemen, u.departemen || '', 'Pilih Departemen');
        if (selSection) selSection.innerHTML = buildSelectOptionsWithOther(m.section, u.section || '', 'Pilih Section');

        ['editAccPerusahaanOther', 'editAccDeptOther', 'editAccSectionOther'].forEach(id => {
            const el = document.getElementById(id);
            if (el) { el.value = ''; el.classList.add('hidden'); el.required = false; }
        });

        document.getElementById('editUserModal')?.classList.remove('hidden');
    }

    async function handleEditUserByAdmin(e) {
        e.preventDefault();
        const curUser = JSON.parse(localStorage.getItem('lifting_user')) || {};
        if (String(curUser.role || '').toUpperCase().trim() !== 'ADMIN') {
            return showToast('Hanya Admin yang dapat mengedit akun pengguna.', 'error');
        }

        const origNrp = (document.getElementById('editAccOrigNrp')?.value || '').trim().toUpperCase();
        const newNrp = (document.getElementById('editAccNrp')?.value || '').trim().toUpperCase();
        const nama = (document.getElementById('editAccName')?.value || '').trim().toUpperCase();
        const jabatan = (document.getElementById('editAccJabatan')?.value || '').trim().toUpperCase();
        const wa = (document.getElementById('editAccWa')?.value || '').trim();
        const role = (document.getElementById('editAccRole')?.value || 'USER').trim().toUpperCase();
        const status = (document.getElementById('editAccStatus')?.value || 'ACTIVE').trim().toUpperCase();
        const newPwd = (document.getElementById('editAccPwd')?.value || '').trim();

        if (!newNrp || !nama) {
            return showToast('NRP dan Nama Lengkap wajib diisi!', 'error');
        }

        const users = getUsers() || [];
        const idx = users.findIndex(item => String(item.nrp || '').toUpperCase().trim() === origNrp);
        if (idx === -1) return showToast('Akun target tidak ditemukan.', 'error');

        if (newNrp !== origNrp && users.some(item => String(item.nrp || '').toUpperCase().trim() === newNrp)) {
            return showToast(`NRP ${newNrp} sudah digunakan akun lain!`, 'error');
        }

        const finalPerusahaan = resolveMasterValue('editAccPerusahaan', 'editAccPerusahaanOther', 'perusahaan') || 'PPA';
        const finalDept = resolveMasterValue('editAccDept', 'editAccDeptOther', 'departemen') || 'PLANT';
        const finalSection = resolveMasterValue('editAccSection', 'editAccSectionOther', 'section') || 'SE';

        const updatedPayload = {
            nrp: newNrp,
            nama_lengkap: nama,
            jabatan: jabatan || '-',
            perusahaan: finalPerusahaan,
            departemen: finalDept,
            section: finalSection,
            no_wa: wa,
            role: role,
            status_akun: status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE'
        };

        const btn = document.getElementById('btnSaveEditUser');
        const origBtnHtml = btn ? btn.innerHTML : 'Simpan Perubahan';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Menyimpan...';
        }

        try {
            if (typeof SUPABASE_KEY !== 'undefined' && SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
                let dbErr = null;
                if (typeof supabaseClient !== 'undefined' && supabaseClient) {
                    const { error } = await supabaseClient.from('users').update(updatedPayload).eq('nrp', origNrp);
                    dbErr = error;
                } else {
                    const res = await fetch(`${SUPABASE_URL}/rest/v1/users?nrp=eq.${encodeURIComponent(origNrp)}`, {
                        method: 'PATCH',
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': SUPABASE_KEY,
                            'Authorization': `Bearer ${SUPABASE_KEY}`,
                            'Prefer': 'return=minimal'
                        },
                        body: JSON.stringify(updatedPayload)
                    });
                    if (!res.ok) {
                        const errJson = await res.json().catch(() => ({}));
                        dbErr = { message: errJson.message || `HTTP ${res.status}` };
                    }
                }
                if (dbErr) {
                    showToast(`Gagal menyimpan perubahan akun: ${dbErr.message || 'Database error'}`, 'error');
                    return;
                }

                if (newNrp !== origNrp) {
                    const patchHeaders = {
                        'Content-Type': 'application/json',
                        'apikey': SUPABASE_KEY,
                        'Authorization': `Bearer ${SUPABASE_KEY}`,
                        'Prefer': 'return=minimal'
                    };
                    await Promise.allSettled([
                        fetch(`${SUPABASE_URL}/rest/v1/orders?nrp_pemohon=eq.${encodeURIComponent(origNrp)}`, {
                            method: 'PATCH',
                            headers: patchHeaders,
                            body: JSON.stringify({ nrp_pemohon: newNrp })
                        }),
                        fetch(`${SUPABASE_URL}/rest/v1/p2h_logs?nrp_rigger=eq.${encodeURIComponent(origNrp)}`, {
                            method: 'PATCH',
                            headers: patchHeaders,
                            body: JSON.stringify({ nrp_rigger: newNrp })
                        })
                    ]);
                }

                if (newPwd) {
                    let rpcOk = false;
                    try {
                        const rpcRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/admin_reset_portal_password`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'apikey': SUPABASE_KEY,
                                'Authorization': `Bearer ${SUPABASE_KEY}`
                            },
                            body: JSON.stringify({
                                p_admin_nrp: curUser.nrp || 'ADMIN',
                                p_target_nrp: newNrp,
                                p_new_password: newPwd
                            })
                        });
                        if (rpcRes.ok) {
                            const rpcData = await rpcRes.json().catch(() => ({}));
                            rpcOk = !!(rpcData && rpcData.ok);
                        }
                    } catch (rpcErr) {}
                    if (!rpcOk) {
                        await fetch(`${SUPABASE_URL}/rest/v1/users?nrp=eq.${encodeURIComponent(newNrp)}`, {
                            method: 'PATCH',
                            headers: {
                                'Content-Type': 'application/json',
                                'apikey': SUPABASE_KEY,
                                'Authorization': `Bearer ${SUPABASE_KEY}`,
                                'Prefer': 'return=minimal'
                            },
                            body: JSON.stringify({ password_hash: newPwd })
                        }).catch(() => {});
                    }
                }
            }

            users[idx] = { ...users[idx], ...updatedPayload };
            saveUsers(users);

            if (newNrp !== origNrp) {
                try {
                    const ordersLocal = getOrders();
                    let orderChanged = false;
                    ordersLocal.forEach(o => {
                        if (String(o.nrp_pemohon || '').toUpperCase().trim() === origNrp) {
                            o.nrp_pemohon = newNrp;
                            orderChanged = true;
                        }
                    });
                    if (orderChanged) {
                        window.globalOrdersCache = ordersLocal;
                        saveOrders(ordersLocal);
                    }
                } catch (syncOrdErr) {}
                try {
                    const p2hRaw = JSON.parse(localStorage.getItem('lifting_p2h_history') || '[]');
                    if (Array.isArray(p2hRaw)) {
                        let p2hChanged = false;
                        p2hRaw.forEach(r => {
                            if (String(r.nrp_rigger || '').toUpperCase().trim() === origNrp) {
                                r.nrp_rigger = newNrp;
                                p2hChanged = true;
                            }
                        });
                        if (p2hChanged) {
                            localStorage.setItem('lifting_p2h_history', JSON.stringify(p2hRaw));
                        }
                    }
                } catch (syncP2hErr) {}
            }

            const editedSelf = String(curUser.nrp || '').toUpperCase().trim() === origNrp;
            if (editedSelf) {
                localStorage.setItem('lifting_user', JSON.stringify(updatedPayload));
            }

            document.getElementById('editUserModal')?.classList.add('hidden');
            showToast(`Akun ${updatedPayload.nama_lengkap} (${updatedPayload.nrp}) berhasil diperbarui!`, 'success');
            if (editedSelf) {
                renderApp(true);
            } else {
                updateAccountTableOnly();
            }
        } catch (err) {
            showToast(`Gagal mengedit akun: ${err.message || 'Error'}`, 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = origBtnHtml;
            }
        }
    }

