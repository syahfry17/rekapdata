import { supabase } from '../config.js';

export async function render(container, profil) {
  const isSuperAdmin = profil?.role === 'super_admin';
  const canManageTps = isSuperAdmin || profil?.role === 'admin_desa';

  container.innerHTML = `
    <style>
      .tps-chip-btn {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 5px 10px;
        margin-right: 5px;
        margin-top: 5px;
        border-radius: 8px;
        font-size: 12px;
        font-weight: 700;
        border: 1px solid #bfdbfe;
        background: #eff6ff;
        color: #1e3a8a;
        cursor: pointer;
        transition: transform 0.12s ease, background-color 0.15s ease, border-color 0.15s ease;
      }
      .tps-chip-btn:active {
        transform: scale(0.96);
      }
      .tps-chip-btn.has-suara {
        background: #ecfdf5;
        border-color: #6ee7b7;
        color: #065f46;
      }
      .tps-chip-sub {
        font-size: 10px;
        font-weight: 800;
        opacity: 0.85;
      }

      .tps-detail-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        margin-bottom: 12px;
      }
      .tps-stat-card {
        background: #f8fafc;
        border: 1px solid #dbeafe;
        border-radius: 10px;
        padding: 10px;
      }
      .tps-stat-card.green {
        background: #ecfdf5;
        border-color: #a7f3d0;
      }
      .tps-stat-label {
        font-size: 11px;
        font-weight: 600;
        color: #475569;
      }
      .tps-stat-value {
        font-size: 18px;
        font-weight: 800;
        color: #1e3a8a;
        margin-top: 2px;
      }
      .tps-stat-card.green .tps-stat-value {
        color: #065f46;
      }

      .tps-section-box {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        padding: 10px 12px;
        margin-bottom: 10px;
      }
      .tps-section-title {
        font-size: 11px;
        font-weight: 800;
        color: #334155;
        text-transform: uppercase;
        letter-spacing: 0.3px;
        margin-bottom: 6px;
      }
      .tps-saksi-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: 6px 8px;
        background: #ffffff;
        border: 1px solid #dbeafe;
        border-radius: 8px;
        margin-top: 5px;
        font-size: 12px;
      }
      .tps-saksi-row:first-child {
        margin-top: 0;
      }
      .btn-view-c1-wilayah {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin-top: 8px;
        padding: 6px 11px;
        background: #ecfdf5;
        border: 1px solid #6ee7b7;
        color: #065f46;
        border-radius: 8px;
        font-size: 12px;
        font-weight: 700;
        text-decoration: none;
      }
      .btn-print-tps {
        width: 100%;
        padding: 10px 12px;
        background: #0f172a;
        color: #ffffff;
        border: none;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        margin-bottom: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .btn-print-tps:active {
        transform: scale(0.99);
      }

      @media print {
        body * {
          visibility: hidden !important;
        }
        #boxDetailTps,
        #boxDetailTps * {
          visibility: visible !important;
        }
        #boxDetailTps {
          position: fixed !important;
          inset: 0 !important;
          background: #ffffff !important;
          padding: 0 !important;
          display: block !important;
        }
        #boxDetailTps .wilayah-modal-box {
          box-shadow: none !important;
          border: 1px solid #cbd5e1 !important;
          max-width: 100% !important;
          width: 100% !important;
          margin: 0 !important;
        }
        .no-print-tps {
          display: none !important;
        }
      }
    </style>

    <div id="wilayahMsg" class="msg"></div>

    ${isSuperAdmin ? `
      <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; margin-bottom:14px;">
        <button type="button" id="btnToggleKec" class="btn-primary" style="background:#1e3a8a;">+ Kecamatan</button>
        <button type="button" id="btnToggleDesa" class="btn-primary" style="background:#1d4ed8;">+ Desa</button>
        <button type="button" id="btnToggleTps" class="btn-primary" style="background:#047857;">+ TPS</button>
      </div>

      <div id="boxFormKec" class="wilayah-modal-backdrop" style="display:none; position:fixed; inset:0; z-index:50; background:rgba(15, 23, 42, 0.55); padding:16px; overflow-y:auto; align-items:center; justify-content:center;">
        <div class="card wilayah-modal-box" style="width:100%; max-width:440px; margin:auto; position:relative; box-shadow:0 20px 40px rgba(15, 23, 42, 0.28);">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:12px;">
            <h2 style="margin:0;">Tambah Kecamatan</h2>
            <button type="button" class="btn-mini btn-close-modal" aria-label="Tutup" style="padding:5px 9px; font-weight:700;">✕</button>
          </div>
          <form id="formTambahKec">
            <div class="form-group">
              <label>Nama Kecamatan</label>
              <input type="text" id="inputNamaKec" placeholder="Contoh: Kecamatan Pangkatan" required />
            </div>
            <button type="submit" class="btn-primary">Simpan Kecamatan</button>
          </form>
        </div>
      </div>

      <div id="boxFormDesa" class="wilayah-modal-backdrop" style="display:none; position:fixed; inset:0; z-index:50; background:rgba(15, 23, 42, 0.55); padding:16px; overflow-y:auto; align-items:center; justify-content:center;">
        <div class="card wilayah-modal-box" style="width:100%; max-width:460px; margin:auto; position:relative; box-shadow:0 20px 40px rgba(15, 23, 42, 0.28);">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:12px;">
            <h2 style="margin:0;">Tambah Desa</h2>
            <button type="button" class="btn-mini btn-close-modal" aria-label="Tutup" style="padding:5px 9px; font-weight:700;">✕</button>
          </div>
          <form id="formTambahDesa">
            <div class="form-group">
              <label>Pilih Kecamatan</label>
              <select id="selectKecDesa" required></select>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label>Nama Desa</label>
                <input type="text" id="inputNamaDesa" placeholder="Contoh: Desa Kampung Padang" required />
              </div>
              <div class="form-group">
                <label>Target KTP</label>
                <input type="number" id="inputTargetDesa" min="0" value="0" required />
              </div>
            </div>
            <button type="submit" class="btn-primary">Simpan Desa</button>
          </form>
        </div>
      </div>

      <div id="boxFormTps" class="wilayah-modal-backdrop" style="display:none; position:fixed; inset:0; z-index:50; background:rgba(15, 23, 42, 0.55); padding:16px; overflow-y:auto; align-items:center; justify-content:center;">
        <div class="card wilayah-modal-box" style="width:100%; max-width:440px; margin:auto; position:relative; box-shadow:0 20px 40px rgba(15, 23, 42, 0.28);">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:12px;">
            <h2 style="margin:0;">Tambah TPS</h2>
            <button type="button" class="btn-mini btn-close-modal" aria-label="Tutup" style="padding:5px 9px; font-weight:700;">✕</button>
          </div>
          <form id="formTambahTps">
            <div class="form-group">
              <label>Pilih Desa</label>
              <select id="selectDesaTps" required></select>
            </div>
            <div class="form-group">
              <label>Nomor TPS</label>
              <input type="text" id="inputNomorTps" placeholder="Contoh: 01" required />
            </div>
            <button type="submit" class="btn-primary" style="background:#047857;">Simpan TPS</button>
          </form>
        </div>
      </div>
    ` : ''}

    <!-- MODAL KARTU KONTROL DETAIL TPS -->
    <div id="boxDetailTps" class="wilayah-modal-backdrop" style="display:none; position:fixed; inset:0; z-index:60; background:rgba(15, 23, 42, 0.58); padding:16px; overflow-y:auto; align-items:center; justify-content:center;">
      <div class="card wilayah-modal-box" style="width:100%; max-width:450px; margin:auto; position:relative; box-shadow:0 20px 40px rgba(15, 23, 42, 0.3);">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:12px;">
          <div>
            <h2 id="detailTpsTitle" style="margin:0; font-size:17px;">🗳️ Detail TPS</h2>
            <div id="detailTpsSubtitle" style="font-size:12px; color:#64748b; margin-top:2px;"></div>
          </div>
          <button type="button" id="btnCloseDetailTps" class="btn-mini no-print-tps" aria-label="Tutup" style="padding:5px 9px; font-weight:700;">✕</button>
        </div>

        <div id="detailTpsBody">Memuat detail TPS...</div>
      </div>
    </div>

    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
        <h2 style="margin:0;">Daftar Wilayah (Kecamatan &amp; Desa)</h2>
        <span style="font-size:11px; color:#64748b; font-weight:600;">Ketuk nomor TPS untuk detail</span>
      </div>
      <div id="listWilayah">Memuat data wilayah...</div>
    </div>
  `;

  const msgEl = container.querySelector('#wilayahMsg');
  const listEl = container.querySelector('#listWilayah');
  const modalDetailTps = container.querySelector('#boxDetailTps');
  const detailTpsTitle = container.querySelector('#detailTpsTitle');
  const detailTpsSubtitle = container.querySelector('#detailTpsSubtitle');
  const detailTpsBody = container.querySelector('#detailTpsBody');
  const openKecIds = new Set();

  let cacheTpsMap = new Map();
  let cacheDesaMap = new Map();
  let cacheKecMap = new Map();
  let cacheSaksiByTps = new Map();
  let cacheKtpCountByTps = new Map();
  let cacheSuaraByTps = new Map();

  function showMsg(text, ok = true) {
    msgEl.textContent = text;
    msgEl.className = `msg ${ok ? 'ok' : 'err'}`;
    msgEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    setTimeout(() => {
      msgEl.className = 'msg';
    }, 4000);
  }

  // Normalisasi nomor TPS agar "1", "01", "001", "tps 01" terdeteksi sama
  function normalisasiNomorTps(raw) {
    const clean = String(raw || '').trim().replace(/^tps\s*/i, '').toUpperCase();
    if (/^\d+$/.test(clean)) {
      return String(parseInt(clean, 10));
    }
    return clean;
  }

  // Cek apakah nomor TPS sudah ada di desa yang sama
  function cekTpsSudahAda(desaId, nomorInput, excludeTpsId = null) {
    const targetNorm = normalisasiNomorTps(nomorInput);
    if (!targetNorm) return null;

    for (const t of cacheTpsMap.values()) {
      if (String(t.desa_id) !== String(desaId)) continue;
      if (excludeTpsId && String(t.id) === String(excludeTpsId)) continue;
      if (normalisasiNomorTps(t.nomor_tps) === targetNorm) {
        return t;
      }
    }
    return null;
  }

  function toggleBox(targetId) {
    ['boxFormKec', 'boxFormDesa', 'boxFormTps'].forEach(id => {
      const el = container.querySelector(`#${id}`);
      if (!el) return;
      const isTarget = id === targetId;
      const sedangBuka = el.style.display === 'flex';
      el.style.display = isTarget && !sedangBuka ? 'flex' : 'none';
    });
  }

  function tutupModalDetailTps() {
    if (modalDetailTps) modalDetailTps.style.display = 'none';
  }

  container.querySelector('#btnCloseDetailTps')?.addEventListener('click', tutupModalDetailTps);
  modalDetailTps?.addEventListener('click', (e) => {
    if (e.target === modalDetailTps) tutupModalDetailTps();
  });

  function cetakLaporanTps({ tpsObj, desaObj, kecObj, saksiList, jumlahKtp, suaraObj }) {
    const waktuCetak = new Date().toLocaleString('id-ID', {
      day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    const saksiText = saksiList.length > 0
      ? saksiList.map(s => `${s.nama_lengkap}${s.no_hp ? ' (' + s.no_hp + ')' : ''}`).join(', ')
      : 'Belum ada saksi terdaftar';

    const win = window.open('', '_blank', 'width=720,height=900');
    if (!win) {
      window.print();
      return;
    }

    win.document.write(`
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8" />
        <title>Laporan TPS ${tpsObj.nomor_tps} - ${desaObj?.nama_desa || ''}</title>
        <style>
          body {
            font-family: Arial, Helvetica, sans-serif;
            color: #0f172a;
            padding: 28px;
            line-height: 1.5;
          }
          .kop {
            border-bottom: 2px solid #1e3a8a;
            padding-bottom: 12px;
            margin-bottom: 18px;
          }
          .kop h1 {
            margin: 0;
            font-size: 20px;
            color: #1e3a8a;
          }
          .kop p {
            margin: 4px 0 0;
            font-size: 13px;
            color: #475569;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 18px;
          }
          th, td {
            border: 1px solid #cbd5e1;
            padding: 10px 12px;
            text-align: left;
            font-size: 13px;
          }
          th {
            background: #f1f5f9;
            width: 38%;
            color: #334155;
          }
          .angka-besar {
            font-size: 16px;
            font-weight: 700;
            color: #065f46;
          }
          .footer-ttd {
            margin-top: 32px;
            display: flex;
            justify-content: space-between;
            font-size: 12px;
            color: #475569;
          }
          .ttd-box {
            text-align: center;
            width: 200px;
          }
          .ttd-line {
            margin-top: 56px;
            border-top: 1px solid #334155;
            padding-top: 4px;
            font-weight: 700;
            color: #0f172a;
          }
        </style>
      </head>
      <body>
        <div class="kop">
          <h1>REKAPITULASI DATA &amp; SUARA TPS ${tpsObj.nomor_tps}</h1>
          <p>${desaObj?.nama_desa || '-'} • ${kecObj?.nama_kecamatan || '-'} • Dicetak: ${waktuCetak} WIB</p>
        </div>

        <table>
          <tr>
            <th>Wilayah / Desa</th>
            <td>${desaObj?.nama_desa || '-'} (${kecObj?.nama_kecamatan || '-'})</td>
          </tr>
          <tr>
            <th>Nomor TPS</th>
            <td><strong>TPS ${tpsObj.nomor_tps}</strong></td>
          </tr>
          <tr>
            <th>Saksi TPS Bertugas</th>
            <td>${saksiText}</td>
          </tr>
          <tr>
            <th>Total KTP Pendukung Terdaftar</th>
            <td><strong>${jumlahKtp.toLocaleString('id-ID')} KTP</strong></td>
          </tr>
          <tr>
            <th>Status Laporan C1</th>
            <td>${suaraObj ? (suaraObj.terkunci !== false ? 'Sudah Masuk (Terkunci)' : 'Sudah Masuk (Terbuka)') : 'Belum Masuk'}</td>
          </tr>
          <tr>
            <th>Perolehan Suara Calon</th>
            <td class="angka-besar">${suaraObj ? Number(suaraObj.suara_calon || 0).toLocaleString('id-ID') + ' Suara' : '-'}</td>
          </tr>
          <tr>
            <th>Suara Tidak Sah</th>
            <td>${suaraObj ? Number(suaraObj.suara_tidak_sah || 0).toLocaleString('id-ID') + ' Suara' : '-'}</td>
          </tr>
          <tr>
            <th>Catatan Saksi</th>
            <td>${suaraObj?.catatan || '-'}</td>
          </tr>
        </table>

        <div class="footer-ttd">
          <div>Dicetak oleh: <strong>${profil?.nama_lengkap || 'Admin'}</strong></div>
          <div class="ttd-box">
            <div>Penanggung Jawab Wilayah</div>
            <div class="ttd-line">${profil?.nama_lengkap || 'Admin Desa'}</div>
          </div>
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);
    win.document.close();
  }

  function bukaModalDetailTps(tpsId) {
    const tpsObj = cacheTpsMap.get(String(tpsId));
    if (!tpsObj) return;

    const desaObj = cacheDesaMap.get(String(tpsObj.desa_id));
    const kecObj = desaObj ? cacheKecMap.get(String(desaObj.kecamatan_id)) : null;
    const saksiList = cacheSaksiByTps.get(String(tpsId)) || [];
    const jumlahKtp = cacheKtpCountByTps.get(String(tpsId)) || 0;
    const suaraObj = cacheSuaraByTps.get(String(tpsId)) || null;

    detailTpsTitle.textContent = `🗳️ TPS ${tpsObj.nomor_tps}`;
    detailTpsSubtitle.textContent = `${desaObj?.nama_desa || 'Desa'}${kecObj ? ' • ' + kecObj.nama_kecamatan : ''}`;

    const saksiHtml = saksiList.length > 0
      ? saksiList.map(s => `
          <div class="tps-saksi-row">
            <div>
              <div style="font-weight:700; color:#0f172a;">${s.nama_lengkap}</div>
              <div style="font-size:11px; color:#64748b;">${s.no_hp || s.email || 'Akun Saksi TPS'}</div>
            </div>
            <span class="badge ${s.aktif ? '' : 'off'}">${s.aktif ? 'Aktif' : 'Nonaktif'}</span>
          </div>
        `).join('')
      : `<div style="font-size:12px; color:#92400e; background:#fffbeb; border:1px solid #fde68a; padding:8px 10px; border-radius:8px;">⚠️ Belum ada akun Saksi yang ditugaskan di TPS ini.</div>`;

    const suaraHtml = suaraObj
      ? `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
          <span style="font-size:13px; font-weight:800; color:#065f46;">✅ Suara Sudah Masuk</span>
          <span class="badge" style="background:#f1f5f9; color:#334155;">${suaraObj.terkunci !== false ? '🔒 Terkunci' : '🔓 Terbuka'}</span>
        </div>
        <div style="font-size:12px; color:#334155; margin-top:6px;">
          Suara Calon: <strong>${Number(suaraObj.suara_calon || 0).toLocaleString('id-ID')}</strong> •
          Tidak Sah: <strong>${Number(suaraObj.suara_tidak_sah || 0).toLocaleString('id-ID')}</strong>
        </div>
        ${suaraObj.catatan ? `<div style="font-size:11.5px; color:#64748b; margin-top:4px;">Catatan: ${suaraObj.catatan}</div>` : ''}
        ${suaraObj.foto_c1_url ? `<a href="${suaraObj.foto_c1_url}" target="_blank" rel="noopener noreferrer" class="btn-view-c1-wilayah no-print-tps">🖼️ Lihat Foto C1</a>` : ''}
      `
      : `<div style="font-size:12px; color:#64748b;">⏳ Laporan hasil suara C1 dari TPS ini belum masuk.</div>`;

    const kelolaHtml = canManageTps
      ? `
        <div class="tps-section-box no-print-tps" style="margin-bottom:0; border-color:#cbd5e1;">
          <div class="tps-section-title">⚙️ Kelola Nomor TPS</div>
          <div style="display:flex; gap:6px; align-items:center;">
            <input type="text" id="inputEditNomorTps" value="${tpsObj.nomor_tps}" placeholder="Nomor TPS" style="padding:8px 10px; font-size:13px;" />
            <button type="button" id="btnSimpanEditTps" class="btn-mini" style="background:#1e3a8a; color:#fff; border:none; padding:9px 12px; white-space:nowrap;">Simpan</button>
          </div>
          <div style="margin-top:10px; padding-top:10px; border-top:1px dashed #cbd5e1; display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <span style="font-size:11px; color:#64748b;">Salah buat TPS?</span>
            <button type="button" id="btnHapusTpsModal" class="btn-mini" style="color:#dc2626; border-color:#fecaca; background:#fef2f2;">🗑️ Hapus TPS ${tpsObj.nomor_tps}</button>
          </div>
        </div>
      `
      : '';

    detailTpsBody.innerHTML = `
      <div class="tps-detail-grid">
        <div class="tps-stat-card">
          <div class="tps-stat-label">KTP Pendukung</div>
          <div class="tps-stat-value">${jumlahKtp.toLocaleString('id-ID')}</div>
        </div>
        <div class="tps-stat-card ${suaraObj ? 'green' : ''}">
          <div class="tps-stat-label">Perolehan Suara</div>
          <div class="tps-stat-value">${suaraObj ? Number(suaraObj.suara_calon || 0).toLocaleString('id-ID') : '-'}</div>
        </div>
      </div>

      <div class="tps-section-box">
        <div class="tps-section-title">👤 Saksi TPS Bertugas (${saksiList.length})</div>
        ${saksiHtml}
      </div>

      <div class="tps-section-box">
        <div class="tps-section-title">📊 Status Laporan Suara (C1)</div>
        ${suaraHtml}
      </div>

      <button type="button" id="btnPrintDetailTps" class="btn-print-tps no-print-tps">
        🖨️ Cetak / Simpan PDF Laporan TPS ${tpsObj.nomor_tps}
      </button>

      ${kelolaHtml}
    `;

    modalDetailTps.style.display = 'flex';

    detailTpsBody.querySelector('#btnPrintDetailTps')?.addEventListener('click', () => {
      cetakLaporanTps({ tpsObj, desaObj, kecObj, saksiList, jumlahKtp, suaraObj });
    });

    if (canManageTps) {
      detailTpsBody.querySelector('#btnSimpanEditTps')?.addEventListener('click', async () => {
        const nomorBaru = detailTpsBody.querySelector('#inputEditNomorTps')?.value.trim();
        if (!nomorBaru) return;

        const duplikat = cekTpsSudahAda(tpsObj.desa_id, nomorBaru, tpsObj.id);
        if (duplikat) {
          tutupModalDetailTps();
          return showMsg(`DITOLAK: TPS ${duplikat.nomor_tps} sudah terdaftar di ${desaObj?.nama_desa || 'desa ini'}!`, false);
        }

        const btn = detailTpsBody.querySelector('#btnSimpanEditTps');
        btn.disabled = true;
        btn.textContent = 'Menyimpan...';

        const { error } = await supabase
          .from('tps')
          .update({ nomor_tps: nomorBaru })
          .eq('id', tpsObj.id);

        if (error) {
          btn.disabled = false;
          btn.textContent = 'Simpan';
          return showMsg(`Gagal mengubah nomor TPS: ${error.message}`, false);
        }

        if (desaObj?.kecamatan_id) openKecIds.add(String(desaObj.kecamatan_id));
        tutupModalDetailTps();
        showMsg(`Nomor TPS berhasil diperbarui menjadi TPS ${nomorBaru}.`);
        await loadWilayah();
      });

      detailTpsBody.querySelector('#btnHapusTpsModal')?.addEventListener('click', async () => {
        const peringatanData = (jumlahKtp > 0 || suaraObj)
          ? `\n\nPERHATIAN: Di TPS ini sudah ada ${jumlahKtp} data KTP${suaraObj ? ' dan laporan suara C1' : ''}.`
          : '';
        if (!confirm(`Hapus TPS ${tpsObj.nomor_tps} dari ${desaObj?.nama_desa || 'desa ini'}?${peringatanData}`)) return;

        const { error } = await supabase.from('tps').delete().eq('id', tpsObj.id);
        if (error) return showMsg(`Gagal menghapus TPS: ${error.message}`, false);

        if (desaObj?.kecamatan_id) openKecIds.add(String(desaObj.kecamatan_id));
        tutupModalDetailTps();
        showMsg(`TPS ${tpsObj.nomor_tps} berhasil dihapus.`);
        await loadWilayah();
      });
    }
  }

  if (isSuperAdmin) {
    container.querySelector('#btnToggleKec')?.addEventListener('click', () => {
      toggleBox('boxFormKec');
      container.querySelector('#inputNamaKec')?.focus();
    });

    container.querySelector('#btnToggleDesa')?.addEventListener('click', () => {
      toggleBox('boxFormDesa');
      container.querySelector('#inputNamaDesa')?.focus();
    });

    container.querySelector('#btnToggleTps')?.addEventListener('click', () => {
      toggleBox('boxFormTps');
      container.querySelector('#inputNomorTps')?.focus();
    });

    container.querySelectorAll('.btn-close-modal').forEach(btn => {
      btn.addEventListener('click', () => toggleBox(''));
    });

    container.querySelectorAll('.wilayah-modal-backdrop').forEach(backdrop => {
      if (backdrop.id === 'boxDetailTps') return;
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) toggleBox('');
      });
    });

    container.querySelector('#formTambahKec')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nama = container.querySelector('#inputNamaKec').value.trim();
      if (!nama) return;

      const { error } = await supabase.from('kecamatan').insert({ nama_kecamatan: nama });
      if (error) return showMsg(`Gagal menambah kecamatan: ${error.message}`, false);

      container.querySelector('#inputNamaKec').value = '';
      toggleBox('');
      showMsg('Kecamatan berhasil ditambahkan.');
      await loadWilayah();
    });

    container.querySelector('#formTambahDesa')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const kecamatan_id = container.querySelector('#selectKecDesa').value;
      const nama_desa = container.querySelector('#inputNamaDesa').value.trim();
      const target_ktp = Math.max(0, Number(container.querySelector('#inputTargetDesa').value || 0));
      if (!kecamatan_id || !nama_desa) return;

      const { error } = await supabase.from('desa').insert({ kecamatan_id, nama_desa, target_ktp });
      if (error) return showMsg(`Gagal menambah desa: ${error.message}`, false);

      openKecIds.add(String(kecamatan_id));
      container.querySelector('#inputNamaDesa').value = '';
      container.querySelector('#inputTargetDesa').value = '0';
      toggleBox('');
      showMsg('Desa berhasil ditambahkan.');
      await loadWilayah();
    });

    container.querySelector('#formTambahTps')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const desa_id = container.querySelector('#selectDesaTps').value;
      const nomor_tps = container.querySelector('#inputNomorTps').value.trim();
      if (!desa_id || !nomor_tps) return;

      const desaObj = cacheDesaMap.get(String(desa_id));
      const duplikat = cekTpsSudahAda(desa_id, nomor_tps);
      if (duplikat) {
        toggleBox('');
        return showMsg(`DITOLAK: TPS ${duplikat.nomor_tps} sudah terdaftar di ${desaObj?.nama_desa || 'desa ini'}!`, false);
      }

      const { error } = await supabase.from('tps').insert({ desa_id, nomor_tps });
      if (error) return showMsg(`Gagal menambah TPS: ${error.message}`, false);

      if (desaObj?.kecamatan_id) openKecIds.add(String(desaObj.kecamatan_id));
      container.querySelector('#inputNomorTps').value = '';
      toggleBox('');
      showMsg(`TPS ${nomor_tps} berhasil ditambahkan ke ${desaObj?.nama_desa || 'desa'}.`);
      await loadWilayah();
    });
  }

  async function loadWilayah() {
    let kecQuery = supabase.from('kecamatan').select('id, nama_kecamatan').order('nama_kecamatan', { ascending: true });
    let desaQuery = supabase.from('desa').select('id, nama_desa, kecamatan_id, target_ktp').order('nama_desa', { ascending: true });
    let tpsQuery = supabase.from('tps').select('id, desa_id, nomor_tps').order('nomor_tps', { ascending: true });
    let saksiQuery = supabase.from('users_tim').select('id, nama_lengkap, no_hp, email, tps_id, aktif').eq('role', 'saksi').not('tps_id', 'is', null);
    let ktpQuery = supabase.from('data_ktp').select('tps_id').not('tps_id', 'is', null).limit(20000);
    let suaraQuery = supabase.from('suara_tps').select('tps_id, suara_calon, suara_tidak_sah, foto_c1_url, catatan, terkunci');

    if (!isSuperAdmin && profil?.desa_id) {
      desaQuery = desaQuery.eq('id', profil.desa_id);
      tpsQuery = tpsQuery.eq('desa_id', profil.desa_id);
      saksiQuery = saksiQuery.eq('desa_id', profil.desa_id);
      ktpQuery = ktpQuery.eq('desa_id', profil.desa_id);
      suaraQuery = suaraQuery.eq('desa_id', profil.desa_id);
    }

    const [
      { data: kecList, error: errKec },
      { data: desaList, error: errDesa },
      { data: tpsList, error: errTps },
      { data: saksiList },
      { data: ktpList },
      { data: suaraList }
    ] = await Promise.all([kecQuery, desaQuery, tpsQuery, saksiQuery, ktpQuery, suaraQuery]);

    if (errKec || errDesa || errTps) {
      listEl.innerHTML = `<div class="msg err">Gagal memuat wilayah: ${(errKec || errDesa || errTps).message}</div>`;
      return;
    }

    const kecs = kecList || [];
    const desas = desaList || [];
    const tpss = tpsList || [];

    cacheKecMap = new Map(kecs.map(k => [String(k.id), k]));
    cacheDesaMap = new Map(desas.map(d => [String(d.id), d]));
    cacheTpsMap = new Map(tpss.map(t => [String(t.id), t]));

    cacheSaksiByTps = new Map();
    (saksiList || []).forEach(s => {
      const key = String(s.tps_id);
      if (!cacheSaksiByTps.has(key)) cacheSaksiByTps.set(key, []);
      cacheSaksiByTps.get(key).push(s);
    });

    cacheKtpCountByTps = new Map();
    (ktpList || []).forEach(r => {
      const key = String(r.tps_id);
      cacheKtpCountByTps.set(key, (cacheKtpCountByTps.get(key) || 0) + 1);
    });

    cacheSuaraByTps = new Map();
    (suaraList || []).forEach(sr => {
      cacheSuaraByTps.set(String(sr.tps_id), sr);
    });

    if (isSuperAdmin) {
      const selKec = container.querySelector('#selectKecDesa');
      if (selKec) {
        selKec.innerHTML = kecs.map(k => `<option value="${k.id}">${k.nama_kecamatan}</option>`).join('');
      }
      const selDesa = container.querySelector('#selectDesaTps');
      if (selDesa) {
        selDesa.innerHTML = desas.map(d => `<option value="${d.id}">${d.nama_desa}</option>`).join('');
      }
    }

    const tpsByDesa = new Map();
    tpss.forEach(t => {
      if (!tpsByDesa.has(t.desa_id)) tpsByDesa.set(t.desa_id, []);
      tpsByDesa.get(t.desa_id).push(t);
    });

    const desaByKec = new Map();
    desas.forEach(d => {
      if (!desaByKec.has(d.kecamatan_id)) desaByKec.set(d.kecamatan_id, []);
      desaByKec.get(d.kecamatan_id).push(d);
    });

    const visibleKecs = isSuperAdmin
      ? kecs
      : kecs.filter(k => (desaByKec.get(k.id) || []).length > 0);

    if (visibleKecs.length === 0) {
      listEl.innerHTML = `<p style="font-size:13px; color:#64748b;">Belum ada data wilayah.</p>`;
      return;
    }

    listEl.innerHTML = visibleKecs.map(k => {
      const daftarDesa = desaByKec.get(k.id) || [];
      const totalTpsKec = daftarDesa.reduce((acc, d) => acc + (tpsByDesa.get(d.id)?.length || 0), 0);
      const isOpen = !isSuperAdmin || openKecIds.has(String(k.id));

      const desaCardsHtml = daftarDesa.map(d => {
        const daftarTps = tpsByDesa.get(d.id) || [];
        const tpsBadges = daftarTps.length > 0
          ? daftarTps.map(t => {
              const punyaSuara = cacheSuaraByTps.has(String(t.id));
              const jmlKtpTps = cacheKtpCountByTps.get(String(t.id)) || 0;
              return `
                <button type="button" class="tps-chip-btn ${punyaSuara ? 'has-suara' : ''}" data-open-tps="${t.id}" title="Lihat detail TPS ${t.nomor_tps}">
                  <span>TPS ${t.nomor_tps}</span>
                  ${jmlKtpTps > 0 ? `<span class="tps-chip-sub">(${jmlKtpTps})</span>` : ''}
                </button>
              `;
            }).join('')
          : `<div style="font-size:12px; color:#64748b; margin-top:6px;">Belum ada TPS</div>`;

        return `
          <div style="border:1.5px solid #2563eb; border-radius:12px; padding:13px; margin-top:12px; background:#ffffff; box-shadow:0 0 12px rgba(37, 99, 235, 0.26);">
            <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px; justify-content:space-between;">
              <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">
                <strong style="font-size:14px; color:#0f172a;">${d.nama_desa}</strong>
                <span class="badge" id="badgeTarget-${d.id}">Target: ${Number(d.target_ktp || 0).toLocaleString('id-ID')} KTP</span>
              </div>
              ${isSuperAdmin ? `
                <button type="button" class="btn-mini btn-edit-target" data-desa-id="${d.id}" data-desa-nama="${d.nama_desa}" data-target="${Number(d.target_ktp || 0)}" style="border-color:#93c5fd; color:#1e3a8a; background:#eff6ff;">
                  ✏️ Edit Target
                </button>
              ` : ''}
            </div>

            ${isSuperAdmin ? `
              <div id="editTargetBox-${d.id}" style="display:none; margin-top:10px; padding:10px; border-radius:8px; background:#f8fafc; border:1px solid #dbeafe;">
                <label style="margin-bottom:4px;">Ubah Target KTP (${d.nama_desa})</label>
                <div style="display:flex; gap:8px; align-items:center;">
                  <input type="number" id="inputEditTarget-${d.id}" min="0" value="${Number(d.target_ktp || 0)}" style="padding:8px 10px; font-size:13px;" />
                  <button type="button" class="btn-mini btn-save-target" data-desa-id="${d.id}" data-kec-id="${k.id}" style="background:#1e3a8a; color:#fff; border:none; padding:8px 12px; white-space:nowrap;">Simpan</button>
                  <button type="button" class="btn-mini btn-cancel-target" data-desa-id="${d.id}" style="padding:8px 10px;">Batal</button>
                </div>
              </div>
            ` : ''}

            <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:8px;">
              <button type="button" class="btn-mini btn-quick-tps" data-desa-id="${d.id}" data-desa-nama="${d.nama_desa}" data-kec-id="${k.id}">+ TPS</button>
              ${isSuperAdmin ? `<button type="button" class="btn-mini btn-del-desa" data-desa-id="${d.id}" data-desa-nama="${d.nama_desa}" data-kec-id="${k.id}" style="color:#dc2626; border-color:#fecaca;">Hapus</button>` : ''}
            </div>

            <div style="margin-top:6px;">${tpsBadges}</div>
          </div>
        `;
      }).join('');

      return `
        <div id="cardKec-${k.id}" style="border:${isOpen ? '1.5px solid #2563eb' : '1px solid #e2e8f0'}; border-radius:12px; padding:14px; margin-bottom:12px; background:${isOpen ? '#ffffff' : '#f8fafc'}; box-shadow:${isOpen ? '0 0 12px rgba(37, 99, 235, 0.26)' : '0 1px 3px rgba(15, 23, 42, 0.04)'}; transition:border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;">
          <div style="font-weight:800; font-size:14px; color:#0f172a;">📍 ${k.nama_kecamatan.toUpperCase()} (${daftarDesa.length} DESA)</div>
          <div style="font-size:12px; color:#64748b; margin-top:2px;">${totalTpsKec} TPS terdaftar</div>

          <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:10px;">
            <button type="button" class="btn-mini btn-toggle-rincian" data-kec-id="${k.id}" style="background:#1e3a8a; color:#fff; border:none;">
              ${isOpen ? 'Tutup Rincian ▴' : 'Rincian ▾'}
            </button>
            ${isSuperAdmin ? `
              <button type="button" class="btn-mini btn-quick-desa" data-kec-id="${k.id}">+ Desa</button>
              <button type="button" class="btn-mini btn-del-kec" data-kec-id="${k.id}" data-kec-nama="${k.nama_kecamatan}" style="color:#dc2626; border-color:#fecaca;">Hapus</button>
            ` : ''}
          </div>

          <div id="rincianKec-${k.id}" style="display:${isOpen ? 'block' : 'none'}; margin-top:8px;">
            ${desaCardsHtml || '<p style="font-size:12px; color:#64748b; margin-top:8px;">Belum ada desa di kecamatan ini.</p>'}
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-open-tps]').forEach(btn => {
      btn.addEventListener('click', () => {
        bukaModalDetailTps(btn.dataset.openTps);
      });
    });

    listEl.querySelectorAll('.btn-toggle-rincian').forEach(btn => {
      btn.addEventListener('click', () => {
        const kecId = String(btn.dataset.kecId);
        const box = listEl.querySelector(`#rincianKec-${kecId}`);
        const cardKec = listEl.querySelector(`#cardKec-${kecId}`);
        if (!box) return;
        const akanBuka = box.style.display === 'none';
        box.style.display = akanBuka ? 'block' : 'none';
        btn.textContent = akanBuka ? 'Tutup Rincian ▴' : 'Rincian ▾';

        if (cardKec) {
          cardKec.style.border = akanBuka ? '1.5px solid #2563eb' : '1px solid #e2e8f0';
          cardKec.style.background = akanBuka ? '#ffffff' : '#f8fafc';
          cardKec.style.boxShadow = akanBuka ? '0 0 12px rgba(37, 99, 235, 0.26)' : '0 1px 3px rgba(15, 23, 42, 0.04)';
        }

        if (akanBuka) openKecIds.add(kecId);
        else openKecIds.delete(kecId);
      });
    });

    listEl.querySelectorAll('.btn-quick-desa').forEach(btn => {
      btn.addEventListener('click', () => {
        toggleBox('boxFormDesa');
        const sel = container.querySelector('#selectKecDesa');
        if (sel) sel.value = btn.dataset.kecId;
        container.querySelector('#inputNamaDesa')?.focus();
      });
    });

    listEl.querySelectorAll('.btn-quick-tps').forEach(btn => {
      btn.addEventListener('click', async () => {
        const nomor = prompt(`Masukkan Nomor TPS baru untuk ${btn.dataset.desaNama}:`, '');
        if (!nomor || !nomor.trim()) return;

        const nomorBersih = nomor.trim();
        const duplikat = cekTpsSudahAda(btn.dataset.desaId, nomorBersih);
        if (duplikat) {
          return showMsg(`DITOLAK: TPS ${duplikat.nomor_tps} sudah terdaftar di ${btn.dataset.desaNama}!`, false);
        }

        const { error } = await supabase.from('tps').insert({
          desa_id: btn.dataset.desaId,
          nomor_tps: nomorBersih
        });
        if (error) return showMsg(`Gagal menambah TPS: ${error.message}`, false);
        openKecIds.add(String(btn.dataset.kecId));
        showMsg(`TPS ${nomorBersih} berhasil ditambahkan ke ${btn.dataset.desaNama}.`);
        await loadWilayah();
      });
    });

    if (isSuperAdmin) {
      listEl.querySelectorAll('.btn-edit-target').forEach(btn => {
        btn.addEventListener('click', () => {
          const desaId = btn.dataset.desaId;
          const editBox = listEl.querySelector(`#editTargetBox-${desaId}`);
          if (!editBox) return;
          editBox.style.display = editBox.style.display === 'none' ? 'block' : 'none';
          listEl.querySelector(`#inputEditTarget-${desaId}`)?.focus();
        });
      });

      listEl.querySelectorAll('.btn-cancel-target').forEach(btn => {
        btn.addEventListener('click', () => {
          const editBox = listEl.querySelector(`#editTargetBox-${btn.dataset.desaId}`);
          if (editBox) editBox.style.display = 'none';
        });
      });

      listEl.querySelectorAll('.btn-save-target').forEach(btn => {
        btn.addEventListener('click', async () => {
          const desaId = btn.dataset.desaId;
          const kecId = String(btn.dataset.kecId);
          const inputEl = listEl.querySelector(`#inputEditTarget-${desaId}`);
          const targetBaru = Math.max(0, Number(inputEl?.value || 0));

          btn.disabled = true;
          btn.textContent = 'Menyimpan...';

          const { error } = await supabase
            .from('desa')
            .update({ target_ktp: targetBaru })
            .eq('id', desaId);

          if (error) {
            btn.disabled = false;
            btn.textContent = 'Simpan';
            return showMsg(`Gagal memperbarui Target KTP: ${error.message}`, false);
          }

          openKecIds.add(kecId);
          showMsg(`Target KTP berhasil diperbarui menjadi ${targetBaru.toLocaleString('id-ID')}.`);
          await loadWilayah();
        });
      });

      listEl.querySelectorAll('.btn-del-desa').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!confirm(`Hapus ${btn.dataset.desaNama}?`)) return;
          const { error } = await supabase.from('desa').delete().eq('id', btn.dataset.desaId);
          if (error) return showMsg(`Gagal menghapus desa: ${error.message}`, false);
          openKecIds.add(String(btn.dataset.kecId));
          showMsg(`${btn.dataset.desaNama} berhasil dihapus.`);
          await loadWilayah();
        });
      });

      listEl.querySelectorAll('.btn-del-kec').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!confirm(`Hapus ${btn.dataset.kecNama}?`)) return;
          const { error } = await supabase.from('kecamatan').delete().eq('id', btn.dataset.kecId);
          if (error) return showMsg(`Gagal menghapus kecamatan: ${error.message}`, false);
          showMsg(`${btn.dataset.kecNama} berhasil dihapus.`);
          await loadWilayah();
        });
      });
    }
  }

  await loadWilayah();
}
