import { supabase } from '../config.js';

export async function render(container, profil) {
  const isSuper = profil?.role === 'super_admin';
  const isAdminDesa = profil?.role === 'admin_desa';
  const myDesaId = profil?.desa_id ? String(profil.desa_id) : '';

  if (!isSuper && !isAdminDesa) {
    container.innerHTML = `
      <div class="card">
        <h2>Akses Dibatasi</h2>
        <p style="font-size:13px; color:#64748b;">Anda tidak memiliki izin untuk mengelola wilayah & TPS.</p>
      </div>
    `;
    return;
  }

  if (isAdminDesa && !myDesaId) {
    container.innerHTML = `
      <div class="card">
        <h2>Desa Belum Ditentukan</h2>
        <p style="font-size:13px; color:#64748b;">Akun Admin Desa Anda belum terhubung ke desa mana pun. Hubungi Super Admin.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <style>
      .wil-actions-top {
        display: grid;
        grid-template-columns: ${isSuper ? '1fr 1fr' : '1fr'};
        gap: 8px;
        margin-bottom: 14px;
      }
      .btn-open-wil {
        width: 100%;
        padding: 12px 10px;
        background: #1e3a8a;
        color: #ffffff;
        border: none;
        border-radius: 12px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 2px 6px rgba(30, 58, 138, 0.2);
      }
      .btn-open-wil.sec {
        background: #0f766e;
      }
      .btn-open-wil:active {
        transform: scale(0.99);
      }
      .kec-card {
        background: #ffffff;
        border: 1px solid #cbd5e1;
        border-radius: 12px;
        padding: 12px;
        margin-bottom: 12px;
        transition: border-color 0.2s ease, box-shadow 0.2s ease;
      }
      .kec-card.expanded {
        border: 1.5px solid #2563eb;
        box-shadow: 0 0 12px rgba(37, 99, 235, 0.22);
      }
      .kec-title {
        font-size: 14px;
        font-weight: 800;
        color: #0f172a;
        text-transform: uppercase;
      }
      .kec-sub {
        font-size: 12px;
        color: #64748b;
        margin-top: 2px;
      }
      .kec-toolbar {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 10px;
      }
      .btn-wil-mini {
        padding: 6px 10px;
        font-size: 12px;
        font-weight: 700;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        background: #f8fafc;
        color: #1e293b;
        cursor: pointer;
      }
      .btn-wil-mini.primary {
        background: #eff6ff;
        border-color: #bfdbfe;
        color: #1e3a8a;
      }
      .btn-wil-mini.primary.active {
        background: #1e3a8a;
        border-color: #1e3a8a;
        color: #ffffff;
      }
      .btn-wil-mini.danger {
        color: #dc2626;
        border-color: #fecaca;
        background: #fff5f5;
      }
      .desa-list-wrap {
        display: none;
        margin-top: 12px;
        padding-top: 10px;
        border-top: 1px solid #e2e8f0;
      }
      .desa-list-wrap.open {
        display: block;
      }
      .desa-box {
        background: #ffffff;
        border: 1.5px solid #3b82f6;
        border-radius: 10px;
        padding: 10px 12px;
        margin-top: 10px;
        box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.1);
      }
      .desa-box:first-child {
        margin-top: 0;
      }
      .desa-head {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
      }
      .desa-name {
        font-size: 14px;
        font-weight: 700;
        color: #0f172a;
      }
      .target-badge {
        font-size: 11px;
        font-weight: 700;
        background: #e0f2fe;
        color: #0369a1;
        padding: 2px 8px;
        border-radius: 6px;
      }
      .desa-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 8px;
      }
      .tps-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 8px;
      }
      .tps-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: #eff6ff;
        border: 1px solid #bfdbfe;
        color: #1e3a8a;
        font-size: 12px;
        font-weight: 700;
        padding: 4px 8px;
        border-radius: 7px;
      }
      .tps-chip button {
        border: none;
        background: transparent;
        color: #dc2626;
        font-weight: 800;
        font-size: 13px;
        cursor: pointer;
        padding: 0 2px;
        line-height: 1;
      }

      /* Modal Wilayah */
      .wil-modal-bg {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.55);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 14px;
        z-index: 999;
      }
      .wil-modal-bg.open {
        display: flex;
      }
      .wil-modal-box {
        width: 100%;
        max-width: 420px;
        background: #ffffff;
        border-radius: 18px;
        padding: 20px;
        box-shadow: 0 12px 32px rgba(15, 23, 42, 0.25);
      }
      .wil-modal-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 14px;
      }
      .wil-modal-head h3 {
        font-size: 16px;
        font-weight: 700;
        color: #0f172a;
      }
      .wil-modal-close {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        border: none;
        background: #f1f5f9;
        color: #334155;
        font-size: 18px;
        font-weight: 700;
        cursor: pointer;
      }
    </style>

    <div id="msgWilayah" class="msg"></div>

    ${isSuper ? `
      <div class="wil-actions-top">
        <button type="button" class="btn-open-wil" id="btnOpenTambahKec">+ Tambah Kecamatan</button>
        <button type="button" class="btn-open-wil sec" id="btnOpenTambahDesa">+ Tambah Desa</button>
      </div>
    ` : `
      <div class="wil-actions-top">
        <button type="button" class="btn-open-wil" id="btnOpenTambahTpsDesa">+ Tambah TPS di Desa Saya</button>
      </div>
    `}

    <div class="card">
      <h2>${isSuper ? 'Daftar Wilayah & TPS' : 'Wilayah & TPS Desa Tugas'}</h2>
      <div id="listWilayah">Memuat data wilayah...</div>
    </div>

    ${isSuper ? `
      <!-- MODAL TAMBAH KECAMATAN -->
      <div class="wil-modal-bg" id="modalKec">
        <div class="wil-modal-box">
          <div class="wil-modal-head">
            <h3>Tambah Kecamatan Baru</h3>
            <button type="button" class="wil-modal-close" data-close-modal="modalKec">×</button>
          </div>
          <form id="formTambahKec">
            <div class="form-group">
              <label>Nama Kecamatan</label>
              <input type="text" id="inputNamaKec" placeholder="Contoh: Kecamatan Bilah Hilir" required />
            </div>
            <button type="submit" class="btn-primary" style="width:100%;">SIMPAN KECAMATAN</button>
          </form>
        </div>
      </div>

      <!-- MODAL TAMBAH DESA -->
      <div class="wil-modal-bg" id="modalDesa">
        <div class="wil-modal-box">
          <div class="wil-modal-head">
            <h3>Tambah Desa / Kelurahan</h3>
            <button type="button" class="wil-modal-close" data-close-modal="modalDesa">×</button>
          </div>
          <form id="formTambahDesa">
            <div class="form-group">
              <label>Pilih Kecamatan</label>
              <select id="selectKecDesa" required></select>
            </div>
            <div class="form-group">
              <label>Nama Desa / Kelurahan</label>
              <input type="text" id="inputNamaDesa" placeholder="Contoh: Desa Kampung Bilah" required />
            </div>
            <div class="form-group">
              <label>Target KTP Desa</label>
              <input type="number" id="inputTargetDesa" value="100" min="0" required />
            </div>
            <button type="submit" class="btn-primary" style="width:100%;">SIMPAN DESA</button>
          </form>
        </div>
      </div>
    ` : ''}

    <!-- MODAL TAMBAH TPS (ANTI DOBEL) -->
    <div class="wil-modal-bg" id="modalTps">
      <div class="wil-modal-box">
        <div class="wil-modal-head">
          <h3 id="judulModalTps">Tambah TPS</h3>
          <button type="button" class="wil-modal-close" data-close-modal="modalTps">×</button>
        </div>
        <form id="formTambahTps">
          <input type="hidden" id="tpsDesaId" />
          <input type="hidden" id="tpsKecId" />
          <div id="infoTpsSudahAda" style="font-size:12px; color:#475569; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:8px 10px; margin-bottom:10px;"></div>
          <div class="form-group">
            <label>Nomor TPS (Cukup angka, misal: 01, 02, 03)</label>
            <input type="text" id="inputNomorTps" placeholder="Contoh: 01" required />
            <div id="peringatanTpsKembar" style="font-size:12px; margin-top:5px;"></div>
          </div>
          <button type="submit" class="btn-primary" id="btnSimpanTps" style="width:100%;">SIMPAN TPS</button>
        </form>
      </div>
    </div>
  `;

  const msgEl = document.getElementById('msgWilayah');
  const showMsg = (text, isErr = false) => {
    msgEl.textContent = text;
    msgEl.className = `msg ${isErr ? 'err' : 'ok'}`;
    msgEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  let daftarKecamatan = [];
  let daftarDesa = [];
  const openedKecIds = new Set();

  function normalisasiNomorTps(raw) {
    let bersih = String(raw || '')
      .trim()
      .replace(/^tps\s*/i, '')
      .trim();
    if (/^\d+$/.test(bersih)) {
      bersih = bersih.padStart(2, '0');
    }
    return bersih.toUpperCase();
  }

  function bukaModal(id) {
    document.getElementById(id)?.classList.add('open');
  }
  function tutupModal(id) {
    document.getElementById(id)?.classList.remove('open');
  }

  container.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => tutupModal(btn.dataset.closeModal));
  });
  container.querySelectorAll('.wil-modal-bg').forEach(bg => {
    bg.addEventListener('click', (e) => {
      if (e.target === bg) bg.classList.remove('open');
    });
  });

  function bukaModalTambahTpsUntukDesa(desaObj) {
    if (!desaObj) return;
    const tpsExisting = (desaObj.tps || [])
      .map(t => t.nomor_tps)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    document.getElementById('tpsDesaId').value = desaObj.id;
    document.getElementById('tpsKecId').value = desaObj.kecamatan_id || '';
    document.getElementById('judulModalTps').textContent = `Tambah TPS — ${desaObj.nama_desa}`;
    document.getElementById('infoTpsSudahAda').innerHTML =
      tpsExisting.length > 0
        ? `TPS sudah terdaftar: <strong>${tpsExisting.map(n => 'TPS ' + n).join(', ')}</strong>`
        : `Belum ada TPS terdaftar di ${desaObj.nama_desa}.`;

    document.getElementById('inputNomorTps').value = '';
    document.getElementById('peringatanTpsKembar').innerHTML = '';
    document.getElementById('btnSimpanTps').disabled = false;

    bukaModal('modalTps');
    document.getElementById('inputNomorTps').focus();
  }

  if (isSuper) {
    document.getElementById('btnOpenTambahKec')?.addEventListener('click', () => {
      document.getElementById('inputNamaKec').value = '';
      bukaModal('modalKec');
      document.getElementById('inputNamaKec').focus();
    });

    document.getElementById('btnOpenTambahDesa')?.addEventListener('click', () => {
      if (daftarKecamatan.length === 0) {
        return showMsg('Tambahkan Kecamatan terlebih dahulu sebelum menambah Desa.', true);
      }
      document.getElementById('inputNamaDesa').value = '';
      document.getElementById('inputTargetDesa').value = '100';
      bukaModal('modalDesa');
      document.getElementById('inputNamaDesa').focus();
    });
  } else {
    document.getElementById('btnOpenTambahTpsDesa')?.addEventListener('click', () => {
      const desaSaya = daftarDesa.find(d => String(d.id) === myDesaId);
      if (!desaSaya) {
        return showMsg('Data desa tugas Anda tidak ditemukan.', true);
      }
      bukaModalTambahTpsUntukDesa(desaSaya);
    });
  }

  function cekRealtimeTpsKembar() {
    const desaId = String(document.getElementById('tpsDesaId').value);
    const nomorNorm = normalisasiNomorTps(document.getElementById('inputNomorTps').value);
    const warnEl = document.getElementById('peringatanTpsKembar');
    const btnSimpan = document.getElementById('btnSimpanTps');

    if (!nomorNorm) {
      warnEl.innerHTML = '';
      btnSimpan.disabled = false;
      return;
    }

    const desaObj = daftarDesa.find(d => String(d.id) === desaId);
    const sudahAda = (desaObj?.tps || []).some(
      t => normalisasiNomorTps(t.nomor_tps) === nomorNorm
    );

    if (sudahAda) {
      warnEl.innerHTML = `<span style="color:#dc2626; font-weight:700;">⚠️ TPS ${nomorNorm} sudah terdaftar di ${desaObj?.nama_desa || 'desa ini'}! Tidak boleh dobel.</span>`;
      btnSimpan.disabled = true;
    } else {
      warnEl.innerHTML = `<span style="color:#059669; font-weight:600;">✅ TPS ${nomorNorm} siap ditambahkan.</span>`;
      btnSimpan.disabled = false;
    }
  }

  document.getElementById('inputNomorTps').addEventListener('input', cekRealtimeTpsKembar);

  async function muatWilayah() {
    if (isSuper) {
      const [{ data: dKec, error: eKec }, { data: dDesa, error: eDesa }] = await Promise.all([
        supabase.from('kecamatan').select('*').order('nama_kecamatan', { ascending: true }),
        supabase.from('desa').select('*, tps(id, nomor_tps)').order('nama_desa', { ascending: true })
      ]);

      if (eKec || eDesa) {
        showMsg(`Gagal memuat wilayah: ${(eKec || eDesa).message}`, true);
        return;
      }

      daftarKecamatan = dKec || [];
      daftarDesa = dDesa || [];

      const selectKec = document.getElementById('selectKecDesa');
      if (selectKec) {
        const prevKec = selectKec.value;
        selectKec.innerHTML = daftarKecamatan
          .map(k => `<option value="${k.id}">${k.nama_kecamatan}</option>`)
          .join('');
        if (prevKec && daftarKecamatan.some(k => String(k.id) === String(prevKec))) {
          selectKec.value = prevKec;
        }
      }
    } else {
      // Admin Desa: Hanya ambil 1 desa miliknya & kecamatannya saja
      const { data: dDesa, error: eDesa } = await supabase
        .from('desa')
        .select('*, kecamatan(id, nama_kecamatan), tps(id, nomor_tps)')
        .eq('id', profil.desa_id);

      if (eDesa) {
        showMsg(`Gagal memuat wilayah desa: ${eDesa.message}`, true);
        return;
      }

      daftarDesa = dDesa || [];
      const desaSaya = daftarDesa[0];
      if (desaSaya?.kecamatan) {
        daftarKecamatan = [desaSaya.kecamatan];
        openedKecIds.add(String(desaSaya.kecamatan.id));
      } else {
        daftarKecamatan = [];
      }
    }

    renderListWilayah();
  }

  function renderKartuDesa(d, kecId) {
    const tpsSorted = [...(d.tps || [])].sort((a, b) =>
      a.nomor_tps.localeCompare(b.nomor_tps, undefined, { numeric: true })
    );
    return `
      <div class="desa-box">
        <div class="desa-head">
          <span class="desa-name">🏘️ ${d.nama_desa}</span>
          <span class="target-badge">Target: ${Number(d.target_ktp || 0).toLocaleString('id-ID')} KTP</span>
        </div>
        <div class="desa-actions">
          <button type="button" class="btn-wil-mini" data-edit-target="${d.id}" data-nama-desa="${d.nama_desa}" data-target-lama="${d.target_ktp || 0}" data-kec-id="${kecId}">
            ✏️ Edit Target
          </button>
          <button type="button" class="btn-wil-mini primary" data-open-tps="${d.id}">
            + TPS
          </button>
          ${isSuper ? `
            <button type="button" class="btn-wil-mini danger" data-hapus-desa="${d.id}" data-nama-desa="${d.nama_desa}" data-kec-id="${kecId}">
              Hapus
            </button>
          ` : ''}
        </div>
        <div class="tps-chips">
          ${
            tpsSorted.length > 0
              ? tpsSorted.map(t => `
                  <span class="tps-chip">
                    TPS ${t.nomor_tps}
                    <button type="button" title="Hapus TPS ${t.nomor_tps}" data-hapus-tps="${t.id}" data-nomor-tps="${t.nomor_tps}" data-nama-desa="${d.nama_desa}" data-desa-id="${d.id}" data-kec-id="${kecId}">×</button>
                  </span>
                `).join('')
              : `<span style="font-size:12px; color:#94a3b8;">Belum ada TPS terdaftar</span>`
          }
        </div>
      </div>
    `;
  }

  function renderListWilayah() {
    const listEl = document.getElementById('listWilayah');

    // TAMPILAN KHUSUS ADMIN DESA (HANYA DESANYA SENDIRI)
    if (isAdminDesa) {
      if (daftarDesa.length === 0) {
        listEl.innerHTML = `<p style="font-size:13px; color:#64748b;">Data desa tugas tidak ditemukan.</p>`;
        return;
      }
      const d = daftarDesa[0];
      const namaKec = d.kecamatan?.nama_kecamatan || '';
      listEl.innerHTML = `
        ${namaKec ? `<div style="font-size:12px; font-weight:700; color:#1e3a8a; margin-bottom:8px;">📍 ${namaKec}</div>` : ''}
        ${renderKartuDesa(d, d.kecamatan_id || '')}
      `;
      pasangEventAksiWilayah(listEl);
      return;
    }

    // TAMPILAN SUPER ADMIN (SEMUA KECAMATAN)
    if (daftarKecamatan.length === 0) {
      listEl.innerHTML = `<p style="font-size:13px; color:#64748b;">Belum ada data kecamatan. Klik "+ Tambah Kecamatan" di atas.</p>`;
      return;
    }

    listEl.innerHTML = daftarKecamatan.map(k => {
      const desaKec = daftarDesa.filter(d => String(d.kecamatan_id) === String(k.id));
      const totalTps = desaKec.reduce((acc, d) => acc + (d.tps?.length || 0), 0);
      const isOpen = openedKecIds.has(String(k.id));

      const htmlDesa = desaKec.length === 0
        ? `<p style="font-size:12.5px; color:#64748b;">Belum ada desa di kecamatan ini.</p>`
        : desaKec.map(d => renderKartuDesa(d, k.id)).join('');

      return `
        <div class="kec-card ${isOpen ? 'expanded' : ''}" id="kecCard-${k.id}">
          <div class="kec-title">📍 ${k.nama_kecamatan} (${desaKec.length} DESA)</div>
          <div class="kec-sub">${totalTps} TPS terdaftar</div>
          <div class="kec-toolbar">
            <button type="button" class="btn-wil-mini primary ${isOpen ? 'active' : ''}" data-toggle-kec="${k.id}">
              ${isOpen ? 'Tutup Rincian ▴' : 'Rincian ▾'}
            </button>
            <button type="button" class="btn-wil-mini" data-add-desa-kec="${k.id}">+ Desa</button>
            <button type="button" class="btn-wil-mini danger" data-hapus-kec="${k.id}" data-nama-kec="${k.nama_kecamatan}">Hapus</button>
          </div>
          <div class="desa-list-wrap ${isOpen ? 'open' : ''}" id="kecBody-${k.id}">
            ${htmlDesa}
          </div>
        </div>
      `;
    }).join('');

    pasangEventAksiWilayah(listEl);
  }

  function pasangEventAksiWilayah(listEl) {
    // Toggle Rincian Kecamatan (Super Admin)
    listEl.querySelectorAll('[data-toggle-kec]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = String(btn.dataset.toggleKec);
        const body = document.getElementById(`kecBody-${id}`);
        const card = document.getElementById(`kecCard-${id}`);
        if (!body) return;
        const akanBuka = !body.classList.contains('open');
        body.classList.toggle('open', akanBuka);
        card?.classList.toggle('expanded', akanBuka);
        btn.classList.toggle('active', akanBuka);
        btn.textContent = akanBuka ? 'Tutup Rincian ▴' : 'Rincian ▾';
        if (akanBuka) openedKecIds.add(id);
        else openedKecIds.delete(id);
      });
    });

    // + Desa langsung pada kecamatan terpilih (Super Admin)
    if (isSuper) {
      listEl.querySelectorAll('[data-add-desa-kec]').forEach(btn => {
        btn.addEventListener('click', () => {
          document.getElementById('selectKecDesa').value = btn.dataset.addDesaKec;
          document.getElementById('inputNamaDesa').value = '';
          document.getElementById('inputTargetDesa').value = '100';
          bukaModal('modalDesa');
          document.getElementById('inputNamaDesa').focus();
        });
      });

      listEl.querySelectorAll('[data-hapus-kec]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.hapusKec;
          const nama = btn.dataset.namaKec;
          if (!confirm(`Hapus "${nama}" beserta seluruh desa dan TPS di dalamnya?`)) return;
          const { error } = await supabase.from('kecamatan').delete().eq('id', id);
          if (error) return showMsg(`Gagal menghapus kecamatan: ${error.message}`, true);
          openedKecIds.delete(String(id));
          showMsg(`Kecamatan "${nama}" berhasil dihapus.`);
          await muatWilayah();
        });
      });

      listEl.querySelectorAll('[data-hapus-desa]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const desaId = btn.dataset.hapusDesa;
          const namaDesa = btn.dataset.namaDesa;
          const kecId = btn.dataset.kecId;
          if (!confirm(`Hapus "${namaDesa}" beserta semua TPS di dalamnya?`)) return;
          const { error } = await supabase.from('desa').delete().eq('id', desaId);
          if (error) return showMsg(`Gagal menghapus desa: ${error.message}`, true);
          openedKecIds.add(String(kecId));
          showMsg(`"${namaDesa}" berhasil dihapus.`);
          await muatWilayah();
        });
      });
    }

    // Edit Target Desa (Super Admin & Admin Desa untuk desanya)
    listEl.querySelectorAll('[data-edit-target]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const desaId = String(btn.dataset.editTarget);
        if (!isSuper && desaId !== myDesaId) {
          return showMsg('Anda hanya dapat mengubah target desa Anda sendiri.', true);
        }

        const namaDesa = btn.dataset.namaDesa;
        const targetLama = btn.dataset.targetLama;
        const kecId = btn.dataset.kecId;

        const inputBaru = prompt(`Masukkan Target KTP baru untuk ${namaDesa}:`, targetLama);
        if (inputBaru === null) return;
        const angka = parseInt(inputBaru.replace(/\D/g, ''), 10);
        if (isNaN(angka) || angka < 0) return showMsg('Target KTP harus berupa angka valid.', true);

        const { error } = await supabase.from('desa').update({ target_ktp: angka }).eq('id', desaId);
        if (error) return showMsg(`Gagal memperbarui target: ${error.message}`, true);
        if (kecId) openedKecIds.add(String(kecId));
        showMsg(`Target KTP ${namaDesa} diperbarui menjadi ${angka.toLocaleString('id-ID')}.`);
        await muatWilayah();
      });
    });

    // Buka Modal + TPS
    listEl.querySelectorAll('[data-open-tps]').forEach(btn => {
      btn.addEventListener('click', () => {
        const desaId = String(btn.dataset.openTps);
        if (!isSuper && desaId !== myDesaId) {
          return showMsg('Anda hanya dapat menambah TPS di desa Anda sendiri.', true);
        }
        const desaObj = daftarDesa.find(d => String(d.id) === desaId);
        bukaModalTambahTpsUntukDesa(desaObj);
      });
    });

    // Hapus TPS
    listEl.querySelectorAll('[data-hapus-tps]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const desaId = String(btn.dataset.desaId || '');
        if (!isSuper && desaId !== myDesaId) {
          return showMsg('Anda hanya dapat menghapus TPS di desa Anda sendiri.', true);
        }
        const tpsId = btn.dataset.hapusTps;
        const nomorTps = btn.dataset.nomorTps;
        const namaDesa = btn.dataset.namaDesa;
        const kecId = btn.dataset.kecId;
        if (!confirm(`Hapus TPS ${nomorTps} dari ${namaDesa}?`)) return;
        const { error } = await supabase.from('tps').delete().eq('id', tpsId);
        if (error) return showMsg(`Gagal menghapus TPS: ${error.message}`, true);
        if (kecId) openedKecIds.add(String(kecId));
        showMsg(`TPS ${nomorTps} di ${namaDesa} berhasil dihapus.`);
        await muatWilayah();
      });
    });
  }

  if (isSuper) {
    document.getElementById('formTambahKec')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nama = document.getElementById('inputNamaKec').value.trim();
      if (!nama) return;

      const { data, error } = await supabase
        .from('kecamatan')
        .insert({ nama_kecamatan: nama })
        .select()
        .single();

      if (error) return showMsg(`Gagal menambah kecamatan: ${error.message}`, true);
      if (data?.id) openedKecIds.add(String(data.id));
      tutupModal('modalKec');
      showMsg(`Kecamatan "${nama}" berhasil ditambahkan.`);
      await muatWilayah();
    });

    document.getElementById('formTambahDesa')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const kecamatan_id = parseInt(document.getElementById('selectKecDesa').value, 10);
      const nama_desa = document.getElementById('inputNamaDesa').value.trim();
      const target_ktp = parseInt(document.getElementById('inputTargetDesa').value, 10) || 0;

      if (!kecamatan_id || !nama_desa) return;

      const desaKembar = daftarDesa.find(
        d => String(d.kecamatan_id) === String(kecamatan_id) &&
             d.nama_desa.trim().toLowerCase() === nama_desa.toLowerCase()
      );
      if (desaKembar) {
        tutupModal('modalDesa');
        return showMsg(`DITOLAK: "${nama_desa}" sudah terdaftar di kecamatan ini!`, true);
      }

      const { error } = await supabase
        .from('desa')
        .insert({ kecamatan_id, nama_desa, target_ktp });

      if (error) return showMsg(`Gagal menambah desa: ${error.message}`, true);
      openedKecIds.add(String(kecamatan_id));
      tutupModal('modalDesa');
      showMsg(`"${nama_desa}" berhasil ditambahkan.`);
      await muatWilayah();
    });
  }

  // Submit Tambah TPS (ANTI-DOBEL & TERKUNCI PER DESA UNTUK ADMIN DESA)
  document.getElementById('formTambahTps').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btnSimpanTps');
    btn.disabled = true;

    const rawDesaId = document.getElementById('tpsDesaId').value;
    const desa_id = isSuper ? parseInt(rawDesaId, 10) : parseInt(myDesaId, 10);
    const kecId = document.getElementById('tpsKecId').value;
    const nomor_tps = normalisasiNomorTps(document.getElementById('inputNomorTps').value);

    try {
      if (!isSuper && String(rawDesaId) !== myDesaId) {
        throw new Error('Akses ditolak: Anda hanya boleh menambah TPS di desa Anda sendiri.');
      }
      if (!desa_id || !nomor_tps) {
        throw new Error('Nomor TPS tidak boleh kosong.');
      }

      const { data: tpsExisting, error: cekErr } = await supabase
        .from('tps')
        .select('id, nomor_tps')
        .eq('desa_id', desa_id);

      if (cekErr) throw cekErr;

      const duplikat = (tpsExisting || []).find(
        t => normalisasiNomorTps(t.nomor_tps) === nomor_tps
      );

      if (duplikat) {
        const desaObj = daftarDesa.find(d => String(d.id) === String(desa_id));
        throw new Error(
          `DITOLAK: TPS ${nomor_tps} sudah terdaftar di ${desaObj?.nama_desa || 'desa ini'}!`
        );
      }

      const { error: insErr } = await supabase
        .from('tps')
        .insert({ desa_id, nomor_tps });

      if (insErr) throw insErr;

      if (kecId) openedKecIds.add(String(kecId));
      tutupModal('modalTps');
      const desaObj = daftarDesa.find(d => String(d.id) === String(desa_id));
      showMsg(`TPS ${nomor_tps} berhasil ditambahkan ke ${desaObj?.nama_desa || 'desa'}.`);
      await muatWilayah();
    } catch (err) {
      tutupModal('modalTps');
      showMsg(err.message.startsWith('DITOLAK:') ? err.message : `Gagal: ${err.message}`, true);
    } finally {
      btn.disabled = false;
    }
  });

  await muatWilayah();
}
