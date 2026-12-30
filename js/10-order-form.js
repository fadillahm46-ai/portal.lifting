    function getOrderFormView() {
        const user = JSON.parse(localStorage.getItem('lifting_user'));
        const m = getMasterData();
        const isAdminGL = user.role === 'ADMIN' || user.role === 'GL';
        const settings = getSettings();
        const draft = getOrderDraft();
        
        // Pulihkan jenis armada jika terdapat draft tersimpan
        if (!userOrderFleetMode && draft && draft.fleetMode) {
            userOrderFleetMode = draft.fleetMode;
        }

        const getUnitCard = (type, modeVar, iconUrl, iconClass, label) => {
            const bgStyle = iconUrl ? `style="background-image: url('${iconUrl}'); background-size: cover; background-position: center;"` : '';
            const content = iconUrl 
                ? `<div class="absolute inset-0 bg-slate-900/40 group-hover:bg-slate-900/20 transition-colors"></div><span class="font-bold text-white text-sm sm:text-base uppercase relative z-10 tracking-widest drop-shadow-lg text-center leading-tight px-2">${label}</span>`
                : `<div class="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-slate-50 group-hover:bg-cyan-50 flex items-center justify-center transition-colors"><i class="fa-solid ${iconClass} text-2xl sm:text-3xl text-slate-400 group-hover:text-cyan-600"></i></div><span class="font-bold text-slate-700 text-[11px] sm:text-xs uppercase tracking-wide text-center leading-tight mt-2 px-2">${label}</span>`;
            
            return `<button onclick="${modeVar}='${type}'; renderApp(false);" class="relative bg-white border border-slate-200 hover:border-cyan-500 hover:shadow-md rounded-xl flex flex-col items-center justify-center shadow-sm transition-all group aspect-square sm:aspect-[4/3] w-full sm:w-44 overflow-hidden" ${bgStyle}>${content}</button>`;
        };

        const btnCT = getUnitCard('Crane Truck', 'userOrderFleetMode', settings.icon_ct_url, 'fa-truck-moving', 'Crane Truck');
        const btnBC = getUnitCard('Big Crane', 'userOrderFleetMode', settings.icon_bc_url, 'fa-truck-ramp-box', 'Big Crane');
        const btnLB = getUnitCard('Lowboy', 'userOrderFleetMode', settings.icon_lb_url, 'fa-trailer', 'Lowboy');

        if (!userOrderFleetMode) {
            return `
            <div class="min-h-[70vh] flex flex-col items-center justify-center max-w-[900px] mx-auto w-full px-4 py-8">
                <h2 class="text-sm sm:text-base font-bold text-slate-800 mb-6 text-center"><i class="fa-solid fa-plus-circle mr-1.5 text-cyan-600"></i>Pilih Unit Untuk Diorder</h2>
                <div class="grid grid-cols-2 sm:flex sm:flex-row sm:justify-center gap-4 sm:gap-6 w-full max-w-2xl mx-auto">
                    ${btnCT}
                    ${btnBC}
                    ${btnLB}
                </div>
            </div>`;
        }

        let shiftDate = getShiftDateString(); 
        let now = new Date();
        let currentJam = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
        let h = now.getHours();
        let initialShift = (h >= 5 && h < 17) ? 'Shift 1' : 'Shift 2';

        const cat = userOrderFleetMode;
        const d = (draft && draft.fleetMode === cat) ? draft : null;
        let valTgl = (d && d.tgl !== undefined) ? d.tgl : shiftDate;
        let valShift = (d && d.shift !== undefined) ? d.shift : initialShift;
        let valJam = (d && d.jam !== undefined) ? d.jam : currentJam;
        let valDurasi = (d && d.durasi !== undefined) ? d.durasi : '';
        let valSatuan = (d && d.satuan !== undefined) ? d.satuan : (cat === 'Big Crane' ? 'HARI' : 'JAM');
        let valLokAsal = (d && d.lok_asal !== undefined) ? d.lok_asal : '';
        let valLokTujuan = (d && d.lok_tujuan !== undefined) ? d.lok_tujuan : '';
        let valDeskripsi = (d && d.deskripsi !== undefined) ? d.deskripsi : '';

        const valDelNama = (d && d.del_nama !== undefined) ? d.del_nama : user.nama_lengkap;
        const valDelDept = (d && d.del_dept !== undefined) ? d.del_dept : user.departemen;
        const valDelVendor = (d && d.del_vendor !== undefined) ? d.del_vendor : user.perusahaan;
        const valDelWa = (d && d.del_wa !== undefined) ? d.del_wa : user.no_wa;
        const valDelSect = (d && d.del_sect !== undefined) ? d.del_sect : user.section;

        // Daftar unit armada sesuai pilihan kategori untuk ditampilkan ke User
        let fleetUnits = [];
        if (cat === 'Crane Truck') fleetUnits = m.unit_ct || [];
        else if (cat === 'Big Crane') fleetUnits = m.unit_big_crane || [];
        else if (cat === 'Lowboy') fleetUnits = m.unit_lowboy || [];

        const allOrdersForChips = getOrders();

        let formFields = '';
        if (cat === 'Crane Truck') {
            formFields = `
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                    <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Tgl Eksekusi *</label><input type="date" id="req_tgl" value="${valTgl}" class="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:outline-none focus:border-cyan-500" required></div>
                    <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Shift Kerja</label><input type="text" id="req_shift" value="${valShift}" class="w-full border border-slate-200 bg-slate-50 rounded-md px-2.5 py-2 text-xs text-slate-500 cursor-not-allowed font-bold" readonly></div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                    <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Jam Eksekusi (HH:mm) *</label><input type="time" id="req_jam" value="${valJam}" oninput="updateShiftField(); saveOrderDraft();" class="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:outline-none focus:border-cyan-500" required></div>
                    <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Durasi (Jam) *</label><input type="number" step="0.5" id="req_durasi" value="${valDurasi}" class="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:outline-none focus:border-cyan-500" required></div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                    <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Lokasi Angkat *</label><input type="text" id="req_lok_asal" value="${valLokAsal}" oninput="this.value = this.value.toUpperCase(); saveOrderDraft();" class="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:outline-none focus:border-cyan-500" placeholder="Titik muat..." required></div>
                    <div><label class="block text-[10px] font-bold text-slate-600 mb-1">Lokasi Tujuan *</label><input type="text" id="req_lok_tujuan" value="${valLokTujuan}" oninput="this.value = this.value.toUpperCase(); saveOrderDraft();" class="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:outline-none focus:border-cyan-500" placeholder="Titik bongkar..." required></div>
                </div>
                <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Deskripsi & Tonase Beban *</label><textarea id="req_deskripsi" oninput="saveOrderDraft()" class="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:outline-none focus:border-cyan-500 h-20" placeholder="Rincian barang dan perkiraan berat..." required>${valDeskripsi}</textarea></div>
                <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Upload Foto Area *</label><input type="file" id="req_foto" accept="image/*" class="w-full border border-slate-300 rounded-md px-2 py-1.5 text-xs focus:outline-none focus:border-cyan-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[10px] file:font-semibold file:bg-cyan-50 file:text-cyan-700 hover:file:bg-cyan-100 cursor-pointer" required></div>
            `;
        } else if (cat === 'Big Crane') {
            formFields = `
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                    <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Tgl Eksekusi *</label><input type="date" id="req_tgl" value="${valTgl}" class="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:outline-none focus:border-cyan-500" required></div>
                    <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Durasi *</label><div class="flex gap-1.5"><input type="number" step="0.5" id="req_durasi" value="${valDurasi}" oninput="saveOrderDraft()" class="w-2/3 border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:outline-none focus:border-cyan-500" required><select id="req_satuan" onchange="saveOrderDraft()" class="w-1/3 border border-slate-300 rounded-md px-2 py-2 text-xs focus:outline-none focus:border-cyan-500 bg-white cursor-pointer"><option value="HARI" ${valSatuan==='HARI'?'selected':''}>Hari</option><option value="JAM" ${valSatuan==='JAM'?'selected':''}>Jam</option></select></div></div>
                </div>
                <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Lokasi Kerja *</label><input type="text" id="req_lok_asal" value="${valLokAsal}" oninput="this.value = this.value.toUpperCase(); saveOrderDraft();" class="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:outline-none focus:border-cyan-500" placeholder="Titik / area kerja..." required></div>
                <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Deskripsi Pekerjaan *</label><textarea id="req_deskripsi" oninput="saveOrderDraft()" class="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:outline-none focus:border-cyan-500 h-24" placeholder="Rincian pekerjaan angkat..." required>${valDeskripsi}</textarea></div>
                <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Upload Foto Area / Beban (Opsional)</label><input type="file" id="req_foto" accept="image/*" class="w-full border border-slate-300 rounded-md px-2 py-1.5 text-xs focus:outline-none focus:border-cyan-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[10px] file:font-semibold file:bg-cyan-50 file:text-cyan-700 hover:file:bg-cyan-100 cursor-pointer"></div>
            `;
        } else if (cat === 'Lowboy') {
             formFields = `
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                    <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Tgl Eksekusi *</label><input type="date" id="req_tgl" value="${valTgl}" class="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:outline-none focus:border-cyan-500" required></div>
                    <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Durasi *</label><div class="flex gap-1.5"><input type="number" step="0.5" id="req_durasi" value="${valDurasi}" class="w-2/3 border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:outline-none focus:border-cyan-500" required><select id="req_satuan" class="w-1/3 border border-slate-300 rounded-md px-2 py-2 text-xs focus:outline-none focus:border-cyan-500 bg-white cursor-pointer"><option value="HARI" ${valSatuan==='HARI'?'selected':''}>Hari</option><option value="JAM" ${valSatuan==='JAM'?'selected':''}>Jam</option></select></div></div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                    <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Rute Naikan Barang *</label><input type="text" id="req_lok_asal" value="${valLokAsal}" oninput="this.value = this.value.toUpperCase(); saveOrderDraft();" class="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:outline-none focus:border-cyan-500" placeholder="Titik muat..." required></div>
                    <div><label class="block text-[10px] font-bold text-slate-600 mb-1">Rute Turunkan Barang *</label><input type="text" id="req_lok_tujuan" value="${valLokTujuan}" oninput="this.value = this.value.toUpperCase(); saveOrderDraft();" class="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:outline-none focus:border-cyan-500" placeholder="Titik bongkar..." required></div>
                </div>
                <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Deskripsi Pekerjaan *</label><textarea id="req_deskripsi" oninput="saveOrderDraft()" class="w-full border border-slate-300 rounded-md px-2.5 py-2 text-xs focus:outline-none focus:border-cyan-500 h-20" placeholder="Rincian alat yang dimuat..." required>${valDeskripsi}</textarea></div>
                <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Upload Foto Area / Muatan (Opsional)</label><input type="file" id="req_foto" accept="image/*" class="w-full border border-slate-300 rounded-md px-2 py-1.5 text-xs focus:outline-none focus:border-cyan-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[10px] file:font-semibold file:bg-cyan-50 file:text-cyan-700 hover:file:bg-cyan-100 cursor-pointer"></div>
            `;
        }

        let requesterHtml = isAdminGL ? `
            <div class="bg-cyan-50/70 border border-cyan-200 rounded-lg p-3 mb-3 shadow-2xs">
                <p class="text-[10px] font-bold text-cyan-800 mb-2 uppercase tracking-wider flex items-center gap-1.5"><i class="fa-solid fa-user-pen"></i> Delegasi: Info Pemohon</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <input type="text" id="del_nama" placeholder="Nama Pemohon..." value="${valDelNama}" oninput="this.value = this.value.toUpperCase(); saveOrderDraft();" class="w-full border border-slate-300 rounded-md px-2.5 py-1.5 focus:border-cyan-500 outline-none bg-white font-medium" required>
                    <div>
                        <select id="del_vendor" onchange="handleSelectOther(this, 'del_vendor_other')" class="w-full border border-slate-300 rounded-md px-2.5 py-1.5 bg-white focus:border-cyan-500 outline-none font-medium cursor-pointer" required>
                            ${buildSelectOptionsWithOther(m.perusahaan, valDelVendor, 'Perusahaan')}
                        </select>
                        <input type="text" id="del_vendor_other" oninput="this.value = this.value.toUpperCase(); saveOrderDraft();" placeholder="Ketik perusahaan..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded-md px-2 py-1 text-xs mt-1 outline-none">
                    </div>
                    <div>
                        <select id="del_dept" onchange="handleSelectOther(this, 'del_dept_other')" class="w-full border border-slate-300 rounded-md px-2.5 py-1.5 bg-white focus:border-cyan-500 outline-none font-medium cursor-pointer" required>
                            ${buildSelectOptionsWithOther(m.departemen, valDelDept, 'Departemen')}
                        </select>
                        <input type="text" id="del_dept_other" oninput="this.value = this.value.toUpperCase(); saveOrderDraft();" placeholder="Ketik departemen..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded-md px-2 py-1 text-xs mt-1 outline-none">
                    </div>
                    <div>
                        <select id="del_sect" onchange="handleSelectOther(this, 'del_sect_other')" class="w-full border border-slate-300 rounded-md px-2.5 py-1.5 bg-white focus:border-cyan-500 outline-none font-medium cursor-pointer" required>
                            ${buildSelectOptionsWithOther(m.section, valDelSect, 'Section')}
                        </select>
                        <input type="text" id="del_sect_other" oninput="this.value = this.value.toUpperCase(); saveOrderDraft();" placeholder="Ketik section..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded-md px-2 py-1 text-xs mt-1 outline-none">
                    </div>
                    <input type="number" id="del_wa" placeholder="No WhatsApp..." value="${valDelWa}" oninput="saveOrderDraft()" class="sm:col-span-2 w-full border border-slate-300 rounded-md px-2.5 py-1.5 focus:border-cyan-500 outline-none bg-white font-medium" required>
                </div>
            </div>` : `
            <div class="bg-slate-50 border border-slate-200 rounded-lg p-3 mb-3 flex items-center justify-between shadow-2xs">
                <div>
                    <p class="text-[9px] font-bold text-slate-400 mb-0.5 uppercase tracking-wider">Pemohon (Profil Aktif)</p>
                    <p class="font-bold text-slate-800 text-xs sm:text-sm uppercase">${escapeHtml(user.nama_lengkap)}</p>
                    <p class="text-[10px] text-slate-500 font-medium mt-0.5">${escapeHtml(user.perusahaan || '-')} - ${escapeHtml(user.departemen || '-')} - ${escapeHtml(user.section || 'N/A')}</p>
                </div>
                <div class="text-3xl text-slate-300 pr-2"><i class="fa-solid fa-address-card"></i></div>
            </div>`;

        let calendarSectionHtml = '';
        if (cat === 'Big Crane' && user.role === 'USER') {
            calendarSectionHtml = `
            <div class="max-w-3xl w-full mx-auto mt-6 mb-12 shrink-0 relative z-0">
                <div class="mb-2 flex items-center justify-between px-1">
                    <span class="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
                        <i class="fa-regular fa-calendar-check text-cyan-600"></i> Referensi Ketersediaan Jadwal Big Crane
                    </span>
                    <span class="text-[10px] text-slate-400 font-medium">Cek tanggal kosong sebelum order</span>
                </div>
                ${getKalenderBcView()}
            </div>`;
        }

        const hasDraftContent = d && (d.deskripsi || d.lok_asal || d.lok_tujuan || d.durasi);

        return `
        <div class="max-w-3xl w-full mx-auto bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mt-2 mb-6 shrink-0 relative z-10">
            <div class="p-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div class="flex items-center gap-2.5">
                    <button type="button" onclick="backToFleetSelection()" class="w-8 h-8 rounded-md border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-cyan-50 hover:text-cyan-700 bg-white shadow-2xs transition-all cursor-pointer" title="Kembali pilih armada">
                        <i class="fa-solid fa-arrow-left text-xs"></i>
                    </button>
                    <div>
                        <h2 class="text-sm sm:text-base font-bold text-slate-800 leading-none">Form Order: <span class="text-cyan-600">${cat}</span></h2>
                        <span class="text-[9px] text-slate-400 font-semibold">Silakan lengkapi detail pekerjaan</span>
                    </div>
                </div>
                ${hasDraftContent ? `<button type="button" onclick="clearOrderDraft(); renderApp(false);" class="text-red-500 hover:text-red-700 font-bold text-[10px] bg-red-50 px-2.5 py-1 rounded border border-red-200 transition-colors shadow-2xs" title="Kosongkan form"><i class="fa-solid fa-rotate-left mr-1"></i>Reset Form</button>` : ''}
            </div>
            <div class="p-4 sm:p-5">
                ${hasDraftContent ? `
                <div class="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-3 py-1.5 mb-3 text-[10px] flex items-center justify-between shadow-2xs">
                    <span><i class="fa-solid fa-floppy-disk text-amber-600 mr-1.5"></i>Draft tersimpan khusus NRP: <strong>${user.nrp}</strong></span>
                    <span class="text-[9px] text-amber-700 font-bold bg-amber-100/80 px-2 py-0.5 rounded">Tersimpan</span>
                </div>` : ''}
                ${requesterHtml}

                <!-- KETERSEDIAAN UNIT KHUSUS TAMPILAN USER (READ-ONLY) -->
                <div class="bg-slate-50 border border-slate-200 rounded-lg p-2.5 mb-3 shadow-2xs">
                    <div class="flex flex-wrap items-center justify-start gap-2.5 sm:gap-4 mb-1.5">
                        <span class="text-[9px] sm:text-[10px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                            <i class="fa-solid fa-circle-info text-cyan-600 text-[10px]"></i> Ketersediaan Unit ${cat} Saat Ini:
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
                        ${fleetUnits.map(u => {
                            const uStatus = getUnitStatus(u);
                            const isActive = uStatus.status === 'ACTIVE';
                            const workload = getUnitWorkload(u, allOrdersForChips);
                            const progCount = allOrdersForChips.filter(j => j.unit === u && j.status === 'ON PROGRESS').length;

                            if (isActive) {
                                if (workload.isCrowded) {
                                    return `
                                    <div class="bg-red-50/80 border border-red-300 text-slate-800 rounded-md px-2 py-1 shadow-2xs flex flex-col justify-center shrink-0 min-w-[76px]">
                                        <div class="flex items-center justify-between gap-1">
                                            <span class="font-bold text-[10px] text-red-900 leading-none">${u}</span>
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
                                    <div class="bg-emerald-50/50 border border-emerald-200 text-slate-800 rounded-md px-2 py-1 shadow-2xs flex flex-col justify-center shrink-0 min-w-[76px]">
                                        <div class="flex items-center justify-between gap-1">
                                            <span class="font-bold text-[10px] text-slate-800 leading-none">${u}</span>
                                            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" title="Siap Beroperasi"></span>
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
                                <div class="bg-slate-100 border border-slate-300 text-slate-400 rounded-md px-2 py-1 shadow-2xs flex flex-col justify-center shrink-0 min-w-[76px]" title="Unit Non-Aktif: ${uStatus.reason || 'Off'}">
                                    <div class="flex items-center justify-between gap-1">
                                        <span class="font-bold text-[10px] text-slate-400 line-through leading-none">${u}</span>
                                        <span class="text-[7px] bg-red-100 text-red-600 font-extrabold px-1 rounded leading-none">OFF</span>
                                    </div>
                                    <div class="text-[8px] text-slate-400 truncate max-w-[76px] mt-1 leading-none font-medium" title="${uStatus.reason}">
                                        ${uStatus.reason || 'Non-Aktif'}
                                    </div>
                                </div>`;
                            }
                        }).join('')}
                    </div>
                </div>

                <form onsubmit="submitOrder(event)" class="space-y-3">
                    ${formFields}
                    <div class="pt-3 mt-4 border-t border-slate-100">
                        <button id="btnSubmitOrder" type="submit" class="w-full bg-[#0891b2] hover:bg-cyan-700 text-white font-bold py-2.5 rounded-lg transition-all text-xs sm:text-sm shadow-md flex items-center justify-center gap-1.5 cursor-pointer">
                            <i class="fa-solid fa-paper-plane"></i> Submit Order
                        </button>
                    </div>
                </form>
            </div>
        </div>
        ${calendarSectionHtml}`;
    }

    /* Helper Kompresi Gambar Berbasis Canvas */
    function compressImageFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = function(event) {
                const img = new Image();
                img.onload = function() {
                    try {
                        const canvas = document.createElement('canvas');
                        const MAX_WIDTH = 720;
                        const MAX_HEIGHT = 720;
                        let width = img.width;
                        let height = img.height;
                        if (width > height) {
                            if (width > MAX_WIDTH) { height *= MAX_WIDTH / width; width = MAX_WIDTH; }
                        } else {
                            if (height > MAX_HEIGHT) { width *= MAX_HEIGHT / height; height = MAX_HEIGHT; }
                        }
                        canvas.width = width;
                        canvas.height = height;
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, width, height);
                        resolve(canvas.toDataURL('image/jpeg', 0.6));
                    } catch(e) {
                        resolve(event.target.result);
                    }
                };
                img.onerror = () => reject(new Error("Gagal memproses file foto"));
                img.src = event.target.result;
            };
            reader.onerror = () => reject(new Error("Gagal membaca file foto"));
            reader.readAsDataURL(file);
        });
    }

    async function submitOrder(e) {
        e.preventDefault();
        const user = JSON.parse(localStorage.getItem('lifting_user')) || {}; 
        const cat = userOrderFleetMode; 
        const isAdminGL = user.role === 'ADMIN' || user.role === 'GL';
        const fotoInput = document.getElementById('req_foto');

        // Validasi perlindungan ganda: jika order adalah Crane Truck, pastikan file foto benar-benar sudah dipilih
        if (cat === 'Crane Truck' && (!fotoInput || !fotoInput.files || fotoInput.files.length === 0)) {
            showToast('Foto area kerja wajib diunggah untuk order Crane Truck (CT)!', 'error');
            if (fotoInput) fotoInput.focus();
            return;
        }

        const btnSubmit = document.getElementById('btnSubmitOrder'); 
        if (btnSubmit) {
            btnSubmit.disabled = true; 
            btnSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i> Sedang di proses...';
        }
        showToast('Sedang di proses...', 'success');
        
        try {
            let tgl = document.getElementById('req_tgl')?.value || ''; 
            let jam = document.getElementById('req_jam')?.value || ''; 
            let statusTag = 'SCHEDULED';
            let shiftVal = '-';

            if (tgl) {
                let reqDate = new Date(`${tgl}T00:00:00`); 
                let now = new Date(); 
                now.setHours(0,0,0,0); 
                let diffDays = (reqDate - now) / (1000 * 60 * 60 * 24);
                
                if (cat === 'Big Crane') { 
                    if (diffDays < 3) statusTag = 'UNSCHEDULED'; 
                } else if (cat === 'Crane Truck' && jam) { 
                    let reqTime = new Date(`${tgl}T${jam}:00`); 
                    let diffHours = (reqTime - new Date()) / (1000 * 60 * 60); 
                    if (diffHours < 4) statusTag = 'UNSCHEDULED'; 
                    
                    let h = parseInt(jam.split(':')[0]);
                    shiftVal = (h >= 5 && h < 17) ? 'Shift 1' : 'Shift 2';
                }
            }

            let durasiVal = document.getElementById('req_durasi')?.value || ''; 
            let satuan = document.getElementById('req_satuan')?.value || (cat === 'Big Crane' ? 'HARI' : 'JAM');
            
            const valDelNama = isAdminGL ? (document.getElementById('del_nama')?.value || user.nama_lengkap) : (user.nama_lengkap || user.nrp);
            const valDelVendor = isAdminGL ? resolveMasterValue('del_vendor', 'del_vendor_other', 'perusahaan') : (user.perusahaan || 'PPA');
            const valDelDept = isAdminGL ? resolveMasterValue('del_dept', 'del_dept_other', 'departemen') : (user.departemen || 'PLANT');
            const valDelSect = isAdminGL ? resolveMasterValue('del_sect', 'del_sect_other', 'section') : (user.section || 'SE');
            const valDelWa = isAdminGL ? (document.getElementById('del_wa')?.value || user.no_wa) : (user.no_wa || '-');

            // Ambil nomor WO terbaru langsung dari database Supabase agar tidak pernah duplikat
            const generatedWoNumber = await generateSafeWO(cat);

            const baseOrder = {
                no_wo: generatedWoNumber, 
                timestamp: new Date().toISOString(), 
                kategori: cat, 
                nrp_pemohon: user.nrp, 
                nama_pemohon: valDelNama, 
                perusahaan: valDelVendor, 
                departemen: valDelDept, 
                section: valDelSect,
                no_wa: valDelWa,
                tgl_pelaksanaan: tgl, 
                jam_pelaksanaan: jam, 
                shift: shiftVal, 
                durasi_request: `${durasiVal} ${satuan}`.trim(),
                lokasi_angkat: document.getElementById('req_lok_asal')?.value || '', 
                lokasi_tujuan: document.getElementById('req_lok_tujuan')?.value || '', 
                deskripsi: document.getElementById('req_deskripsi')?.value || '',
                status: statusTag, 
                gl: '', unit: '', operator: '', rigger: '', rigger2: '', jam_start_aktual: '', jam_end_aktual: '', durasi_aktual: '', final_inspeksi: '', alasan_telat: '', alasan_overtime: '',
                has_foto: false,
                foto_url: ''
            };

            // Kompres foto lebih dulu (jika ada), lalu unggah SETELAH nomor WO dikonfirmasi Supabase
            // agar nama file di Google Drive selalu 100% cocok dengan nomor WO final.
            let pendingCompressedBase64 = '';
            let pendingBase64Data = '';
            if (fotoInput && fotoInput.files && fotoInput.files.length > 0) {
                baseOrder.has_foto = true;
                if (btnSubmit) btnSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i> Sedang memproses foto...';

                try {
                    pendingCompressedBase64 = await compressImageFile(fotoInput.files[0]);
                    pendingBase64Data = pendingCompressedBase64.split(',')[1] || '';
                } catch (err) {
                    console.warn("Gagal kompresi foto:", err);
                }
            } else {
                baseOrder.has_foto = false;
                baseOrder.foto_url = '';
            }

            if (fotoInput) fotoInput.value = '';

            // Pengiriman 1 Tahap Langsung ke Supabase (Murni INSERT + Auto-Increment jika nomor WO bentrok)
            if (btnSubmit) btnSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i> Mengirim ke database server...';

            let serverSuccess = false;
            let serverErrorDetail = '';

            for (let attempt = 0; attempt < 5; attempt++) {
                try {
                    const clean = sanitizeOrderForSupabase(baseOrder);
                    if (supabaseClient) {
                        // Gunakan INSERT murni (bukan UPSERT) agar order baru TIDAK PERNAH menimpa order lama
                        const { data, error } = await supabaseClient
                            .from('orders')
                            .insert(clean)
                            .select('no_wo');
                        if (!error && Array.isArray(data) && data.length > 0) {
                            serverSuccess = true;
                            break;
                        } else if (error) {
                            // Jika kode error 23505 (Duplicate Key / nomor WO sudah terpakai), naikkan nomor urut +1 lalu coba lagi
                            if (error.code === '23505' || String(error.message || '').toLowerCase().includes('duplicate')) {
                                const parts = baseOrder.no_wo.split('-');
                                const nextNum = (parseInt(parts[2], 10) || 1) + 1;
                                baseOrder.no_wo = `${parts[0]}-${parts[1]}-${nextNum}`;
                                continue;
                            }
                            serverErrorDetail = error.message || 'Gagal insert order ke Supabase';
                            break;
                        }
                    } else {
                        // Mode REST API: Gunakan Prefer return=representation TANPA resolution=merge-duplicates
                        const res = await fetch(`${SUPABASE_URL}/rest/v1/orders`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'apikey': SUPABASE_KEY,
                                'Authorization': `Bearer ${SUPABASE_KEY}`,
                                'Prefer': 'return=minimal'
                            },
                            body: JSON.stringify(clean)
                        });
                        if (res.ok) {
                            serverSuccess = true;
                            break;
                        } else if (res.status === 409) {
                            // HTTP 409 Conflict: Nomor WO sudah ada di database, otomatis naikkan +1
                            const parts = baseOrder.no_wo.split('-');
                            const nextNum = (parseInt(parts[2], 10) || 1) + 1;
                            baseOrder.no_wo = `${parts[0]}-${parts[1]}-${nextNum}`;
                            continue;
                        } else {
                            const errBody = await res.json().catch(() => ({}));
                            serverErrorDetail = errBody.message || `Status HTTP ${res.status}`;
                            break;
                        }
                    }
                } catch(netErr) {
                    serverSuccess = false;
                    serverErrorDetail = netErr.message || 'Jaringan internet terputus';
                    break;
                }
            }

            // Jika server gagal merespons, batalkan dan JANGAN hapus formulir
            if (!serverSuccess) {
                showToast(`Gagal mengirim order: ${serverErrorDetail}. Silakan coba kirim ulang saat sinyal stabil.`, 'error');
                if (btnSubmit) {
                    btnSubmit.disabled = false;
                    btnSubmit.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Submit Order';
                }
                return;
            }

            // Simpan preview lokal & unggah foto ke Google Drive memakai nomor WO FINAL
            if (pendingCompressedBase64) {
                setPhotoCache(baseOrder.no_wo, pendingCompressedBase64);
                if (pendingBase64Data && GOOGLE_SCRIPT_URL && GOOGLE_SCRIPT_URL.startsWith('http')) {
                    if (btnSubmit) btnSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i> Mengunggah foto dokumentasi...';
                    const uploadPromise = uploadOrderPhotoToDrive(baseOrder.no_wo, pendingBase64Data)
                        .then(res => {
                            if (res && res.url) {
                                setPhotoCache(baseOrder.no_wo, res.url);
                            }
                            return res;
                        })
                        .catch(err => {
                            console.warn("Upload foto background gagal:", err);
                            return null;
                        });
                    const waitLimit = new Promise(resolve => setTimeout(() => resolve({ timeout: true }), 12000));
                    const uploadRes = await Promise.race([uploadPromise, waitLimit]);
                    if (uploadRes && uploadRes.url) {
                        baseOrder.foto_url = uploadRes.url;
                    }
                }
            }

            // Sukses di server: bersihkan draft, update cache, dan alihkan ke monitoring
            await finishSubmitOrder(baseOrder, user);

        } catch (err) {
            console.error("Gagal memproses submit order:", err);
            showToast('Terjadi kesalahan: ' + (err.message || 'Gagal membuat order'), 'error');
            if (btnSubmit) {
                btnSubmit.disabled = false;
                btnSubmit.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Submit Order';
            }
        }
    }

    async function finishSubmitOrder(newOrder, user) {
        clearOrderDraft();
        let orders = getOrders();
        orders = orders.filter(o => o.no_wo !== newOrder.no_wo);
        orders.unshift(newOrder);
        saveOrders(orders);
        
        currentTab = 'monitoring';
        window.location.hash = 'monitoring';
        userOrderFleetMode = null;
        renderApp(false);
        showSuccessAnim('check', 'Order Berhasil!', 'Pesanan Anda telah diterima di server database.');
    }

    function viewJobDetail(wo) {
        let job = getOrders().find(j => j.no_wo === wo);
        if(!job) return;

        // Tandai order sudah pernah dibuka oleh pengguna (kurangi badge lonceng)
        markOrderAsOpened(wo);

        const currentUser = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const hasFotoAttached = (job.has_foto !== false && job.has_foto !== 'false') || !!job.foto_url;

        let fotoHtml = hasFotoAttached ? `
            <div class="mb-3" id="detailPhotoWrapper">
                <div class="text-[8px] font-bold text-slate-400 uppercase mb-1 flex items-center justify-between">
                    <span><i class="fa-solid fa-camera mr-1 text-cyan-600"></i>LAMPIRAN FOTO DOKUMENTASI</span>
                    <span id="photoStatusBadge" class="text-[8px] text-slate-400 font-normal">Memeriksa...</span>
                </div>
                <div id="detailPhotoContainer" class="bg-slate-50 border border-slate-200 rounded-md p-2 text-center min-h-[50px] flex items-center justify-center">
                    <div class="flex items-center gap-2 text-slate-400 text-[10px]">
                        <i class="fa-solid fa-circle-notch fa-spin text-cyan-600"></i>
                        <span>Memeriksa lampiran foto...</span>
                    </div>
                </div>
            </div>
        ` : `
            <div class="mb-3 bg-slate-50 border border-slate-100 rounded-md p-2 text-center text-slate-400 text-[9px] italic">
                <i class="fa-regular fa-image mr-1"></i> Tidak ada lampiran foto untuk order ini.
            </div>
        `;

        document.getElementById('detailJobContent').innerHTML = `
            <div class="bg-cyan-50 border border-cyan-100 rounded-sm p-2 mb-3 relative">
                <div class="text-[8px] font-bold text-cyan-600 mb-0.5 uppercase">PEMOHON</div>
                <div class="font-bold text-cyan-900 text-[11px] mb-0.5 uppercase">${escapeHtml(job.nama_pemohon)}</div>
                <div class="text-[10px] text-cyan-800 flex items-center gap-1 mb-0.5">
                    <i class="fa-brands fa-whatsapp w-3 text-center"></i> ${escapeHtml(job.no_wa)} 
                    <span onclick="copyText('${escapeJsAttr(job.no_wa)}', 'Nomor WA')" class="cursor-pointer ml-1 bg-white border border-cyan-200 rounded-sm px-1 py-0.5 hover:bg-cyan-100 shadow-sm"><i class="fa-regular fa-copy text-[8px]"></i></span>
                </div>
                <div class="text-[9px] text-cyan-700 flex items-center gap-1 uppercase"><i class="fa-regular fa-building w-3 text-center"></i> <span class="font-semibold">${escapeHtml(job.perusahaan || '-')}</span> - ${escapeHtml(job.departemen || '-')} - ${escapeHtml(job.section || 'N/A')}</div>
            </div>
            
            <div class="grid grid-cols-2 gap-y-2 gap-x-2 text-[10px] mb-3">
                <div><div class="text-[8px] font-bold text-slate-400 uppercase mb-0.5">NO. WO</div><div class="font-mono text-[9px] ${getWoColorClass(job, 'text-slate-700 font-bold')}">${escapeHtml(job.no_wo)}</div><div class="text-[8px] text-slate-400 font-semibold mt-0.5">${escapeHtml(formatLocalTimestamp(job.timestamp))}</div></div>
                <div><div class="text-[8px] font-bold text-slate-400 uppercase mb-0.5">STATUS</div><div class="font-bold text-[9px] uppercase ${job.status === 'OPEN' ? 'bg-[#dce6f2] text-[#3b5975] border border-[#b4c7dc] px-1.5 py-0.5 rounded-sm inline-block' : 'text-cyan-600'}">${escapeHtml(job.status)}</div></div>
                <div><div class="text-[8px] font-bold text-slate-400 uppercase mb-0.5">GROUP LEADER</div><div class="font-bold text-slate-700 uppercase">${escapeHtml(job.gl || '-')}</div></div>
                <div><div class="text-[8px] font-bold text-slate-400 uppercase mb-0.5">UNIT</div><div class="font-bold text-slate-700 uppercase">${escapeHtml(job.unit || '-')}</div></div>
                <div><div class="text-[8px] font-bold text-slate-400 uppercase mb-0.5">TGL & JAM EKSEKUSI</div><div class="font-bold text-slate-700 uppercase">${escapeHtml(formatDisplayDate(job.tgl_pelaksanaan))} ${escapeHtml(job.jam_pelaksanaan||'')}</div></div>
                <div><div class="text-[8px] font-bold text-slate-400 uppercase mb-0.5">DURASI REQ</div><div class="font-bold text-slate-700 uppercase">${escapeHtml(job.durasi_request)}</div></div>
                <div><div class="text-[8px] font-bold text-slate-400 uppercase mb-0.5">OPERATOR</div><div class="font-bold text-slate-700 uppercase">${escapeHtml(job.operator || '-')}</div></div>
                <div><div class="text-[8px] font-bold text-slate-400 uppercase mb-0.5">RIGGER</div><div class="font-bold text-slate-700 uppercase">${escapeHtml(job.rigger || '-')}${job.rigger2 ? ', ' + escapeHtml(job.rigger2) : ''}</div></div>
            </div>
            
            <div class="grid grid-cols-1 gap-2 text-[10px] mb-3 mt-3 border-t border-slate-100 pt-3 bg-slate-50 p-2 rounded-sm">
                <div class="font-bold text-slate-500 mb-1 tracking-wider uppercase text-[9px]"><i class="fa-solid fa-clock mr-1"></i>Data Waktu Lapangan Aktual</div>
                <div class="grid grid-cols-2 gap-2">
                    <div><div class="text-[8px] font-bold text-slate-400 uppercase mb-0.5">WAKTU KERJA</div><div class="font-bold text-slate-700 font-mono tracking-tighter">${escapeHtml(job.jam_start_aktual || '--:--')} s/d ${escapeHtml(job.jam_end_aktual || '--:--')}</div></div>
                    <div><div class="text-[8px] font-bold text-slate-400 uppercase mb-0.5">DURASI AKTUAL</div><div class="font-bold text-slate-700">${job.durasi_aktual ? formatDurationHM(parseFloat(job.durasi_aktual) * 60) : '-'}</div></div>
                </div>
                <div><div class="text-[8px] font-bold text-slate-400 uppercase mb-0.5">KENDALA LAPANGAN</div><div class="font-bold text-red-600">${job.alasan_telat || job.alasan_overtime ? escapeHtml((job.alasan_telat || '') + ' ' + (job.alasan_overtime || '')) : '-'}</div></div>
            </div>

            ${job.kategori !== 'Big Crane' ? `
            <div class="mb-2">
                <div class="text-[8px] font-bold text-slate-400 uppercase mb-0.5">RUTE / LOKASI</div>
                <div class="bg-slate-50 border border-slate-100 p-1.5 rounded-sm text-[10px] font-semibold text-slate-600 uppercase">${escapeHtml(job.lokasi_angkat||'-')} <i class="fa-solid fa-arrow-right mx-1 text-[8px] text-slate-400"></i> ${escapeHtml(job.lokasi_tujuan||'-')}</div>
            </div>` : (job.lokasi_angkat ? `
            <div class="mb-2">
                <div class="text-[8px] font-bold text-slate-400 uppercase mb-0.5">LOKASI KERJA</div>
                <div class="bg-slate-50 border border-slate-100 p-1.5 rounded-sm text-[10px] font-semibold text-slate-600 uppercase"><i class="fa-solid fa-location-dot text-orange-500 mr-1"></i>${escapeHtml(job.lokasi_angkat)}</div>
            </div>` : '')}
            <div class="mb-3">
                <div class="text-[8px] font-bold text-slate-400 uppercase mb-0.5">DESKRIPSI</div>
                <div class="bg-slate-50 border border-slate-100 p-1.5 rounded-sm text-[10px] text-slate-600">${escapeHtml(job.deskripsi)}</div>
            </div>

            ${(() => {
                const items = [];
                const rentalPdfView = getDrivePdfViewUrl(job.berkas_pdf_url);
                if (rentalPdfView) {
                    const rentalName = job.berkas_pdf_name || (typeof generateBerkasPdfFileName === 'function' ? generateBerkasPdfFileName(job, 'rekapan_rental') : 'Berkas Rekapan Rental');
                    items.push({ label: 'Berkas PDF Rekapan Rental', url: rentalPdfView, name: rentalName });
                }
                const bcPdfView = getDrivePdfViewUrl(job.berkas_bc_pdf_url);
                if (bcPdfView) {
                    const bcName = job.berkas_bc_pdf_name || (typeof generateBerkasPdfFileName === 'function' ? generateBerkasPdfFileName(job, 'rekapan_bigcrane') : 'Berkas Rekapan Big Crane');
                    items.push({ label: 'Berkas PDF Rekapan Big Crane', url: bcPdfView, name: bcName });
                }
                if (items.length === 0) return '';
                return items.map(it => `
                <div class="mb-2 bg-emerald-50 border border-emerald-200 rounded-md p-2 text-[10px] space-y-1">
                    <div class="flex items-center justify-between gap-2">
                        <span class="font-bold text-emerald-800 uppercase text-[9px] flex items-center gap-1"><i class="fa-solid fa-file-pdf text-rose-600"></i> ${it.label}</span>
                        <a href="${escapeHtml(it.url)}" target="_blank" rel="noopener noreferrer" class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 py-0.5 rounded text-[9px] inline-flex items-center gap-1 shrink-0">
                            <i class="fa-solid fa-up-right-from-square"></i> Buka PDF
                        </a>
                    </div>
                    <a href="${escapeHtml(it.url)}" target="_blank" rel="noopener noreferrer" class="block font-mono text-[9px] text-emerald-700 hover:underline break-all">${escapeHtml(it.name)}</a>
                </div>`).join('');
            })()}
            
            ${fotoHtml}
            
            ${(() => {
                const curRole = String((currentUser && currentUser.role) || '').toUpperCase().trim();
                const safeWo = escapeJsAttr(job.no_wo);
                const btnBase = 'font-bold py-2 px-2 rounded-md text-[11px] flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap';
                const btnHapus = `<button type="button" id="btnDetailHapus" onclick="document.getElementById('detailJobModal').classList.add('hidden'); confirmHapusOrder('${safeWo}');" class="${btnBase} bg-red-600 hover:bg-red-700 text-white" title="Hapus Order"><i class="fa-solid fa-trash"></i> Hapus</button>`;
                const btnEdit = `<button type="button" id="btnDetailEdit" onclick="openEditUserOrderDetail('${safeWo}')" class="${btnBase} bg-amber-500 hover:bg-amber-600 text-white" title="Edit Detail Order User"><i class="fa-solid fa-pen-to-square"></i> Edit</button>`;
                const btnSalin = `<button type="button" id="btnDetailSalin" onclick="copyJobToWA('${safeWo}', true)" class="${btnBase} bg-[#0891b2] hover:bg-cyan-700 text-white" title="Salin Detail Job"><i class="fa-regular fa-copy"></i> Salin</button>`;
                let actionRow = '';
                if (curRole === 'ADMIN') {
                    actionRow = `<div id="detailJobActionBtns" class="grid grid-cols-3 gap-2 mt-2">${btnHapus}${btnEdit}${btnSalin}</div>`;
                } else if (curRole === 'GL') {
                    actionRow = `<div id="detailJobActionBtns" class="grid grid-cols-2 gap-2 mt-2">${btnEdit}${btnSalin}</div>`;
                } else {
                    actionRow = `<div id="detailJobActionBtns" class="grid grid-cols-1 gap-2 mt-2">${btnSalin}</div>`;
                }
                const mpReportBtn = (job.jam_start_aktual || job.operator || job.status === 'COMPLETED' || job.status === 'ON PROGRESS')
                    ? `<button type="button" onclick="copyJobToWA('${safeWo}', false)" class="w-full mt-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-md text-[11px] flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"><i class="fa-brands fa-whatsapp"></i> Salin Laporan MP</button>`
                    : '';
                return actionRow + mpReportBtn;
            })()}
        `;
        document.getElementById('detailJobModal').classList.remove('hidden');

        if (hasFotoAttached) {
            fetchOrderPhotoFromDrive(job.no_wo);
        }
    }

    function openEditUserOrderDetail(wo) {
        const currentUser = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const curRole = String(currentUser.role || '').toUpperCase().trim();
        if (curRole !== 'ADMIN' && curRole !== 'GL') {
            return showToast('Hanya Admin atau GL yang dapat mengubah detail order.', 'error');
        }
        const job = getOrders().find(j => j.no_wo === wo);
        if (!job) return;
        const m = getMasterData();
        const safeWo = escapeHtml(job.no_wo);
        const safeWoJs = escapeJsAttr(job.no_wo);
        const durRaw = String(job.durasi_request || '').trim();
        const durMatch = durRaw.match(/^\s*([0-9]+(?:[.,][0-9]+)?)\s*(JAM|HARI)?/i);
        const durNum = durMatch ? durMatch[1].replace(',', '.') : '';
        const durUnit = (durMatch && durMatch[2]) ? durMatch[2].toUpperCase() : (job.kategori === 'Big Crane' ? 'HARI' : 'JAM');

        document.getElementById('detailJobContent').innerHTML = `
            <form onsubmit="saveEditUserOrderDetail(event, '${safeWoJs}')" class="space-y-2.5">
                <div class="bg-amber-50 border border-amber-200 rounded-sm p-2 flex items-center justify-between gap-2">
                    <div class="min-w-0">
                        <div class="text-[8px] font-bold text-amber-700 uppercase">Edit Detail Order User</div>
                        <div class="font-mono font-bold text-[11px] ${getWoColorClass(job, 'text-slate-800')} truncate">${safeWo}</div>
                    </div>
                    <span class="bg-white border border-amber-200 text-amber-800 text-[9px] font-bold px-2 py-0.5 rounded-sm uppercase shrink-0">${escapeHtml(job.kategori || '-')}</span>
                </div>

                <div class="grid grid-cols-2 gap-2">
                    <div>
                        <label class="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Nama Pemohon *</label>
                        <input type="text" id="ed_nama_pemohon" value="${escapeHtml(job.nama_pemohon || '')}" oninput="this.value = this.value.toUpperCase()" class="w-full border border-slate-300 rounded-sm px-2 py-1 text-[11px] focus:outline-none focus:border-cyan-500" required>
                    </div>
                    <div>
                        <label class="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">No. WhatsApp</label>
                        <input type="tel" id="ed_no_wa" value="${escapeHtml(job.no_wa || '')}" class="w-full border border-slate-300 rounded-sm px-2 py-1 text-[11px] focus:outline-none focus:border-cyan-500">
                    </div>
                </div>

                <div>
                    <label class="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Perusahaan</label>
                    <select id="ed_perusahaan" onchange="handleSelectOther(this, 'ed_perusahaan_other')" class="w-full border border-slate-300 rounded-sm px-2 py-1 text-[11px] focus:outline-none focus:border-cyan-500 bg-white">${buildSelectOptionsWithOther(m.perusahaan, job.perusahaan || '', 'Perusahaan')}</select>
                    <input type="text" id="ed_perusahaan_other" oninput="this.value = this.value.toUpperCase()" placeholder="Ketik perusahaan..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded-sm px-2 py-1 text-[11px] mt-1 outline-none">
                </div>

                <div class="grid grid-cols-2 gap-2">
                    <div>
                        <label class="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Departemen</label>
                        <select id="ed_departemen" onchange="handleSelectOther(this, 'ed_departemen_other')" class="w-full border border-slate-300 rounded-sm px-2 py-1 text-[11px] focus:outline-none focus:border-cyan-500 bg-white">${buildSelectOptionsWithOther(m.departemen, job.departemen || '', 'Departemen')}</select>
                        <input type="text" id="ed_departemen_other" oninput="this.value = this.value.toUpperCase()" placeholder="Ketik departemen..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded-sm px-2 py-1 text-[11px] mt-1 outline-none">
                    </div>
                    <div>
                        <label class="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Section</label>
                        <select id="ed_section" onchange="handleSelectOther(this, 'ed_section_other')" class="w-full border border-slate-300 rounded-sm px-2 py-1 text-[11px] focus:outline-none focus:border-cyan-500 bg-white">${buildSelectOptionsWithOther(m.section, job.section || '', 'Section')}</select>
                        <input type="text" id="ed_section_other" oninput="this.value = this.value.toUpperCase()" placeholder="Ketik section..." class="hidden w-full border border-cyan-400 bg-cyan-50/30 rounded-sm px-2 py-1 text-[11px] mt-1 outline-none">
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-2">
                    <div>
                        <label class="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Tgl Eksekusi *</label>
                        <input type="date" id="ed_tgl" value="${escapeHtml(job.tgl_pelaksanaan || '')}" class="w-full border border-slate-300 rounded-sm px-2 py-1 text-[11px] focus:outline-none focus:border-cyan-500" required>
                    </div>
                    <div>
                        <label class="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Jam Eksekusi${job.kategori === 'Crane Truck' ? ' *' : ''}</label>
                        <input type="time" id="ed_jam" value="${escapeHtml(job.jam_pelaksanaan || '')}" class="w-full border border-slate-300 rounded-sm px-2 py-1 text-[11px] focus:outline-none focus:border-cyan-500" ${job.kategori === 'Crane Truck' ? 'required' : ''}>
                    </div>
                </div>

                <div>
                    <label class="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Durasi Request</label>
                    <div class="grid grid-cols-2 gap-2">
                        <input type="number" step="any" min="0" id="ed_durasi_val" value="${escapeHtml(durNum)}" placeholder="Contoh: 2" class="w-full border border-slate-300 rounded-sm px-2 py-1 text-[11px] focus:outline-none focus:border-cyan-500">
                        <select id="ed_durasi_satuan" class="w-full border border-slate-300 rounded-sm px-2 py-1 text-[11px] focus:outline-none focus:border-cyan-500 bg-white">
                            <option value="JAM" ${durUnit === 'JAM' ? 'selected' : ''}>JAM</option>
                            <option value="HARI" ${durUnit === 'HARI' ? 'selected' : ''}>HARI</option>
                        </select>
                    </div>
                </div>

                ${job.kategori !== 'Big Crane' ? `
                <div class="grid grid-cols-2 gap-2">
                    <div>
                        <label class="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Lokasi Asal *</label>
                        <input type="text" id="ed_lok_asal" value="${escapeHtml(job.lokasi_angkat || '')}" oninput="this.value = this.value.toUpperCase()" class="w-full border border-slate-300 rounded-sm px-2 py-1 text-[11px] focus:outline-none focus:border-cyan-500" required>
                    </div>
                    <div>
                        <label class="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Lokasi Tujuan *</label>
                        <input type="text" id="ed_lok_tujuan" value="${escapeHtml(job.lokasi_tujuan || '')}" oninput="this.value = this.value.toUpperCase()" class="w-full border border-slate-300 rounded-sm px-2 py-1 text-[11px] focus:outline-none focus:border-cyan-500" required>
                    </div>
                </div>` : `
                <div>
                    <label class="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Lokasi Kerja *</label>
                    <input type="text" id="ed_lok_asal" value="${escapeHtml(job.lokasi_angkat || '')}" oninput="this.value = this.value.toUpperCase()" class="w-full border border-slate-300 rounded-sm px-2 py-1 text-[11px] focus:outline-none focus:border-cyan-500" required>
                </div>`}

                <div>
                    <label class="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Deskripsi *</label>
                    <textarea id="ed_deskripsi" class="w-full border border-slate-300 rounded-sm px-2 py-1.5 text-[11px] focus:outline-none focus:border-cyan-500 h-16" required>${escapeHtml(job.deskripsi || '')}</textarea>
                </div>

                <div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                    <button type="button" onclick="viewJobDetail('${safeWoJs}')" class="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 rounded-md text-[11px] transition-colors cursor-pointer">Batal</button>
                    <button type="submit" id="btnSaveUserOrderDetail" class="bg-[#0891b2] hover:bg-cyan-700 text-white font-bold py-2 rounded-md text-[11px] shadow-sm transition-colors cursor-pointer">Simpan</button>
                </div>
            </form>
        `;
    }

    async function saveEditUserOrderDetail(e, wo) {
        e.preventDefault();
        const currentUser = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const curRole = String(currentUser.role || '').toUpperCase().trim();
        if (curRole !== 'ADMIN' && curRole !== 'GL') {
            return showToast('Hanya Admin atau GL yang dapat mengubah detail order.', 'error');
        }
        const jobs = getOrders();
        const idx = jobs.findIndex(j => j.no_wo === wo);
        if (idx === -1) return;

        const btn = document.getElementById('btnSaveUserOrderDetail');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Menyimpan...';
        }

        const namaPemohon = (document.getElementById('ed_nama_pemohon')?.value || '').trim().toUpperCase();
        const noWa = (document.getElementById('ed_no_wa')?.value || '').trim();
        const perusahaan = resolveMasterValue('ed_perusahaan', 'ed_perusahaan_other', 'perusahaan');
        const departemen = resolveMasterValue('ed_departemen', 'ed_departemen_other', 'departemen');
        const section = resolveMasterValue('ed_section', 'ed_section_other', 'section');
        const tgl = document.getElementById('ed_tgl')?.value || '';
        const jam = document.getElementById('ed_jam')?.value || '';
        const durVal = (document.getElementById('ed_durasi_val')?.value || '').trim();
        const durSatuan = document.getElementById('ed_durasi_satuan')?.value || (jobs[idx].kategori === 'Big Crane' ? 'HARI' : 'JAM');
        const deskripsi = (document.getElementById('ed_deskripsi')?.value || '').trim();

        jobs[idx].nama_pemohon = namaPemohon;
        jobs[idx].no_wa = noWa;
        if (perusahaan) jobs[idx].perusahaan = perusahaan;
        if (departemen) jobs[idx].departemen = departemen;
        if (section) jobs[idx].section = section;
        jobs[idx].tgl_pelaksanaan = tgl;
        jobs[idx].jam_pelaksanaan = jam;
        if (jobs[idx].kategori === 'Crane Truck' && jam) {
            const h = parseInt(jam.split(':')[0], 10);
            if (!isNaN(h)) jobs[idx].shift = (h >= 5 && h < 17) ? 'Shift 1' : 'Shift 2';
        }
        jobs[idx].durasi_request = durVal ? `${durVal} ${durSatuan}` : '';
        if (jobs[idx].kategori !== 'Big Crane') {
            jobs[idx].lokasi_angkat = (document.getElementById('ed_lok_asal')?.value || '').trim().toUpperCase();
            jobs[idx].lokasi_tujuan = (document.getElementById('ed_lok_tujuan')?.value || '').trim().toUpperCase();
        } else {
            jobs[idx].lokasi_angkat = (document.getElementById('ed_lok_asal')?.value || '').trim().toUpperCase();
            jobs[idx].lokasi_tujuan = '';
        }
        jobs[idx].deskripsi = deskripsi;

        window.globalOrdersCache = jobs;
        saveOrders(jobs);

        if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
            try {
                const cleanRow = sanitizeOrderForSupabase(jobs[idx]);
                if (supabaseClient) {
                    await supabaseClient.from('orders').update(cleanRow).eq('no_wo', wo);
                } else {
                    await fetch(`${SUPABASE_URL}/rest/v1/orders?no_wo=eq.${encodeURIComponent(wo)}`, {
                        method: 'PATCH',
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': SUPABASE_KEY,
                            'Authorization': `Bearer ${SUPABASE_KEY}`,
                            'Prefer': 'return=minimal'
                        },
                        body: JSON.stringify(cleanRow)
                    });
                }
            } catch (err) {
                console.warn('Gagal update detail order ke Supabase:', err);
            }
        }

        showToast(`Detail order ${wo} berhasil diperbarui!`, 'success');
        if (typeof renderApp === 'function') renderApp(true);
        viewJobDetail(wo);
    }

    /* ========================================================
       SISTEM SMART PHOTO CACHE (LOAD INSTAN & ISOLASI WO)
       ======================================================== */
    function getPhotoCache() {
        try {
            return JSON.parse(localStorage.getItem('lifting_photo_cache')) || {};
        } catch(e) { return {}; }
    }

    function setPhotoCache(no_wo, url) {
        if (!no_wo || !url) return;
        try {
            let cache = getPhotoCache();
            const keys = Object.keys(cache);
            if (keys.length > 50) {
                delete cache[keys[0]]; // Hapus item terlama jika cache melebihi 50 item
            }
            cache[String(no_wo).trim()] = url;
            localStorage.setItem('lifting_photo_cache', JSON.stringify(cache));
        } catch(e) {}
    }

    async function uploadOrderPhotoToDrive(noWo, base64Data) {
        const cleanWo = String(noWo || '').trim();
        if (!cleanWo || !base64Data || !GOOGLE_SCRIPT_URL || !GOOGLE_SCRIPT_URL.startsWith('http')) {
            return null;
        }
        const payload = JSON.stringify({
            token: GAS_API_SECRET,
            no_wo: cleanWo,
            fileName: `FOTO_${cleanWo}.jpg`,
            mimeType: 'image/jpeg',
            base64Data: base64Data
        });
        for (let attempt = 0; attempt < 2; attempt++) {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 15000);
            try {
                const res = await fetch(GOOGLE_SCRIPT_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    redirect: 'follow',
                    signal: controller.signal,
                    body: payload
                });
                clearTimeout(timeoutId);
                if (!res.ok) throw new Error('HTTP ' + res.status);
                const data = await res.json().catch(() => null);
                if (data && data.url) return data;
                if (attempt === 0) {
                    await new Promise(r => setTimeout(r, 800));
                    continue;
                }
                return data;
            } catch (err) {
                clearTimeout(timeoutId);
                if (attempt === 0) {
                    await new Promise(r => setTimeout(r, 800));
                    continue;
                }
                throw err;
            }
        }
        return null;
    }

    function handleOrderPhotoImgError(imgEl, fallbackUrl, noWo) {
        if (!imgEl) return;
        const step = imgEl.getAttribute('data-fb-step') || '0';
        if (step === '0' && fallbackUrl && imgEl.src !== fallbackUrl) {
            imgEl.setAttribute('data-fb-step', '1');
            imgEl.src = fallbackUrl;
            return;
        }
        const wrapper = document.getElementById('detailPhotoContainer');
        const badge = document.getElementById('photoStatusBadge');
        if (badge) {
            badge.innerText = 'Gagal Tampil';
            badge.className = 'text-[8px] text-amber-600 font-medium';
        }
        if (wrapper) {
            const origUrl = imgEl.getAttribute('data-orig-url') || fallbackUrl || '';
            const safeOrig = safeExternalUrl(origUrl);
            wrapper.innerHTML = `
                <div class="flex flex-col items-center gap-1.5 py-1.5">
                    <span class="text-[9px] text-slate-500">Gambar tidak dapat ditampilkan langsung di perangkat ini.</span>
                    <div class="flex items-center gap-2">
                        ${safeOrig ? `<a href="${escapeHtml(safeOrig)}" target="_blank" rel="noopener noreferrer" class="text-[9px] text-blue-600 hover:text-blue-800 font-semibold underline flex items-center gap-1"><i class="fa-solid fa-arrow-up-right-from-square"></i> Buka Foto Asli</a><span class="text-slate-300">|</span>` : ''}
                        <button type="button" onclick="fetchOrderPhotoFromDrive('${escapeJsAttr(noWo)}', true)" class="text-[9px] text-cyan-600 hover:underline font-bold flex items-center gap-1 cursor-pointer">
                            <i class="fa-solid fa-rotate-right"></i> Coba Muat Ulang
                        </button>
                    </div>
                </div>
            `;
        }
    }

    function renderPhotoHtml(url, no_wo, container, badge) {
        if (badge) {
            badge.innerText = 'Tersedia';
            badge.className = 'text-[8px] text-emerald-600 font-bold';
        }
        const safeUrl = safeExternalUrl(url) || (String(url || '').startsWith('data:image') ? String(url) : '');
        const isBase64 = safeUrl.startsWith('data:image');
        const driveId = (!isBase64 && typeof extractGoogleDriveFileId === 'function') ? extractGoogleDriveFileId(safeUrl) : '';
        const fallbackThumbUrl = driveId ? `https://drive.google.com/thumbnail?id=${driveId}&sz=w1200` : '';
        container.innerHTML = `
            <div class="flex flex-col items-center gap-1.5 w-full">
                <img src="${escapeHtml(safeUrl)}" alt="Foto ${escapeHtml(no_wo)}" referrerpolicy="no-referrer" data-fb-step="0" data-orig-url="${escapeHtml(safeUrl)}" onerror="handleOrderPhotoImgError(this, '${escapeJsAttr(fallbackThumbUrl)}', '${escapeJsAttr(no_wo)}')" class="max-h-48 max-w-full rounded border border-slate-200 object-contain shadow-xs cursor-zoom-in hover:opacity-95 transition-opacity" onclick="openImageViewer('${escapeJsAttr(safeUrl)}')">
                <div class="flex gap-2">
                    <button type="button" onclick="openImageViewer('${escapeJsAttr(safeUrl)}')" class="text-[9px] text-cyan-600 hover:text-cyan-800 font-semibold underline flex items-center gap-1 cursor-pointer">
                        <i class="fa-solid fa-magnifying-glass-plus"></i> Perbesar
                    </button>
                    ${!isBase64 ? `
                    <span class="text-slate-300">|</span>
                    <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="text-[9px] text-blue-600 hover:text-blue-800 font-semibold underline flex items-center gap-1">
                        <i class="fa-solid fa-arrow-up-right-from-square"></i> Buka Foto Asli
                    </a>` : ''}
                </div>
            </div>
        `;
    }

    async function fetchGasPhotoByWo(wo, timeoutMs = 15000) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch(`${GOOGLE_SCRIPT_URL}?no_wo=${encodeURIComponent(wo)}`, {
                method: 'GET',
                redirect: 'follow',
                cache: 'no-store',
                signal: controller.signal
            });
            clearTimeout(timeoutId);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return await res.json();
        } catch (err) {
            clearTimeout(timeoutId);
            throw err;
        }
    }

    async function fetchOrderPhotoFromDrive(no_wo, forceRefresh = false) {
        const container = document.getElementById('detailPhotoContainer');
        const badge = document.getElementById('photoStatusBadge');
        if (!container) return;

        const targetWo = String(no_wo || '').trim();
        const baseLookupWo = targetWo.replace(/-L\d+$/i, '');

        // 1. CEK CACHE LOKAL / data order (kecuali user klik Coba Muat Ulang)
        if (!forceRefresh) {
            const cache = getPhotoCache();
            const jobObj = (typeof getOrders === 'function') ? getOrders().find(j => j.no_wo === targetWo) : null;
            const cachedPhoto = cache[targetWo] || (jobObj && jobObj.foto_url ? jobObj.foto_url : null) || (targetWo.includes('-L') ? cache[baseLookupWo] : null);
            if (cachedPhoto) {
                renderPhotoHtml(cachedPhoto, targetWo, container, badge);
                return;
            }
        }

        if (!GOOGLE_SCRIPT_URL || !GOOGLE_SCRIPT_URL.startsWith('http')) {
            if (badge) { badge.innerText = 'Tidak Dikonfigurasi'; badge.className = 'text-[8px] text-slate-400 font-medium'; }
            container.innerHTML = `<span class="text-[9px] text-slate-400 italic">URL Google Apps Script belum dikonfigurasi.</span>`;
            return;
        }

        // Tampilkan indikator loading segera (termasuk saat tombol Coba Muat Ulang ditekan)
        if (badge) {
            badge.innerText = 'Memeriksa...';
            badge.className = 'text-[8px] text-slate-400 font-normal';
        }
        container.innerHTML = `
            <div class="flex items-center gap-2 text-slate-400 text-[10px]">
                <i class="fa-solid fa-circle-notch fa-spin text-cyan-600"></i>
                <span>Memeriksa lampiran foto...</span>
            </div>
        `;

        try {
            let data = null;
            let lastErr = null;
            for (let attempt = 0; attempt < 2; attempt++) {
                try {
                    data = await fetchGasPhotoByWo(targetWo, 15000);
                    lastErr = null;
                    break;
                } catch (attemptErr) {
                    lastErr = attemptErr;
                    if (attempt === 0) {
                        await new Promise(r => setTimeout(r, 800));
                    }
                }
            }
            if (lastErr) throw lastErr;

            // Jika tiket turunan (-L) dan belum ada foto baru, periksa tiket induknya
            if ((!data || !data.found) && baseLookupWo !== targetWo) {
                try {
                    const dataBase = await fetchGasPhotoByWo(baseLookupWo, 12000);
                    if (dataBase && dataBase.found) {
                        data = dataBase;
                    }
                } catch(e) {}
            }

            // Validasi Ketat: Pastikan respons yang dikembalikan server cocok dengan No WO yang diminta
            if (data && data.found && data.url && (data.no_wo === targetWo || data.no_wo === baseLookupWo)) {
                setPhotoCache(targetWo, data.url);
                renderPhotoHtml(data.url, targetWo, container, badge);
            } else {
                if (badge) {
                    badge.innerText = 'Tidak Ada';
                    badge.className = 'text-[8px] text-slate-400 font-medium';
                }
                container.innerHTML = `
                    <div class="flex flex-col items-center gap-1 py-1">
                        <span class="text-[9px] text-slate-400 italic">
                            <i class="fa-regular fa-image mr-1"></i> Foto belum tersimpan di Google Drive untuk order ini.
                        </span>
                        <button type="button" onclick="fetchOrderPhotoFromDrive('${escapeJsAttr(targetWo)}', true)" class="text-[9px] text-cyan-600 hover:underline font-bold mt-0.5 flex items-center gap-1 cursor-pointer">
                            <i class="fa-solid fa-rotate-right"></i> Cek Ulang
                        </button>
                    </div>
                `;
            }
        } catch (err) {
            console.warn("Gagal cek foto Drive:", err);
            if (badge) {
                badge.innerText = 'Gagal Muat';
                badge.className = 'text-[8px] text-amber-600 font-medium';
            }
            container.innerHTML = `
                <div class="flex flex-col items-center gap-1 py-1">
                    <span class="text-[9px] text-slate-500">
                        Foto tidak dapat dimuat (Waktu tunggu habis atau server sibuk).
                    </span>
                    <button type="button" onclick="fetchOrderPhotoFromDrive('${escapeJsAttr(targetWo)}', true)" class="text-[9px] text-cyan-600 hover:underline font-bold mt-1 flex items-center gap-1 cursor-pointer">
                        <i class="fa-solid fa-rotate-right"></i> Coba Muat Ulang
                    </button>
                </div>
            `;
        }
    }

    function openAdminEditJob(wo) {
        // Hapus filter status !== 'CANCELED' agar Admin bisa membuka form dan menghapus job CANCELED
        const job = getOrders().find(j => j.no_wo === wo);
        if(!job) return;
        const currentUser = JSON.parse(localStorage.getItem('lifting_user'));
        
        const m = getMasterData();
        let rawUnits = [];
        if (job.kategori === 'Crane Truck') rawUnits = m.unit_ct || [];
        else if (job.kategori === 'Big Crane') rawUnits = m.unit_big_crane || [];
        else rawUnits = m.unit_lowboy || [];

        // Unit yang berstatus INACTIVE / OFF disembunyikan dari pilihan validasi GL
        // GL wajib mengaktifkan kembali unit tersebut melalui bilah ketersediaan di atas
        const availableUnits = rawUnits.filter(u => {
            const st = getUnitStatus(u);
            return st.status === 'ACTIVE' || (job.unit && job.unit === u);
        });

        const unitOptions = availableUnits.map(u => `<option value="${u}" ${job.unit===u?'selected':''}>${u}</option>`).join('');

        // Mengambil daftar Group Leader (GL) langsung dari Manajemen Akun (users)
        const glList = getAccountGLs();
        if (job.gl && !glList.includes(job.gl)) glList.unshift(job.gl);
        const glOptions = glList.map(g => `<option value="${g}" ${job.gl===g?'selected':''}>${g}</option>`).join('');
        
        // Mengambil daftar Operator & Rigger langsung dari Manajemen Akun (users)
        const operatorsList = getAccountOperators();
        if (job.operator && !operatorsList.includes(job.operator)) operatorsList.unshift(job.operator);
        const opOptions = operatorsList.map(o => `<option value="${o}" ${job.operator===o?'selected':''}>${o}</option>`).join('');

        const riggersList = getAccountRiggers();
        if (job.rigger && !riggersList.includes(job.rigger)) riggersList.unshift(job.rigger);
        const rigOptions1 = riggersList.map(r => `<option value="${r}" ${job.rigger===r?'selected':''}>${r}</option>`).join('');
        const rigOptions2 = riggersList.map(r => `<option value="${r}" ${job.rigger2===r?'selected':''}>${r}</option>`).join('');

        let riggerHTML = '';
        if (job.kategori === 'Big Crane') {
            riggerHTML = `
                <div><label class="block text-[10px] font-bold text-slate-500 mb-0.5">Rigger 1 (Opsional)</label><select id="edit_rig" class="w-full border border-slate-300 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-cyan-500 bg-white"><option value="">-- Pilih --</option>${rigOptions1}</select></div>
                <div><label class="block text-[10px] font-bold text-slate-500 mb-0.5">Rigger 2 (Opsional)</label><select id="edit_rig2" class="w-full border border-slate-300 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-cyan-500 bg-white"><option value="">-- Pilih --</option>${rigOptions2}</select></div>
            `;
        } else {
             riggerHTML = `
                <div><label class="block text-[10px] font-bold text-slate-500 mb-0.5">Rigger (Opsional)</label><select id="edit_rig" class="w-full border border-slate-300 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-cyan-500 bg-white"><option value="">-- Pilih --</option>${rigOptions1}</select></div>
            `;
        }

        let aktualHtml = '';
        if (job.status === 'COMPLETED') {
            aktualHtml = `
                <hr class="my-2 border-slate-200">
                <div class="text-[9px] font-bold text-orange-500 tracking-wider mb-1 uppercase"><i class="fa-solid fa-user-shield mr-1"></i>Revisi Data Lapangan (MP)</div>
                <div class="grid grid-cols-3 gap-2">
                    <div><label class="block text-[10px] font-bold text-slate-500 mb-0.5">Mulai Aktual</label><input type="time" id="edit_start" value="${job.jam_start_aktual || ''}" class="w-full border border-slate-300 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-cyan-500"></div>
                    <div><label class="block text-[10px] font-bold text-slate-500 mb-0.5">Selesai Aktual</label><input type="time" id="edit_end" value="${job.jam_end_aktual || ''}" class="w-full border border-slate-300 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-cyan-500"></div>
                    <div><label class="block text-[10px] font-bold text-slate-500 mb-0.5">Durasi (Jam)</label><input type="number" step="0.01" id="edit_durasi_aktual" value="${job.durasi_aktual || ''}" class="w-full border border-slate-300 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-cyan-500"></div>
                </div>
                <div class="grid grid-cols-1 gap-2 mt-2">
                    <div><label class="block text-[10px] font-bold text-green-600 mb-0.5">Final Inspeksi</label><input type="time" id="edit_inspeksi" value="${job.final_inspeksi || ''}" class="w-full border border-green-300 bg-green-50 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-green-500"></div>
                    <div><label class="block text-[10px] font-bold text-red-500 mb-0.5">Alasan Telat</label><textarea id="edit_alasan_telat" class="w-full border border-red-300 bg-red-50 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-red-500 h-10">${job.alasan_telat || ''}</textarea></div>
                    <div><label class="block text-[10px] font-bold text-red-500 mb-0.5">Alasan Overtime</label><textarea id="edit_alasan_overtime" class="w-full border border-red-300 bg-red-50 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-red-500 h-10">${job.alasan_overtime || ''}</textarea></div>
                </div>
            `;
        }

        const curRole = String((currentUser && currentUser.role) || '').toUpperCase().trim();
        const jobStatusUpper = String(job.status || '').toUpperCase().trim();
        const canCancelJob = (curRole === 'ADMIN' || curRole === 'GL') && jobStatusUpper !== 'COMPLETED' && jobStatusUpper !== 'CANCELED';

        document.getElementById('editJobContent').innerHTML = `
            <form onsubmit="saveAdminEditJob(event, '${escapeJsAttr(wo)}')" class="space-y-2">
                <div class="bg-cyan-50 border border-cyan-100 p-2 rounded-sm mb-2 flex items-center justify-between">
                    <div>
                        <div class="text-[8px] text-cyan-600 font-bold uppercase">No WO & Perusahaan</div>
                        <div class="text-[11px] font-mono font-bold ${getWoColorClass(job)}">${job.no_wo} <span class="text-slate-500 font-sans font-normal text-[10px]">(${job.perusahaan || '-'})</span></div>
                    </div>
                    <div class="flex items-center gap-1">
                        <label class="text-[9px] font-bold text-slate-600">Warna WO:</label>
                        <select id="edit_wo_color" class="text-[9px] font-bold border border-slate-300 rounded px-1.5 py-0.5 bg-white cursor-pointer outline-none shadow-2xs">
                            <option value="biru" ${getCompanyWoColor(job) === 'biru' ? 'selected' : ''}>🔵 Biru</option>
                            <option value="merah" ${getCompanyWoColor(job) === 'merah' ? 'selected' : ''}>🔴 Merah</option>
                        </select>
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-2">
                    <div><label class="block text-[10px] font-bold text-slate-500 mb-0.5">Tgl Eksekusi</label><input type="date" id="edit_tgl" value="${job.tgl_pelaksanaan}" class="w-full border border-slate-300 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-cyan-500" required></div>
                    <div><label class="block text-[10px] font-bold text-slate-500 mb-0.5">Jam Eksekusi</label><input type="time" id="edit_jam" value="${job.jam_pelaksanaan || ''}" class="w-full border border-slate-300 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-cyan-500" ${job.kategori==='Crane Truck'?'required':''}></div>
                </div>
                ${job.kategori !== 'Big Crane' ? `
                <div class="grid grid-cols-2 gap-2">
                    <div><label class="block text-[10px] font-bold text-slate-500 mb-0.5">Lokasi Asal</label><input type="text" id="edit_lok_asal" value="${job.lokasi_angkat || ''}" oninput="this.value = this.value.toUpperCase()" class="w-full border border-slate-300 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-cyan-500" required></div>
                    <div><label class="block text-[10px] font-bold text-slate-500 mb-0.5">Lokasi Tujuan</label><input type="text" id="edit_lok_tujuan" value="${job.lokasi_tujuan || ''}" oninput="this.value = this.value.toUpperCase()" class="w-full border border-slate-300 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-cyan-500" required></div>
                </div>` : `
                <div>
                    <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Lokasi Kerja</label>
                    <input type="text" id="edit_lok_asal" value="${job.lokasi_angkat || ''}" oninput="this.value = this.value.toUpperCase()" class="w-full border border-slate-300 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-cyan-500" placeholder="Titik / area kerja..." required>
                </div>`}
                <div><label class="block text-[10px] font-bold text-slate-500 mb-0.5">Deskripsi / Beban</label><input type="text" id="edit_deskripsi" value="${job.deskripsi || ''}" class="w-full border border-slate-300 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-cyan-500" required></div>

                <hr class="my-2 border-slate-200">
                <div class="text-[9px] font-bold text-slate-400 tracking-wider mb-1">PENUGASAN (GL)</div>

                <div class="grid grid-cols-2 gap-2">
                    <div>
                        <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Group Leader *</label>
                        <select id="edit_gl" class="w-full border border-slate-300 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-cyan-500 bg-white" required><option value="">-- Pilih Group Leader --</option>${glOptions}</select>
                    </div>
                    <div>
                        <div class="flex items-center justify-between mb-0.5">
                            <label class="block text-[10px] font-bold text-slate-500">Unit *</label>
                            <span class="text-[8px] font-semibold text-amber-600 italic">Unit OFF disembunyikan</span>
                        </div>
                        <select id="edit_unit" class="w-full border border-slate-300 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-cyan-500 bg-white" required>
                            <option value="">-- Pilih Unit --</option>
                            ${unitOptions}
                        </select>
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-2 mt-2">
                    <div>
                        <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Operator (Opsional)</label>
                        <select id="edit_op" class="w-full border border-slate-300 rounded-sm px-1.5 py-1 text-xs focus:outline-none focus:border-cyan-500 bg-white"><option value="">-- Pilih --</option>${opOptions}</select>
                    </div>
                    ${riggerHTML}
                </div>
                
                ${aktualHtml}
                
                <div id="editJobFooterBtns" class="flex gap-1.5 mt-3 pt-2 border-t border-slate-200">
                    ${curRole === 'ADMIN' ? `<button type="button" id="btnEditJobHapus" onclick="confirmHapusOrder('${escapeJsAttr(job.no_wo)}')" class="bg-red-50 hover:bg-red-100 text-red-600 font-bold px-2.5 py-1.5 rounded-sm text-[11px] whitespace-nowrap transition-colors border-0 cursor-pointer" title="Hapus Order"><i class="fa-solid fa-trash"></i> Hapus</button>` : ''}
                    ${canCancelJob ? `<button type="button" id="btnEditJobCancel" onclick="initiateAdminCancelJob('${escapeJsAttr(job.no_wo)}')" title="Batalkan Job" class="bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 font-bold ${curRole === 'ADMIN' ? 'px-2.5' : 'px-3'} py-1.5 rounded-sm text-[11px] whitespace-nowrap transition-colors cursor-pointer"><i class="fa-solid fa-ban"></i> Cancel</button>` : ''}
                    <button type="submit" id="btnEditJobSave" class="flex-1 bg-[#0891b2] hover:bg-cyan-700 text-white font-bold py-1.5 px-2.5 rounded-sm text-[11px] whitespace-nowrap transition-colors shadow-sm cursor-pointer">${job.status === 'COMPLETED' ? 'Simpan Revisi' : 'Simpan & Validasi'}</button>
                </div>
            </form>
        `;
        document.getElementById('editJobModal').classList.remove('hidden');
    }

    async function saveAdminEditJob(e, wo) {
        e.preventDefault();
        let jobs = getOrders();
        // Hapus filter status !== 'CANCELED' agar indeks job canceled tetap ditemukan
        let idx = jobs.findIndex(j => j.no_wo === wo);
        if(idx === -1) return;

        const selectedGL = document.getElementById('edit_gl').value;
        const selectedUnit = document.getElementById('edit_unit').value;

        // Validasi: Cegah penugasan jika unit sedang Non-Aktif / OFF
        const unitSt = getUnitStatus(selectedUnit);
        if (selectedUnit && unitSt.status === 'INACTIVE') {
            return showToast(`Unit ${selectedUnit} berstatus Non-Aktif (${unitSt.reason || 'OFF'}). Aktifkan terlebih dahulu unit ini melalui kartu unit!`, 'error');
        }

        let prevStatus = jobs[idx].status;
        let prevOp = jobs[idx].operator;

        jobs[idx].tgl_pelaksanaan = document.getElementById('edit_tgl').value;
        jobs[idx].jam_pelaksanaan = document.getElementById('edit_jam').value;
        if(jobs[idx].kategori === 'Crane Truck' && jobs[idx].jam_pelaksanaan) {
            let h = parseInt(jobs[idx].jam_pelaksanaan.split(':')[0]);
            jobs[idx].shift = (h >= 5 && h < 17) ? 'Shift 1' : 'Shift 2';
        }
        
        if (jobs[idx].kategori !== 'Big Crane') {
            jobs[idx].lokasi_angkat = document.getElementById('edit_lok_asal').value;
            jobs[idx].lokasi_tujuan = document.getElementById('edit_lok_tujuan').value;
        } else {
            jobs[idx].lokasi_angkat = document.getElementById('edit_lok_asal') ? document.getElementById('edit_lok_asal').value : '';
            jobs[idx].lokasi_tujuan = '';
        }
        jobs[idx].deskripsi = document.getElementById('edit_deskripsi').value;
        
        const op = document.getElementById('edit_op').value;
        const rig = document.getElementById('edit_rig').value;
        const rig2 = document.getElementById('edit_rig2') ? document.getElementById('edit_rig2').value : '';
        
        jobs[idx].gl = selectedGL;
        jobs[idx].unit = selectedUnit;
        jobs[idx].operator = op;
        jobs[idx].rigger = rig;
        jobs[idx].rigger2 = rig2;

        // Simpan perubahan warna WO ke tabel company_status Supabase
        const chosenWoColor = document.getElementById('edit_wo_color')?.value;
        if (chosenWoColor && jobs[idx].perusahaan) {
            jobs[idx].warna_wo = chosenWoColor;
            await setCompanyWoColor(jobs[idx].perusahaan, chosenWoColor);
        }

        if (jobs[idx].status === 'COMPLETED') {
            jobs[idx].jam_start_aktual = document.getElementById('edit_start').value;
            jobs[idx].jam_end_aktual = document.getElementById('edit_end').value;
            jobs[idx].durasi_aktual = document.getElementById('edit_durasi_aktual').value;
            jobs[idx].final_inspeksi = document.getElementById('edit_inspeksi').value;
            jobs[idx].alasan_telat = document.getElementById('edit_alasan_telat').value;
            jobs[idx].alasan_overtime = document.getElementById('edit_alasan_overtime').value;
        }

        let isValidated = (selectedGL && selectedUnit);

        if (isValidated && (prevStatus === 'SCHEDULED' || prevStatus === 'UNSCHEDULED' || prevStatus === 'PENDING')) {
            jobs[idx].status = 'OPEN';
        }

        window.globalOrdersCache = jobs;
        saveOrders(jobs);

        // Validasi Admin/GL langsung kirim pembaruan ke tabel orders Supabase
        if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
            try {
                const cleanRow = sanitizeOrderForSupabase(jobs[idx]);
                if (supabaseClient) {
                    await supabaseClient.from('orders').update(cleanRow).eq('no_wo', wo);
                } else {
                    await fetch(`${SUPABASE_URL}/rest/v1/orders?no_wo=eq.${encodeURIComponent(wo)}`, {
                        method: 'PATCH',
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': SUPABASE_KEY,
                            'Authorization': `Bearer ${SUPABASE_KEY}`,
                            'Prefer': 'return=minimal'
                        },
                        body: JSON.stringify(cleanRow)
                    });
                }
            } catch (err) {
                console.warn('Gagal update order ke Supabase:', err);
            }
        }

        const editModal = document.getElementById('editJobModal');
        if (editModal) editModal.classList.add('hidden');
        showToast(`Order ${wo} berhasil diperbarui!`, 'success');
        updateNotificationBadge();
        renderApp(true);
    }

    function confirmHapusOrder(wo) {
        if (!wo) return;
        openCustomConfirm(
            'Hapus Order?',
            `Apakah Anda yakin ingin menghapus order ${wo} secara permanen dari sistem?`,
            async () => {
                let jobs = getOrders().filter(j => j.no_wo !== wo);
                window.globalOrdersCache = jobs;
                saveOrders(jobs);

                if (SUPABASE_KEY && !SUPABASE_KEY.includes('PASTE_KUNCI')) {
                    try {
                        if (supabaseClient) {
                            await supabaseClient.from('orders').delete().eq('no_wo', wo);
                        } else {
                            await fetch(`${SUPABASE_URL}/rest/v1/orders?no_wo=eq.${encodeURIComponent(wo)}`, {
                                method: 'DELETE',
                                headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
                            });
                        }
                    } catch (err) {
                        console.warn('Gagal hapus order di Supabase:', err);
                    }
                }

                const editModal = document.getElementById('editJobModal');
                if (editModal) editModal.classList.add('hidden');
                showToast(`Order ${wo} berhasil dihapus.`, 'success');
                updateNotificationBadge();
                renderApp(true);
            }
        );
    }

    function initiateAdminCancelJob(wo) {
        const curUser = JSON.parse(localStorage.getItem('lifting_user')) || {};
        const role = String(curUser.role || '').toUpperCase().trim();
        if (role !== 'ADMIN' && role !== 'GL') {
            return showToast('Akses ditolak. Hanya Admin atau GL yang dapat membatalkan job.', 'error');
        }
        const job = getOrders().find(j => j.no_wo === wo);
        if (!job) return;
        const statusUpper = String(job.status || '').toUpperCase().trim();
        if (statusUpper === 'COMPLETED') {
            return showToast('Job yang sudah COMPLETED tidak dapat dibatalkan.', 'error');
        }
        if (statusUpper === 'CANCELED') {
            return showToast('Job ini sudah berstatus CANCELED.', 'info');
        }
        initiateCancelJob(wo);

        // Prefill unit, operator, dan rigger dari pilihan di modal Edit jika belum terisi pada modal Cancel
        const pairMap = [
            ['edit_unit', 'cancel_unit'],
            ['edit_op', 'cancel_operator'],
            ['edit_rig', 'cancel_rigger'],
            ['edit_rig2', 'cancel_rigger2']
        ];
        pairMap.forEach(([srcId, dstId]) => {
            const srcEl = document.getElementById(srcId);
            const dstEl = document.getElementById(dstId);
            if (srcEl && dstEl && srcEl.value && !dstEl.value) {
                dstEl.value = srcEl.value;
            }
        });
    }

