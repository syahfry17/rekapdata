import { supabase } from '../config.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function bukaJendelaPrint(htmlPrint) {
  const winPrint = window.open('', '_blank');
  if (winPrint) {
    winPrint.document.open();
    winPrint.document.write(htmlPrint);
    winPrint.document.close();
  } else {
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
}

export async function render(container, profil = {}) {
  const isSuper = profil?.role === 'super_admin';
  const isAdminDesa = profil?.role === 'admin_desa';
  const desaTugasId = profil?.desa_id || null;

  container.innerHTML = `
    <style>
      .wil-actions-top {
        display: grid;
        grid-template-columns: ${isAdminDesa ? '1fr' : '1fr 1fr'};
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
      .btn-wil-mini.print-desa {
        background: #ecfdf5;
        border-color: #6ee7b7;
        color: #065f46;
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
        margin-top: 10px;
      }
      .tps-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        color: #475569;
        font-size: 12px;
        font-weight: 700;
        padding: 5px 9px;
        border-radius: 8px;
        user-select: none;
      }
      .tps-chip.has-suara {
        background: #ecfdf5;
        border: 1.5px solid #10b981;
        color: #065f46;
        cursor: pointer;
        box-shadow: 0 1px 4px rgba(16, 185, 129, 0.16);
      }
      .tps-chip.has-suara:active {
        transform: scale(0.97);
      }
      .tps-suara-pill {
        background: #059669;
        color: #ffffff;
        font-size: 10px;
        font-weight: 800;
        padding: 1px 6px;
        border-radius: 999px;
      }
      .tps-chip button.btn-del-tps {
        border: none;
        background: transparent;
        color: #dc2626;
        font-weight: 800;
        font-size: 14px;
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
        max-height: 88vh;
        overflow-y: auto;
        background: #ffffff;
        border-radius: 18px;
        padding: 20px;
        box-shadow: 0 12px 32px rgba(15, 23, 42, 0.25);
        animation: popWil 0.16s ease-out;
      }
      @keyframes popWil {
        from { transform: scale(0.95); opacity: 0; }
        to { transform: scale(1); opacity: 1; }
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

      /* Detail Pop-up Suara TPS */
      .suara-detail-box {
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        border-radius: 12px;
        padding: 12px;
        margin-bottom: 12px;
      }
      .suara-detail-hero {
        background: #ecfdf5;
        border: 1.5px solid #10b981;
        border-radius: 10px;
        padding: 12px;
        text-align: center;
        margin-bottom: 10px;
      }
      .suara-detail-hero-label {
        font-size: 11px;
        font-weight: 700;
        color: #065f46;
        text-transform: uppercase;
      }
      .suara-detail-hero-val {
        font-size: 26px;
        font-weight: 800;
        color: #047857;
        margin-top: 2px;
      }
      .suara-detail-row {
        display: flex;
        justify-content: space-between;
        gap: 10px;
        font-size: 12.5px;
        padding: 6px 0;
        border-bottom: 1px dashed #e2e8f0;
      }
      .suara-detail-row:last-child {
        border-bottom: none;
      }
      .suara-detail-row span {
        color: #64748b;
      }
      .suara-detail-row strong {
        color: #0f172a;
        text-align: right;
      }
      .btn-c1-popup {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        padding: 10px;
        background: #ecfdf5;
        border: 1px solid #6ee7b7;
        color: #065f46;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 700;
        text-decoration: none;
        margin-bottom: 8px;
      }
      .btn-print-tps-popup {
        width: 100%;
        padding: 11px;
        background: #1e3a8a;
        color: #ffffff;
        border: none;
        border-radius: 10px;
        font-size: 13.5px;
        font-weight: 700;
        cursor: pointer;
        margin-bottom: 8px;
      }
      .btn-close-tps-popup {
        width: 100%;
        padding: 10px;
        background: #e2e8f0;
        color: #334155;
        border: none;
        border-radius: 10px;
        font-size: 13.5px;
        font-weight: 700;
        cursor: pointer;
      }
    </style>

    <div id="msgWilayah" class="msg"></div>

    ${isAdminDesa ? `
      <div class="wil-actions-top">
        <button type="button" class="btn-open-wil" id="btnOpenTambahTpsDesaSaya">+ Tambah TPS di Desa Saya</button>
      </div>
    ` : `
      <div class="wil-actions-top">
        <button type="button" class="btn-open-wil" id="btnOpenTambahKec">+ Tambah Kecamatan</button>
        <button type="button" class="btn-open-wil sec" id="btnOpenTambahDesa">+ Tambah Desa</button>
      </div>
    `}

    <div class="card">
      <h2>${isAdminDesa ? 'Wilayah & TPS Desa Tugas' : 'Daftar Wilayah & TPS'}</h2>
      <div style="font-size:11.5px; color:#64748b; margin-bottom:10px;">
        💡 TPS berwarna <strong style="color:#059669;">hijau</strong> sudah memiliki suara masuk — ketuk untuk lihat rincian atau tekan <strong>Print Desa</strong> untuk rekap seluruh TPS.
      </div>
      <div id="listWilayah">Memuat data wilayah...</div>
    </div>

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

    <!-- MODAL DETAIL SUARA TPS + PRINT / SIMPAN -->
    <div class="wil-modal-bg" id="modalDetailSuaraTps">
      <div class="wil-modal-box">
        <div class="wil-modal-head">
          <h3 id="judulDetailSuaraTps">Detail Suara TPS</h3>
          <button type="button" class="wil-modal-close" data-close-modal="modalDetailSuaraTps">×</button>
        </div>
        <div id="isiDetailSuaraTps"></div>
        <button type="button" class="btn-print-tps-popup" id="btnPrintDetailTps">🖨️ Print / Simpan</button>
        <button type="button" class="btn-close-tps-popup" data-close-modal="modalDetailSuaraTps">Tutup</button>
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
  let suaraByTpsId = new Map();
  let detailTpsAktif = null;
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

  function bukaModalTambahTps(desaId, namaDesa, kecId) {
    const desaObj = daftarDesa.find(d => d.id === desaId);
    const tpsExisting = (desaObj?.tps || [])
      .map(t => t.nomor_tps)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    document.getElementById('tpsDesaId').value = desaId;
    document.getElementById('tpsKecId').value = kecId;
    document.getElementById('judulModalTps').textContent = `Tambah TPS — ${namaDesa}`;
    document.getElementById('infoTpsSudahAda').innerHTML =
      tpsExisting.length > 0
        ? `TPS sudah terdaftar: <strong>${tpsExisting.map(n => 'TPS ' + n).join(', ')}</strong>`
        : `Belum ada TPS terdaftar di ${namaDesa}.`;

    document.getElementById('inputNomorTps').value = '';
    document.getElementById('peringatanTpsKembar').innerHTML = '';
    document.getElementById('btnSimpanTps').disabled = false;

    bukaModal('modalTps');
    document.getElementById('inputNomorTps').focus();
  }

  function printRekapSatuDesa(desaObj, kecNama) {
    const tpsSorted = [...(desaObj.tps || [])].sort((a, b) =>
      a.nomor_tps.localeCompare(b.nomor_tps, undefined, { numeric: true })
    );

    if (tpsSorted.length === 0) {
      return showMsg(`Belum ada TPS terdaftar di ${desaObj.nama_desa}.`, true);
    }

    let totalSah = 0;
    let totalTidakSah = 0;
    let jumlahTpsMasuk = 0;

    const barisListHtml = tpsSorted.map(t => {
      const suara = suaraByTpsId.get(String(t.id));
      const noTps = escapeHtml(t.nomor_tps);

      if (suara) {
        const sah = Number(suara.suara_calon || 0);
        const tidakSah = Number(suara.suara_tidak_sah || 0);
        const sahFmt = String(sah).padStart(2, '0');
        const tidakSahFmt = String(tidakSah).padStart(2, '0');
        totalSah += sah;
        totalTidakSah += tidakSah;
        jumlahTpsMasuk += 1;

        return `
          <tr>
            <td style="font-weight:700;">TPS ${noTps}</td>
            <td><strong>TPS ${noTps} (${sahFmt} suara sah) (${tidakSahFmt} tidak sah)</strong></td>
            <td style="text-align:right; font-weight:700;">${sah.toLocaleString('id-ID')}</td>
            <td style="text-align:right;">${tidakSah.toLocaleString('id-ID')}</td>
            <td style="text-align:right; font-weight:700;">${(sah + tidakSah).toLocaleString('id-ID')}</td>
          </tr>
        `;
      }

      return `
        <tr>
          <td style="font-weight:700; color:#64748b;">TPS ${noTps}</td>
          <td style="color:#64748b;">TPS ${noTps} (00 suara sah) (00 tidak sah) — <em>Belum masuk</em></td>
          <td style="text-align:right; color:#64748b;">0</td>
          <td style="text-align:right; color:#64748b;">0</td>
          <td style="text-align:right; color:#64748b;">0</td>
        </tr>
      `;
    }).join('');

    const totalKeseluruhan = totalSah + totalTidakSah;
    const waktuCetak = new Date().toLocaleString('id-ID', {
      day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    const htmlPrint = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Rekap Suara ${escapeHtml(desaObj.nama_desa)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 20px;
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
      margin-bottom: 14px;
    }
    .kop h1 {
      margin: 0;
      font-size: 18px;
      color: #1e3a8a;
      text-transform: uppercase;
    }
    .kop .sub {
      font-size: 12px;
      color: #475569;
      margin-top: 3px;
    }
    .summary-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 10px 20px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 10px 12px;
      font-size: 12.5px;
      margin-bottom: 14px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12.5px;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 8px 10px;
      text-align: left;
    }
    th {
      background: #1e3a8a;
      color: #ffffff;
      font-weight: 700;
    }
    tr:nth-child(even) td {
      background: #f8fafc;
    }
    tfoot td {
      background: #ecfdf5 !important;
      color: #065f46;
      font-weight: 800;
      font-size: 13px;
      border-top: 2px solid #10b981;
    }
    .total-box {
      margin-top: 14px;
      background: #ecfdf5;
      border: 1.5px solid #10b981;
      border-radius: 10px;
      padding: 12px 14px;
      font-size: 13.5px;
      color: #065f46;
    }
    .total-box div {
      margin-bottom: 4px;
    }
    .total-box div:last-child {
      margin-bottom: 0;
      font-size: 15px;
      font-weight: 800;
    }
    @media print {
      .toolbar-print { display: none !important; }
      body { padding: 0; }
      th, tfoot td, .total-box { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="toolbar-print">
    <button type="button" class="btn-act btn-print-now" onclick="window.print()">🖨️ Cetak / Simpan PDF</button>
    <button type="button" class="btn-act btn-close-win" onclick="window.close()">Tutup</button>
  </div>

  <div class="kop">
    <h1>REKAP PEROLEHAN SUARA — ${escapeHtml(desaObj.nama_desa)}</h1>
    <div class="sub">${kecNama ? escapeHtml(kecNama) + ' • ' : ''}Dicetak pada ${escapeHtml(waktuCetak)}</div>
  </div>

  <div class="summary-strip">
    <div><strong>Desa:</strong> ${escapeHtml(desaObj.nama_desa)}</div>
    <div><strong>TPS Masuk:</strong> ${jumlahTpsMasuk} dari ${tpsSorted.length} TPS</div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:74px;">TPS</th>
        <th>Rincian Perolehan Suara</th>
        <th style="width:90px; text-align:right;">Suara Sah</th>
        <th style="width:90px; text-align:right;">Tidak Sah</th>
        <th style="width:95px; text-align:right;">Jumlah</th>
      </tr>
    </thead>
    <tbody>
      ${barisListHtml}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="2">TOTAL SUARA ${escapeHtml(desaObj.nama_desa).toUpperCase()}</td>
        <td style="text-align:right;">${totalSah.toLocaleString('id-ID')}</td>
        <td style="text-align:right;">${totalTidakSah.toLocaleString('id-ID')}</td>
        <td style="text-align:right;">${totalKeseluruhan.toLocaleString('id-ID')}</td>
      </tr>
    </tfoot>
  </table>

  <div class="total-box">
    <div>Total Suara Sah: <strong>${totalSah.toLocaleString('id-ID')} suara</strong></div>
    <div>Total Suara Tidak Sah: <strong>${totalTidakSah.toLocaleString('id-ID')} suara</strong></div>
    <div>Jumlah Total Seluruh Suara: ${totalKeseluruhan.toLocaleString('id-ID')} suara</div>
  </div>

  <script>
    window.addEventListener('load', () => {
      setTimeout(() => window.print(), 300);
    });
  </script>
</body>
</html>`;

    bukaJendelaPrint(htmlPrint);
  }

  function bukaPopupDetailSuara(tpsObj, desaObj, kecNama) {
    const suara = suaraByTpsId.get(String(tpsObj.id));
    if (!suara) return;

    detailTpsAktif = {
      nomorTps: tpsObj.nomor_tps,
      namaDesa: desaObj.nama_desa,
      namaKec: kecNama || '',
      suaraCalon: Number(suara.suara_calon || 0),
      suaraTidakSah: Number(suara.suara_tidak_sah || 0),
      namaSaksi: suara.users_tim?.nama_lengkap || '-',
      catatan: suara.catatan || '',
      terkunci: suara.terkunci !== false,
      fotoC1Url: suara.foto_c1_url || '',
      waktuInput: suara.updated_at || suara.created_at || ''
    };

    document.getElementById('judulDetailSuaraTps').textContent = `Hasil Suara TPS ${detailTpsAktif.nomorTps}`;

    const waktuText = detailTpsAktif.waktuInput
      ? new Date(detailTpsAktif.waktuInput).toLocaleString('id-ID', {
          day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        })
      : '-';

    document.getElementById('isiDetailSuaraTps').innerHTML = `
      <div class="suara-detail-hero">
        <div class="suara-detail-hero-label">Perolehan Suara Calon</div>
        <div class="suara-detail-hero-val">${detailTpsAktif.suaraCalon.toLocaleString('id-ID')} Suara</div>
      </div>

      <div class="suara-detail-box">
        <div class="suara-detail-row">
          <span>Wilayah</span>
          <strong>${escapeHtml(detailTpsAktif.namaDesa)}${detailTpsAktif.namaKec ? ' • ' + escapeHtml(detailTpsAktif.namaKec) : ''}</strong>
        </div>
        <div class="suara-detail-row">
          <span>Nomor TPS</span>
          <strong>TPS ${escapeHtml(detailTpsAktif.nomorTps)}</strong>
        </div>
        <div class="suara-detail-row">
          <span>Suara Tidak Sah</span>
          <strong>${detailTpsAktif.suaraTidakSah.toLocaleString('id-ID')}</strong>
        </div>
        <div class="suara-detail-row">
          <span>Total Suara Masuk</span>
          <strong>${(detailTpsAktif.suaraCalon + detailTpsAktif.suaraTidakSah).toLocaleString('id-ID')}</strong>
        </div>
        <div class="suara-detail-row">
          <span>Saksi TPS</span>
          <strong>${escapeHtml(detailTpsAktif.namaSaksi)}</strong>
        </div>
        <div class="suara-detail-row">
          <span>Status Laporan</span>
          <strong>${detailTpsAktif.terkunci ? '🔒 Terkunci' : '🔓 Terbuka'}</strong>
        </div>
        <div class="suara-detail-row">
          <span>Waktu Laporan</span>
          <strong>${escapeHtml(waktuText)}</strong>
        </div>
        ${detailTpsAktif.catatan ? `
          <div class="suara-detail-row">
            <span>Catatan C1</span>
            <strong>${escapeHtml(detailTpsAktif.catatan)}</strong>
          </div>
        ` : ''}
      </div>

      ${detailTpsAktif.fotoC1Url ? `
        <a href="${escapeHtml(detailTpsAktif.fotoC1Url)}" target="_blank" rel="noopener noreferrer" class="btn-c1-popup">
          🖼️ Lihat Lampiran Foto C1 Plano
        </a>
      ` : ''}
    `;

    bukaModal('modalDetailSuaraTps');
  }

  document.getElementById('btnPrintDetailTps').addEventListener('click', () => {
    if (!detailTpsAktif) return;

    const d = detailTpsAktif;
    const waktuCetak = new Date().toLocaleString('id-ID', {
      day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    const waktuLaporan = d.waktuInput
      ? new Date(d.waktuInput).toLocaleString('id-ID', {
          day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
        })
      : '-';

    const htmlPrint = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Laporan Suara TPS ${escapeHtml(d.nomorTps)} - ${escapeHtml(d.namaDesa)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 20px;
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
      margin-bottom: 14px;
    }
    .kop h1 {
      margin: 0;
      font-size: 18px;
      color: #1e3a8a;
    }
    .kop .sub {
      font-size: 12px;
      color: #475569;
      margin-top: 3px;
    }
    .hero-box {
      background: #ecfdf5;
      border: 1.5px solid #10b981;
      border-radius: 10px;
      padding: 14px;
      text-align: center;
      margin-bottom: 14px;
    }
    .hero-box .lbl {
      font-size: 12px;
      font-weight: 700;
      color: #065f46;
      text-transform: uppercase;
    }
    .hero-box .val {
      font-size: 28px;
      font-weight: 800;
      color: #047857;
      margin-top: 4px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 9px 12px;
      text-align: left;
    }
    th {
      width: 40%;
      background: #f8fafc;
      color: #334155;
      font-weight: 700;
    }
    @media print {
      .toolbar-print { display: none !important; }
      body { padding: 0; }
      .hero-box, th { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="toolbar-print">
    <button type="button" class="btn-act btn-print-now" onclick="window.print()">🖨️ Cetak / Simpan PDF</button>
    <button type="button" class="btn-act btn-close-win" onclick="window.close()">Tutup</button>
  </div>

  <div class="kop">
    <h1>LAPORAN HASIL PEROLEHAN SUARA TPS ${escapeHtml(d.nomorTps)}</h1>
    <div class="sub">${escapeHtml(d.namaDesa)}${d.namaKec ? ' • ' + escapeHtml(d.namaKec) : ''} • Dicetak pada ${escapeHtml(waktuCetak)}</div>
  </div>

  <div class="hero-box">
    <div class="lbl">Perolehan Suara Calon</div>
    <div class="val">${d.suaraCalon.toLocaleString('id-ID')} Suara</div>
  </div>

  <table>
    <tr><th>Kecamatan</th><td>${escapeHtml(d.namaKec || '-')}</td></tr>
    <tr><th>Desa / Kelurahan</th><td>${escapeHtml(d.namaDesa)}</td></tr>
    <tr><th>Nomor TPS</th><td>TPS ${escapeHtml(d.nomorTps)}</td></tr>
    <tr><th>Perolehan Suara Calon</th><td><strong>${d.suaraCalon.toLocaleString('id-ID')}</strong></td></tr>
    <tr><th>Suara Tidak Sah</th><td>${d.suaraTidakSah.toLocaleString('id-ID')}</td></tr>
    <tr><th>Total Suara Sah + Tidak Sah</th><td><strong>${(d.suaraCalon + d.suaraTidakSah).toLocaleString('id-ID')}</strong></td></tr>
    <tr><th>Saksi TPS</th><td>${escapeHtml(d.namaSaksi)}</td></tr>
    <tr><th>Catatan / Keterangan C1</th><td>${escapeHtml(d.catatan || '-')}</td></tr>
    <tr><th>Waktu Laporan Masuk</th><td>${escapeHtml(waktuLaporan)}</td></tr>
    <tr><th>Status Laporan</th><td>${d.terkunci ? 'Terkunci' : 'Terbuka'}</td></tr>
  </table>

  <script>
    window.addEventListener('load', () => {
      setTimeout(() => window.print(), 300);
    });
  </script>
</body>
</html>`;

    bukaJendelaPrint(htmlPrint);
  });

  if (isAdminDesa) {
    document.getElementById('btnOpenTambahTpsDesaSaya')?.addEventListener('click', () => {
      const desaSaya = daftarDesa.find(d => String(d.id) === String(desaTugasId)) || daftarDesa[0];
      if (!desaSaya) {
        return showMsg('Data desa tugas Anda belum ditemukan.', true);
      }
      bukaModalTambahTps(desaSaya.id, desaSaya.nama_desa, desaSaya.kecamatan_id);
    });
  } else {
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
  }

  function cekRealtimeTpsKembar() {
    const desaId = parseInt(document.getElementById('tpsDesaId').value, 10);
    const nomorNorm = normalisasiNomorTps(document.getElementById('inputNomorTps').value);
    const warnEl = document.getElementById('peringatanTpsKembar');
    const btnSimpan = document.getElementById('btnSimpanTps');

    if (!nomorNorm) {
      warnEl.innerHTML = '';
      btnSimpan.disabled = false;
      return;
    }

    const desaObj = daftarDesa.find(d => d.id === desaId);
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
    let qDesa = supabase
      .from('desa')
      .select('*, kecamatan(id, nama_kecamatan), tps(id, nomor_tps)')
      .order('nama_desa', { ascending: true });

    let qSuara = supabase
      .from('suara_tps')
      .select('id, tps_id, desa_id, suara_calon, suara_tidak_sah, foto_c1_url, catatan, terkunci, created_at, updated_at, users_tim(nama_lengkap)');

    if (!isSuper && desaTugasId) {
      qDesa = qDesa.eq('id', desaTugasId);
      qSuara = qSuara.eq('desa_id', desaTugasId);
    }

    const [{ data: dKec, error: eKec }, { data: dDesa, error: eDesa }, { data: dSuara }] = await Promise.all([
      supabase.from('kecamatan').select('*').order('nama_kecamatan', { ascending: true }),
      qDesa,
      qSuara
    ]);

    if (eKec || eDesa) {
      showMsg(`Gagal memuat wilayah: ${(eKec || eDesa).message}`, true);
      return;
    }

    daftarDesa = dDesa || [];
    suaraByTpsId = new Map();
    (dSuara || []).forEach(s => {
      if (s.tps_id != null) {
        suaraByTpsId.set(String(s.tps_id), s);
      }
    });

    if (isAdminDesa) {
      const kecIdsDesa = new Set(daftarDesa.map(d => String(d.kecamatan_id)));
      daftarKecamatan = (dKec || []).filter(k => kecIdsDesa.has(String(k.id)));
      daftarKecamatan.forEach(k => openedKecIds.add(String(k.id)));
    } else {
      daftarKecamatan = dKec || [];
    }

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

    renderListWilayah();
  }

  function renderChipTps(t, d, k) {
    const suara = suaraByTpsId.get(String(t.id));
    const punyaSuara = Boolean(suara);
    const totalSuara = punyaSuara ? Number(suara.suara_calon || 0) : 0;

    return `
      <span
        class="tps-chip ${punyaSuara ? 'has-suara' : ''}"
        ${punyaSuara ? `data-open-detail-tps="${t.id}" data-desa-id="${d.id}" data-kec-nama="${escapeHtml(k.nama_kecamatan)}" title="Ketuk untuk lihat detail & print suara TPS ${t.nomor_tps}"` : ''}
      >
        <span>TPS ${t.nomor_tps}</span>
        ${punyaSuara ? `<span class="tps-suara-pill">${totalSuara.toLocaleString('id-ID')}</span>` : ''}
        <button type="button" class="btn-del-tps" title="Hapus TPS ${t.nomor_tps}" data-hapus-tps="${t.id}" data-nomor-tps="${t.nomor_tps}" data-nama-desa="${d.nama_desa}" data-kec-id="${k.id}">×</button>
      </span>
    `;
  }

  function renderKartuDesa(d, k) {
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
          <button type="button" class="btn-wil-mini" data-edit-target="${d.id}" data-nama-desa="${d.nama_desa}" data-target-lama="${d.target_ktp || 0}" data-kec-id="${k.id}">
            ✏️ Edit Target
          </button>
          <button type="button" class="btn-wil-mini" data-open-tps="${d.id}" data-nama-desa="${d.nama_desa}" data-kec-id="${k.id}">
            + TPS
          </button>
          <button type="button" class="btn-wil-mini print-desa" data-print-desa="${d.id}" data-kec-nama="${escapeHtml(k.nama_kecamatan)}">
            🖨️ Print Desa
          </button>
          ${!isAdminDesa ? `
            <button type="button" class="btn-wil-mini danger" data-hapus-desa="${d.id}" data-nama-desa="${d.nama_desa}" data-kec-id="${k.id}">
              Hapus
            </button>
          ` : ''}
        </div>
        <div class="tps-chips">
          ${
            tpsSorted.length > 0
              ? tpsSorted.map(t => renderChipTps(t, d, k)).join('')
              : `<span style="font-size:12px; color:#94a3b8;">Belum ada TPS</span>`
          }
        </div>
      </div>
    `;
  }

  function renderListWilayah() {
    const listEl = document.getElementById('listWilayah');
    if (daftarKecamatan.length === 0) {
      listEl.innerHTML = `<p style="font-size:13px; color:#64748b;">${isAdminDesa ? 'Desa tugas belum diatur.' : 'Belum ada data kecamatan. Klik "+ Tambah Kecamatan" di atas.'}</p>`;
      return;
    }

    if (isAdminDesa) {
      listEl.innerHTML = daftarKecamatan.map(k => {
        const desaKec = daftarDesa.filter(d => String(d.kecamatan_id) === String(k.id));
        return `
          <div style="margin-bottom:8px;">
            <div style="font-size:12px; font-weight:700; color:#475569; margin-bottom:8px;">📍 ${k.nama_kecamatan}</div>
            ${desaKec.map(d => renderKartuDesa(d, k)).join('')}
          </div>
        `;
      }).join('');
    } else {
      listEl.innerHTML = daftarKecamatan.map(k => {
        const desaKec = daftarDesa.filter(d => String(d.kecamatan_id) === String(k.id));
        const totalTps = desaKec.reduce((acc, d) => acc + (d.tps?.length || 0), 0);
        const isOpen = openedKecIds.has(String(k.id));

        const htmlDesa = desaKec.length === 0
          ? `<p style="font-size:12.5px; color:#64748b;">Belum ada desa di kecamatan ini.</p>`
          : desaKec.map(d => renderKartuDesa(d, k)).join('');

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
    }

    // Print rekap seluruh TPS dalam satu desa
    listEl.querySelectorAll('[data-print-desa]').forEach(btn => {
      btn.addEventListener('click', () => {
        const desaId = parseInt(btn.dataset.printDesa, 10);
        const kecNama = btn.dataset.kecNama || '';
        const desaObj = daftarDesa.find(d => d.id === desaId);
        if (desaObj) {
          printRekapSatuDesa(desaObj, kecNama);
        }
      });
    });

    // Klik chip TPS yang sudah ada suara -> buka Pop-up Detail Suara & Print
    listEl.querySelectorAll('[data-open-detail-tps]').forEach(chip => {
      chip.addEventListener('click', (e) => {
        if (e.target.closest('.btn-del-tps')) return;
        const tpsId = parseInt(chip.dataset.openDetailTps, 10);
        const desaId = parseInt(chip.dataset.desaId, 10);
        const kecNama = chip.dataset.kecNama || '';
        const desaObj = daftarDesa.find(d => d.id === desaId);
        const tpsObj = (desaObj?.tps || []).find(t => t.id === tpsId);
        if (desaObj && tpsObj) {
          bukaPopupDetailSuara(tpsObj, desaObj, kecNama);
        }
      });
    });

    // Toggle Rincian Kecamatan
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

    // + Desa langsung pada kecamatan terpilih
    listEl.querySelectorAll('[data-add-desa-kec]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('selectKecDesa').value = btn.dataset.addDesaKec;
        document.getElementById('inputNamaDesa').value = '';
        document.getElementById('inputTargetDesa').value = '100';
        bukaModal('modalDesa');
        document.getElementById('inputNamaDesa').focus();
      });
    });

    // Hapus Kecamatan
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

    // Edit Target Desa
    listEl.querySelectorAll('[data-edit-target]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const desaId = btn.dataset.editTarget;
        const namaDesa = btn.dataset.namaDesa;
        const targetLama = btn.dataset.targetLama;
        const kecId = btn.dataset.kecId;

        const inputBaru = prompt(`Masukkan Target KTP baru untuk ${namaDesa}:`, targetLama);
        if (inputBaru === null) return;
        const angka = parseInt(inputBaru.replace(/\D/g, ''), 10);
        if (isNaN(angka) || angka < 0) return showMsg('Target KTP harus berupa angka valid.', true);

        const { error } = await supabase.from('desa').update({ target_ktp: angka }).eq('id', desaId);
        if (error) return showMsg(`Gagal memperbarui target: ${error.message}`, true);
        openedKecIds.add(String(kecId));
        showMsg(`Target KTP ${namaDesa} diperbarui menjadi ${angka.toLocaleString('id-ID')}.`);
        await muatWilayah();
      });
    });

    // Buka Modal + TPS
    listEl.querySelectorAll('[data-open-tps]').forEach(btn => {
      btn.addEventListener('click', () => {
        const desaId = parseInt(btn.dataset.openTps, 10);
        const namaDesa = btn.dataset.namaDesa;
        const kecId = btn.dataset.kecId;
        bukaModalTambahTps(desaId, namaDesa, kecId);
      });
    });

    // Hapus Desa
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

    // Hapus TPS
    listEl.querySelectorAll('[data-hapus-tps]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const tpsId = btn.dataset.hapusTps;
        const nomorTps = btn.dataset.nomorTps;
        const namaDesa = btn.dataset.namaDesa;
        const kecId = btn.dataset.kecId;
        if (!confirm(`Hapus TPS ${nomorTps} dari ${namaDesa}?`)) return;
        const { error } = await supabase.from('tps').delete().eq('id', tpsId);
        if (error) return showMsg(`Gagal menghapus TPS: ${error.message}`, true);
        openedKecIds.add(String(kecId));
        showMsg(`TPS ${nomorTps} di ${namaDesa} berhasil dihapus.`);
        await muatWilayah();
      });
    });
  }

  // Submit Tambah Kecamatan
  document.getElementById('formTambahKec').addEventListener('submit', async (e) => {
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

  // Submit Tambah Desa (Anti-Dobel per Kecamatan)
  document.getElementById('formTambahDesa').addEventListener('submit', async (e) => {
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

  // Submit Tambah TPS (ANTI-DOBEL)
  document.getElementById('formTambahTps').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btnSimpanTps');
    btn.disabled = true;

    const desa_id = parseInt(document.getElementById('tpsDesaId').value, 10);
    const kecId = document.getElementById('tpsKecId').value;
    const nomor_tps = normalisasiNomorTps(document.getElementById('inputNomorTps').value);

    try {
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
        const desaObj = daftarDesa.find(d => d.id === desa_id);
        throw new Error(
          `DITOLAK: TPS ${nomor_tps} sudah terdaftar di ${desaObj?.nama_desa || 'desa ini'}!`
        );
      }

      const { error: insErr } = await supabase
        .from('tps')
        .insert({ desa_id, nomor_tps });

      if (insErr) throw insErr;

      openedKecIds.add(String(kecId));
      tutupModal('modalTps');
      const desaObj = daftarDesa.find(d => d.id === desa_id);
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
