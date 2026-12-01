import { supabase } from '../config.js';

const GDRIVE_UPLOAD_URL = 'https://script.google.com/macros/s/AKfycbyRDBzLTlR8GVCsBjFCt7ZzkNhL79Q6MMvY6RYLw7dmoVxLHToUnPIH3zlp6ssGdC3R/exec';

async function kompresDanUploadKeDrive(file, jenis, namaFile) {
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        resolve(dataUrl.split(',')[1]);
      };
      img.onerror = () => reject(new Error('File gambar tidak dapat dibaca.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Gagal membaca file dari HP.'));
    reader.readAsDataURL(file);
  });

  const res = await fetch(GDRIVE_UPLOAD_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      base64,
      mimeType: 'image/jpeg',
      fileName: namaFile,
      jenis
    })
  });

  const json = await res.json();
  if (!json.ok || !json.url) {
    throw new Error(json.error || 'Gagal mengunggah foto ke Google Drive.');
  }
  return json.url;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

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

      /* Progress bar target KTP */
      .ktp-progress-wrap {
        width: 100%;
        height: 8px;
        background: #e2e8f0;
        border-radius: 999px;
        overflow: hidden;
        margin-top: 8px;
      }
      .ktp-progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #2563eb, #10b981);
        border-radius: 999px;
        transition: width 0.3s ease;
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
      .pengepul-target-banner {
        background: #eff6ff;
        border: 1px solid #bfdbfe;
        border-radius: 10px;
        padding: 10px;
        margin-bottom: 10px;
      }
      .pengepul-target-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        font-weight: 700;
        color: #1e3a8a;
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

      /* Nama Pengepul & Jumlah Target KTP per Desa */
      .admin-rekap-card {
        background: #ffffff;
        border: 1.5px solid #2563eb;
        border-radius: 14px;
        padding: 12px;
        margin-bottom: 14px;
        box-shadow: 0 4px 14px rgba(37, 99, 235, 0.1);
      }
      .admin-rekap-top-bar {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 8px;
      }
      .admin-rekap-card-body {
        display: none;
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px solid #e2e8f0;
      }
      .admin-rekap-card-body.open {
        display: block;
      }
      .admin-search-wrap {
        position: relative;
        margin-bottom: 10px;
      }
      .admin-search-input {
        width: 100%;
        padding: 9px 34px 9px 12px;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        font-size: 13px;
        background: #f8fafc;
        color: #0f172a;
        box-sizing: border-box;
      }
      .admin-search-input:focus {
        outline: none;
        border-color: #2563eb;
        background: #ffffff;
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
      }
      .admin-search-clear {
        position: absolute;
        right: 8px;
        top: 50%;
        transform: translateY(-50%);
        width: 22px;
        height: 22px;
        border: none;
        border-radius: 50%;
        background: #e2e8f0;
        color: #334155;
        font-size: 14px;
        font-weight: 700;
        line-height: 1;
        cursor: pointer;
        display: none;
        align-items: center;
        justify-content: center;
      }
      .admin-search-clear.show {
        display: flex;
      }
      .admin-rekap-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
        max-height: 360px;
        overflow-y: auto;
        padding-right: 2px;
      }
      .admin-desa-group {
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        border-radius: 12px;
        padding: 10px 12px;
        transition: border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
      }
      .admin-desa-group.expanded {
        background: #ffffff;
        border: 1.5px solid #2563eb;
        box-shadow: 0 0 12px rgba(37, 99, 235, 0.22);
      }
      .admin-desa-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
      }
      .admin-desa-title-wrap {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
        min-width: 0;
        flex: 1;
      }
      .admin-desa-title {
        font-size: 13px;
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
        display: none;
        flex-direction: column;
        gap: 7px;
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px solid #e2e8f0;
      }
      .admin-desa-rows.open {
        display: flex;
      }
      .admin-rekap-row {
        background: #ffffff;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        padding: 9px 10px;
        cursor: pointer;
        transition: border-color 0.2s ease, background-color 0.2s ease;
      }
      .admin-rekap-row.selected {
        background: #eff6ff;
        border-color: #2563eb;
      }
      .admin-rekap-top {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 8px;
      }
      .admin-rekap-name {
        font-size: 13px;
        font-weight: 700;
        color: #0f172a;
      }
      .admin-rekap-meta {
        font-size: 11px;
        color: #64748b;
        margin-top: 2px;
        word-break: break-all;
      }
      .admin-rekap-actions {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 5px;
        flex-shrink: 0;
      }
      .admin-rekap-count {
        background: #1e3a8a;
        color: #ffffff;
        font-size: 11px;
        font-weight: 800;
        padding: 4px 9px;
        border-radius: 999px;
        white-space: nowrap;
      }
      .admin-rekap-count.done {
        background: #059669;
      }
      .btn-set-target {
        padding: 3px 8px;
        font-size: 10px;
        font-weight: 700;
        border-radius: 6px;
        border: 1px solid #93c5fd;
        background: #eff6ff;
        color: #1e3a8a;
        cursor: pointer;
      }
      .btn-set-target:active {
        transform: scale(0.97);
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
        flex-shrink: 0;
        white-space: nowrap;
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

      .btn-view-foto {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin-top: 6px;
        padding: 5px 10px;
        background: #ecfdf5;
        border: 1px solid #6ee7b7;
        color: #065f46;
        border-radius: 7px;
        font-size: 11px;
        font-weight: 700;
        text-decoration: none;
      }
      .btn-view-foto:active {
        transform: scale(0.98);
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

        <div class="pengepul-target-banner" id="bannerTargetPengepul">
          <div class="pengepul-target-row">
            <span id="labelTargetPengepul">🎯 Target KTP: Belum diatur</span>
            <span id="persenTargetPengepul">0%</span>
          </div>
          <div class="ktp-progress-wrap">
            <div class="ktp-progress-fill" id="barTargetPengepul" style="width:0%;"></div>
          </div>
          <div style="font-size:11px; color:#475569; margin-top:5px;" id="sisaTargetPengepul">
            Menunggu target dari Admin
          </div>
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
      <div class="admin-rekap-card" id="cardTargetPengepulUtama">
        <div class="admin-rekap-top-bar">
          <div>
            <div class="pengepul-summary-title">📋 Nama Pengepul & Jumlah Target KTP</div>
            <div class="pengepul-summary-sub" id="infoJumlahDesaPengepul" style="margin-top:3px;">Ketuk baris untuk filter • Atur target tiap pengepul</div>
          </div>
          <button type="button" class="btn-rincian-ktp" id="btnToggleCardTargetUtama">Rincian ▾</button>
        </div>
        <div class="admin-rekap-card-body" id="bodyCardTargetUtama">
          <div class="admin-search-wrap">
            <input type="text" id="cariDesaPengepul" class="admin-search-input" placeholder="🔍 Cari nama desa atau nama pengepul..." autocomplete="off" />
            <button type="button" id="clearCariDesaPengepul" class="admin-search-clear" title="Hapus pencarian">×</button>
          </div>
          <div id="rekapPerAdminList" class="admin-rekap-list">Memuat rekap pengepul KTP...</div>
        </div>
      </div>
    ` : ''}

    <button type="button" class="btn-open-ktp" id="openModalInputKtp">+ Input Data KTP Pendukung</button>

    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:12px; flex-wrap:wrap;">
        <h2 style="margin:0;">Data Terkumpul (<span id="totalKtpCount">0</span>)</h2>
        <button type="button" class="btn-mini" id="btnPrintKtp" style="background:#eff6ff; color:#1e3a8a; border-color:#93c5fd; font-weight:700;">🖨️ Print / Simpan</button>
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

          <div class="form-group">
            <label>Foto KTP (Opsional — Otomatis Dikompres)</label>
            <input type="file" id="ktpFoto" accept="image/*" />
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
          <input type="hidden" id="editKtpFotoLama" />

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

          <div class="form-group">
            <label>Ganti / Tambah Foto KTP (Opsional)</label>
            <div id="editFotoKtpInfo" style="margin-bottom:6px;"></div>
            <input type="file" id="editKtpFoto" accept="image/*" />
          </div>

          <button type="button" class="ktp-btn-cancel" id="batalModalEditKtp">Batal</button>
          <button type="submit" class="btn-primary" id="btnUpdateKtp">Simpan Perubahan</button>
        </form>
      </div>
    </div>

    <!-- POPUP 3: ATUR TARGET KTP PENGEPUL -->
    <div class="modal-ktp-bg" id="modalTargetPengepul">
      <div class="modal-ktp-box">
        <div class="modal-ktp-head">
          <h3>🎯 Atur Target Pengepul KTP</h3>
          <button type="button" class="modal-ktp-close" id="closeModalTarget">×</button>
        </div>
        <form id="formTargetPengepul">
          <input type="hidden" id="targetPengepulId" />

          <div class="form-group">
            <label>Nama Admin Pengepul KTP</label>
            <input type="text" id="targetPengepulNama" disabled style="background:#f1f5f9; font-weight:700;" />
          </div>

          <div class="form-group">
            <label>Target Jumlah KTP (isi 0 jika tanpa target)</label>
            <input type="number" id="targetPengepulAngka" inputmode="numeric" min="0" max="100000" placeholder="Contoh: 100" required />
          </div>

          <button type="button" class="ktp-btn-cancel" id="batalModalTarget">Batal</button>
          <button type="submit" class="btn-primary" id="btnSimpanTarget">Simpan Target KTP</button>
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

  let isCardTargetUtamaOpen = false;
  const openedAdminDesaIds = new Set();
  const openedDesaKtpIds = new Set();
  const openedTpsKtpIds = new Set();

  let daftarDesa = [];
  let daftarPengepul = [];
  let cacheListKtp = [];
  let cacheGrupDesaPengepul = [];
  let cacheRekapById = new Map();
  let targetPengepulAktif = Number(profil.target_ktp || 0);

  const desaEl = document.getElementById('ktpDesa');
  const tpsEl = document.getElementById('ktpTps');
  const filterDesaEl = document.getElementById('filterDesaKtp');
  const filterPenginputEl = document.getElementById('filterPenginputKtp');
  const filterTpsEl = document.getElementById('filterTpsKtp');
  const rekapPerAdminListEl = document.getElementById('rekapPerAdminList');
  const cariDesaPengepulEl = document.getElementById('cariDesaPengepul');
  const clearCariDesaPengepulEl = document.getElementById('clearCariDesaPengepul');
  const btnToggleCardTargetUtama = document.getElementById('btnToggleCardTargetUtama');
  const bodyCardTargetUtama = document.getElementById('bodyCardTargetUtama');

  function setStatusCardTargetUtama(buka) {
    isCardTargetUtamaOpen = Boolean(buka);
    if (bodyCardTargetUtama) {
      bodyCardTargetUtama.classList.toggle('open', isCardTargetUtamaOpen);
    }
    if (btnToggleCardTargetUtama) {
      btnToggleCardTargetUtama.classList.toggle('active', isCardTargetUtamaOpen);
      btnToggleCardTargetUtama.textContent = isCardTargetUtamaOpen ? 'Tutup Rincian ▴' : 'Rincian ▾';
    }
  }

  if (btnToggleCardTargetUtama) {
    btnToggleCardTargetUtama.addEventListener('click', () => {
      setStatusCardTargetUtama(!isCardTargetUtamaOpen);
    });
  }

  const modalInput = document.getElementById('modalInputKtp');
  const modalEdit = document.getElementById('modalEditKtp');
  const modalTarget = document.getElementById('modalTargetPengepul');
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

  function bukaModalTarget(pengepulObj) {
    document.getElementById('targetPengepulId').value = pengepulObj.id;
    document.getElementById('targetPengepulNama').value = `${pengepulObj.nama} (${pengepulObj.namaDesa})`;
    document.getElementById('targetPengepulAngka').value = pengepulObj.target || 0;
    modalTarget.classList.add('open');
    document.getElementById('targetPengepulAngka').focus();
  }
  function tutupModalTarget() {
    modalTarget.classList.remove('open');
  }
  document.getElementById('closeModalTarget').addEventListener('click', tutupModalTarget);
  document.getElementById('batalModalTarget').addEventListener('click', tutupModalTarget);
  modalTarget.addEventListener('click', (e) => {
    if (e.target === modalTarget) tutupModalTarget();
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

  async function muatDaftarPengepul() {
    if (!canSeeUploader) return;

    let qUsers = supabase
      .from('users_tim')
      .select('id, nama_lengkap, role, email, desa_id, target_ktp')
      .eq('role', 'pengepul')
      .order('nama_lengkap', { ascending: true });

    if (isAdminDesa && profil.desa_id) {
      qUsers = qUsers.eq('desa_id', profil.desa_id);
    }

    const { data: dUsers } = await qUsers;
    daftarPengepul = dUsers || [];
  }

  await muatDaftarPengepul();

  async function perbaruiStatistikPengepul() {
    if (!isPengepul || !profil?.id) return;

    const [{ data: milikSaya, error }, { data: profilTerbaru }] = await Promise.all([
      supabase
        .from('data_ktp')
        .select('tps_id, created_at')
        .eq('pengepul_id', profil.id),
      supabase
        .from('users_tim')
        .select('target_ktp')
        .eq('id', profil.id)
        .maybeSingle()
    ]);

    if (error || !milikSaya) return;

    const awalHariIni = new Date();
    awalHariIni.setHours(0, 0, 0, 0);

    const totalSaya = milikSaya.length;
    const adaTps = milikSaya.filter(r => Boolean(r.tps_id)).length;
    const belumTps = totalSaya - adaTps;
    const hariIni = milikSaya.filter(r => r.created_at && new Date(r.created_at) >= awalHariIni).length;
    const targetSaya = Number(profilTerbaru?.target_ktp ?? profil.target_ktp ?? 0);
    targetPengepulAktif = targetSaya;

    const elTotal = document.getElementById('statPengepulTotal');
    const elHariIni = document.getElementById('statPengepulHariIni');
    const elAda = document.getElementById('statPengepulAdaTps');
    const elBelum = document.getElementById('statPengepulBelumTps');

    if (elTotal) {
      elTotal.textContent = targetSaya > 0
        ? `${totalSaya.toLocaleString('id-ID')} / ${targetSaya.toLocaleString('id-ID')}`
        : totalSaya.toLocaleString('id-ID');
    }
    if (elHariIni) elHariIni.textContent = hariIni.toLocaleString('id-ID');
    if (elAda) elAda.textContent = adaTps.toLocaleString('id-ID');
    if (elBelum) elBelum.textContent = belumTps.toLocaleString('id-ID');

    const elLabelTarget = document.getElementById('labelTargetPengepul');
    const elPersenTarget = document.getElementById('persenTargetPengepul');
    const elBarTarget = document.getElementById('barTargetPengepul');
    const elSisaTarget = document.getElementById('sisaTargetPengepul');

    if (targetSaya > 0) {
      const persen = Math.min(100, Math.round((totalSaya / targetSaya) * 100));
      const sisa = Math.max(0, targetSaya - totalSaya);
      if (elLabelTarget) elLabelTarget.textContent = `🎯 Target: ${targetSaya.toLocaleString('id-ID')} KTP`;
      if (elPersenTarget) elPersenTarget.textContent = `${persen}%`;
      if (elBarTarget) elBarTarget.style.width = `${persen}%`;
      if (elSisaTarget) {
        elSisaTarget.textContent = sisa === 0
          ? '✅ Target KTP sudah tercapai!'
          : `Kurang ${sisa.toLocaleString('id-ID')} KTP lagi untuk mencapai target`;
      }
    } else {
      if (elLabelTarget) elLabelTarget.textContent = '🎯 Target KTP: Belum diatur';
      if (elPersenTarget) elPersenTarget.textContent = '-';
      if (elBarTarget) elBarTarget.style.width = '0%';
      if (elSisaTarget) elSisaTarget.textContent = 'Belum ada angka target dari Admin';
    }
  }

  function renderDaftarDesaPengepul() {
    if (!rekapPerAdminListEl) return;

    const kataCari = (cariDesaPengepulEl?.value || '').trim().toLowerCase();
    if (clearCariDesaPengepulEl) {
      clearCariDesaPengepulEl.classList.toggle('show', kataCari.length > 0);
    }

    if (cacheGrupDesaPengepul.length === 0) {
      rekapPerAdminListEl.innerHTML = `<div class="admin-rekap-meta">Belum ada akun Pengepul KTP yang terdaftar.</div>`;
      return;
    }

    const grupTersaring = cacheGrupDesaPengepul
      .map(grp => {
        const desaCocok = grp.namaDesa.toLowerCase().includes(kataCari);
        const rowsCocok = !kataCari || desaCocok
          ? grp.rows
          : grp.rows.filter(r =>
              r.nama.toLowerCase().includes(kataCari) ||
              r.email.toLowerCase().includes(kataCari)
            );
        return {
          ...grp,
          rowsTampil: rowsCocok,
          cocokLewatPengepul: Boolean(kataCari && !desaCocok && rowsCocok.length > 0)
        };
      })
      .filter(grp => grp.rowsTampil.length > 0);

    const infoSubEl = document.getElementById('infoJumlahDesaPengepul');
    if (infoSubEl) {
      infoSubEl.textContent = kataCari
        ? `Menampilkan ${grupTersaring.length} dari ${cacheGrupDesaPengepul.length} desa`
        : `${cacheGrupDesaPengepul.length} desa • ${daftarPengepul.length} pengepul`;
    }

    if (grupTersaring.length === 0) {
      rekapPerAdminListEl.innerHTML = `<div class="admin-rekap-meta">Desa atau pengepul "${cariDesaPengepulEl.value.trim()}" tidak ditemukan.</div>`;
      return;
    }

    const aktifId = filterPenginputEl ? filterPenginputEl.value : '';
    rekapPerAdminListEl.innerHTML = grupTersaring.map(grp => {
      const rowsSorted = [...grp.rowsTampil].sort((a, b) => b.total - a.total || a.nama.localeCompare(b.nama));
      const hasSelectedChild = rowsSorted.some(r => String(aktifId) === r.id);
      if (hasSelectedChild) openedAdminDesaIds.add(grp.desaKey);

      const isDesaOpen = openedAdminDesaIds.has(grp.desaKey) || grp.cocokLewatPengepul;
      const badgeDesa = grp.totalTargetDesa > 0
        ? `Target: ${grp.totalKtpDesa} / ${grp.totalTargetDesa} KTP`
        : `${grp.totalKtpDesa} KTP`;

      return `
        <div class="admin-desa-group ${isDesaOpen ? 'expanded' : ''}" id="adminDesaCard-${grp.desaKey}">
          <div class="admin-desa-head">
            <div class="admin-desa-title-wrap">
              <div class="admin-desa-title">🏘️ ${grp.namaDesa}</div>
              <div class="admin-desa-total">${badgeDesa} • ${grp.rows.length} pengepul</div>
            </div>
            <button type="button" class="btn-rincian-ktp ${isDesaOpen ? 'active' : ''}" data-toggle-admin-desa="${grp.desaKey}">
              ${isDesaOpen ? 'Tutup Rincian ▴' : 'Rincian ▾'}
            </button>
          </div>
          <div class="admin-desa-rows ${isDesaOpen ? 'open' : ''}" id="adminDesaBody-${grp.desaKey}">
            ${rowsSorted.map(item => {
              const isSelected = String(aktifId) === item.id;
              const punyaTarget = item.target > 0;
              const persen = punyaTarget ? Math.min(100, Math.round((item.total / item.target) * 100)) : 0;
              const tercapai = punyaTarget && item.total >= item.target;
              const labelCapaian = punyaTarget
                ? `${item.total} / ${item.target} KTP (${persen}%)`
                : `${item.total} KTP`;
              const teksTarget = punyaTarget
                ? `<strong style="color:#1e3a8a;">${item.target.toLocaleString('id-ID')} KTP</strong>`
                : `<span style="color:#94a3b8;">Belum diatur</span>`;

              return `
                <div class="admin-rekap-row ${isSelected ? 'selected' : ''}" data-select-penginput="${item.id}">
                  <div class="admin-rekap-top">
                    <div style="flex:1;">
                      <div class="admin-rekap-name">${item.nama}</div>
                      <div class="admin-rekap-meta">Target: ${teksTarget}${item.email ? ' • ' + item.email : ''} • ${item.adaTps} ada TPS</div>
                    </div>
                    <div class="admin-rekap-actions">
                      <div class="admin-rekap-count ${tercapai ? 'done' : ''}">${labelCapaian}</div>
                      <button type="button" class="btn-set-target" data-open-target="${item.id}">🎯 Atur Target</button>
                    </div>
                  </div>
                  ${punyaTarget ? `
                    <div class="ktp-progress-wrap">
                      <div class="ktp-progress-fill" style="width:${persen}%;"></div>
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }).join('');

    rekapPerAdminListEl.querySelectorAll('[data-toggle-admin-desa]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = String(btn.dataset.toggleAdminDesa);
        const bodyEl = document.getElementById(`adminDesaBody-${key}`);
        const cardEl = document.getElementById(`adminDesaCard-${key}`);
        if (!bodyEl) return;

        const akanBuka = !bodyEl.classList.contains('open');
        bodyEl.classList.toggle('open', akanBuka);
        if (cardEl) cardEl.classList.toggle('expanded', akanBuka);
        btn.classList.toggle('active', akanBuka);
        btn.textContent = akanBuka ? 'Tutup Rincian ▴' : 'Rincian ▾';

        if (akanBuka) openedAdminDesaIds.add(key);
        else openedAdminDesaIds.delete(key);
      });
    });

    rekapPerAdminListEl.querySelectorAll('[data-open-target]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const obj = cacheRekapById.get(String(btn.dataset.openTarget));
        if (obj) bukaModalTarget(obj);
      });
    });

    rekapPerAdminListEl.querySelectorAll('[data-select-penginput]').forEach(row => {
      row.addEventListener('click', async () => {
        if (!filterPenginputEl) return;
        const targetId = String(row.dataset.selectPenginput);
        filterPenginputEl.value = filterPenginputEl.value === targetId ? '' : targetId;
        await muatKtp();
      });
    });
  }

  if (cariDesaPengepulEl) {
    cariDesaPengepulEl.addEventListener('input', renderDaftarDesaPengepul);
  }
  if (clearCariDesaPengepulEl) {
    clearCariDesaPengepulEl.addEventListener('click', () => {
      if (cariDesaPengepulEl) {
        cariDesaPengepulEl.value = '';
        cariDesaPengepulEl.focus();
      }
      renderDaftarDesaPengepul();
    });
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
          const target = Number(u.target_ktp || 0);
          const namaDesa = namaDesaById.get(String(u.desa_id)) || '';
          const infoDesa = namaDesa ? ` [${namaDesa}]` : '';
          const infoTarget = target > 0 ? `${jml}/${target} KTP` : `${jml} KTP`;
          return `<option value="${u.id}">${u.nama_lengkap}${infoDesa} • ${infoTarget}</option>`;
        }).join('');

      const masihAdaDiOpsi = daftarPengepulTersaring.some(u => String(u.id) === String(selectedLama));
      filterPenginputEl.value = masihAdaDiOpsi ? selectedLama : '';
    }

    cacheRekapById = new Map();
    const daftarRekap = daftarPengepulTersaring.map(u => {
      const key = String(u.id);
      const desaKey = String(u.desa_id || 'tanpa-desa');
      const obj = {
        id: key,
        desaKey,
        namaDesa: namaDesaById.get(desaKey) || 'Desa Lainnya',
        nama: u.nama_lengkap,
        email: u.email || '',
        target: Number(u.target_ktp || 0),
        total: hitunganPerUser.get(key) || 0,
        adaTps: tpsTerisiPerUser.get(key) || 0
      };
      cacheRekapById.set(key, obj);
      return obj;
    });

    const grupPerDesaMap = new Map();
    daftarRekap.forEach(item => {
      if (!grupPerDesaMap.has(item.desaKey)) {
        grupPerDesaMap.set(item.desaKey, {
          desaKey: item.desaKey,
          namaDesa: item.namaDesa,
          totalKtpDesa: 0,
          totalTargetDesa: 0,
          rows: []
        });
      }
      const grp = grupPerDesaMap.get(item.desaKey);
      grp.totalKtpDesa += item.total;
      grp.totalTargetDesa += item.target;
      grp.rows.push(item);
    });

    cacheGrupDesaPengepul = Array.from(grupPerDesaMap.values()).sort((a, b) =>
      a.namaDesa.localeCompare(b.namaDesa)
    );

    renderDaftarDesaPengepul();
  }

  document.getElementById('formTargetPengepul').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btnSimpanTarget');
    const userId = document.getElementById('targetPengepulId').value;
    const angkaTarget = Math.max(0, parseInt(document.getElementById('targetPengepulAngka').value, 10) || 0);

    btn.disabled = true;
    btn.textContent = 'Menyimpan target...';

    const { error, count } = await supabase
      .from('users_tim')
      .update({ target_ktp: angkaTarget }, { count: 'exact' })
      .eq('id', userId);

    btn.disabled = false;
    btn.textContent = 'Simpan Target KTP';

    if (error) {
      tutupModalTarget();
      return showMsg(`Gagal menyimpan target: ${error.message}`, true);
    }

    if (count === 0) {
      tutupModalTarget();
      return showMsg('Target gagal tersimpan! Izin UPDATE tabel users_tim diblokir oleh RLS Supabase.', true);
    }

    const pengepulObj = daftarPengepul.find(u => String(u.id) === String(userId));
    setStatusCardTargetUtama(true);
    if (pengepulObj?.desa_id) {
      openedAdminDesaIds.add(String(pengepulObj.desa_id));
    }

    tutupModalTarget();
    await muatDaftarPengepul();
    showMsg(`Target KTP ${pengepulObj?.nama_lengkap || 'pengepul'} berhasil disimpan: ${angkaTarget.toLocaleString('id-ID')} KTP.`);
    await muatKtp();
  });

  isiDropdownTps(desaEl, tpsEl);
  desaEl.addEventListener('change', () => isiDropdownTps(desaEl, tpsEl));
  editDesaEl.addEventListener('change', () => isiDropdownTps(editDesaEl, editTpsEl));

  function bukaModalEdit(item) {
    document.getElementById('editKtpId').value = item.id;
    document.getElementById('editKtpFotoLama').value = item.foto_ktp_url || '';
    document.getElementById('editKtpNik').value = item.nik;
    document.getElementById('editKtpNama').value = item.nama;
    document.getElementById('editKtpAlamat').value = item.alamat || '';
    document.getElementById('editKtpFoto').value = '';

    const infoFotoEl = document.getElementById('editFotoKtpInfo');
    if (item.foto_ktp_url) {
      infoFotoEl.innerHTML = `<a href="${item.foto_ktp_url}" target="_blank" rel="noopener noreferrer" class="btn-view-foto">🪪 Lihat Foto KTP Saat Ini</a>`;
    } else {
      infoFotoEl.innerHTML = `<span style="font-size:11px; color:#64748b;">Belum ada foto KTP terlampir</span>`;
    }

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

    const tombolFotoHtml = item.foto_ktp_url
      ? `<div><a href="${item.foto_ktp_url}" target="_blank" rel="noopener noreferrer" class="btn-view-foto">🪪 Lihat Foto KTP</a></div>`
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
          ${tombolFotoHtml}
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
      .select('id, nik, nama, alamat, foto_ktp_url, desa_id, tps_id, pengepul_id, created_at, desa(nama_desa, kecamatan(nama_kecamatan)), tps(nomor_tps), users_tim(nama_lengkap, role, email)', { count: 'exact' })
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

      const belumAdaTpsHtml = g.belumAdaTps.length > 0
        ? `
          <div class="ktp-unassigned-box">
            <div class="ktp-unassigned-label">⚠️ Belum Memiliki TPS (${g.belumAdaTps.length} KTP)</div>
            ${g.belumAdaTps.map(({ item, idx }) => renderKartuWarga(item, idx)).join('')}
          </div>
        `
        : '';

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
    const nik = document.getElementById('editKtpNik').value.trim();
    const nama = document.getElementById('editKtpNama').value.trim().toUpperCase();
    const desa_id = isSuper ? parseInt(editDesaEl.value, 10) : profil.desa_id;
    const tpsVal = editTpsEl.value;
    const tps_id = tpsVal ? parseInt(tpsVal, 10) : null;
    const alamat = document.getElementById('editKtpAlamat').value.trim();
    const fileFotoBaru = document.getElementById('editKtpFoto').files?.[0];
    let foto_ktp_url = document.getElementById('editKtpFotoLama').value || null;

    btn.disabled = true;

    try {
      if (fileFotoBaru) {
        btn.textContent = 'Mengunggah foto KTP...';
        const namaFile = `KTP_${nik}_${nama.replace(/[^A-Z0-9]/g, '_')}.jpg`;
        foto_ktp_url = await kompresDanUploadKeDrive(fileFotoBaru, 'ktp', namaFile);
      }

      btn.textContent = 'Menyimpan perubahan...';
      const { error } = await supabase
        .from('data_ktp')
        .update({ nama, desa_id, tps_id, alamat, foto_ktp_url })
        .eq('id', id);

      if (error) throw new Error(error.message);

      openedDesaKtpIds.add(String(desa_id));
      if (tps_id) openedTpsKtpIds.add(`${desa_id}-tps-${tps_id}`);
      tutupModalEdit();
      showMsg(`Data KTP ${nama} berhasil diperbarui.`);
      await muatKtp();
    } catch (err) {
      showMsg(`Gagal memperbarui data: ${err.message}`, true);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Simpan Perubahan';
    }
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
    const fileFoto = document.getElementById('ktpFoto').files?.[0];

    if (nik.length !== 16) {
      return showMsg('NIK harus pas 16 digit angka.', true);
    }
    if (!desa_id) {
      return showMsg('Desa belum dipilih.', true);
    }

    btn.disabled = true;

    try {
      let foto_ktp_url = null;
      if (fileFoto) {
        btn.textContent = 'Mengunggah foto KTP...';
        const namaFile = `KTP_${nik}_${nama.replace(/[^A-Z0-9]/g, '_')}.jpg`;
        foto_ktp_url = await kompresDanUploadKeDrive(fileFoto, 'ktp', namaFile);
      }

      btn.textContent = 'Menyimpan data KTP...';
      const { error } = await supabase.from('data_ktp').insert({
        nik,
        nama,
        desa_id,
        tps_id,
        alamat,
        foto_ktp_url,
        pengepul_id: profil.id
      });

      if (error) {
        if (error.code === '23505') {
          throw new Error(`DITOLAK: NIK ${nik} sudah terdaftar di sistem (data ganda)!`);
        }
        throw new Error(error.message);
      }

      nikInput.value = '';
      document.getElementById('ktpNama').value = '';
      document.getElementById('ktpAlamat').value = '';
      document.getElementById('ktpFoto').value = '';
      openedDesaKtpIds.add(String(desa_id));
      if (tps_id) openedTpsKtpIds.add(`${desa_id}-tps-${tps_id}`);
      tutupModalInput();
      showMsg(`Berhasil menyimpan KTP: ${nama} (${nik})`);
      await muatKtp();
    } catch (err) {
      showMsg(err.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Simpan Data KTP';
    }
  });

  let timerCari;
  document.getElementById('cariKtp').addEventListener('input', () => {
    clearTimeout(timerCari);
    timerCari = setTimeout(muatKtp, 350);
  });
  filterTpsEl.addEventListener('change', muatKtp);
  if (filterDesaEl) filterDesaEl.addEventListener('change', muatKtp);
  if (filterPenginputEl) filterPenginputEl.addEventListener('change', muatKtp);

  document.getElementById('btnPrintKtp').addEventListener('click', async () => {
    const btn = document.getElementById('btnPrintKtp');
    btn.disabled = true;
    btn.textContent = 'Menyiapkan...';

    try {
      let query = supabase
        .from('data_ktp')
        .select('nik, nama, alamat, created_at, desa(nama_desa), tps(nomor_tps), users_tim(nama_lengkap)')
        .order('created_at', { ascending: false })
        .limit(15000);

      let judulLaporan = 'REKAP DATA KTP PENDUKUNG';
      let subJudul = '';

      if (isPengepul) {
        // Khusus Pengepul: hanya cetak data yang diinput oleh pengepul tersebut
        query = query.eq('pengepul_id', profil.id);
        const namaDesaUser = namaDesaById.get(String(profil.desa_id)) || '';
        judulLaporan = `REKAP SETORAN KTP — ${(profil.nama_lengkap || 'PENGEPUL').toUpperCase()}`;
        subJudul = namaDesaUser ? `Desa ${namaDesaUser}` : 'Pengepul KTP';
      } else {
        if (!isSuper && profil.desa_id) {
          query = query.eq('desa_id', profil.desa_id);
          subJudul = `Desa ${namaDesaById.get(String(profil.desa_id)) || ''}`;
        } else if (filterDesaEl && filterDesaEl.value) {
          query = query.eq('desa_id', parseInt(filterDesaEl.value, 10));
          subJudul = `Desa ${namaDesaById.get(String(filterDesaEl.value)) || ''}`;
        }

        if (filterPenginputEl && filterPenginputEl.value) {
          query = query.eq('pengepul_id', filterPenginputEl.value);
          const pObj = daftarPengepul.find(u => String(u.id) === String(filterPenginputEl.value));
          if (pObj) {
            judulLaporan = `REKAP SETORAN KTP — ${pObj.nama_lengkap.toUpperCase()}`;
          }
        }
      }

      if (filterTpsEl.value === 'kosong') {
        query = query.is('tps_id', null);
      } else if (filterTpsEl.value === 'ada') {
        query = query.not('tps_id', 'is', null);
      }

      const { data, error } = await query;

      if (error || !data || data.length === 0) {
        return showMsg('Tidak ada data KTP untuk dicetak / disimpan.', true);
      }

      const totalData = data.length;
      const sudahTps = data.filter(r => Boolean(r.tps?.nomor_tps)).length;
      const belumTps = totalData - sudahTps;
      const waktuCetak = new Date().toLocaleString('id-ID', {
        day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
      });

      const infoTargetHtml = isPengepul
        ? `<div><strong>Nama Pengepul:</strong> ${escapeHtml(profil.nama_lengkap || '-')}</div>
           <div><strong>Capaian / Target:</strong> ${totalData.toLocaleString('id-ID')}${targetPengepulAktif > 0 ? ' / ' + targetPengepulAktif.toLocaleString('id-ID') + ' KTP' : ' KTP'}</div>`
        : '';

      const barisTabel = data.map((r, i) => `
        <tr>
          <td style="text-align:center;">${i + 1}</td>
          <td style="font-family:monospace; font-weight:600;">${escapeHtml(r.nik)}</td>
          <td><strong>${escapeHtml(r.nama)}</strong></td>
          <td>${escapeHtml(r.desa?.nama_desa || '-')}</td>
          <td style="text-align:center;">${r.tps?.nomor_tps ? 'TPS ' + escapeHtml(r.tps.nomor_tps) : '-'}</td>
          <td>${escapeHtml(r.alamat || '-')}</td>
          ${!isPengepul ? `<td>${escapeHtml(r.users_tim?.nama_lengkap || '-')}</td>` : ''}
        </tr>
      `).join('');

      const htmlPrint = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(judulLaporan)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 18px;
      background: #ffffff;
    }
    .toolbar-print {
      display: flex;
      gap: 8px;
      margin-bottom: 16px;
      padding-bottom: 12px;
      border-bottom: 1px solid #e2e8f0;
    }
    .btn-act {
      padding: 10px 14px;
      border-radius: 8px;
      border: none;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-print-now { background: #1e3a8a; color: #ffffff; }
    .btn-close-win { background: #e2e8f0; color: #334155; }
    .kop {
      border-bottom: 2px solid #1e3a8a;
      padding-bottom: 10px;
      margin-bottom: 12px;
    }
    .kop h1 {
      margin: 0;
      font-size: 17px;
      color: #1e3a8a;
    }
    .kop .sub {
      font-size: 12px;
      color: #475569;
      margin-top: 3px;
    }
    .meta-box {
      display: flex;
      flex-wrap: wrap;
      gap: 12px 24px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px 12px;
      font-size: 12px;
      margin-bottom: 12px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11.5px;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 6px 8px;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: #1e3a8a;
      color: #ffffff;
      font-weight: 700;
    }
    tr:nth-child(even) td {
      background: #f8fafc;
    }
    @media print {
      .toolbar-print { display: none !important; }
      body { padding: 0; }
      th { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="toolbar-print">
    <button type="button" class="btn-act btn-print-now" onclick="window.print()">🖨️ Cetak / Simpan PDF</button>
    <button type="button" class="btn-act btn-close-win" onclick="window.close()">Tutup</button>
  </div>

  <div class="kop">
    <h1>${escapeHtml(judulLaporan)}</h1>
    <div class="sub">${subJudul ? escapeHtml(subJudul) + ' • ' : ''}Dicetak pada ${escapeHtml(waktuCetak)}</div>
  </div>

  <div class="meta-box">
    ${infoTargetHtml}
    <div><strong>Total KTP Terkumpul:</strong> ${totalData.toLocaleString('id-ID')} KTP</div>
    <div><strong>Sudah Ada TPS:</strong> ${sudahTps.toLocaleString('id-ID')}</div>
    <div><strong>Belum Ada TPS:</strong> ${belumTps.toLocaleString('id-ID')}</div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:36px; text-align:center;">No</th>
        <th>NIK</th>
        <th>Nama Lengkap</th>
        <th>Desa</th>
        <th style="text-align:center;">TPS</th>
        <th>Alamat / Dusun</th>
        ${!isPengepul ? '<th>Pengepul</th>' : ''}
      </tr>
    </thead>
    <tbody>
      ${barisTabel}
    </tbody>
  </table>

  <script>
    window.addEventListener('load', () => {
      setTimeout(() => window.print(), 300);
    });
  </script>
</body>
</html>`;

      const winPrint = window.open('', '_blank');
      if (winPrint) {
        winPrint.document.open();
        winPrint.document.write(htmlPrint);
        winPrint.document.close();
      } else {
        // Fallback jika pop-up diblokir browser HP: cetak lewat iframe tersembunyi
        const iframe = document.createElement('iframe');
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        document.body.appendChild(iframe);
        const doc = iframe.contentWindow.document;
        doc.open();
        doc.write(htmlPrint);
        doc.close();
        setTimeout(() => {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
          setTimeout(() => iframe.remove(), 2000);
        }, 400);
      }
    } finally {
      btn.disabled = false;
      btn.textContent = '🖨️ Print / Simpan';
    }
  });

  await muatKtp();
}
