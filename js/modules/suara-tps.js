import { supabase } from '../config.js';

const GDRIVE_UPLOAD_URL = 'https://script.google.com/macros/s/AKfycbyRDBzLTlR8GVCsBjFCt7ZzkNhL79Q6MMvY6RYLw7dmoVxLHToUnPIH3zlp6ssGdC3R/exec';

async function kompresDanUploadKeDrive(file, jenis, namaFile) {
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1500;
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
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        resolve(dataUrl.split(',')[1]);
      };
      img.onerror = () => reject(new Error('File foto C1 tidak dapat dibaca.'));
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
    throw new Error(json.error || 'Gagal mengunggah foto C1 ke Google Drive.');
  }
  return json.url;
}

export async function render(container, profil) {
  const isSuper = profil.role === 'super_admin';
  const isAdminDesa = profil.role === 'admin_desa';
  const isSaksi = profil.role === 'saksi';
  const canManage = isSuper || isAdminDesa;

  if (isSaksi && (!profil.desa_id || !profil.tps_id)) {
    container.innerHTML = `
      <div class="card">
        <h2>Akun Saksi Belum Terhubung ke TPS</h2>
        <p style="font-size:14px; color:#64748b;">
          Akun Anda belum diatur lokasi Desa dan Nomor TPS-nya. Silakan hubungi Admin Desa atau Super Admin untuk melengkapi penugasan TPS Anda.
        </p>
      </div>`;
    return;
  }

  const labelTombolUtama = isSaksi
    ? '📝 Input Hasil Suara TPS (Model C1)'
    : '📝 Input / Koreksi Suara TPS (Model C1)';

  container.innerHTML = `
    <style>
      .btn-open-suara {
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
      .btn-open-suara:active {
        transform: scale(0.99);
      }

      .suara-header-row {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 10px;
        margin-bottom: 12px;
      }

      #filterDesaSuara {
        width: 100%;
        max-width: 100%;
        min-width: 0;
        padding: 8px 10px;
        font-size: 12.5px;
      }

      /* Level 1: Grup Kecamatan */
      .suara-kec-group {
        background: #ffffff;
        border: 1px solid #cbd5e1;
        border-radius: 12px;
        padding: 12px;
        margin-bottom: 12px;
        transition: border-color 0.2s ease, box-shadow 0.2s ease;
      }
      .suara-kec-group.expanded {
        border: 1.5px solid #2563eb;
        box-shadow: 0 0 12px rgba(37, 99, 235, 0.26);
      }
      .suara-kec-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .suara-kec-title {
        font-size: 13px;
        font-weight: 800;
        color: #1e3a8a;
        text-transform: uppercase;
      }
      .suara-kec-sub {
        font-size: 11px;
        color: #64748b;
        margin-top: 2px;
      }
      .suara-kec-body {
        display: none;
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px solid #e2e8f0;
      }
      .suara-kec-body.open {
        display: block;
      }

      /* Level 2: Grup Desa di dalam Kecamatan */
      .suara-desa-group {
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        padding: 10px 12px;
        margin-top: 8px;
        transition: border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
      }
      .suara-desa-group:first-child {
        margin-top: 0;
      }
      .suara-desa-group.expanded {
        background: #ffffff;
        border: 1.5px solid #2563eb;
        box-shadow: 0 0 12px rgba(37, 99, 235, 0.24);
      }
      .suara-desa-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .suara-desa-title {
        font-size: 13px;
        font-weight: 700;
        color: #0f172a;
      }
      .suara-desa-sub {
        font-size: 11px;
        color: #64748b;
        margin-top: 2px;
      }
      .suara-desa-body {
        display: none;
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px dashed #cbd5e1;
      }
      .suara-desa-body.open {
        display: block;
      }

      .btn-rincian-suara {
        padding: 5px 9px;
        font-size: 11px;
        font-weight: 700;
        border-radius: 6px;
        border: 1px solid #bfdbfe;
        background: #eff6ff;
        color: #1e3a8a;
        cursor: pointer;
      }
      .btn-rincian-suara.active {
        background: #1e3a8a;
        border-color: #1e3a8a;
        color: #ffffff;
      }

      /* Level 3: Kartu Laporan TPS dengan garis biru menyala saat rincian desa dibuka */
      .suara-tps-item {
        background: #f8fafc;
        border: 1.5px solid #e2e8f0;
        border-radius: 10px;
        padding: 10px 12px;
        margin-top: 8px;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        transition: border-color 0.25s ease, box-shadow 0.25s ease, background-color 0.25s ease;
      }
      .suara-tps-item:first-child {
        margin-top: 0;
      }
      .suara-desa-body.open .suara-tps-item {
        background: #ffffff;
        border-color: #3b82f6;
        box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.16), 0 0 12px rgba(37, 99, 235, 0.2);
      }

      .btn-view-c1 {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin-top: 7px;
        padding: 5px 10px;
        background: #ecfdf5;
        border: 1px solid #6ee7b7;
        color: #065f46;
        border-radius: 7px;
        font-size: 11px;
        font-weight: 700;
        text-decoration: none;
      }
      .btn-view-c1:active {
        transform: scale(0.98);
      }

      .btn-hapus-suara {
        color: #dc2626 !important;
        border-color: #fecaca !important;
        background: #fef2f2 !important;
      }

      /* Gaya Modal Pop-up Suara TPS */
      .modal-suara-bg {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.55);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 14px;
        z-index: 999;
      }
      .modal-suara-bg.open { display: flex; }
      .modal-suara-box {
        width: 100%;
        max-width: 430px;
        max-height: 88vh;
        overflow-y: auto;
        background: #ffffff;
        border-radius: 18px;
        padding: 20px;
        box-shadow: 0 12px 32px rgba(15, 23, 42, 0.25);
        animation: popSuara 0.16s ease-out;
      }
      @keyframes popSuara {
        from { transform: scale(0.95); opacity: 0; }
        to { transform: scale(1); opacity: 1; }
      }
      .modal-suara-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 14px;
      }
      .modal-suara-head h3 {
        font-size: 17px;
        font-weight: 700;
        color: #0f172a;
      }
      .modal-suara-close {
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
      .suara-btn-cancel {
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
      .suara-btn-delete-modal {
        width: 100%;
        padding: 11px;
        background: #fef2f2;
        color: #dc2626;
        border: 1px solid #fecaca;
        font-size: 13px;
        font-weight: 700;
        border-radius: 10px;
        cursor: pointer;
        margin-top: 10px;
      }
    </style>

    <div id="msgSuara" class="msg"></div>

    <button type="button" class="btn-open-suara" id="openModalSuara">${labelTombolUtama}</button>

    <div class="card">
      <div class="suara-header-row">
        <h2 style="margin:0;">Laporan Suara Masuk (<span id="jumlahTpsMasuk">0</span> TPS)</h2>
        ${isSuper ? `<select id="filterDesaSuara"><option value="">Semua Desa</option></select>` : ''}
      </div>
      <div id="listSuara">Memuat laporan suara...</div>
    </div>

    <!-- POPUP INPUT / KOREKSI SUARA TPS -->
    <div class="modal-suara-bg" id="modalInputSuara">
      <div class="modal-suara-box">
        <div class="modal-suara-head">
          <h3>${isSaksi ? 'Input Hasil Suara (Model C1)' : 'Input / Koreksi Suara (Model C1)'}</h3>
          <button type="button" class="modal-suara-close" id="closeModalSuara">×</button>
        </div>

        <div id="lockBanner" style="display:none; padding:11px 12px; border-radius:10px; font-size:13px; margin-bottom:12px;"></div>

        <form id="formSuara">
          <div class="form-grid">
            <div class="form-group">
              <label>Desa / Kelurahan</label>
              <select id="suaraDesa" required ${!isSuper ? 'disabled' : ''}></select>
            </div>
            <div class="form-group">
              <label>Nomor TPS</label>
              <select id="suaraTps" required ${isSaksi ? 'disabled' : ''}></select>
            </div>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label>Perolehan Suara Calon</label>
              <input type="number" id="suaraCalon" inputmode="numeric" min="0" placeholder="0" required />
            </div>
            <div class="form-group">
              <label>Suara Tidak Sah (Opsional)</label>
              <input type="number" id="suaraTidakSah" inputmode="numeric" min="0" placeholder="0" />
            </div>
          </div>

          <div class="form-group">
            <label>Foto C1 Plano <span id="labelWajibC1" style="color:#dc2626; font-weight:700;">(Wajib)</span></label>
            <div id="infoFotoC1Lama" style="margin-bottom:6px;"></div>
            <input type="file" id="suaraFotoC1" accept="image/*" required />
          </div>

          <div class="form-group">
            <label>Catatan Saksi / Keterangan C1 (Opsional)</label>
            <input type="text" id="suaraCatatan" placeholder="Contoh: Saksi hadir lengkap, C1 plano aman" />
          </div>

          <button type="button" class="suara-btn-cancel" id="batalModalSuara">Batal</button>
          <button type="submit" class="btn-primary" id="btnSimpanSuara">Kirim Hasil Suara TPS</button>
          ${canManage ? `<button type="button" class="suara-btn-delete-modal" id="btnHapusSuaraModal" style="display:none;">🗑️ Hapus Laporan Suara TPS Ini</button>` : ''}
        </form>
      </div>
    </div>
  `;

  const msgEl = document.getElementById('msgSuara');
  const showMsg = (text, isErr = false) => {
    msgEl.textContent = text;
    msgEl.className = `msg ${isErr ? 'err' : 'ok'}`;
    msgEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const openedKecSuaraIds = new Set();
  const openedDesaSuaraIds = new Set();

  let daftarDesa = [];
  let existingRecord = null;

  const modalSuara = document.getElementById('modalInputSuara');
  const desaEl = document.getElementById('suaraDesa');
  const tpsEl = document.getElementById('suaraTps');
  const inputCalon = document.getElementById('suaraCalon');
  const inputTidakSah = document.getElementById('suaraTidakSah');
  const inputFotoC1 = document.getElementById('suaraFotoC1');
  const infoFotoC1Lama = document.getElementById('infoFotoC1Lama');
  const labelWajibC1 = document.getElementById('labelWajibC1');
  const inputCatatan = document.getElementById('suaraCatatan');
  const btnSimpan = document.getElementById('btnSimpanSuara');
  const btnHapusModal = document.getElementById('btnHapusSuaraModal');
  const lockBanner = document.getElementById('lockBanner');
  const filterDesaEl = document.getElementById('filterDesaSuara');

  function bukaModalSuara() {
    modalSuara.classList.add('open');
    if (!inputCalon.disabled) inputCalon.focus();
  }
  function tutupModalSuara() {
    modalSuara.classList.remove('open');
  }

  document.getElementById('openModalSuara').addEventListener('click', bukaModalSuara);
  document.getElementById('closeModalSuara').addEventListener('click', tutupModalSuara);
  document.getElementById('batalModalSuara').addEventListener('click', tutupModalSuara);
  modalSuara.addEventListener('click', (e) => {
    if (e.target === modalSuara) tutupModalSuara();
  });

  function setFormDisabled(disabled) {
    inputCalon.disabled = disabled;
    inputTidakSah.disabled = disabled;
    inputFotoC1.disabled = disabled;
    inputCatatan.disabled = disabled;
  }

  function isiDropdownTps() {
    const desaId = parseInt(desaEl.value, 10);
    const desa = daftarDesa.find(d => d.id === desaId);
    const listTps = (desa?.tps || []).sort((a, b) => a.nomor_tps.localeCompare(b.nomor_tps));

    tpsEl.innerHTML = listTps.length > 0
      ? listTps.map(t => `<option value="${t.id}" ${t.id === profil.tps_id ? 'selected' : ''}>TPS ${t.nomor_tps}</option>`).join('')
      : '<option value="">-- Belum ada TPS --</option>';
  }

  async function hapusDataSuaraTps(tpsId, labelTps, kecId = '', desaId = '') {
    const yakin = confirm(
      `Hapus laporan hasil suara untuk ${labelTps}?\n\n` +
      `Angka suara dan lampiran C1 TPS ini akan dihapus dari sistem dan halaman Pantau Live.`
    );
    if (!yakin) return false;

    const { error: delErr, count } = await supabase
      .from('suara_tps')
      .delete({ count: 'exact' })
      .eq('tps_id', tpsId);

    if (delErr) {
      showMsg(`Gagal menghapus laporan suara: ${delErr.message}`, true);
      return false;
    }
    if (count === 0) {
      showMsg('Penghapusan ditolak oleh izin server (RLS).', true);
      return false;
    }

    if (kecId) openedKecSuaraIds.add(`kec-${kecId}`);
    if (desaId) openedDesaSuaraIds.add(`desa-${desaId}`);

    showMsg(`Laporan hasil suara ${labelTps} berhasil dihapus.`);
    await isiFormJikaSudahAda();
    await muatLaporanSuara();
    return true;
  }

  async function isiFormJikaSudahAda() {
    const tpsId = parseInt(tpsEl.value, 10);
    existingRecord = null;
    inputFotoC1.value = '';

    if (!tpsId) {
      inputCalon.value = '';
      inputTidakSah.value = '';
      inputCatatan.value = '';
      infoFotoC1Lama.innerHTML = '';
      inputFotoC1.required = true;
      labelWajibC1.textContent = '(Wajib)';
      lockBanner.style.display = 'none';
      if (btnHapusModal) btnHapusModal.style.display = 'none';
      return;
    }

    const { data } = await supabase
      .from('suara_tps')
      .select('id, suara_calon, suara_tidak_sah, foto_c1_url, catatan, terkunci')
      .eq('tps_id', tpsId)
      .maybeSingle();

    existingRecord = data || null;

    if (existingRecord) {
      inputCalon.value = existingRecord.suara_calon ?? 0;
      inputTidakSah.value = existingRecord.suara_tidak_sah ?? 0;
      inputCatatan.value = existingRecord.catatan || '';
      if (btnHapusModal) btnHapusModal.style.display = 'block';

      if (existingRecord.foto_c1_url) {
        inputFotoC1.required = false;
        labelWajibC1.textContent = '(Opsional jika tidak ganti foto)';
        infoFotoC1Lama.innerHTML = `<a href="${existingRecord.foto_c1_url}" target="_blank" rel="noopener noreferrer" class="btn-view-c1">🖼️ Lihat Foto C1 Saat Ini</a>`;
      } else {
        inputFotoC1.required = true;
        labelWajibC1.textContent = '(Wajib)';
        infoFotoC1Lama.innerHTML = `<span style="font-size:11px; color:#dc2626;">Belum ada foto C1 terlampir</span>`;
      }

      const isLocked = existingRecord.terkunci !== false;

      if (isSaksi) {
        if (isLocked) {
          setFormDisabled(true);
          btnSimpan.style.display = 'none';
          lockBanner.style.display = 'block';
          lockBanner.style.background = '#fef3c7';
          lockBanner.style.border = '1px solid #fde68a';
          lockBanner.style.color = '#92400e';
          lockBanner.innerHTML = '<strong>🔒 Data Suara TPS Sudah Terkunci</strong><br>Laporan suara sudah masuk ke pusat. Jika ada kesalahan angka, hubungi <strong>Admin Desa</strong> untuk membuka kunci atau mengoreksi data.';
        } else {
          setFormDisabled(false);
          btnSimpan.style.display = 'block';
          btnSimpan.textContent = 'Kirim Perbaikan & Kunci Suara';
          lockBanner.style.display = 'block';
          lockBanner.style.background = '#d1fae5';
          lockBanner.style.border = '1px solid #a7f3d0';
          lockBanner.style.color = '#065f46';
          lockBanner.innerHTML = '<strong>🔓 Kunci Dibuka oleh Admin</strong><br>Silakan perbaiki angka sesuai formulir C1 Plano lalu tekan tombol simpan. Data akan otomatis terkunci kembali setelah dikirim.';
        }
      } else {
        setFormDisabled(false);
        btnSimpan.style.display = 'block';
        btnSimpan.textContent = 'Simpan Perubahan Suara';
        lockBanner.style.display = 'block';
        lockBanner.style.background = isLocked ? '#eff6ff' : '#fef3c7';
        lockBanner.style.border = isLocked ? '1px solid #bfdbfe' : '1px solid #fde68a';
        lockBanner.style.color = isLocked ? '#1e3a8a' : '#92400e';
        lockBanner.innerHTML = isLocked
          ? '🔒 <strong>Status TPS ini: Terkunci.</strong> Anda dapat langsung mengubah angka atau foto C1 di bawah jika terjadi kesalahan.'
          : '🔓 <strong>Status TPS ini: Kunci Terbuka.</strong> Saksi sedang diizinkan mengirim ulang angka dari HP-nya.';
      }
    } else {
      inputCalon.value = '';
      inputTidakSah.value = '';
      inputCatatan.value = '';
      infoFotoC1Lama.innerHTML = '';
      inputFotoC1.required = true;
      labelWajibC1.textContent = '(Wajib)';
      setFormDisabled(false);
      btnSimpan.style.display = 'block';
      btnSimpan.textContent = 'Kirim Hasil Suara TPS';
      lockBanner.style.display = 'none';
      if (btnHapusModal) btnHapusModal.style.display = 'none';
    }
  }

  let queryDesa = supabase
    .from('desa')
    .select('id, nama_desa, kecamatan_id, kecamatan(nama_kecamatan), tps(id, nomor_tps)')
    .order('nama_desa', { ascending: true });

  if (!isSuper && profil.desa_id) {
    queryDesa = queryDesa.eq('id', profil.desa_id);
  }

  const { data: dDesa } = await queryDesa;
  daftarDesa = dDesa || [];

  desaEl.innerHTML = daftarDesa.length > 0
    ? daftarDesa.map(d => {
        const namaKec = (isSuper && d.kecamatan?.nama_kecamatan) ? `${d.kecamatan.nama_kecamatan} — ` : '';
        return `<option value="${d.id}" ${d.id === profil.desa_id ? 'selected' : ''}>${namaKec}${d.nama_desa}</option>`;
      }).join('')
    : '<option value="">-- Belum ada data desa --</option>';

  if (filterDesaEl) {
    filterDesaEl.innerHTML = '<option value="">Semua Desa</option>' +
      daftarDesa.map(d => {
        const namaKec = d.kecamatan?.nama_kecamatan ? `${d.kecamatan.nama_kecamatan} — ` : '';
        return `<option value="${d.id}">${namaKec}${d.nama_desa}</option>`;
      }).join('');
  }

  isiDropdownTps();
  await isiFormJikaSudahAda();

  desaEl.addEventListener('change', async () => {
    isiDropdownTps();
    await isiFormJikaSudahAda();
  });

  tpsEl.addEventListener('change', isiFormJikaSudahAda);

  if (btnHapusModal) {
    btnHapusModal.addEventListener('click', async () => {
      const tpsId = parseInt(tpsEl.value, 10);
      const desaId = parseInt(desaEl.value, 10);
      if (!tpsId) return;
      const nomorTpsText = tpsEl.options[tpsEl.selectedIndex]?.text || `TPS ${tpsId}`;
      const desaObj = daftarDesa.find(d => d.id === desaId);
      const label = `${nomorTpsText}${desaObj?.nama_desa ? ' (' + desaObj.nama_desa + ')' : ''}`;

      const ok = await hapusDataSuaraTps(tpsId, label, desaObj?.kecamatan_id || '', desaId || '');
      if (ok) tutupModalSuara();
    });
  }

  function renderKartuTpsSuara(item) {
    const isLocked = item.terkunci !== false;
    const badgeKunci = isLocked
      ? `<span class="badge" style="background:#f1f5f9; color:#334155;">🔒 Terkunci</span>`
      : `<span class="badge" style="background:#fef3c7; color:#92400e;">🔓 Terbuka</span>`;

    const kecIdVal = item.desa?.kecamatan_id || '';
    const desaIdVal = item.desa_id || '';
    const labelTps = `TPS ${item.tps?.nomor_tps || '-'} (${item.desa?.nama_desa || 'Desa'})`;

    const tombolFotoC1 = item.foto_c1_url
      ? `<div><a href="${item.foto_c1_url}" target="_blank" rel="noopener noreferrer" class="btn-view-c1">🖼️ Lihat Foto C1</a></div>`
      : '';

    const aksiAdmin = canManage ? `
      <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:8px; width:100%;">
        <button type="button" class="btn-mini btn-edit-suara" data-desa="${desaIdVal}" data-tps="${item.tps_id}" data-kec="${kecIdVal}">
          ✏️ Edit Angka
        </button>
        <button type="button" class="btn-mini btn-toggle-kunci" data-tps="${item.tps_id}" data-desa="${desaIdVal}" data-kec="${kecIdVal}" data-locked="${isLocked}">
          ${isLocked ? '🔓 Buka Kunci' : '🔒 Kunci'}
        </button>
        <button type="button" class="btn-mini btn-hapus-suara" data-hapus-tps="${item.tps_id}" data-label="${labelTps}" data-desa="${desaIdVal}" data-kec="${kecIdVal}">
          🗑️ Hapus
        </button>
      </div>` : '';

    return `
      <div class="suara-tps-item">
        <div style="width:100%; display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
          <strong>TPS ${item.tps?.nomor_tps || '-'}</strong>
          <div style="display:flex; gap:5px; align-items:center;">
            ${badgeKunci}
            <span class="badge" style="background:#d1fae5; color:#065f46; font-size:12px;">
              ${Number(item.suara_calon || 0).toLocaleString('id-ID')} Suara
            </span>
          </div>
        </div>
        <div style="font-size:12px; color:#475569; margin-top:4px;">
          Tidak Sah: <strong>${Number(item.suara_tidak_sah || 0).toLocaleString('id-ID')}</strong>
          ${item.users_tim?.nama_lengkap ? ' • Saksi: ' + item.users_tim.nama_lengkap : ''}
        </div>
        ${item.catatan ? `<div style="font-size:12px; color:#64748b; margin-top:2px;">Catatan: ${item.catatan}</div>` : ''}
        ${tombolFotoC1}
        ${aksiAdmin}
      </div>
    `;
  }

  function renderKelompokDesaSuara(desaObj) {
    const isDesaOpen = openedDesaSuaraIds.has(desaObj.key);
    const tpsUrut = [...desaObj.items].sort((a, b) =>
      String(a.tps?.nomor_tps || '').localeCompare(String(b.tps?.nomor_tps || ''))
    );

    return `
      <div class="suara-desa-group ${isDesaOpen ? 'expanded' : ''}" id="suaraDesaCard-${desaObj.key}">
        <div class="suara-desa-head">
          <div>
            <div class="suara-desa-title">🏘️ ${desaObj.namaDesa} (${tpsUrut.length} TPS)</div>
            <div class="suara-desa-sub">Total Suara Desa: <strong>${desaObj.totalSuara.toLocaleString('id-ID')}</strong></div>
          </div>
          <button type="button" class="btn-rincian-suara ${isDesaOpen ? 'active' : ''}" data-toggle-suara-desa="${desaObj.key}">
            ${isDesaOpen ? 'Tutup Rincian ▴' : 'Rincian TPS ▾'}
          </button>
        </div>
        <div class="suara-desa-body ${isDesaOpen ? 'open' : ''}" id="suaraDesaBody-${desaObj.key}">
          ${tpsUrut.map(renderKartuTpsSuara).join('')}
        </div>
      </div>
    `;
  }

  async function muatLaporanSuara() {
    const listEl = document.getElementById('listSuara');
    let query = supabase
      .from('suara_tps')
      .select('id, desa_id, tps_id, suara_calon, suara_tidak_sah, foto_c1_url, catatan, terkunci, created_at, desa(nama_desa, kecamatan_id, kecamatan(nama_kecamatan)), tps(nomor_tps), users_tim(nama_lengkap)')
      .order('created_at', { ascending: false });

    if (!isSuper && profil.desa_id) {
      query = query.eq('desa_id', profil.desa_id);
    } else if (filterDesaEl && filterDesaEl.value) {
      query = query.eq('desa_id', parseInt(filterDesaEl.value, 10));
    }

    const { data, error } = await query;
    if (error) {
      listEl.innerHTML = `<p style="color:#dc2626; font-size:13px;">Gagal memuat: ${error.message}</p>`;
      return;
    }

    const rows = data || [];
    document.getElementById('jumlahTpsMasuk').textContent = rows.length;

    if (rows.length === 0) {
      listEl.innerHTML = `<p style="font-size:13px; color:#64748b;">Belum ada laporan suara TPS yang masuk.</p>`;
      return;
    }

    const grupKecMap = new Map();
    rows.forEach(item => {
      const kecKey = item.desa?.kecamatan_id ? `kec-${item.desa.kecamatan_id}` : 'tanpa-kec';
      const namaKec = item.desa?.kecamatan?.nama_kecamatan || 'Wilayah Belum Masuk Kecamatan';
      const desaKey = `desa-${item.desa_id || 'lainnya'}`;
      const namaDesa = item.desa?.nama_desa || 'Desa Lainnya';
      const suaraAngka = Number(item.suara_calon || 0);

      if (!grupKecMap.has(kecKey)) {
        grupKecMap.set(kecKey, {
          key: kecKey,
          namaKec,
          totalTps: 0,
          totalSuara: 0,
          desaMap: new Map()
        });
      }
      const kecObj = grupKecMap.get(kecKey);
      kecObj.totalTps += 1;
      kecObj.totalSuara += suaraAngka;

      if (!kecObj.desaMap.has(desaKey)) {
        kecObj.desaMap.set(desaKey, {
          key: desaKey,
          namaDesa,
          totalSuara: 0,
          items: []
        });
      }
      const desaObj = kecObj.desaMap.get(desaKey);
      desaObj.totalSuara += suaraAngka;
      desaObj.items.push(item);
    });

    const kecList = Array.from(grupKecMap.values()).sort((a, b) =>
      a.namaKec.localeCompare(b.namaKec)
    );

    listEl.innerHTML = kecList.map(k => {
      const isKecOpen = openedKecSuaraIds.has(k.key);
      const desaList = Array.from(k.desaMap.values()).sort((a, b) =>
        a.namaDesa.localeCompare(b.namaDesa)
      );

      return `
        <div class="suara-kec-group ${isKecOpen ? 'expanded' : ''}" id="suaraKecCard-${k.key}">
          <div class="suara-kec-head">
            <div>
              <div class="suara-kec-title">📍 ${k.namaKec} (${desaList.length} Desa • ${k.totalTps} TPS)</div>
              <div class="suara-kec-sub">Total Suara: <strong>${k.totalSuara.toLocaleString('id-ID')}</strong></div>
            </div>
            <button type="button" class="btn-rincian-suara ${isKecOpen ? 'active' : ''}" data-toggle-suara-kec="${k.key}">
              ${isKecOpen ? 'Tutup Rincian ▴' : 'Rincian ▾'}
            </button>
          </div>
          <div class="suara-kec-body ${isKecOpen ? 'open' : ''}" id="suaraKecBody-${k.key}">
            ${desaList.map(renderKelompokDesaSuara).join('')}
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-toggle-suara-kec]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = String(btn.dataset.toggleSuaraKec);
        const bodyEl = document.getElementById(`suaraKecBody-${key}`);
        const cardEl = document.getElementById(`suaraKecCard-${key}`);
        if (!bodyEl) return;

        const akanBuka = !bodyEl.classList.contains('open');
        bodyEl.classList.toggle('open', akanBuka);
        if (cardEl) cardEl.classList.toggle('expanded', akanBuka);
        btn.classList.toggle('active', akanBuka);
        btn.textContent = akanBuka ? 'Tutup Rincian ▴' : 'Rincian ▾';

        if (akanBuka) openedKecSuaraIds.add(key);
        else openedKecSuaraIds.delete(key);
      });
    });

    listEl.querySelectorAll('[data-toggle-suara-desa]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = String(btn.dataset.toggleSuaraDesa);
        const bodyEl = document.getElementById(`suaraDesaBody-${key}`);
        const cardEl = document.getElementById(`suaraDesaCard-${key}`);
        if (!bodyEl) return;

        const akanBuka = !bodyEl.classList.contains('open');
        bodyEl.classList.toggle('open', akanBuka);
        if (cardEl) cardEl.classList.toggle('expanded', akanBuka);
        btn.classList.toggle('active', akanBuka);
        btn.textContent = akanBuka ? 'Tutup Rincian ▴' : 'Rincian TPS ▾';

        if (akanBuka) openedDesaSuaraIds.add(key);
        else openedDesaSuaraIds.delete(key);
      });
    });

    if (canManage) {
      listEl.querySelectorAll('.btn-edit-suara').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (isSuper) {
            desaEl.value = btn.dataset.desa;
            isiDropdownTps();
          }
          tpsEl.value = btn.dataset.tps;
          if (btn.dataset.kec) openedKecSuaraIds.add(`kec-${btn.dataset.kec}`);
          if (btn.dataset.desa) openedDesaSuaraIds.add(`desa-${btn.dataset.desa}`);
          await isiFormJikaSudahAda();
          bukaModalSuara();
        });
      });

      listEl.querySelectorAll('.btn-toggle-kunci').forEach(btn => {
        btn.addEventListener('click', async () => {
          const tpsId = parseInt(btn.dataset.tps, 10);
          const kunciBaru = btn.dataset.locked !== 'true';
          const { error: upErr } = await supabase
            .from('suara_tps')
            .update({ terkunci: kunciBaru, updated_at: new Date().toISOString() })
            .eq('tps_id', tpsId);

          if (upErr) return showMsg(`Gagal mengubah status kunci: ${upErr.message}`, true);

          if (btn.dataset.kec) openedKecSuaraIds.add(`kec-${btn.dataset.kec}`);
          if (btn.dataset.desa) openedDesaSuaraIds.add(`desa-${btn.dataset.desa}`);

          showMsg(kunciBaru
            ? 'Laporan suara TPS berhasil dikunci kembali.'
            : 'Kunci dibuka! Saksi sekarang dapat memperbaiki dan mengirim ulang suara TPS ini.');

          await isiFormJikaSudahAda();
          await muatLaporanSuara();
        });
      });

      listEl.querySelectorAll('.btn-hapus-suara').forEach(btn => {
        btn.addEventListener('click', async () => {
          const tpsId = parseInt(btn.dataset.hapusTps, 10);
          await hapusDataSuaraTps(tpsId, btn.dataset.label, btn.dataset.kec, btn.dataset.desa);
        });
      });
    }
  }

  document.getElementById('formSuara').addEventListener('submit', async (e) => {
    e.preventDefault();
    const desa_id = isSuper ? parseInt(desaEl.value, 10) : profil.desa_id;
    const tps_id = isSaksi ? profil.tps_id : parseInt(tpsEl.value, 10);
    const suara_calon = parseInt(inputCalon.value, 10) || 0;
    const suara_tidak_sah = parseInt(inputTidakSah.value, 10) || 0;
    const catatan = inputCatatan.value.trim();
    const fileC1Baru = inputFotoC1.files?.[0];
    let foto_c1_url = existingRecord?.foto_c1_url || null;

    if (!desa_id || !tps_id) {
      return showMsg('Pilih Desa dan Nomor TPS terlebih dahulu.', true);
    }

    if (!foto_c1_url && !fileC1Baru) {
      return showMsg('Foto C1 Plano wajib diunggah sebelum menyimpan laporan suara.', true);
    }

    const nomorTpsText = tpsEl.options[tpsEl.selectedIndex]?.text || `TPS_${tps_id}`;
    const desaObj = daftarDesa.find(d => d.id === desa_id);
    const namaDesaClean = (desaObj?.nama_desa || 'DESA').toUpperCase().replace(/[^A-Z0-9]/g, '_');

    if (isSaksi) {
      if (existingRecord && existingRecord.terkunci !== false) {
        return showMsg('Data suara sudah terkunci. Hubungi Admin Desa untuk melakukan koreksi.', true);
      }
      const yakin = confirm(
        `Konfirmasi Kirim Suara (${nomorTpsText}):\n\n` +
        `• Suara Calon: ${suara_calon.toLocaleString('id-ID')}\n` +
        `• Suara Tidak Sah: ${suara_tidak_sah.toLocaleString('id-ID')}\n\n` +
        `Pastikan angka sudah sesuai C1 Plano. Setelah dikirim, formulir akan otomatis DIKUNCI.`
      );
      if (!yakin) return;
    }

    btnSimpan.disabled = true;

    try {
      if (fileC1Baru) {
        btnSimpan.textContent = 'Mengunggah foto C1 Plano...';
        const namaFileC1 = `C1_${namaDesaClean}_${nomorTpsText.replace(/[^A-Z0-9]/gi, '_')}.jpg`;
        foto_c1_url = await kompresDanUploadKeDrive(fileC1Baru, 'c1', namaFileC1);
      }

      btnSimpan.textContent = 'Menyimpan & mengunci...';
      let error;
      if (existingRecord) {
        const res = await supabase
          .from('suara_tps')
          .update({
            suara_calon,
            suara_tidak_sah,
            foto_c1_url,
            catatan,
            terkunci: true,
            updated_at: new Date().toISOString()
          })
          .eq('tps_id', tps_id);
        error = res.error;
      } else {
        const res = await supabase
          .from('suara_tps')
          .insert({
            tps_id,
            desa_id,
            suara_calon,
            suara_tidak_sah,
            foto_c1_url,
            catatan,
            saksi_id: profil.id,
            terkunci: true
          });
        error = res.error;
      }

      if (error) throw new Error(error.message);

      if (desaObj?.kecamatan_id) openedKecSuaraIds.add(`kec-${desaObj.kecamatan_id}`);
      if (desa_id) openedDesaSuaraIds.add(`desa-${desa_id}`);

      tutupModalSuara();
      showMsg(`Hasil suara TPS berhasil disimpan (${suara_calon.toLocaleString('id-ID')} suara) dan otomatis dikunci.`);
      await isiFormJikaSudahAda();
      await muatLaporanSuara();
    } catch (err) {
      tutupModalSuara();
      showMsg(`Gagal menyimpan suara: ${err.message}`, true);
    } finally {
      btnSimpan.disabled = false;
      btnSimpan.textContent = 'Kirim Hasil Suara TPS';
    }
  });

  if (filterDesaEl) {
    filterDesaEl.addEventListener('change', muatLaporanSuara);
  }

  await muatLaporanSuara();
}
