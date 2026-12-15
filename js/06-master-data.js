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
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                        <thead class="bg-slate-100 text-slate-600 text-[10px] border-b border-slate-200 uppercase">
                            <tr>
                                <th class="px-2 py-2">NRP</th>
                                <th class="px-2 py-2">Nama</th>
                                <th class="px-2 py-2">Jabatan</th>
                                <th class="px-2 py-2">Perusahaan / Dept</th>
                                <th class="px-2 py-2">Role</th>
                                <th class="px-2 py-2 text-center">Status</th>
                                <th class="px-2 py-2 text-center">Aksi</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-100 text-[10px]">
                            ${users.map(u => `
                            <tr class="hover:bg-slate-50 transition-colors">
                                <td class="px-2 py-2 font-mono font-bold text-cyan-600">${escapeHtml(u.nrp)}</td>
                                <td class="px-2 py-2 font-semibold text-slate-800">${escapeHtml(u.nama_lengkap)}</td>
                                <td class="px-2 py-2 text-slate-600 font-semibold">${escapeHtml(u.jabatan || '-')}</td>
                                <td class="px-2 py-2 text-slate-500">${escapeHtml(u.perusahaan)} &bull; ${escapeHtml(u.departemen)}</td>
                                <td class="px-2 py-2"><span class="bg-slate-100 text-slate-700 border border-slate-200 px-1.5 py-0.5 rounded font-semibold text-[9px]">${escapeHtml(u.role)}</span></td>
                                <td class="px-2 py-2 text-center"><span class="${u.status_akun === 'ACTIVE' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-red-50 text-red-600 border-red-200'} border px-1.5 py-0.5 rounded text-[9px] font-bold">${escapeHtml(u.status_akun)}</span></td>
                                <td class="px-2 py-2 text-center">
                                    <div class="flex items-center justify-center gap-1">
                                        <button onclick="openResetPasswordModal('${escapeHtml(u.nrp)}')" class="bg-cyan-50 hover:bg-cyan-100 text-cyan-700 border border-cyan-200 px-1.5 py-0.5 rounded text-[9px] font-semibold" title="Reset Sandi"><i class="fa-solid fa-key"></i></button>
                                        <button onclick="toggleUserStatus('${escapeHtml(u.nrp)}')" class="bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 px-1.5 py-0.5 rounded text-[9px] font-semibold" title="Ubah Status Aktif"><i class="fa-solid fa-power-off"></i></button>
                                        <button onclick="deleteUserAccount('${escapeHtml(u.nrp)}')" class="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-1.5 py-0.5 rounded text-[9px] font-semibold" title="Hapus User"><i class="fa-solid fa-trash"></i></button>
                                    </div>
                                </td>
                            </tr>`).join('')}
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
                        return `
                        <div class="flex items-center justify-between p-2 bg-slate-50 border ${isRed ? 'border-red-200 bg-red-50/30' : 'border-slate-200'} rounded-md gap-2 shadow-2xs">
                            <div class="flex items-center gap-1.5 min-w-0 flex-1">
                                <span class="w-2 h-2 rounded-full ${isRed ? 'bg-red-500' : 'bg-cyan-600'} shrink-0"></span>
                                <span class="font-bold text-slate-800 text-[11px] truncate" title="${item}">${item}</span>
                            </div>
                            <div class="flex items-center gap-1.5 shrink-0">
                                <select onchange="setCompanyWoColor('${item}', this.value)" class="text-[9px] font-bold rounded px-1.5 py-1 border ${isRed ? 'border-red-300 bg-white text-red-600' : 'border-cyan-200 bg-white text-cyan-700'} cursor-pointer outline-none shadow-2xs" title="Ubah warna No WO untuk ${item}">
                                    <option value="biru" ${!isRed ? 'selected' : ''}>🔵 Biru</option>
                                    <option value="merah" ${isRed ? 'selected' : ''}>🔴 Merah</option>
                                </select>
                                <button onclick="deleteMasterDataItem('perusahaan', ${idx})" class="text-slate-400 hover:text-red-500 text-xs ml-1" title="Hapus Perusahaan"><i class="fa-solid fa-trash"></i></button>
                            </div>
                        </div>`;
                    }).join('')}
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
                    ${list.map((item, idx) => `
                    <div class="flex items-center justify-between p-2 bg-slate-50 border border-slate-200 rounded-md">
                        <span class="font-semibold text-slate-700 text-[11px] truncate">${item}</span>
                        <button onclick="deleteMasterDataItem('${currentMasterTab}', ${idx})" class="text-slate-400 hover:text-red-500 text-xs ml-2"><i class="fa-solid fa-trash"></i></button>
                    </div>`).join('')}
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
                ${tabs.map(t => `<button onclick="currentMasterTab='${t.id}'; renderApp(true)" class="px-3 py-1.5 rounded-t font-bold text-[10px] whitespace-nowrap transition-colors ${currentMasterTab === t.id ? 'bg-[#0891b2] text-white' : 'text-slate-500 hover:bg-slate-100'}">${t.label}</button>`).join('')}
            </div>
            <div>${contentHtml}</div>
        </div>`;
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
        const nrp = document.getElementById('newAccNrp').value.trim().toUpperCase();
        let users = getUsers();
        if (users.some(u => (u.nrp || '').toUpperCase() === nrp)) {
            return showToast('NRP sudah terdaftar!', 'error');
        }

        const finalPerusahaan = resolveMasterValue('newAccPerusahaan', 'newAccPerusahaanOther', 'perusahaan') || 'PPA';
        const finalDept = resolveMasterValue('newAccDept', 'newAccDeptOther', 'departemen') || 'OPERATION';
        const finalSection = resolveMasterValue('newAccSection', 'newAccSectionOther', 'section') || 'LIFTING';

        const newUser = {
            nrp: nrp,
            nama_lengkap: document.getElementById('newAccName').value.trim().toUpperCase(),
            jabatan: document.getElementById('newAccJabatan').value.trim().toUpperCase(),
            perusahaan: finalPerusahaan,
            departemen: finalDept,
            section: finalSection,
            no_wa: document.getElementById('newAccWa').value.trim(),
            password_hash: document.getElementById('newAccPwd').value.trim() || '123456',
            role: document.getElementById('newAccRole').value,
            status_akun: 'ACTIVE'
        };

        if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
            try {
                if (supabaseClient) {
                    await supabaseClient.from('users').upsert(newUser, { onConflict: 'nrp' });
                } else {
                    await fetch(`${SUPABASE_URL}/rest/v1/users?on_conflict=nrp`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}`, 'Prefer': 'resolution=merge-duplicates,return=minimal' },
                        body: JSON.stringify(newUser)
                    });
                }
            } catch(e) {}
        }

        const safeLocalUser = { ...newUser };
        delete safeLocalUser.password_hash;
        users.push(safeLocalUser);
        saveUsers(users);

        showToast(`Akun ${newUser.nama_lengkap} (${newUser.jabatan}) berhasil ditambahkan!`, 'success');
        document.getElementById('createUserModal').classList.add('hidden');
        renderApp(true);
    }

