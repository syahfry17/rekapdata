import { supabase } from '../config.js';

export async function render(container, profil) {
  const isSuper = profil.role === 'super_admin';
  const isAdminDesa = profil.role === 'admin_desa';
  const isPengepul = profil.role === 'pengepul';
  const canSeeUploader = isSuper || isAdminDesa;

  container.innerHTML = `
    <style>
      .btn-open-ktp {
        width: 100%;
        padding: 12px 14px;
        background: #1e3a8a;
        color: #ffffff;
        border: none;
        border-radius: 12px;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
        margin-bottom: 14px;
        box-shadow: 0 2px 6px rgba(30, 58, 138, 0.2);
      }
      .btn-open-ktp:active {
        transform: scale(0.99);
      }

      /* Ringkasan capaian setoran khusus Pengepul KTP */
      .pengepul-summary-card {
        background: #ffffff;
        border: 1.5px solid #2563eb;
        border-radius: 14px;
        padding: 12px;
        margin-bottom: 14px;
        box-shadow: 0 4px 14px rgba(37, 99, 235, 0.1);
      }
      .pengepul-summary-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-bottom: 10px;
        flex-wrap: wrap;
      }
      .pengepul-summary-title {
        font-size: 13px;
        font-weight: 800;
        color: #1e3a8a;
      }
      .pengepul-summary-sub {
        font-size: 11px;
        color: #64748b;
        font-weight: 600;
      }
      .pengepul-stats-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .pengepul-stat-box {
        background: #f8fafc;
        border: 1px solid #dbeafe;
        border-radius: 10px;
        padding: 9px 10px;
      }
      .pengepul-stat-box.main {
        background: #eff6ff;
        border-color: #93c5fd;
      }
      .pengepul-stat-label {
        font-size: 11px;
        color: #475569;
        font-weight: 600;
      }
      .pengepul-stat-val {
        font-size: 18px;
        font-weight: 800;
        color: #0f172a;
        margin-top: 2px;
      }
      .pengepul-stat-box.main .pengepul-stat-val {
        color: #1e3a8a;
      }

      /* Rekap setoran khusus Admin Pengepul KTP per Desa */
      .admin-rekap-card {
        background: #ffffff;
        border: 1.5px solid #2563eb;
        border-radius: 14px;
        padding: 12px;
        margin-bottom: 14px;
        box-shadow: 0 4px 14px rgba(37, 99, 235, 0.1);
      }
      .admin-rekap-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .admin-desa-group {
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        border-radius: 12px;
        padding: 10px;
      }
      .admin-desa-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
        padding-bottom: 6px;
        border-bottom: 1px solid #e2e8f0;
      }
      .admin-desa-title {
        font-size: 12px;
        font-weight: 800;
        color: #1e3a8a;
        text-transform: uppercase;
      }
      .admin-desa-total {
        font-size: 11px;
        font-weight: 700;
        color: #1e3a8a;
        background: #eff6ff;
        border: 1px solid #bfdbfe;
        padding: 2px 8px;
        border-radius: 999px;
      }
      .admin-desa-rows {
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .admin-rekap-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        background: #ffffff;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        padding: 8px 10px;
        cursor: pointer;
        transition: border-color 0.2s ease, background-color 0.2s ease;
      }
      .admin-rekap-row.selected {
        background: #eff6ff;
        border-color: #2563eb;
      }
      .admin-rekap-name {
        font-size: 13px;
        font-weight: 700;
        color: #0f172a;
      }
      .admin-rekap-meta {
        font-size: 11px;
        color: #64748b;
        margin-top: 1px;
        word-break: break-all;
      }
      .admin-rekap-count {
        background: #1e3a8a;
        color: #ffffff;
        font-size: 12px;
        font-weight: 800;
        padding: 4px 9px;
        border-radius: 999px;
        flex-shrink: 0;
      }

      /* Level 1: Grup Desa */
      .ktp-desa-group {
        background: #ffffff;
        border: 1px solid #cbd5e1;
        border-radius: 12px;
        padding: 12px;
        margin-bottom: 12px;
        transition: border-color 0.2s ease, box-shadow 0.2s ease;
      }
      .ktp-desa-group.expanded {
        border: 1.5px solid #2563eb;
        box-shadow: 0 0 12px rgba(37, 99, 235, 0.26);
      }
      .ktp-desa-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .ktp-desa-title {
        font-size: 13px;
        font-weight: 800;
        color: #1e3a8a;
        text-transform: uppercase;
      }
      .ktp-desa-sub {
        font-size: 11px;
        color: #64748b;
        margin-top: 2px;
      }
      .ktp-desa-body {
        display: none;
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px solid #e2e8f0;
      }
      .ktp-desa-body.open {
        display: block;
      }

      /* Blok warga yang belum memiliki TPS (di atas kategori TPS) */
      .ktp-unassigned-box {
        background: #fffbeb;
        border: 1px solid #fde68a;
        border-radius: 10px;
        padding: 10px;
        margin-bottom: 10px;
      }
      .ktp-unassigned-label {
        font-size: 12px;
        font-weight: 800;
        color: #92400e;
        margin-bottom: 8px;
      }

      /* Level 2: Kategori per TPS di dalam Desa */
      .ktp-tps-group {
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        padding: 10px 12px;
        margin-top: 8px;
        transition: border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
      }
      .ktp-tps-group:first-child {
        margin-top: 0;
      }
      .ktp-tps-group.expanded {
        background: #ffffff;
        border: 1.5px solid #2563eb;
        box-shadow: 0 0 12px rgba(37, 99, 235, 0.24);
      }
      .ktp-tps-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .ktp-tps-title {
        font-size: 13px;
        font-weight: 700;
        color: #0f172a;
      }
      .ktp-tps-body {
        display: none;
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px dashed #cbd5e1;
      }
      .ktp-tps-body.open {
        display: block;
      }

      .btn-rincian-ktp {
        padding: 5px 9px;
        font-size: 11px;
        font-weight: 700;
        border-radius: 6px;
        border: 1px solid #bfdbfe;
        background: #eff6ff;
        color: #1e3a8a;
        cursor: pointer;
      }
      .btn-rincian-ktp.active {
        background: #1e3a8a;
        border-color: #1e3a8a;
        color: #ffffff;
      }

      /* Kartu warga dengan garis biru menyala saat dibuka */
      .ktp-warga-item {
        background: #f8fafc;
        border: 1.5px solid #e2e8f0;
        border-radius: 10px;
        padding: 10px 12px;
        margin-top: 8px;
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 10px;
        transition: border-color 0.25s ease, box-shadow 0.25s ease, background-color 0.25s ease;
      }
      .ktp-warga-item:first-child {
        margin-top: 0;
      }
      .ktp-tps-body.open .ktp-warga-item,
      .ktp-unassigned-box .ktp-warga-item {
        background: #ffffff;
        border-color: #3b82f6;
        box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.16), 0 0 12px rgba(37, 99, 235, 0.2);
      }

      .uploader-tag {
        display: inline-block;
        margin-top: 5px;
        padding: 2px 8px;
        background: #eff6ff;
        border: 1px solid #dbeafe;
        color: #1e3a8a;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 600;
      }

      /* Gaya Modal Pop-up KTP */
      .modal-ktp-bg {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.55);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 14px;
        z-index: 999;
      }
      .modal-ktp-bg.open { display: flex; }
      .modal-ktp-box {
        width: 100%;
        max-width: 430px;
        max-height: 88vh;
        overflow-y: auto;
        background: #ffffff;
        border-radius: 18px;
        padding: 20px;
        box-shadow: 0 12px 32px rgba(15, 23, 42, 0.25);
        animation: popKtp 0.16s ease-out;
      }
      @keyframes popKtp {
        from { transform: scale(0.95); opacity: 0; }
        to { transform: scale(1); opacity: 1; }
      }
      .modal-ktp-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 14px;
      }
      .modal-ktp-head h3 {
        font-size: 17px;
        font-weight: 700;
        color: #0f172a;
      }
      .modal-ktp-close {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        border: none;
        background: #f1f5f9;
        color: #334155;
        font-size: 18px;
        font-weight: 700;
        cursor: pointer;
      }
      .ktp-btn-cancel {
        width: 100%;
        padding: 11px;
        background: #e2e8f0;
        color: #334155;
        font-size: 14px;
        font-weight: 700;
        border: none;
        border-radius: 10px;
        cursor: pointer;
        margin-top: 6px;
        margin-bottom: 8px;
      }
    </style>

    <div id="msgKtp" class="msg"></div>

    ${isPengepul ? `
      <div class="pengepul-summary-card">
        <div class="pengepul-summary-head">
          <div class="pengepul-summary-title">📊 Rekap Setoran KTP Saya</div>
          <div class="pengepul-summary-sub">${profil.nama_lengkap || 'Pengepul KTP'}</div>
        </div>
        <div class="pengepul-stats-grid">
          <div class="pengepul-stat-box main">
            <div class="pengepul-stat-label">Total KTP Diinput</div>
            <div class="pengepul-stat-val" id="statPengepulTotal">0</div>
          </div>
          <div class="pengepul-stat-box">
            <div class="pengepul-stat-label">Input Hari Ini</div>
            <div class="pengepul-stat-val" id="statPengepulHariIni">0</div>
          </div>
          <div class="pengepul-stat-box">
            <div class="pengepul-stat-label">Sudah Ada TPS</div>
            <div class="pengepul-stat-val" id="statPengepulAdaTps">0</div>
          </div>
          <div class="pengepul-stat-box">
            <div class="pengepul-stat-label">Belum Ada TPS</div>
            <div class="pengepul-stat-val" id="statPengepulBelumTps">0</div>
          </div>
        </div>
      </div>
    ` : ''}

    ${canSeeUploader ? `
      <div class="admin-rekap-card">
        <div class="pengepul-summary-head">
          <div class="pengepul-summary-title">📋 Rekap Input KTP per Admin Pengepul</div>
          <div class="pengepul-summary-sub">Ketuk baris untuk memfilter</div>
        </div>
        <div id="rekapPerAdminList" class="admin-rekap-list">Memuat rekap pengepul KTP...</div>
      </div>
    ` : ''}

    <button type="button" class="btn-open-ktp" id="openModalInputKtp">+ Input Data KTP Pendukung</button>

    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:12px; flex-wrap:wrap;">
        <h2 style="margin:0;">Data Terkumpul (<span id="totalKtpCount">0</span>)</h2>
        <button type="button" class="btn-mini" id="btnExportKtp">⬇ Unduh CSV</button>
      </div>

      <div class="form-grid" style="margin-bottom:8px;">
        <input type="text" id="cariKtp" placeholder="Cari 16 digit NIK atau nama..." />
        <select id="filterTpsKtp">
          <option value="">Semua Status TPS</option>
          <option value="kosong">⚠️ Belum Ada TPS</option>
          <option value="ada">✅ Sudah Ada TPS</option>
        </select>
      </div>

      ${canSeeUploader ? `
        <div class="form-grid" style="margin-bottom:10px;">
          ${isSuper ? `<select id="filterDesaKtp"><option value="">Semua Desa</option></select>` : ''}
          <select id="filterPenginputKtp"><option value="">Semua Pengepul KTP</option></select>
        </div>
      ` : ''}

      <div id="listKtp">Memuat data KTP...</div>
    </div>

    <!-- POPUP 1: INPUT DATA KTP BARU -->
    <div class="modal-ktp-bg" id="modalInputKtp">
      <div class="modal-ktp-box">
        <div class="modal-ktp-head">
          <h3>Input Data KTP Pendukung</h3>
          <button type="button" class="modal-ktp-close" id="closeModalInputKtp">×</button>
        </div>
        <form id="formKtp">
          <div class="form-group">
            <label>NIK (Wajib 16 Digit Angka)</label>
            <input type="text" id="ktpNik" inputmode="numeric" pattern="[0-9]{16}" maxlength="16" placeholder="16 digit NIK sesuai KTP" required />
          </div>

          <div class="form-group">
            <label>Nama Lengkap Sesuai KTP</label>
            <input type="text" id="ktpNama" placeholder="Nama lengkap warga" required />
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label>Desa / Kelurahan</label>
              <select id="ktpDesa" required ${!isSuper ? 'disabled' : ''}></select>
            </div>
            <div class="form-group">
              <label>TPS (Opsional)</label>
              <select id="ktpTps">
                <option value="">-- Pilih TPS --</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label>Alamat / Dusun / RT-RW</label>
            <input type="text" id="ktpAlamat" placeholder="Contoh: Dusun II RT 03" />
          </div>

          <button type="button" class="ktp-btn-cancel" id="batalModalInputKtp">Batal</button>
          <button type="submit" class="btn-primary" id="btnSimpanKtp">Simpan Data KTP</button>
        </form>
      </div>
    </div>

    <!-- POPUP 2: EDIT DATA & TPS WARGA -->
    <div class="modal-ktp-bg" id="modalEditKtp">
      <div class="modal-ktp-box">
        <div class="modal-ktp-head">
          <h3>Lengkapi / Edit Data KTP</h3>
          <button type="button" class="modal-ktp-close" id="closeModalEditKtp">×</button>
        </div>
        <form id="formEditKtp">
          <input type="hidden" id="editKtpId" />

          <div class="form-group">
            <label>NIK (Terkunci Anti-Ganda)</label>
            <input type="text" id="editKtpNik" disabled style="background:#f1f5f9; font-family:monospace; font-weight:700;" />
          </div>

          <div class="form-group">
            <label>Nama Lengkap Sesuai KTP</label>
            <input type="text" id="editKtpNama" required />
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label>Desa / Kelurahan</label>
              <select id="editKtpDesa" ${!isSuper ? 'disabled' : ''}></select>
            </div>
            <div class="form-group">
              <label>Nomor TPS</label>
              <select id="editKtpTps">
                <option value="">-- Belum Diketahui --</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label>Alamat / Dusun / RT-RW</label>
            <input type="text" id="editKtpAlamat" placeholder="Contoh: Dusun II RT 03" />
          </div>

          <button type="button" class="ktp-btn-cancel" id="batalModalEditKtp">Batal</button>
          <button type="submit" class="btn-primary" id="btnUpdateKtp">Simpan Perubahan</button>
        </form>
      </div>
    </div>
  `;

  const msgEl = document.getElementById('msgKtp');
  const showMsg = (text, isErr = false) => {
    msgEl.textContent = text;
    msgEl.className = `msg ${isErr ? 'err' : 'ok'}`;
    msgEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  // Menyimpan ID desa & kategori TPS yang sedang dibuka rinciannya
  const openedDesaKtpIds = new Set();
  const openedTpsKtpIds = new Set();

  let daftarDesa = [];
  let daftarPengepul = [];
  let cacheListKtp = [];

  const desaEl = document.getElementById('ktpDesa');
  const tpsEl = document.getElementById('ktpTps');
  const filterDesaEl = document.getElementById('filterDesaKtp');
  const filterPenginputEl = document.getElementById('filterPenginputKtp');
  const filterTpsEl = document.getElementById('filterTpsKtp');
  const rekapPerAdminListEl = document.getElementById('rekapPerAdminList');

  const modalInput = document.getElementById('modalInputKtp');
  const modalEdit = document.getElementById('modalEditKtp');
  const editDesaEl = document.getElementById('editKtpDesa');
  const editTpsEl = document.getElementById('editKtpTps');
  const nikInput = document.getElementById('ktpNik');

  function bukaModalInput() {
    modalInput.classList.add('open');
    nikInput.focus();
  }
  function tutupModalInput() {
    modalInput.classList.remove('open');
  }

  document.getElementById('openModalInputKtp').addEventListener('click', bukaModalInput);
  document.getElementById('closeModalInputKtp').addEventListener('click', tutupModalInput);
  document.getElementById('batalModalInputKtp').addEventListener('click', tutupModalInput);
  modalInput.addEventListener('click', (e) => {
    if (e.target === modalInput) tutupModalInput();
  });

  function tutupModalEdit() {
    modalEdit.classList.remove('open');
  }
  document.getElementById('closeModalEditKtp').addEventListener('click', tutupModalEdit);
  document.getElementById('batalModalEditKtp').addEventListener('click', tutupModalEdit);
  modalEdit.addEventListener('click', (e) => {
    if (e.target === modalEdit) tutupModalEdit();
  });

  function isiDropdownTps(selectDesa, selectTps, selectedTpsId = '') {
    const desaId = parseInt(selectDesa.value, 10);
    const desa = daftarDesa.find(d => d.id === desaId);
    const listTps = (desa?.tps || []).sort((a, b) => a.nomor_tps.localeCompare(b.nomor_tps));
    selectTps.innerHTML = '<option value="">-- Belum Diketahui (Opsional) --</option>' +
      listTps.map(t => `<option value="${t.id}" ${String(t.id) === String(selectedTpsId) ? 'selected' : ''}>TPS ${t.nomor_tps}</option>`).join('');
  }

  let queryDesa = supabase
    .from('desa')
    .select('id, nama_desa, kecamatan(nama_kecamatan), tps(id, nomor_tps)')
    .order('nama_desa', { ascending: true });

  if (!isSuper && profil.desa_id) {
    queryDesa = queryDesa.eq('id', profil.desa_id);
  }

  const { data: dDesa } = await queryDesa;
  daftarDesa = dDesa || [];

  const namaDesaById = new Map(
    daftarDesa.map(d => [String(d.id), d.nama_desa || 'Desa Lainnya'])
  );

  const opsiDesaHtml = daftarDesa.length > 0
    ? daftarDesa.map(d => {
        const namaKec = (isSuper && d.kecamatan?.nama_kecamatan) ? `${d.kecamatan.nama_kecamatan} — ` : '';
        return `<option value="${d.id}" ${d.id === profil.desa_id ? 'selected' : ''}>${namaKec}${d.nama_desa}</option>`;
      }).join('')
    : '<option value="">-- Belum ada data desa --</option>';

  desaEl.innerHTML = opsiDesaHtml;
  editDesaEl.innerHTML = opsiDesaHtml;

  if (filterDesaEl) {
    filterDesaEl.innerHTML = '<option value="">Semua Desa</option>' +
      daftarDesa.map(d => {
        const namaKec = d.kecamatan?.nama_kecamatan ? `${d.kecamatan.nama_kecamatan} — ` : '';
        return `<option value="${d.id}">${namaKec}${d.nama_desa}</option>`;
      }).join('');
  }

  if (canSeeUploader) {
    let qUsers = supabase
      .from('users_tim')
      .select('id, nama_lengkap, role, email, desa_id')
      .eq('role', 'pengepul')
      .order('nama_lengkap', { ascending: true });

    if (isAdminDesa && profil.desa_id) {
      qUsers = qUsers.eq('desa_id', profil.desa_id);
    }

    const { data: dUsers } = await qUsers;
    daftarPengepul = dUsers || [];
  }

  async function perbaruiStatistikPengepul() {
    if (!isPengepul || !profil?.id) return;

    const { data: milikSaya, error } = await supabase
      .from('data_ktp')
      .select('tps_id, created_at')
      .eq('pengepul_id', profil.id);

    if (error || !milikSaya) return;

    const awalHariIni = new Date();
    awalHariIni.setHours(0, 0, 0, 0);

    const totalSaya = milikSaya.length;
    const adaTps = milikSaya.filter(r => Boolean(r.tps_id)).length;
    const belumTps = totalSaya - adaTps;
    const hariIni = milikSaya.filter(r => r.created_at && new Date(r.created_at) >= awalHariIni).length;

    const elTotal = document.getElementById('statPengepulTotal');
    const elHariIni = document.getElementById('statPengepulHariIni');
    const elAda = document.getElementById('statPengepulAdaTps');
    const elBelum = document.getElementById('statPengepulBelumTps');

    if (elTotal) elTotal.textContent = totalSaya.toLocaleString('id-ID');
    if (elHariIni) elHariIni.textContent = hariIni.toLocaleString('id-ID');
    if (elAda) elAda.textContent = adaTps.toLocaleString('id-ID');
    if (elBelum) elBelum.textContent = belumTps.toLocaleString('id-ID');
  }

  async function perbaruiRekapDanFilterPenginput() {
    if (!canSeeUploader) return;

    const selectedLama = filterPenginputEl ? filterPenginputEl.value : '';
    let qKtpPenginput = supabase
      .from('data_ktp')
      .select('pengepul_id, tps_id');

    if (!isSuper && profil.desa_id) {
      qKtpPenginput = qKtpPenginput.eq('desa_id', profil.desa_id);
    } else if (filterDesaEl && filterDesaEl.value) {
      qKtpPenginput = qKtpPenginput.eq('desa_id', parseInt(filterDesaEl.value, 10));
    }

    const { data: rowsPenginput } = await qKtpPenginput;
    const hitunganPerUser = new Map();
    const tpsTerisiPerUser = new Map();

    (rowsPenginput || []).forEach(r => {
      if (!r.pengepul_id) return;
      const key = String(r.pengepul_id);
      hitunganPerUser.set(key, (hitunganPerUser.get(key) || 0) + 1);
      if (r.tps_id) {
        tpsTerisiPerUser.set(key, (tpsTerisiPerUser.get(key) || 0) + 1);
      }
    });

    const daftarPengepulTersaring = (isSuper && filterDesaEl && filterDesaEl.value)
      ? daftarPengepul.filter(u => String(u.desa_id) === String(filterDesaEl.value))
      : daftarPengepul;

    if (filterPenginputEl) {
      filterPenginputEl.innerHTML = '<option value="">Semua Pengepul KTP</option>' +
        daftarPengepulTersaring.map(u => {
          const jml = hitunganPerUser.get(String(u.id)) || 0;
          const namaDesa = namaDesaById.get(String(u.desa_id)) || '';
          const infoDesa = namaDesa ? ` [${namaDesa}]` : '';
          const infoEmail = u.email ? ` (${u.email})` : '';
          return `<option value="${u.id}">${u.nama_lengkap}${infoDesa}${infoEmail} • ${jml} KTP</option>`;
        }).join('');

      const masihAdaDiOpsi = daftarPengepulTersaring.some(u => String(u.id) === String(selectedLama));
      filterPenginputEl.value = masihAdaDiOpsi ? selectedLama : '';
    }

    if (rekapPerAdminListEl) {
      const daftarRekap = daftarPengepulTersaring.map(u => {
        const key = String(u.id);
        const desaKey = String(u.desa_id || 'tanpa-desa');
        return {
          id: key,
          desaKey,
          namaDesa: namaDesaById.get(desaKey) || 'Desa Lainnya',
          nama: u.nama_lengkap,
          email: u.email || '',
          total: hitunganPerUser.get(key) || 0,
          adaTps: tpsTerisiPerUser.get(key) || 0
        };
      });

      if (daftarRekap.length === 0) {
        rekapPerAdminListEl.innerHTML = `<div class="admin-rekap-meta">Belum ada akun Pengepul KTP yang terdaftar.</div>`;
      } else {
        const grupPerDesaMap = new Map();
        daftarRekap.forEach(item => {
          if (!grupPerDesaMap.has(item.desaKey)) {
            grupPerDesaMap.set(item.desaKey, {
              desaKey: item.desaKey,
              namaDesa: item.namaDesa,
              totalKtpDesa: 0,
              rows: []
            });
          }
          const grp = grupPerDesaMap.get(item.desaKey);
          grp.totalKtpDesa += item.total;
          grp.rows.push(item);
        });

        const grupDesaSorted = Array.from(grupPerDesaMap.values()).sort((a, b) =>
          a.namaDesa.localeCompare(b.namaDesa)
        );

        const aktifId = filterPenginputEl ? filterPenginputEl.value : '';
        rekapPerAdminListEl.innerHTML = grupDesaSorted.map(grp => {
          const rowsSorted = grp.rows.sort((a, b) => b.total - a.total || a.nama.localeCompare(b.nama));
          return `
            <div class="admin-desa-group">
              <div class="admin-desa-head">
                <div class="admin-desa-title">🏘️ ${grp.namaDesa}</div>
                <div class="admin-desa-total">${grp.totalKtpDesa} KTP</div>
              </div>
              <div class="admin-desa-rows">
                ${rowsSorted.map(item => {
                  const isSelected = String(aktifId) === item.id;
                  return `
                    <div class="admin-rekap-row ${isSelected ? 'selected' : ''}" data-select-penginput="${item.id}">
                      <div>
                        <div class="admin-rekap-name">${item.nama}</div>
                        <div class="admin-rekap-meta">pengepul${item.email ? ' • ' + item.email : ''} • ${item.adaTps} ada TPS</div>
                      </div>
                      <div class="admin-rekap-count">${item.total} KTP</div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        }).join('');

        rekapPerAdminListEl.querySelectorAll('[data-select-penginput]').forEach(row => {
          row.addEventListener('click', async () => {
            if (!filterPenginputEl) return;
            const targetId = String(row.dataset.selectPenginput);
            filterPenginputEl.value = filterPenginputEl.value === targetId ? '' : targetId;
            await muatKtp();
          });
        });
      }
    }
  }

  isiDropdownTps(desaEl, tpsEl);
  desaEl.addEventListener('change', () => isiDropdownTps(desaEl, tpsEl));
  editDesaEl.addEventListener('change', () => isiDropdownTps(editDesaEl, editTpsEl));

  function bukaModalEdit(item) {
    document.getElementById('editKtpId').value = item.id;
    document.getElementById('editKtpNik').value = item.nik;
    document.getElementById('editKtpNama').value = item.nama;
    document.getElementById('editKtpAlamat').value = item.alamat || '';
    editDesaEl.value = item.desa_id;
    isiDropdownTps(editDesaEl, editTpsEl, item.tps_id || '');
    modalEdit.classList.add('open');
  }

  function renderKartuWarga(item, idx) {
    const bisaKelola = isSuper || isAdminDesa || isPengepul;
    const badgeTps = item.tps?.nomor_tps
      ? `<span class="badge" style="background:#d1fae5; color:#065f46;">TPS ${item.tps.nomor_tps}</span>`
      : `<span class="badge" style="background:#fef3c7; color:#92400e;">TPS Belum Diisi</span>`;

    const namaPenginput = item.users_tim?.nama_lengkap || 'Tidak diketahui';
    const emailPenginput = item.users_tim?.email ? ` (${item.users_tim.email})` : '';
    const waktuInput = new Date(item.created_at).toLocaleString('id-ID', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
    });

    const infoPenginputHtml = canSeeUploader
      ? `<div class="uploader-tag">👤 Diinput oleh: ${namaPenginput}${emailPenginput} • ${waktuInput}</div>`
      : '';

    return `
      <div class="ktp-warga-item">
        <div style="flex:1;">
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <span style="font-weight:700; font-size:14px;">${item.nama}</span>
            ${badgeTps}
          </div>
          <div style="font-size:12px; font-family:monospace; color:#1e3a8a; margin-top:2px;">NIK: ${item.nik}</div>
          <div style="font-size:12px; color:#64748b; margin-top:2px;">
            ${item.desa?.nama_desa || '-'}${item.alamat ? ' • ' + item.alamat : ''}
          </div>
          ${infoPenginputHtml}
        </div>
        ${bisaKelola ? `
          <div style="display:flex; flex-direction:column; gap:5px; flex-shrink:0;">
            <button type="button" class="btn-mini" style="color:#1e3a8a; border-color:#bfdbfe;" data-edit-idx="${idx}">Edit</button>
            <button type="button" class="btn-mini" style="color:#dc2626; border-color:#fecaca;" data-hapus="${item.id}" data-nama="${item.nama}" data-desa-id="${item.desa_id}">Hapus</button>
          </div>
        ` : ''}
      </div>
    `;
  }

  async function muatKtp() {
    const keyword = document.getElementById('cariKtp').value.trim();
    const filterDesa = filterDesaEl ? filterDesaEl.value : '';
    const filterPenginput = filterPenginputEl ? filterPenginputEl.value : '';
    const statusTps = filterTpsEl.value;
    const listEl = document.getElementById('listKtp');

    await Promise.all([
      perbaruiStatistikPengepul(),
      perbaruiRekapDanFilterPenginput()
    ]);

    let query = supabase
      .from('data_ktp')
      .select('id, nik, nama, alamat, desa_id, tps_id, pengepul_id, created_at, desa(nama_desa, kecamatan(nama_kecamatan)), tps(nomor_tps), users_tim(nama_lengkap, role, email)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .limit(200);

    if (!isSuper && profil.desa_id) {
      query = query.eq('desa_id', profil.desa_id);
    } else if (filterDesa) {
      query = query.eq('desa_id', parseInt(filterDesa, 10));
    }

    if (filterPenginput) {
      query = query.eq('pengepul_id', filterPenginput);
    }

    if (statusTps === 'kosong') {
      query = query.is('tps_id', null);
    } else if (statusTps === 'ada') {
      query = query.not('tps_id', 'is', null);
    }

    if (keyword) {
      query = query.or(`nik.ilike.%${keyword}%,nama.ilike.%${keyword}%`);
    }

    const { data, count, error } = await query;
    if (error) {
      listEl.innerHTML = `<p style="color:#dc2626; font-size:13px;">Gagal memuat: ${error.message}</p>`;
      return;
    }

    cacheListKtp = data || [];
    document.getElementById('totalKtpCount').textContent = Number(count || 0).toLocaleString('id-ID');

    if (cacheListKtp.length === 0) {
      listEl.innerHTML = `<p style="font-size:13px; color:#64748b;">Belum ada data KTP yang sesuai.</p>`;
      return;
    }

    // Kelompokkan KTP berdasarkan Desa -> lalu pisahkan Belum Ada TPS di atas & Kategori per TPS
    const grupDesaMap = new Map();
    cacheListKtp.forEach((item, idx) => {
      const desaKey = String(item.desa_id || 'lainnya');
      const namaDesa = item.desa?.nama_desa || 'Desa Lainnya';
      const namaKec = item.desa?.kecamatan?.nama_kecamatan || '';

      if (!grupDesaMap.has(desaKey)) {
        grupDesaMap.set(desaKey, {
          key: desaKey,
          namaDesa,
          namaKec,
          totalKtp: 0,
          tpsTerisi: 0,
          belumAdaTps: [],
          tpsMap: new Map()
        });
      }

      const gDesa = grupDesaMap.get(desaKey);
      gDesa.totalKtp += 1;

      if (!item.tps_id) {
        gDesa.belumAdaTps.push({ item, idx });
      } else {
        gDesa.tpsTerisi += 1;
        const nomorTps = item.tps?.nomor_tps || String(item.tps_id);
        const tpsGroupKey = `${desaKey}-tps-${item.tps_id}`;
        if (!gDesa.tpsMap.has(tpsGroupKey)) {
          gDesa.tpsMap.set(tpsGroupKey, {
            key: tpsGroupKey,
            nomorTps,
            entries: []
          });
        }
        gDesa.tpsMap.get(tpsGroupKey).entries.push({ item, idx });
      }
    });

    const grupList = Array.from(grupDesaMap.values()).sort((a, b) =>
      a.namaDesa.localeCompare(b.namaDesa)
    );

    listEl.innerHTML = grupList.map(g => {
      const isDesaOpen = openedDesaKtpIds.has(g.key);
      const subKec = (isSuper && g.namaKec) ? `${g.namaKec} • ` : '';

      // 1. Warga yang belum punya TPS tampil langsung di bagian atas kategori TPS
      const belumAdaTpsHtml = g.belumAdaTps.length > 0
        ? `
          <div class="ktp-unassigned-box">
            <div class="ktp-unassigned-label">⚠️ Belum Memiliki TPS (${g.belumAdaTps.length} KTP)</div>
            ${g.belumAdaTps.map(({ item, idx }) => renderKartuWarga(item, idx)).join('')}
          </div>
        `
        : '';

      // 2. Kategori per TPS diurutkan berdasarkan nomor TPS
      const tpsGroupsSorted = Array.from(g.tpsMap.values()).sort((a, b) =>
        String(a.nomorTps).localeCompare(String(b.nomorTps))
      );

      const kategoriTpsHtml = tpsGroupsSorted.map(tg => {
        const isTpsOpen = openedTpsKtpIds.has(tg.key);
        return `
          <div class="ktp-tps-group ${isTpsOpen ? 'expanded' : ''}" id="ktpTpsCard-${tg.key}">
            <div class="ktp-tps-head">
              <div class="ktp-tps-title">🗳️ TPS ${tg.nomorTps} (${tg.entries.length} KTP)</div>
              <button type="button" class="btn-rincian-ktp ${isTpsOpen ? 'active' : ''}" data-toggle-ktp-tps="${tg.key}">
                ${isTpsOpen ? 'Tutup Rincian ▴' : 'Rincian ▾'}
              </button>
            </div>
            <div class="ktp-tps-body ${isTpsOpen ? 'open' : ''}" id="ktpTpsBody-${tg.key}">
              ${tg.entries.map(({ item, idx }) => renderKartuWarga(item, idx)).join('')}
            </div>
          </div>
        `;
      }).join('');

      return `
        <div class="ktp-desa-group ${isDesaOpen ? 'expanded' : ''}" id="ktpGrpCard-${g.key}">
          <div class="ktp-desa-head">
            <div>
              <div class="ktp-desa-title">🏘️ ${g.namaDesa} (${g.totalKtp} KTP)</div>
              <div class="ktp-desa-sub">${subKec}${g.tpsTerisi} sudah ada TPS</div>
            </div>
            <button type="button" class="btn-rincian-ktp ${isDesaOpen ? 'active' : ''}" data-toggle-ktp-desa="${g.key}">
              ${isDesaOpen ? 'Tutup Rincian ▴' : 'Rincian ▾'}
            </button>
          </div>
          <div class="ktp-desa-body ${isDesaOpen ? 'open' : ''}" id="ktpGrpBody-${g.key}">
            ${belumAdaTpsHtml}
            ${kategoriTpsHtml}
          </div>
        </div>
      `;
    }).join('');

    // Toggle Rincian Desa
    listEl.querySelectorAll('[data-toggle-ktp-desa]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = String(btn.dataset.toggleKtpDesa);
        const bodyEl = document.getElementById(`ktpGrpBody-${key}`);
        const cardEl = document.getElementById(`ktpGrpCard-${key}`);
        if (!bodyEl) return;

        const akanBuka = !bodyEl.classList.contains('open');
        bodyEl.classList.toggle('open', akanBuka);
        if (cardEl) cardEl.classList.toggle('expanded', akanBuka);
        btn.classList.toggle('active', akanBuka);
        btn.textContent = akanBuka ? 'Tutup Rincian ▴' : 'Rincian ▾';

        if (akanBuka) openedDesaKtpIds.add(key);
        else openedDesaKtpIds.delete(key);
      });
    });

    // Toggle Rincian per TPS di dalam Desa
    listEl.querySelectorAll('[data-toggle-ktp-tps]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = String(btn.dataset.toggleKtpTps);
        const bodyEl = document.getElementById(`ktpTpsBody-${key}`);
        const cardEl = document.getElementById(`ktpTpsCard-${key}`);
        if (!bodyEl) return;

        const akanBuka = !bodyEl.classList.contains('open');
        bodyEl.classList.toggle('open', akanBuka);
        if (cardEl) cardEl.classList.toggle('expanded', akanBuka);
        btn.classList.toggle('active', akanBuka);
        btn.textContent = akanBuka ? 'Tutup Rincian ▴' : 'Rincian ▾';

        if (akanBuka) openedTpsKtpIds.add(key);
        else openedTpsKtpIds.delete(key);
      });
    });

    listEl.querySelectorAll('[data-edit-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = cacheListKtp[parseInt(btn.dataset.editIdx, 10)];
        if (item) bukaModalEdit(item);
      });
    });

    listEl.querySelectorAll('[data-hapus]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm(`Hapus data KTP atas nama ${btn.dataset.nama}?`)) return;
        const { error: delErr } = await supabase.from('data_ktp').delete().eq('id', btn.dataset.hapus);
        if (delErr) return showMsg(`Gagal menghapus: ${delErr.message}`, true);
        if (btn.dataset.desaId) openedDesaKtpIds.add(String(btn.dataset.desaId));
        showMsg(`Data ${btn.dataset.nama} berhasil dihapus.`);
        await muatKtp();
      });
    });
  }

  document.getElementById('formEditKtp').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btnUpdateKtp');
    const id = parseInt(document.getElementById('editKtpId').value, 10);
    const nama = document.getElementById('editKtpNama').value.trim().toUpperCase();
    const desa_id = isSuper ? parseInt(editDesaEl.value, 10) : profil.desa_id;
    const tpsVal = editTpsEl.value;
    const tps_id = tpsVal ? parseInt(tpsVal, 10) : null;
    const alamat = document.getElementById('editKtpAlamat').value.trim();

    btn.disabled = true;
    btn.textContent = 'Menyimpan perubahan...';

    const { error } = await supabase
      .from('data_ktp')
      .update({ nama, desa_id, tps_id, alamat })
      .eq('id', id);

    btn.disabled = false;
    btn.textContent = 'Simpan Perubahan';

    if (error) {
      return showMsg(`Gagal memperbarui data: ${error.message}`, true);
    }

    openedDesaKtpIds.add(String(desa_id));
    if (tps_id) openedTpsKtpIds.add(`${desa_id}-tps-${tps_id}`);
    tutupModalEdit();
    showMsg(`Data KTP ${nama} berhasil diperbarui.`);
    await muatKtp();
  });

  nikInput.addEventListener('input', () => {
    nikInput.value = nikInput.value.replace(/\D/g, '').slice(0, 16);
  });

  document.getElementById('formKtp').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btnSimpanKtp');
    const nik = nikInput.value.trim();
    const nama = document.getElementById('ktpNama').value.trim().toUpperCase();
    const desa_id = isSuper ? parseInt(desaEl.value, 10) : profil.desa_id;
    const tpsVal = tpsEl.value;
    const tps_id = tpsVal ? parseInt(tpsVal, 10) : null;
    const alamat = document.getElementById('ktpAlamat').value.trim();

    if (nik.length !== 16) {
      return showMsg('NIK harus pas 16 digit angka.', true);
    }
    if (!desa_id) {
      return showMsg('Desa belum dipilih.', true);
    }

    btn.disabled = true;
    btn.textContent = 'Memeriksa & menyimpan...';

    const { error } = await supabase.from('data_ktp').insert({
      nik,
      nama,
      desa_id,
      tps_id,
      alamat,
      pengepul_id: profil.id
    });

    btn.disabled = false;
    btn.textContent = 'Simpan Data KTP';

    if (error) {
      if (error.code === '23505') {
        return showMsg(`DITOLAK: NIK ${nik} sudah terdaftar di sistem (data ganda)!`, true);
      }
      return showMsg(`Gagal menyimpan: ${error.message}`, true);
    }

    nikInput.value = '';
    document.getElementById('ktpNama').value = '';
    document.getElementById('ktpAlamat').value = '';
    openedDesaKtpIds.add(String(desa_id));
    if (tps_id) openedTpsKtpIds.add(`${desa_id}-tps-${tps_id}`);
    tutupModalInput();
    showMsg(`Berhasil menyimpan KTP: ${nama} (${nik})`);
    await muatKtp();
  });

  let timerCari;
  document.getElementById('cariKtp').addEventListener('input', () => {
    clearTimeout(timerCari);
    timerCari = setTimeout(muatKtp, 350);
  });
  filterTpsEl.addEventListener('change', muatKtp);
  if (filterDesaEl) filterDesaEl.addEventListener('change', muatKtp);
  if (filterPenginputEl) filterPenginputEl.addEventListener('change', muatKtp);

  document.getElementById('btnExportKtp').addEventListener('click', async () => {
    const btn = document.getElementById('btnExportKtp');
    btn.textContent = 'Menyiapkan...';

    let query = supabase
      .from('data_ktp')
      .select('nik, nama, alamat, created_at, desa(nama_desa), tps(nomor_tps), users_tim(nama_lengkap, email)')
      .order('created_at', { ascending: false })
      .limit(15000);

    if (!isSuper && profil.desa_id) {
      query = query.eq('desa_id', profil.desa_id);
    } else if (filterDesaEl && filterDesaEl.value) {
      query = query.eq('desa_id', parseInt(filterDesaEl.value, 10));
    }

    if (filterPenginputEl && filterPenginputEl.value) {
      query = query.eq('pengepul_id', filterPenginputEl.value);
    }

    const { data, error } = await query;
    btn.textContent = '⬇ Unduh CSV';

    if (error || !data || data.length === 0) {
      return showMsg('Tidak ada data untuk diunduh.', true);
    }

    const baris = [
      ['NIK', 'Nama Lengkap', 'Desa', 'TPS', 'Alamat', 'Diinput Oleh', 'Email Penginput', 'Waktu Input'].join(','),
      ...data.map(r => [
        `"${r.nik}"`,
        `"${(r.nama || '').replace(/"/g, '""')}"`,
        `"${r.desa?.nama_desa || ''}"`,
        `"${r.tps?.nomor_tps || ''}"`,
        `"${(r.alamat || '').replace(/"/g, '""')}"`,
        `"${(r.users_tim?.nama_lengkap || '').replace(/"/g, '""')}"`,
        `"${r.users_tim?.email || ''}"`,
        `"${new Date(r.created_at).toLocaleString('id-ID')}"`
      ].join(','))
    ];

    const blob = new Blob([baris.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-ktp-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  });

  await muatKtp();
}
