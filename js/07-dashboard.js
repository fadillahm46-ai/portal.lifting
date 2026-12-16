    function getDashboardView() {
        let jobs = getOrders();
        
        const defaultWeek = getWeekRangeSundayToSaturday();
        let tglMulai = document.getElementById('dash_tgl_mulai') ? document.getElementById('dash_tgl_mulai').value : defaultWeek.start;
        let tglSelesai = document.getElementById('dash_tgl_selesai') ? document.getElementById('dash_tgl_selesai').value : defaultWeek.end;
        
        let dashShift = document.getElementById('dash_shift') ? document.getElementById('dash_shift').value : 'ALL';
        let dashUnit = document.getElementById('dash_unit') ? document.getElementById('dash_unit').value : 'ALL';

        let filteredJobs = jobs.filter(j => {
            const opDate = getJobOperationalDate(j);
            return opDate >= tglMulai && opDate <= tglSelesai;
        });
        if (dashShift !== 'ALL') filteredJobs = filteredJobs.filter(j => getJobOperationalShift(j) === dashShift);
        if (dashUnit !== 'ALL') filteredJobs = filteredJobs.filter(j => j.kategori === dashUnit);

        let cntOrder = filteredJobs.length;
        let cntProg = filteredJobs.filter(j => j.status === 'ON PROGRESS').length;
        let cntPend = filteredJobs.filter(j => j.status === 'PENDING').length; 
        let cntDone = filteredJobs.filter(j => j.status === 'COMPLETED').length;
        let cntCancel = filteredJobs.filter(j => j.status === 'CANCELED').length;

        let cntCT = filteredJobs.filter(j => j.kategori === 'Crane Truck').length; 
        let cntBC = filteredJobs.filter(j => j.kategori === 'Big Crane').length; 
        let cntLB = filteredJobs.filter(j => j.kategori === 'Lowboy').length;
        let totalUnits = cntCT + cntBC + cntLB || 1; 

        let pctCT = Math.round((cntCT / totalUnits) * 100) || 0; 
        let pctBC = Math.round((cntBC / totalUnits) * 100) || 0; 
        let pctLB = Math.round((cntLB / totalUnits) * 100) || 0;
        let degCT = (pctCT / 100) * 360; let degBC = degCT + ((pctBC / 100) * 360);
        
        let pieStyle = `background: conic-gradient(#0d9488 0deg ${degCT}deg, #4ade80 ${degCT}deg ${degBC}deg, #a7f3d0 ${degBC}deg 360deg);`;

        return `
        <div id="dashboardCaptureArea" class="w-full space-y-3.5 relative z-10">
            <!-- Header Simetris: Kiri Judul, Sync & Download, Kanan Filter Terpadu -->
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5">
                <div class="flex items-center gap-2.5 flex-wrap">
                    <h2 class="text-base sm:text-lg font-black text-slate-800 shrink-0 flex items-center gap-2 uppercase">
                        <i class="fa-solid fa-chart-pie text-cyan-600"></i> DASHBOARD ANALYTICS
                    </h2>
                    <button onclick="fetchFromSupabase(true)" class="dashboard-no-export bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-600 font-bold px-2.5 py-1 rounded-md text-[10px] flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer">
                        <i class="fa-solid fa-rotate"></i> Refresh Sync
                    </button>
                    <button id="btnDownloadKPI" onclick="downloadDashboardForPPT()" class="dashboard-no-export bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1 rounded-md text-[10px] flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer" title="Download Screenshot HD untuk Presentasi Slide PPT">
                        <i class="fa-solid fa-file-powerpoint"></i> Download KPI (PPT)
                    </button>
                </div>
                
                <div class="flex items-center text-xs sm:text-[13px] gap-2 flex-wrap">
                    <!-- Filter Rentang Tanggal Bentuk Pill: Dari & Ke -->
                    <div class="flex items-center bg-white border border-slate-200 rounded-full px-3.5 py-1.5 shadow-2xs shrink-0">
                        <span class="text-xs text-slate-500 font-bold mr-1.5 select-none">Dari:</span>
                        <input type="date" id="dash_tgl_mulai" class="bg-transparent text-slate-800 font-bold focus:outline-none text-xs cursor-pointer" value="${tglMulai}" onchange="onDateFilterChange('dash_tgl_mulai', false)">
                    </div>
                    <div class="flex items-center bg-white border border-slate-200 rounded-full px-3.5 py-1.5 shadow-2xs shrink-0">
                        <span class="text-xs text-slate-500 font-bold mr-1.5 select-none">Ke:</span>
                        <input type="date" id="dash_tgl_selesai" class="bg-transparent text-slate-800 font-bold focus:outline-none text-xs cursor-pointer" value="${tglSelesai}" onchange="onDateFilterChange('dash_tgl_selesai', false)">
                    </div>
                    <button type="button" onclick="resetDashFilter()" class="dashboard-no-export w-8 h-8 rounded-full bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors shadow-2xs shrink-0 cursor-pointer" title="Reset Filter Tanggal">
                        <i class="fa-solid fa-rotate-left text-xs"></i>
                    </button>
                    
                    <div class="flex items-center">
                        <select id="dash_shift" class="bg-white border border-slate-200 rounded-full px-3.5 py-1.5 text-slate-800 font-bold focus:outline-none cursor-pointer shadow-2xs text-xs" onchange="renderApp(true)">
                            <option value="ALL" ${dashShift==='ALL'?'selected':''}>All Shift</option>
                            <option value="Shift 1" ${dashShift==='Shift 1'?'selected':''}>Shift 1</option>
                            <option value="Shift 2" ${dashShift==='Shift 2'?'selected':''}>Shift 2</option>
                        </select>
                    </div>
                    
                    <div class="flex items-center">
                        <select id="dash_unit" class="bg-white border border-slate-200 rounded-full px-3.5 py-1.5 text-slate-800 font-bold focus:outline-none cursor-pointer shadow-2xs text-xs" onchange="renderApp(true)">
                            <option value="ALL" ${dashUnit==='ALL'?'selected':''}>Semua Armada</option>
                            <option value="Crane Truck" ${dashUnit==='Crane Truck'?'selected':''}>Crane Truck</option>
                            <option value="Big Crane" ${dashUnit==='Big Crane'?'selected':''}>Big Crane</option>
                            <option value="Lowboy" ${dashUnit==='Lowboy'?'selected':''}>Lowboy</option>
                        </select>
                    </div>
                </div>
            </div>

            <!-- Baris 5 Kartu Status Simetris (Total Order Memanjang di Atas pada HP) -->
            <div class="grid grid-cols-2 sm:grid-cols-5 gap-3.5 relative z-0">
                <!-- TOTAL ORDER: Memanjang penuh 2 kolom di baris paling atas pada mode HP -->
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-4 shadow-sm relative overflow-hidden flex flex-col justify-start col-span-2 sm:col-span-1">
                    <div class="text-[11px] sm:text-xs font-black text-slate-500 uppercase tracking-widest mb-1 relative z-10">Total Order</div>
                    <div class="text-3xl sm:text-4xl font-black text-slate-800 relative z-10 leading-none">${cntOrder}</div>
                    <i class="fa-solid fa-file-invoice absolute -bottom-3 -right-2 text-6xl text-slate-300 opacity-20 rotate-[-10deg]"></i>
                </div>
                <!-- ON PROGRESS -->
                <div class="bg-blue-50 border border-blue-100 rounded-xl p-4 shadow-sm relative overflow-hidden flex flex-col justify-start">
                    <div class="text-[11px] sm:text-xs font-black text-blue-600 uppercase tracking-widest mb-1 relative z-10">ON PROGRESS</div>
                    <div class="text-3xl sm:text-4xl font-black text-blue-700 relative z-10 leading-none">${cntProg}</div>
                    <i class="fa-solid fa-arrows-rotate absolute -bottom-3 -right-2 text-6xl text-blue-500 opacity-10"></i>
                </div>
                <!-- PENDING -->
                <div class="bg-orange-50 border border-orange-100 rounded-xl p-4 shadow-sm relative overflow-hidden flex flex-col justify-start">
                    <div class="text-[11px] sm:text-xs font-black text-orange-600 uppercase tracking-widest mb-1 relative z-10">PENDING</div>
                    <div class="text-3xl sm:text-4xl font-black text-orange-700 relative z-10 leading-none">${cntPend}</div>
                    <i class="fa-solid fa-clock absolute -bottom-3 -right-2 text-6xl text-orange-500 opacity-10"></i>
                </div>
                <!-- COMPLETED -->
                <div class="bg-emerald-50 border border-emerald-100 rounded-xl p-4 shadow-sm relative overflow-hidden flex flex-col justify-start">
                    <div class="text-[11px] sm:text-xs font-black text-emerald-600 uppercase tracking-widest mb-1 relative z-10">COMPLETED</div>
                    <div class="text-3xl sm:text-4xl font-black text-emerald-700 relative z-10 leading-none">${cntDone}</div>
                    <i class="fa-solid fa-circle-check absolute -bottom-3 -right-2 text-6xl text-emerald-500 opacity-10"></i>
                </div>
                <!-- CANCELED: Ukuran 1 kolom (sama dengan ON PROGRESS, PENDING, COMPLETED) -->
                <div class="bg-red-50 border border-red-100 rounded-xl p-4 shadow-sm relative overflow-hidden flex flex-col justify-start">
                    <div class="text-[11px] sm:text-xs font-black text-red-600 uppercase tracking-widest mb-1 relative z-10">CANCELED</div>
                    <div class="text-3xl sm:text-4xl font-black text-red-700 relative z-10 leading-none">${cntCancel}</div>
                    <i class="fa-solid fa-xmark absolute -bottom-3 -right-2 text-6xl text-red-500 opacity-10"></i>
                </div>
            </div>

            <!-- Kartu Data Perusahaan & Dept Plant Sejajar & Simetris (Teks Jauh Lebih Besar & Kontras) -->
            <div class="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm">
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <!-- Kolom 1: Donut Chart -->
                    <div class="lg:col-span-4 xl:col-span-3 flex flex-col items-center justify-start">
                        <h3 class="text-sm sm:text-base font-black text-slate-800 mb-3 w-full text-left uppercase">DATA PERUSAHAAN</h3>
                        <div class="relative h-52 w-52 sm:h-60 sm:w-60 flex items-center justify-center my-auto">
                            <canvas id="companyDonutChart"></canvas>
                        </div>
                    </div>
                    
                    <!-- Kolom 2 & 3: Rincian Perusahaan & Dept Plant Sejajar (50% / 50%) -->
                    <div class="lg:col-span-8 xl:col-span-9 grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                        <!-- Rincian Perusahaan -->
                        <div class="flex flex-col justify-start">
                            <div class="grid grid-cols-12 text-[11px] sm:text-xs font-black text-slate-500 uppercase border-b-2 border-slate-200 pb-2 mb-2 select-none tracking-wider">
                                <span class="col-span-4 text-left">PERUSAHAAN</span>
                                <span class="col-span-2 text-center">PERSENTASE</span>
                                <span class="col-span-3 text-right">TOTAL JAM</span>
                                <span class="col-span-3 text-right">TOTAL ORDER</span>
                            </div>
                            <div class="flex flex-col gap-1 hide-scrollbar overflow-y-auto max-h-80" id="legendCompanyContainer"></div>
                        </div>
                        
                        <!-- Rincian Dept Plant Bergaris Pemisah Sejajar -->
                        <div class="md:border-l-2 border-slate-100 md:pl-6 flex flex-col justify-start">
                            <div class="grid grid-cols-12 text-[11px] sm:text-xs font-black text-slate-500 uppercase border-b-2 border-slate-200 pb-2 mb-2 select-none tracking-wider">
                                <span class="col-span-4 text-left text-blue-600 font-black">DEPT PLANT</span>
                                <span class="col-span-2 text-center">PERSENTASE</span>
                                <span class="col-span-3 text-right">TOTAL JAM</span>
                                <span class="col-span-3 text-right">TOTAL ORDER</span>
                            </div>
                            <div class="flex flex-col gap-1 hide-scrollbar overflow-y-auto max-h-80">
                                ${(() => {
                                    let plantStats = {};
                                    filteredJobs.forEach(j => {
                                        if((j.departemen || '').toUpperCase() === 'PLANT') {
                                            let sec = j.section || 'N/A';
                                            if(!plantStats[sec]) plantStats[sec] = { count: 0, hours: 0 };
                                            plantStats[sec].count++;
                                            if(j.status === 'COMPLETED' && j.durasi_aktual) plantStats[sec].hours += parseFloat(j.durasi_aktual);
                                        }
                                    });
                                    let plantArray = Object.entries(plantStats).sort((a,b) => b[1].count - a[1].count);
                                    if(plantArray.length === 0) return '<div class="text-xs sm:text-[13px] text-slate-400 italic py-3">Tidak ada order dari Dept Plant hari ini.</div>';
                                    let totalPlantJobs = plantArray.reduce((sum, item) => sum + item[1].count, 0) || 1;
                                    return plantArray.map(item => {
                                        let pct = Math.round((item[1].count / totalPlantJobs) * 100);
                                        return `
                                        <div class="grid grid-cols-12 text-xs sm:text-[13px] items-center py-1.5 border-b border-slate-100 hover:bg-slate-50/90 transition-colors">
                                            <div class="col-span-4 font-black text-slate-800 truncate pr-1" title="${item[0]}">${item[0]}</div>
                                            <div class="col-span-2 text-slate-600 text-center font-extrabold">${pct}%</div>
                                            <div class="col-span-3 text-slate-800 font-black text-right pr-1">${item[1].hours.toFixed(1)}J</div>
                                            <div class="col-span-3 text-slate-800 font-black text-right">${item[1].count} Job</div>
                                        </div>`;
                                    }).join('');
                                })()}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Baris 2 Grafik Berdampingan 50% / 50% -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                <div class="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm flex flex-col">
                    <h3 class="text-sm sm:text-base font-black text-slate-800 mb-3 uppercase">WEEKLY TREND ORDER (VS MINGGU LALU)</h3>
                    <div class="relative h-60 w-full"><canvas id="lineChart"></canvas></div>
                </div>
                <div class="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm flex flex-col">
                    <h3 class="text-sm sm:text-base font-black text-slate-800 mb-3 uppercase">DEPARTEMENT ORDER</h3>
                    <div class="relative h-60 w-full"><canvas id="deptOrderChart"></canvas></div>
                </div>
            </div>

            <!-- Baris Distribusi Unit & Scheduled (> 4 JAM) vs Unscheduled (< 4 JAM) -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                <div class="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-center justify-center gap-6">
                    <div class="w-full sm:w-auto">
                        <h3 class="text-sm sm:text-base font-black text-slate-800 mb-3 text-center sm:text-left uppercase">DISTRIBUSI & TOTAL UNIT</h3>
                        ${totalUnits > 1 ? `
                        <div class="w-28 h-28 sm:w-32 sm:h-32 rounded-full shadow-inner mx-auto sm:mx-0" style="${pieStyle}"></div>
                    </div>
                    <div class="w-full sm:w-auto flex-1 space-y-2.5 text-xs sm:text-sm font-semibold text-slate-600">
                        <div class="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                            <div class="flex items-center gap-2">
                                <div class="w-3.5 h-3.5 rounded-sm bg-[#0d9488]"></div>
                                <span class="font-bold text-slate-700">Crane Truck</span>
                            </div>
                            <span class="text-slate-800 font-black">${pctCT}% <span class="text-slate-400 font-medium">(${cntCT} Order)</span></span>
                        </div>
                        <div class="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                            <div class="flex items-center gap-2">
                                <div class="w-3.5 h-3.5 rounded-sm bg-[#4ade80]"></div>
                                <span class="font-bold text-slate-700">Big Crane</span>
                            </div>
                            <span class="text-slate-800 font-black">${pctBC}% <span class="text-slate-400 font-medium">(${cntBC} Order)</span></span>
                        </div>
                        <div class="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                            <div class="flex items-center gap-2">
                                <div class="w-3.5 h-3.5 rounded-sm bg-[#a7f3d0]"></div>
                                <span class="font-bold text-slate-700">Lowboy</span>
                            </div>
                            <span class="text-slate-800 font-black">${pctLB}% <span class="text-slate-400 font-medium">(${cntLB} Order)</span></span>
                        </div>
                    </div>
                    ` : `<div class="text-xs text-slate-400 italic my-auto mx-auto">Data kosong</div></div>`}
                </div>
                
                <div class="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm flex flex-col">
                    <h3 class="text-sm sm:text-base font-black text-slate-800 mb-3 uppercase">SCHEDULED (> 4 JAM) VS UNSCHEDULED (< 4 JAM)</h3>
                    <div class="relative h-48 w-full"><canvas id="schedChart"></canvas></div>
                </div>
            </div>

            <!-- Baris Event by Planning Accuracy (Stacked Bar) + Tabel Event & Duration by Delay Time -->
            <div class="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm">
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <!-- Kolom Kiri: Grafik Batang Vertikal 100% Stacked -->
                    <div class="lg:col-span-5 flex flex-col">
                        <h3 class="text-sm sm:text-base font-black text-slate-800 mb-3 uppercase text-center sm:text-left">EVENT BY PLANNING ACCURACY</h3>
                        <div class="relative h-72 sm:h-80 w-full">
                            <canvas id="planningAccuracyChart"></canvas>
                        </div>
                    </div>

                    <!-- Kolom Kanan: Tabel Event by Delay Time & Duration by Delay Time -->
                    <div class="lg:col-span-7 flex flex-col gap-5">
                        <!-- Tabel 1: EVENT BY DELAY TIME -->
                        <div>
                            <h3 class="text-sm sm:text-base font-black text-slate-800 mb-2 uppercase border-b-2 border-cyan-700 inline-block pb-0.5">EVENT BY DELAY TIME</h3>
                            <div class="overflow-x-auto">
                                <table class="w-full text-xs sm:text-[13px] border-collapse">
                                    <thead>
                                        <tr class="border-y-2 border-cyan-800 bg-slate-50 text-slate-800 font-black uppercase text-[11px] sm:text-xs">
                                            <th class="py-1.5 px-2 text-left">CATEGORY</th>
                                            <th class="py-1.5 px-2 text-center">WEEKLY</th>
                                            <th class="py-1.5 px-2 text-center">MTD</th>
                                            <th class="py-1.5 px-2 text-center">%WEEKLY</th>
                                            <th class="py-1.5 px-2 text-center">%MTD</th>
                                        </tr>
                                    </thead>
                                    <tbody id="eventByDelayBody" class="divide-y divide-slate-100 font-semibold text-slate-700"></tbody>
                                </table>
                            </div>
                        </div>

                        <!-- Tabel 2: DURATION BY DELAY TIME -->
                        <div>
                            <h3 class="text-sm sm:text-base font-black text-slate-800 mb-2 uppercase border-b-2 border-cyan-700 inline-block pb-0.5">DURATION BY DELAY TIME</h3>
                            <div class="overflow-x-auto">
                                <table class="w-full text-xs sm:text-[13px] border-collapse">
                                    <thead>
                                        <tr class="border-y-2 border-cyan-800 bg-slate-50 text-slate-800 font-black uppercase text-[11px] sm:text-xs">
                                            <th class="py-1.5 px-2 text-left">CATEGORY</th>
                                            <th class="py-1.5 px-2 text-center">WEEKLY</th>
                                            <th class="py-1.5 px-2 text-center">MTD</th>
                                            <th class="py-1.5 px-2 text-center">VALUE</th>
                                        </tr>
                                    </thead>
                                    <tbody id="durationByDelayBody" class="divide-y divide-slate-100 font-semibold text-slate-700"></tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Baris Performa Rigger Full Width -->
            <div class="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm flex flex-col w-full">
                <h3 class="text-sm sm:text-base font-black text-slate-800 mb-3 uppercase">PERFORMA RIGGER (TOTAL JAM KERJA)</h3>
                <!-- Kontainer disetel ke h-80 sm:h-96 (320px–384px) agar grafik tegak proporsional dan tidak gepeng -->
                <div class="relative h-80 sm:h-96 w-full"><canvas id="riggerChart"></canvas></div>
            </div>
            
        </div>`;
    }

    function initDashboardCharts() {
        if(!document.getElementById('lineChart') || !document.getElementById('deptOrderChart') || typeof Chart === 'undefined') return;
        
        let allJobs = getOrders();
        const defaultWeek = getWeekRangeSundayToSaturday();
        let dashTglMulai = document.getElementById('dash_tgl_mulai')?.value || defaultWeek.start;
        let dashTglSelesai = document.getElementById('dash_tgl_selesai')?.value || defaultWeek.end;
        let dashShift = document.getElementById('dash_shift')?.value || 'ALL';
        let dashUnit = document.getElementById('dash_unit')?.value || 'ALL';

        if (dashShift !== 'ALL') allJobs = allJobs.filter(j => getJobOperationalShift(j) === dashShift);
        if (dashUnit !== 'ALL') allJobs = allJobs.filter(j => j.kategori === dashUnit);

        let filteredJobsRange = allJobs.filter(j => {
            const opDate = getJobOperationalDate(j);
            return opDate >= dashTglMulai && opDate <= dashTglSelesai;
        });

        const pad = n => String(n).padStart(2, '0');
        const fmt = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;

        let refDate = new Date(dashTglMulai + 'T00:00:00');
        let mtdStartStr = refDate.getFullYear() + '-' + pad(refDate.getMonth()+1) + '-01';
        let mtdJobs = allJobs.filter(j => {
            const opDate = getJobOperationalDate(j);
            return opDate >= mtdStartStr && opDate <= dashTglSelesai;
        });
        
        let sundayThisWeek = new Date(refDate); 
        sundayThisWeek.setDate(refDate.getDate() - refDate.getDay());
        let lastWeekSun = new Date(sundayThisWeek); lastWeekSun.setDate(lastWeekSun.getDate() - 7);
        let lastWeekSat = new Date(sundayThisWeek); lastWeekSat.setDate(lastWeekSat.getDate() - 1);
        
        let lwStartStr = fmt(lastWeekSun);
        let lwEndStr = fmt(lastWeekSat);
        let lwJobs = allJobs.filter(j => {
            const opDate = getJobOperationalDate(j);
            return opDate >= lwStartStr && opDate <= lwEndStr;
        });

        function calcDeptCats(jobArray) {
            let ppaPlant=0, ppaNonPlant=0, nonPpa=0;
            jobArray.forEach(j => {
                let p = (j.perusahaan||'').toUpperCase(); let d = (j.departemen||'').toUpperCase();
                if(p.includes('PPA')) { if(d === 'PLANT') ppaPlant++; else ppaNonPlant++; } 
                else { nonPpa++; }
            });
            let total = ppaPlant + ppaNonPlant + nonPpa;
            if(total === 0) return [0,0,0];
            return [ (ppaPlant/total*100).toFixed(1), (ppaNonPlant/total*100).toFixed(1), (nonPpa/total*100).toFixed(1) ];
        }

        let mtdData = calcDeptCats(mtdJobs);
        let lwData = calcDeptCats(lwJobs);

        if(window.dashDeptChart) window.dashDeptChart.destroy();
        const ctxDept = document.getElementById('deptOrderChart').getContext('2d');
        window.dashDeptChart = new Chart(ctxDept, {
            type: 'bar',
            data: {
                labels: ['MTD', 'Last Week'],
                datasets: [
                    { label: 'Plant PPA', data: [mtdData[0], lwData[0]], backgroundColor: '#3b82f6', borderRadius: 4 }, 
                    { label: 'Non Plant PPA', data: [mtdData[1], lwData[1]], backgroundColor: '#93c5fd', borderRadius: 4 },
                    { label: 'Non PPA', data: [mtdData[2], lwData[2]], backgroundColor: '#fb923c', borderRadius: 4 }
                ]
            },
            options: {
                animation: false,
                indexAxis: 'y', responsive: true, maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom', labels: { font: { size: 12, weight: 'bold', family: "'Inter', sans-serif" }, usePointStyle: true, boxWidth: 10 } }, tooltip: { callbacks: { label: function(context) { return context.dataset.label + ': ' + context.parsed.x + '%'; } } } },
                scales: { x: { stacked: true, max: 100, ticks: { font: { size: 11, weight: 'bold' }, callback: function(value){return value+"%"} }, grid: { color: '#f1f5f9' } }, y: { stacked: true, ticks: { font: { size: 12, weight: 'bold' } }, grid: { display: false } } }
            }
        });

        let dataThisWeek = []; let dataLastWeek = []; let labels = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        for(let i=0; i<7; i++) {
            let dThis = new Date(sundayThisWeek); dThis.setDate(dThis.getDate() + i); let strThis = dThis.getFullYear() + '-' + String(dThis.getMonth()+1).padStart(2,'0') + '-' + String(dThis.getDate()).padStart(2,'0');
            let dLast = new Date(sundayThisWeek); dLast.setDate(dLast.getDate() - 7 + i); let strLast = dLast.getFullYear() + '-' + String(dLast.getMonth()+1).padStart(2,'0') + '-' + String(dLast.getDate()).padStart(2,'0');
            dataThisWeek.push(allJobs.filter(j => getJobOperationalDate(j) === strThis).length); dataLastWeek.push(allJobs.filter(j => getJobOperationalDate(j) === strLast).length);
        }

        if(window.dashLineChart) window.dashLineChart.destroy();
        const ctxLine = document.getElementById('lineChart').getContext('2d');
        window.dashLineChart = new Chart(ctxLine, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    { label: 'Minggu Ini', data: dataThisWeek, borderColor: '#0891b2', backgroundColor: 'rgba(8, 145, 178, 0.1)', tension: 0.4, fill: true, borderWidth: 2.5, pointBackgroundColor: '#fff', pointBorderColor: '#0891b2', pointBorderWidth: 2.5, pointRadius: 4 },
                    { label: 'Minggu Lalu', data: dataLastWeek, borderColor: '#94a3b8', borderDash: [5, 5], tension: 0.4, fill: false, borderWidth: 2, pointRadius: 0 }
                ]
            },
            options: {
                animation: false,
                responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
                plugins: { legend: { labels: { font: { size: 12, weight: 'bold', family: "'Inter', sans-serif" }, usePointStyle: true, boxWidth: 10 } } },
                scales: { y: { beginAtZero: true, ticks: { stepSize: 1, font: { size: 11, weight: 'bold' } }, grid: { color: '#f1f5f9' } }, x: { ticks: { font: { size: 11, weight: 'bold' } }, grid: { display: false } } }
            }
        });
        
        if(document.getElementById('schedChart')) {
            let schedCount = 0; let unschedCount = 0;
            filteredJobsRange.forEach(j => {
                let isUnscheduled = false;
                let reqDate = new Date(j.tgl_pelaksanaan + 'T00:00:00');
                let createDate = new Date(j.timestamp);
                createDate.setHours(0,0,0,0);
                if (j.kategori === 'Big Crane') {
                    if (!isNaN(reqDate) && !isNaN(createDate)) {
                        if ((reqDate - createDate) / 86400000 < 3) isUnscheduled = true;
                    } else if (j.status === 'UNSCHEDULED') {
                        isUnscheduled = true;
                    }
                } else {
                    if (j.jam_pelaksanaan) {
                        let reqTime = new Date(j.tgl_pelaksanaan + 'T' + j.jam_pelaksanaan + ':00');
                        let createTime = new Date(j.timestamp);
                        if (!isNaN(reqTime) && !isNaN(createTime)) {
                            if ((reqTime - createTime) / 3600000 < 4) isUnscheduled = true;
                        } else if (j.status === 'UNSCHEDULED') {
                            isUnscheduled = true;
                        }
                    } else {
                        if (!isNaN(reqDate) && !isNaN(createDate)) {
                            if ((reqDate - createDate) / 86400000 < 1) isUnscheduled = true;
                        } else if (j.status === 'UNSCHEDULED') {
                            isUnscheduled = true;
                        }
                    }
                }
                if (isUnscheduled) unschedCount++; else schedCount++;
            });

            if(window.dashSchedChart) window.dashSchedChart.destroy();
            const ctxSched = document.getElementById('schedChart').getContext('2d');
            window.dashSchedChart = new Chart(ctxSched, {
                type: 'bar',
                data: { labels: ['SCH (> 4 JAM)', 'UNSCH (< 4 JAM)'], datasets: [{ data: [schedCount, unschedCount], backgroundColor: ['#10b981', '#f43f5e'], borderRadius: 4 }] },
                options: {
                    animation: false,
                    indexAxis: 'y',
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    return context.label + ': ' + context.parsed.x + ' Order';
                                }
                            }
                        }
                    },
                    scales: {
                        x: { beginAtZero: true, ticks: { stepSize: 1, font: { size: 11, weight: 'bold' } }, grid: { color: '#f1f5f9' } },
                        y: { ticks: { font: { size: 11, weight: 'bold' } }, grid: { display: false } }
                    }
                }
            });
        }

        // Kalkulasi & Render EVENT BY DELAY TIME, DURATION BY DELAY TIME, dan Grafik EVENT BY PLANNING ACCURACY
        if (document.getElementById('planningAccuracyChart') || document.getElementById('eventByDelayBody')) {
            const parseTimeToMin = (timeStr) => {
                if (!timeStr) return null;
                const m = String(timeStr).trim().match(/^(\d{1,2}):(\d{2})/);
                if (!m) return null;
                const h = parseInt(m[1], 10);
                const min = parseInt(m[2], 10);
                if (isNaN(h) || isNaN(min) || h < 0 || h > 23 || min < 0 || min > 59) return null;
                return h * 60 + min;
            };

            const formatMinHHMM = (totalMinutes, showSign = false) => {
                const rounded = Math.round(totalMinutes || 0);
                const sign = rounded < 0 ? '-' : (showSign && rounded > 0 ? '+' : '');
                const absMin = Math.abs(rounded);
                const h = Math.floor(absMin / 60);
                const m = absMin % 60;
                return `${sign}${h}:${String(m).padStart(2, '0')}`;
            };

            const calcDelayMetrics = (jobArray) => {
                let noDelay = 0, under1h = 0, byCt = 0;
                let noDelayAbsMin = 0, under1hMin = 0, byCtMin = 0, netSignedMin = 0;

                jobArray.forEach(j => {
                    if (j.status === 'CANCELED') return;
                    const targetMin = parseTimeToMin(j.jam_pelaksanaan);
                    const actualMin = parseTimeToMin(j.jam_start_aktual);
                    if (targetMin === null || actualMin === null) return;

                    let diff = actualMin - targetMin;
                    if (diff < -720) diff += 1440;
                    if (diff > 720) diff -= 1440;

                    netSignedMin += diff;

                    if (diff <= 0) {
                        noDelay++;
                        noDelayAbsMin += Math.abs(diff);
                    } else if (diff < 60) {
                        under1h++;
                        under1hMin += diff;
                    } else {
                        byCt++;
                        byCtMin += diff;
                    }
                });

                const total = noDelay + under1h + byCt;
                return {
                    noDelay, under1h, byCt, total,
                    pctNoDelay: total > 0 ? (noDelay / total) * 100 : 0,
                    pctUnder1h: total > 0 ? (under1h / total) * 100 : 0,
                    pctByCt: total > 0 ? (byCt / total) * 100 : 0,
                    noDelayAbsMin, under1hMin, byCtMin, netSignedMin,
                    avgNetMin: total > 0 ? (netSignedMin / total) : 0
                };
            };

            const wDelay = calcDelayMetrics(filteredJobsRange);
            const mDelay = calcDelayMetrics(mtdJobs);

            const eventBodyEl = document.getElementById('eventByDelayBody');
            if (eventBodyEl) {
                eventBodyEl.innerHTML = `
                    <tr class="hover:bg-slate-50 transition-colors">
                        <td class="py-1.5 px-2 font-bold text-slate-800 whitespace-nowrap"><span class="inline-block w-2.5 h-2.5 rounded-sm bg-[#00a651] mr-1.5 align-middle"></span>NO DELAY</td>
                        <td class="py-1.5 px-2 text-center font-bold text-slate-800">${wDelay.noDelay}</td>
                        <td class="py-1.5 px-2 text-center font-bold text-slate-800">${mDelay.noDelay}</td>
                        <td class="py-1.5 px-2 text-center font-bold text-emerald-700">${wDelay.pctNoDelay.toFixed(1)}%</td>
                        <td class="py-1.5 px-2 text-center font-bold text-emerald-700">${mDelay.pctNoDelay.toFixed(1)}%</td>
                    </tr>
                    <tr class="hover:bg-slate-50 transition-colors">
                        <td class="py-1.5 px-2 font-bold text-slate-800 whitespace-nowrap"><span class="inline-block w-2.5 h-2.5 rounded-sm bg-[#e6782e] mr-1.5 align-middle"></span>DELAY &lt;1 HOUR</td>
                        <td class="py-1.5 px-2 text-center font-bold text-slate-800">${wDelay.under1h}</td>
                        <td class="py-1.5 px-2 text-center font-bold text-slate-800">${mDelay.under1h}</td>
                        <td class="py-1.5 px-2 text-center font-bold text-orange-600">${wDelay.pctUnder1h.toFixed(1)}%</td>
                        <td class="py-1.5 px-2 text-center font-bold text-orange-600">${mDelay.pctUnder1h.toFixed(1)}%</td>
                    </tr>
                    <tr class="hover:bg-slate-50 transition-colors">
                        <td class="py-1.5 px-2 font-bold text-slate-800 whitespace-nowrap"><span class="inline-block w-2.5 h-2.5 rounded-sm bg-[#ef0000] mr-1.5 align-middle"></span>DELAY BY CT</td>
                        <td class="py-1.5 px-2 text-center font-bold text-slate-800">${wDelay.byCt}</td>
                        <td class="py-1.5 px-2 text-center font-bold text-slate-800">${mDelay.byCt}</td>
                        <td class="py-1.5 px-2 text-center font-bold text-red-600">${wDelay.pctByCt.toFixed(1)}%</td>
                        <td class="py-1.5 px-2 text-center font-bold text-red-600">${mDelay.pctByCt.toFixed(1)}%</td>
                    </tr>
                    <tr class="border-t-2 border-slate-300 bg-slate-50 font-black text-slate-900">
                        <td class="py-1.5 px-2 uppercase">TOTAL</td>
                        <td class="py-1.5 px-2 text-center">${wDelay.total}</td>
                        <td class="py-1.5 px-2 text-center">${mDelay.total}</td>
                        <td class="py-1.5 px-2 text-center">${wDelay.total > 0 ? '100.0%' : '0.0%'}</td>
                        <td class="py-1.5 px-2 text-center">${mDelay.total > 0 ? '100.0%' : '0.0%'}</td>
                    </tr>
                `;
            }

            const durBodyEl = document.getElementById('durationByDelayBody');
            if (durBodyEl) {
                durBodyEl.innerHTML = `
                    <tr class="hover:bg-slate-50 transition-colors">
                        <td class="py-1.5 px-2 font-bold text-slate-800 whitespace-nowrap">NO DELAY</td>
                        <td class="py-1.5 px-2 text-center font-mono font-bold text-slate-800">${formatMinHHMM(wDelay.noDelayAbsMin)}</td>
                        <td class="py-1.5 px-2 text-center font-mono font-bold text-slate-800">${formatMinHHMM(mDelay.noDelayAbsMin)}</td>
                        <td class="py-1.5 px-2 text-center font-black text-emerald-700">(-)</td>
                    </tr>
                    <tr class="hover:bg-slate-50 transition-colors">
                        <td class="py-1.5 px-2 font-bold text-slate-800 whitespace-nowrap">DELAY UNDER 1 JAM</td>
                        <td class="py-1.5 px-2 text-center font-mono font-bold text-slate-800">${formatMinHHMM(wDelay.under1hMin)}</td>
                        <td class="py-1.5 px-2 text-center font-mono font-bold text-slate-800">${formatMinHHMM(mDelay.under1hMin)}</td>
                        <td class="py-1.5 px-2 text-center font-black text-orange-600">(+)</td>
                    </tr>
                    <tr class="hover:bg-slate-50 transition-colors">
                        <td class="py-1.5 px-2 font-bold text-slate-800 whitespace-nowrap">DELAY BY CT</td>
                        <td class="py-1.5 px-2 text-center font-mono font-bold text-slate-800">${formatMinHHMM(wDelay.byCtMin)}</td>
                        <td class="py-1.5 px-2 text-center font-mono font-bold text-slate-800">${formatMinHHMM(mDelay.byCtMin)}</td>
                        <td class="py-1.5 px-2 text-center font-black text-red-600">(+)</td>
                    </tr>
                    <tr class="border-t-2 border-slate-300 bg-slate-50 font-black text-slate-900">
                        <td class="py-1.5 px-2 uppercase">TOTAL</td>
                        <td class="py-1.5 px-2 text-center font-mono">${wDelay.total > 0 ? formatMinHHMM(wDelay.avgNetMin, true) : '0:00'}</td>
                        <td class="py-1.5 px-2 text-center font-mono">${mDelay.total > 0 ? formatMinHHMM(mDelay.avgNetMin, true) : '0:00'}</td>
                        <td class="py-1.5 px-2 text-center"></td>
                    </tr>
                `;
            }

            const planCanvas = document.getElementById('planningAccuracyChart');
            if (planCanvas) {
                const delayBarLabelsPlugin = {
                    id: 'delayBarLabels',
                    afterDatasetsDraw(chart) {
                        const { ctx } = chart;
                        ctx.save();
                        ctx.font = "bold 11px 'Inter', sans-serif";
                        ctx.fillStyle = '#ffffff';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';

                        chart.data.datasets.forEach((dataset, datasetIndex) => {
                            const meta = chart.getDatasetMeta(datasetIndex);
                            if (meta.hidden) return;
                            meta.data.forEach((bar, index) => {
                                const val = Number(dataset.data[index] || 0);
                                const segHeight = Math.abs(bar.base - bar.y);
                                if (val > 0 && segHeight >= 15) {
                                    const centerY = (bar.y + bar.base) / 2;
                                    ctx.fillText(val.toFixed(1) + '%', bar.x, centerY);
                                }
                            });
                        });
                        ctx.restore();
                    }
                };

                if (window.dashPlanningAccuracyChart) window.dashPlanningAccuracyChart.destroy();
                const ctxPlan = planCanvas.getContext('2d');
                window.dashPlanningAccuracyChart = new Chart(ctxPlan, {
                    type: 'bar',
                    data: {
                        labels: ['%WEEKLY', '%MTD'],
                        datasets: [
                            {
                                label: 'NO DELAY',
                                data: [wDelay.pctNoDelay, mDelay.pctNoDelay],
                                counts: [wDelay.noDelay, mDelay.noDelay],
                                backgroundColor: '#00a651',
                                borderWidth: 0,
                                barPercentage: 0.58,
                                categoryPercentage: 0.68,
                                maxBarThickness: 78
                            },
                            {
                                label: 'DELAY <1 HOUR',
                                data: [wDelay.pctUnder1h, mDelay.pctUnder1h],
                                counts: [wDelay.under1h, mDelay.under1h],
                                backgroundColor: '#e6782e',
                                borderWidth: 0,
                                barPercentage: 0.58,
                                categoryPercentage: 0.68,
                                maxBarThickness: 78
                            },
                            {
                                label: 'DELAY BY CT',
                                data: [wDelay.pctByCt, mDelay.pctByCt],
                                counts: [wDelay.byCt, mDelay.byCt],
                                backgroundColor: '#ef0000',
                                borderWidth: 0,
                                barPercentage: 0.58,
                                categoryPercentage: 0.68,
                                maxBarThickness: 78
                            }
                        ]
                    },
                    options: {
                        animation: false,
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: {
                                position: window.innerWidth < 500 ? 'bottom' : 'right',
                                reverse: true,
                                labels: {
                                    font: { size: 10, weight: 'bold', family: "'Inter', sans-serif" },
                                    boxWidth: 11,
                                    boxHeight: 11,
                                    padding: 12,
                                    color: '#334155'
                                }
                            },
                            tooltip: {
                                callbacks: {
                                    label: function(context) {
                                        const pct = Number(context.parsed.y || 0).toFixed(1);
                                        const cnt = context.dataset.counts ? context.dataset.counts[context.dataIndex] : 0;
                                        return `${context.dataset.label}: ${pct}% (${cnt} Event)`;
                                    }
                                }
                            }
                        },
                        scales: {
                            x: {
                                stacked: true,
                                ticks: { font: { size: 11, weight: 'bold' }, color: '#334155' },
                                grid: { display: false }
                            },
                            y: {
                                stacked: true,
                                beginAtZero: true,
                                min: 0,
                                max: 100,
                                ticks: {
                                    stepSize: 10,
                                    font: { size: 10, weight: 'bold' },
                                    color: '#475569',
                                    callback: function(value) { return value + '%'; }
                                },
                                grid: { color: '#e2e8f0' }
                            }
                        }
                    },
                    plugins: [delayBarLabelsPlugin]
                });
            }
        }

        if(document.getElementById('riggerChart')) {
            let riggerStats = {};
            filteredJobsRange.forEach(j => {
                if (j.status !== 'COMPLETED' || !j.durasi_aktual) return;
                let hrs = parseFloat(j.durasi_aktual);
                [j.rigger, j.rigger2].forEach(r => {
                    if (!r || r === '-' || r === 'N/A') return;
                    if (!riggerStats[r]) riggerStats[r] = { total: 0, CT: 0, BC: 0, LB: 0 };
                    riggerStats[r].total += hrs;
                    if (j.kategori === 'Crane Truck') riggerStats[r].CT += hrs; else if (j.kategori === 'Big Crane') riggerStats[r].BC += hrs; else if (j.kategori === 'Lowboy') riggerStats[r].LB += hrs;
                });
            });

            let sortedRiggers = Object.entries(riggerStats).sort((a, b) => b[1].total - a[1].total);
            let rLabels = sortedRiggers.map(r => r[0]); let rDataCT = sortedRiggers.map(r => r[1].CT); let rDataBC = sortedRiggers.map(r => r[1].BC); let rDataLB = sortedRiggers.map(r => r[1].LB);

            // Sistem 20 Baris Skala Dinamis:
            // Nilai jam tertinggi dibagi 20 interval.
            // Contoh: Jika max 60 jam, step = 60 / 20 = 3 (skala: 0, 3, 6, ..., 60)
            // Jika max <= 20 jam, step = 1 (skala: 0, 1, 2, ..., 20)
            let maxRiggerTotal = (sortedRiggers.length > 0 && sortedRiggers[0][1].total) ? sortedRiggers[0][1].total : 0;
            let step = Math.max(1, Math.ceil(maxRiggerTotal / 20));
            let targetMaxY = step * 20;

            if(window.dashRiggerChart) window.dashRiggerChart.destroy();
            const ctxRigger = document.getElementById('riggerChart').getContext('2d');
            window.dashRiggerChart = new Chart(ctxRigger, {
                type: 'bar',
                data: { labels: rLabels, datasets: [{ label: 'Crane Truck', data: rDataCT, backgroundColor: '#0d9488' }, { label: 'Big Crane', data: rDataBC, backgroundColor: '#4ade80' }, { label: 'Lowboy', data: rDataLB, backgroundColor: '#a7f3d0' }] },
                options: { 
                    animation: false, 
                    responsive: true, 
                    maintainAspectRatio: false, 
                    plugins: { 
                        legend: { 
                            position: 'bottom', 
                            labels: { 
                                font: { size: 12, weight: 'bold', family: "'Inter', sans-serif" }, 
                                usePointStyle: true, 
                                boxWidth: 10 
                            } 
                        } 
                    }, 
                    scales: { 
                        x: { 
                            stacked: true, 
                            ticks: { font: { size: 11, weight: 'bold' } }, 
                            grid: { display: false } 
                        }, 
                        y: { 
                            stacked: true, 
                            beginAtZero: true,
                            min: 0,
                            max: targetMaxY,
                            afterBuildTicks: function(axis) {
                                const ticks = [];
                                // Membentuk tepat 20 baris/interval dari 0 hingga targetMaxY
                                for (let val = 0; val <= targetMaxY; val += step) {
                                    ticks.push({ value: val, label: String(val) });
                                }
                                axis.ticks = ticks;
                            },
                            ticks: { 
                                autoSkip: false, // Menjamin seluruh 20 baris tampil presisi tanpa ada yang terlewati
                                stepSize: step,
                                font: { 
                                    size: 10,
                                    weight: 'bold' 
                                },
                                callback: function(value) {
                                    return value;
                                }
                            }, 
                            grid: { color: '#f1f5f9' } 
                        } 
                    } 
                }
            });
        }

        if(document.getElementById('companyDonutChart')) {
            let companyStats = {};
            filteredJobsRange.forEach(j => { 
                let p = (j.perusahaan || 'N/A').toUpperCase(); 
                if(!companyStats[p]) companyStats[p] = { count: 0, hours: 0 };
                companyStats[p].count += 1;
                if (j.status === 'COMPLETED' && j.durasi_aktual) companyStats[p].hours += parseFloat(j.durasi_aktual);
            });
            
            let cLabels = []; 
            let cDataCount = []; 
            let cBgColors = [];
            const cColors = { 'PPA': '#3b82f6', 'BIB': '#111827', 'UT': '#eab308', 'KME': '#f97316' };
            const fallbackColors = ['#10b981', '#8b5cf6', '#ec4899', '#06b6d4', '#0284c7'];
            
            let companyArray = Object.entries(companyStats).sort((a,b) => b[1].count - a[1].count); 
            let totalCompanyJobs = companyArray.reduce((sum, item) => sum + item[1].count, 0) || 1;

            // Pisahkan 6 perusahaan teratas dan sisanya menjadi entitas "Lainnya"
            let top6Companies = companyArray.slice(0, 6);
            let remainingCompanies = companyArray.slice(6);
            let finalCompanyList = [...top6Companies];

            if (remainingCompanies.length > 0) {
                let otherCount = remainingCompanies.reduce((sum, item) => sum + item[1].count, 0);
                let otherHours = remainingCompanies.reduce((sum, item) => sum + item[1].hours, 0);
                finalCompanyList.push(['Lainnya', { count: otherCount, hours: otherHours, isOther: true }]);
            }

            let idxColor = 0;
            let companyLegendHtml = '';

            finalCompanyList.forEach((item) => {
                let cName = item[0]; 
                let cObj = item[1]; 
                let pct = Math.round((cObj.count / totalCompanyJobs) * 100); 
                let color = cObj.isOther ? '#94a3b8' : (cColors[cName] || fallbackColors[idxColor % fallbackColors.length]);
                
                cLabels.push(cName); 
                cDataCount.push(cObj.count); 
                cBgColors.push(color);
                
                if (!cColors[cName] && !cObj.isOther) idxColor++;

                companyLegendHtml += `
                    <div class="grid grid-cols-12 text-xs sm:text-[13px] items-center py-1.5 border-b border-slate-100 hover:bg-slate-50/90 transition-colors">
                        <div class="col-span-4 flex items-center gap-2 truncate pr-1">
                            <div class="w-3.5 h-3.5 rounded-sm shrink-0" style="background-color: ${color}"></div>
                            <span class="font-black ${cObj.isOther ? 'text-slate-500 italic' : 'text-slate-800'} truncate" title="${cName}">${cName}</span>
                        </div>
                        <div class="col-span-2 text-slate-600 text-center font-extrabold">${pct}%</div>
                        <div class="col-span-3 text-slate-800 font-black text-right pr-1">${cObj.hours.toFixed(1)}J</div>
                        <div class="col-span-3 text-slate-800 font-black text-right">${cObj.count} Job</div>
                    </div>`;
            });

            if(!companyLegendHtml) {
                companyLegendHtml = '<div class="text-xs sm:text-[13px] text-slate-400 italic py-3">Data kosong</div>';
            }
            document.getElementById('legendCompanyContainer').innerHTML = companyLegendHtml;

            if(window.dashCompanyDonut) window.dashCompanyDonut.destroy();
            const ctxDonut = document.getElementById('companyDonutChart').getContext('2d');
            window.dashCompanyDonut = new Chart(ctxDonut, { 
                type: 'doughnut', 
                data: { labels: cLabels, datasets: [{ data: cDataCount, backgroundColor: cBgColors, borderWidth: 0 }] }, 
                options: { animation: false, responsive: true, maintainAspectRatio: false, cutout: '50%', plugins: { legend: { display: false } } } 
            });
        }
    }

    function downloadCSVBlob() {
        const currentUser = JSON.parse(localStorage.getItem('lifting_user'));
        let jobs = getOrders();

        if (currentUser && (currentUser.role === 'ADMIN' || currentUser.role === 'GL')) {
            if (currentTab === 'monitoring') {
                jobs = jobs.filter(j => !['COMPLETED', 'CANCELED'].includes(String(j.status || '').toUpperCase()));
            } else if (currentTab === 'riwayat_selesai') {
                jobs = jobs.filter(j => ['COMPLETED', 'CANCELED'].includes(String(j.status || '').toUpperCase()));
            } else if (currentTab === 'rekapan_rental') {
                jobs = jobs.filter(j => String(j.status || '').toUpperCase() === 'COMPLETED' && getCompanyWoColor(j) === 'merah');
            } else if (currentTab === 'rekapan_bigcrane') {
                jobs = jobs.filter(j => String(j.status || '').toUpperCase() === 'COMPLETED' && (String(j.no_wo || '').toUpperCase().startsWith('BC') || j.kategori === 'Big Crane'));
            }

            const tglMulai = document.getElementById('filter_tgl_mulai') ? document.getElementById('filter_tgl_mulai').value : '';
            const tglSelesai = document.getElementById('filter_tgl_selesai') ? document.getElementById('filter_tgl_selesai').value : '';
            const filterShift = document.getElementById('filter_shift') ? document.getElementById('filter_shift').value : 'ALL';
            const filterKategori = document.getElementById('filter_admin_kategori') ? document.getElementById('filter_admin_kategori').value : 'ALL';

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
                jobs = jobs.filter(j => getJobOperationalShift(j) === filterShift);
            }
            if (filterKategori !== 'ALL') {
                jobs = jobs.filter(j => j.kategori === filterKategori);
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
                        (j.status && j.status.toLowerCase().includes(q))
                    );
                });
            }

            // Urutkan data sesuai kolom dan arah sort aktif di tabel jika ada
            if (sortColumn && sortDirection) {
                jobs.sort((a, b) => {
                    let valA = (a[sortColumn] || '').toString().toLowerCase(); 
                    let valB = (b[sortColumn] || '').toString().toLowerCase();
                    let comparison = valA.localeCompare(valB, undefined, {numeric: true});
                    if (comparison < 0) return sortDirection === 'asc' ? -1 : 1; 
                    if (comparison > 0) return sortDirection === 'asc' ? 1 : -1; 
                    return 0;
                });
            } else {
                jobs.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
            }
        }

        if (typeof XLSX !== 'undefined') {
            const excelData = jobs.map((j, index) => {
                const baseRow = {
                    "No": index + 1,
                    "No WO": j.no_wo || '',
                    "Timestamp": formatLocalTimestamp(j.timestamp),
                    "Kategori": j.kategori || '',
                    "NRP Pemohon": j.nrp_pemohon || '',
                    "Nama Pemohon": j.nama_pemohon || '',
                    "Perusahaan": j.perusahaan || '',
                    "Departemen": j.departemen || '',
                    "Section": j.section || '',
                    "No WA": j.no_wa || '',
                    "Tgl Pelaksanaan": j.tgl_pelaksanaan ? formatDisplayDate(j.tgl_pelaksanaan) : '',
                    "Jam Pelaksanaan": j.jam_pelaksanaan || '',
                    "Shift": j.shift || '',
                    "Durasi Request": j.durasi_request || '',
                    "Lokasi Asal": j.lokasi_angkat || '',
                    "Lokasi Tujuan": j.lokasi_tujuan || '',
                    "Deskripsi": j.deskripsi || '',
                    "Status": j.status || '',
                    "GL": j.gl || '',
                    "Unit": j.unit || '',
                    "Operator": j.operator || '',
                    "Rigger 1": j.rigger || '',
                    "Rigger 2": j.rigger2 || '',
                    "Jam Start Aktual": j.jam_start_aktual || '',
                    "Jam End Aktual": j.jam_end_aktual || '',
                    "Durasi Aktual": j.durasi_aktual || '',
                    "Final Inspeksi": j.final_inspeksi || '',
                    "Kendala Lapangan": cleanKendalaText((j.alasan_telat || '') + ' ' + (j.alasan_overtime || ''))
                };
                if (currentTab === 'rekapan_bigcrane') {
                    const bcUrl = getDrivePdfViewUrl(j.berkas_bc_pdf_url);
                    baseRow["Status Berkas"] = bcUrl ? 'Sudah Upload' : 'Belum Upload';
                    baseRow["Link Berkas PDF"] = bcUrl;
                    baseRow["Link Download PDF"] = getDriveDownloadUrl(j.berkas_bc_pdf_url);
                } else if (currentTab === 'rekapan_rental') {
                    const rentalUrl = getDrivePdfViewUrl(j.berkas_pdf_url);
                    baseRow["Status Berkas"] = rentalUrl ? 'Sudah Upload' : 'Belum Upload';
                    baseRow["Link Berkas PDF"] = rentalUrl;
                    baseRow["Link Download PDF"] = getDriveDownloadUrl(j.berkas_pdf_url);
                } else {
                    const rentalUrl = getDrivePdfViewUrl(j.berkas_pdf_url);
                    const bcUrl = getDrivePdfViewUrl(j.berkas_bc_pdf_url);
                    baseRow["Status Berkas Rental"] = rentalUrl ? 'Sudah Upload' : 'Belum Upload';
                    baseRow["Link Berkas Rental"] = rentalUrl;
                    baseRow["Status Berkas Big Crane"] = bcUrl ? 'Sudah Upload' : 'Belum Upload';
                    baseRow["Link Berkas Big Crane"] = bcUrl;
                }
                return baseRow;
            });

            const ws = XLSX.utils.json_to_sheet(excelData);
            const wb = XLSX.utils.book_new();
            const sheetTitle = currentTab === 'riwayat_selesai'
                ? 'Riwayat Selesai'
                : (currentTab === 'rekapan_rental' ? 'Rekapan Rental' : (currentTab === 'rekapan_bigcrane' ? 'Rekapan Big Crane' : 'Data Orders'));
            const filePrefix = currentTab === 'riwayat_selesai'
                ? 'Riwayat_Selesai'
                : (currentTab === 'rekapan_rental' ? 'Rekapan_Rental' : (currentTab === 'rekapan_bigcrane' ? 'Rekapan_Big_Crane' : 'Data_Order_Lifting'));
            XLSX.utils.book_append_sheet(wb, ws, sheetTitle);
            XLSX.writeFile(wb, `${filePrefix}_${getShiftDateString()}.xlsx`);
            showToast("Data Excel berhasil diekspor!", "success");
        } else {
            showToast("Library SheetJS belum siap", "error");
        }
    }

    async function downloadDashboardForPPT() {
        const targetEl = document.getElementById('dashboardCaptureArea');
        const btn = document.getElementById('btnDownloadKPI');
        if (!targetEl) return showToast('Area dashboard tidak ditemukan', 'error');
        if (typeof html2canvas === 'undefined') {
            return showToast('Library html2canvas belum termuat, silakan refresh', 'error');
        }

        const origBtnHtml = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menyiapkan...';
        }
        showToast('Menyiapkan gambar dashboard HD untuk presentasi...', 'success');

        // 1. Ambil nilai filter saat ini untuk header presentasi KPI
        const tglMulai = document.getElementById('dash_tgl_mulai')?.value || '-';
        const tglSelesai = document.getElementById('dash_tgl_selesai')?.value || '-';
        const shiftVal = document.getElementById('dash_shift')?.value || 'Semua Shift';
        const unitVal = document.getElementById('dash_unit')?.value || 'Semua Armada';

        // 2. Buat elemen kop presentasi formal khusus ekspor
        const banner = document.createElement('div');
        banner.id = 'tempKpiBanner';
        banner.className = 'w-full bg-slate-900 text-white p-4 rounded-xl mb-3 flex items-center justify-between shadow-md border border-slate-800 select-none';
        banner.innerHTML = `
            <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-lg bg-cyan-600 flex items-center justify-center text-white text-xl shadow-inner">
                    <i class="fa-solid fa-truck-moving"></i>
                </div>
                <div>
                    <h1 class="text-sm font-black tracking-wider uppercase">SUPPORT EQUIPMENT - KEY PERFORMANCE INDICATOR (KPI)</h1>
                    <p class="text-[10px] text-cyan-400 font-bold uppercase mt-0.5">PT PUTRA PERKASA ABADI &bull; OPERATION & MAINTENANCE</p>
                </div>
            </div>
            <div class="text-right text-[9px] text-slate-300 font-medium">
                <div><strong class="text-white">Periode:</strong> ${tglMulai} s/d ${tglSelesai}</div>
                <div class="mt-0.5"><strong class="text-white">Filter:</strong> ${shiftVal} | ${unitVal}</div>
                <div class="text-slate-400 text-[8px] mt-0.5">Dibuat: ${new Date().toLocaleString('id-ID')}</div>
            </div>
        `;
        targetEl.insertBefore(banner, targetEl.firstChild);

        // 3. Sembunyikan tombol aksi dan kontrol form sementara agar hasil capture bersih
        const noExportEls = targetEl.querySelectorAll('.dashboard-no-export');
        noExportEls.forEach(el => el.style.display = 'none');

        try {
            // Beri jeda singkat agar DOM dan canvas stabil
            await new Promise(res => setTimeout(res, 250));

            const canvas = await html2canvas(targetEl, {
                scale: 2, // Kualitas HD Retina 2x agar sangat tajam di slide PPT
                useCORS: true,
                backgroundColor: '#f8fafc',
                logging: false
            });

            const link = document.createElement('a');
            link.download = `KPI_Dashboard_Lifting_${tglMulai}_sd_${tglSelesai}.png`;
            link.href = canvas.toDataURL('image/png');
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            showToast('Gambar Dashboard KPI berhasil diunduh!', 'success');
        } catch (err) {
            console.error("Gagal mendownload dashboard:", err);
            showToast('Gagal membuat gambar dashboard: ' + (err.message || 'Error'), 'error');
        } finally {
            // Bersihkan banner kop sementara dan kembalikan tombol
            if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
            noExportEls.forEach(el => el.style.display = '');
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = origBtnHtml;
            }
        }
    }

