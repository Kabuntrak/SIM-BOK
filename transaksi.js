// Fase 3: input SPJ (Transport Lokal, Insentif, Makmin/PMT) dan alur verifikasi
const JENIS_LABEL = { Transport_Lokal: 'Transport Lokal', Insentif: 'Insentif', Makmin_PMT: 'Makmin / PMT / Pengadaan' };
const STATUS_LABEL = { Draft: 'Draft', Verifikasi_PPTK: 'Verifikasi PPTK', Siap_Bayar: 'Siap Bayar', Lunas: 'Lunas' };
const TOMBOL_MAJU = { Draft: 'Verifikasi', Verifikasi_PPTK: 'Siap Bayar', Siap_Bayar: 'Tandai Lunas' };

let spj = { trx: [], detail: [], rab: [], sdm: [], penyedia: [] };
let spjReadOnly = false;

const isPengadaan = () => $('entityForm').elements.Jenis_Belanja.value === 'Makmin_PMT';
const jenisUntukRole = () => Object.keys(JENIS_LABEL).filter(j => j !== 'Makmin_PMT' || hasRole('super_admin', 'pptk'));
const detailOf = id => spj.detail.filter(d => d.Transaksi_ID === id);
const rabById = id => spj.rab.find(r => r.RAB_ID === id) || {};
const penyediaNama = id => (spj.penyedia.find(p => p.Penyedia_ID === id) || {}).Nama_Perusahaan || '';

const canEditTrx = t => t.Status_SPJ === 'Draft' && jenisUntukRole().includes(t.Jenis_Belanja) && !hasRole('bendahara');
const canDelete = t => hasRole('super_admin') || canEditTrx(t);
const canForward = s => (s === 'Draft' && hasRole('super_admin', 'pptk')) ||
  (['Verifikasi_PPTK', 'Siap_Bayar'].includes(s) && hasRole('super_admin', 'bendahara'));
const canReturn = s => (s === 'Draft' && hasRole('super_admin', 'pptk')) ||
  (s === 'Verifikasi_PPTK' && hasRole('super_admin', 'pptk', 'bendahara')) || (s === 'Siap_Bayar' && hasRole('super_admin', 'bendahara'));

function select(name, label, options, value, attr = '') {
  return `<label class="block text-sm">${label}<select name="${name}" ${attr} class="mt-1 w-full rounded-md border p-2">${options.map(([v, text]) =>
    `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
}

/* ---------- baris pelaksana / item ---------- */
function lineHtml(d, pengadaan) {
  const off = spjReadOnly ? 'disabled' : '';
  const field = (key, label, attr, width) => `<label class="text-xs ${width}">${label}<input data-f="${key}" value="${esc(d[key] ?? '')}" ${attr} ${off} required class="mt-1 w-full rounded-md border p-2 text-sm"></label>`;
  const number = 'type="number" min="1" step="1"';
  const who = pengadaan
    ? field('Uraian_Nama', 'Uraian item', '', 'w-full sm:flex-1') + field('Satuan', 'Satuan', '', 'w-20') + field('Qty_1', 'Jumlah', number, 'w-20')
    : `<label class="text-xs w-full sm:flex-1">Pelaksana<select data-f="Referensi_ID" ${off} required class="mt-1 w-full rounded-md border p-2 text-sm">
        <option value="">Pilih nama</option>${spj.sdm.map(s => `<option value="${esc(s.SDM_ID)}" ${s.SDM_ID === d.Referensi_ID ? 'selected' : ''}>${esc(s.Nama + ' (' + s.Kategori + ')')}</option>`).join('')}</select></label>`;
  return `<div data-line class="flex flex-wrap items-end gap-2 rounded-lg bg-slate-50 p-2">${who}
    ${field('Qty_2', 'Kali', number, 'w-20')}${field('Harga_Satuan', pengadaan ? 'Harga satuan' : 'Tarif', number, 'w-32')}
    ${spjReadOnly ? '' : '<button type="button" data-delline class="p-2 text-sm text-red-700 underline">Buang</button>'}</div>`;
}

const readLines = () => [...document.querySelectorAll('[data-line]')].map(row =>
  Object.fromEntries([...row.querySelectorAll('[data-f]')].map(el => [el.dataset.f, el.value])));

function newLine() {
  const last = readLines().pop() || {};
  const price = last.Harga_Satuan || rabById($('entityForm').elements.RAB_ID.value).Harga_Satuan || '';
  return isPengadaan()
    ? { Satuan: last.Satuan || rabById($('entityForm').elements.RAB_ID.value).Satuan || '', Qty_1: 1, Qty_2: 1, Harga_Satuan: price }
    : { Qty_2: last.Qty_2 || 1, Harga_Satuan: price };
}

const addLine = d => $('lines').insertAdjacentHTML('beforeend', lineHtml(d, isPengadaan()));

/* ---------- form SPJ ---------- */
function trxForm(t) {
  formRecord = t;
  spjReadOnly = !!t && !canEditTrx(t);
  const v = t || { Jenis_Belanja: 'Transport_Lokal' };
  const off = spjReadOnly ? 'disabled' : '';
  const field = (name, label, attr = '', value) => input(name, label, value ?? v[name] ?? '', attr + ' ' + off);
  const jenis = spjReadOnly ? Object.keys(JENIS_LABEL) : jenisUntukRole();
  const rabOptions = [['', 'Pilih item RAB']].concat(spj.rab.map(r =>
    [r.RAB_ID, `${r.Kode_Rekening} | ${r.Uraian_Kegiatan} (sisa ${rupiah(r.Sisa_Pagu)})`]));
  const group = (id, html) => `<fieldset id="${id}" class="contents">${html}</fieldset>`;
  const full = html => `<div class="sm:col-span-2">${html}</div>`;
  const textarea = (name, label, required) => full(`<label class="block text-sm">${label}<textarea name="${name}" rows="2" ${required ? 'required' : ''} ${off}
    class="mt-1 w-full rounded-md border p-2">${esc(v[name])}</textarea></label>`);

  showForm((t ? (spjReadOnly ? 'Rincian' : 'Ubah') : 'Tambah') + ' SPJ',
    (v.Catatan ? full(`<p class="rounded-lg bg-amber-100 p-3 text-sm"><b>Perlu diperbaiki.</b> ${esc(v.Catatan)}</p>`) : '') +
    select('Jenis_Belanja', 'Jenis belanja', jenis.map(j => [j, JENIS_LABEL[j]]), v.Jenis_Belanja, off) +
    select('Bulan_SPJ', 'Bulan SPJ', BULAN.map((b, i) => [String(i + 1), b]), String(v.Bulan_SPJ || new Date().getMonth() + 1), off) +
    full(select('RAB_ID', 'Item RAB', rabOptions, v.RAB_ID || '', 'required ' + off)) +
    field('Tanggal_Pelaksanaan', 'Tanggal pelaksanaan', 'type="date" required') +
    field('Tempat_Tujuan', 'Tempat tujuan') +
    textarea('Maksud_Tujuan', 'Maksud dan tujuan', true) +
    group('groupLapangan',
      field('Nomor_ST', 'Nomor Surat Tugas') + field('Tanggal_ST', 'Tanggal Surat Tugas', 'type="date"') +
      textarea('Hasil_Laporan_Visum', 'Hasil laporan / visum')) +
    group('groupPengadaan',
      select('Penyedia_ID', 'Penyedia', [['', 'Pilih penyedia']].concat(spj.penyedia.map(p => [p.Penyedia_ID, p.Nama_Perusahaan])), v.Penyedia_ID || '', off) +
      field('Waktu_Pelaksanaan_Hari', 'Waktu pelaksanaan (hari)', 'type="number" min="0" step="1"') +
      field('Nomor_SP', 'Nomor SP') + field('Tanggal_SP', 'Tanggal SP', 'type="date"') +
      field('Nomor_SPP', 'Nomor SPP') + field('Nomor_BA_Pemeriksaan', 'Nomor BA Pemeriksaan') +
      field('Nomor_BA_Pembayaran', 'Nomor BA Pembayaran') + field('Nomor_BAST', 'Nomor BAST') +
      field('Tanggal_Dokumen_BA', 'Tanggal dokumen BA', 'type="date"')) +
    full(field('Link_Foto_Geotagging', 'Link foto geotagging (Google Drive, dll.)', 'type="url"')) +
    full(`<p id="linesTitle" class="font-bold mb-2"></p><div id="lines" class="space-y-2"></div>
      ${spjReadOnly ? '' : '<button type="button" id="addLine" class="mt-2 text-sm font-semibold text-teal-800 underline">+ Tambah baris</button>'}`) +
    field('Potongan_Pajak', 'Potongan pajak (Rp)', 'type="number" min="0" step="1"', v.Potongan_Pajak || 0) +
    full('<p id="preview" class="font-bold"></p>'), spjReadOnly);

  jenisChanged(t ? detailOf(t.Transaksi_ID) : null);
}

/** Tampilkan field sesuai jenis belanja dan isi ulang baris. */
function jenisChanged(details) {
  const pengadaan = isPengadaan();
  const toggle = (id, show, required) => {
    const box = $(id);
    box.classList.toggle('contents', show);
    box.classList.toggle('hidden', !show);
    box.disabled = !show;
    required.forEach(name => ($('entityForm').elements[name].required = show));
  };
  toggle('groupLapangan', !pengadaan, ['Nomor_ST', 'Tanggal_ST']);
  toggle('groupPengadaan', pengadaan, ['Penyedia_ID']);
  $('entityForm').elements.Tempat_Tujuan.required = !pengadaan;
  $('linesTitle').textContent = pengadaan ? 'Item pengadaan' : 'Pelaksana';
  $('lines').innerHTML = '';
  if (details) details.forEach(addLine);
  else addLine(newLine());
  spjPreview();
}

function spjPreview() {
  const form = $('entityForm').elements;
  const sum = readLines().reduce((s, l) => s + (l.Qty_1 === undefined ? 1 : Number(l.Qty_1)) * Number(l.Qty_2) * Number(l.Harga_Satuan), 0);
  const tax = Number(form.Potongan_Pajak.value) || 0;
  const rab = rabById(form.RAB_ID.value);
  const own = formRecord && formRecord.RAB_ID === rab.RAB_ID ? Number(formRecord.Total_Nominal) : 0;
  const rest = rab.RAB_ID ? Number(rab.Sisa_Pagu) + own - sum : null;
  const over = !spjReadOnly && rest !== null && rest < 0;
  $('preview').textContent = `Total ${rupiah(sum)}, bersih ${rupiah(sum - tax)}` +
    (rest === null || spjReadOnly ? '' : over ? `. Melebihi sisa pagu ${rupiah(-rest)}` : `. Sisa pagu setelah disimpan ${rupiah(rest)}`);
  $('preview').classList.toggle('text-red-700', over);
  $('saveButton').disabled = over;
}

/* ---------- daftar SPJ ---------- */
function renderTrx() {
  const q = $('search').value.toLowerCase();
  const view = spj.trx.map(t => ({
    t,
    rab: rabById(t.RAB_ID),
    who: t.Jenis_Belanja === 'Makmin_PMT' ? penyediaNama(t.Penyedia_ID) : detailOf(t.Transaksi_ID).map(d => d.Uraian_Nama).join(', ')
  })).filter(x => [...Object.values(x.t), x.rab.Uraian_Kegiatan, x.who, BULAN[x.t.Bulan_SPJ - 1], STATUS_LABEL[x.t.Status_SPJ]]
    .join(' ').toLowerCase().includes(q)).reverse();

  const summary = `<div class="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">${Object.entries(STATUS_LABEL).map(([key, label]) => {
    const list = spj.trx.filter(t => t.Status_SPJ === key);
    return stat(`${label} (${list.length})`, rupiah(total(list, 'Total_Nominal')));
  }).join('')}</div>`;
  if (!view.length) {
    $('content').innerHTML = summary + empty(spj.trx.length ? 'Tidak ada data yang cocok.' : 'Belum ada SPJ.');
    return;
  }
  const body = view.map(({ t, rab, who }) => {
    const id = t.Transaksi_ID;
    const link = /^https?:\/\//i.test(t.Link_Foto_Geotagging) ? `<a class="underline" target="_blank" rel="noopener noreferrer" href="${esc(t.Link_Foto_Geotagging)}">Foto</a>` : '';
    return `<tr class="border-t align-top">
      <td class="p-3 whitespace-nowrap">${esc(t.Tanggal_Pelaksanaan)}<div class="text-slate-500">${esc(JENIS_LABEL[t.Jenis_Belanja])}</div></td>
      <td class="p-3 min-w-[12rem]">${esc(t.Maksud_Tujuan)}<div class="text-slate-500">${esc(rab.Uraian_Kegiatan)}</div>
        <div class="text-slate-500">${esc(t.Nomor_ST || t.Nomor_SP)} ${link}</div></td>
      <td class="p-3">${esc(who)}</td>
      <td class="p-3 whitespace-nowrap text-right">${rupiah(t.Nominal_Bersih)}
        ${Number(t.Potongan_Pajak) ? `<div class="text-slate-500">Total ${rupiah(t.Total_Nominal)}</div><div class="text-slate-500">Pajak ${rupiah(t.Potongan_Pajak)}</div>` : ''}</td>
      <td class="p-3"><b>${esc(STATUS_LABEL[t.Status_SPJ] || t.Status_SPJ)}</b>${t.Catatan ? `<div class="text-amber-700">${esc(t.Catatan)}</div>` : ''}</td>
      <td class="p-3 whitespace-nowrap"><div class="flex flex-col items-start gap-2">${button(canEditTrx(t) ? 'edit' : 'view', id, canEditTrx(t) ? 'Ubah' : 'Lihat')}
        ${canForward(t.Status_SPJ) ? button('up', id, TOMBOL_MAJU[t.Status_SPJ]) : ''}
        ${canReturn(t.Status_SPJ) ? button('back', id, 'Kembalikan') : ''}
        ${canDelete(t) ? button('delete', id, 'Hapus', true) : ''}</div></td></tr>`;
  }).join('');
  $('content').innerHTML = summary + table(['Tanggal', 'Kegiatan', 'Pelaksana / penyedia', 'Nominal bersih', 'Status', 'Aksi'], body);
}

async function trxAction(action, payload, message) {
  try {
    await api(action, payload);
    toast(message);
  } catch (err) { toast(err.message, true); }
  openPage('spj');
}

PAGES.spj = {
  label: 'SPJ', title: 'Transaksi Kegiatan (SPJ)', roles: ['super_admin', 'pptk', 'bendahara', 'petugas'],
  action: 'transaksi',
  canAdd: () => hasRole('super_admin', 'pptk', 'petugas'),
  load: data => { spj = data; renderTrx(); },
  render: renderTrx,
  add: () => trxForm(null),
  click({ edit, view, up, back, delete: del }) {
    const find = id => spj.trx.find(t => t.Transaksi_ID === id);
    if (edit || view) return trxForm(find(edit || view));
    if (up && confirm(TOMBOL_MAJU[find(up).Status_SPJ] + ' SPJ ini?')) {
      trxAction('trxStatus', { id: up, arah: 'maju', dari: find(up).Status_SPJ }, 'Status diperbarui');
    }
    if (back) {
      const note = prompt('Catatan perbaikan untuk SPJ ini:');
      if (note && note.trim()) trxAction('trxStatus', { id: back, arah: 'kembali', dari: find(back).Status_SPJ, catatan: note }, 'SPJ dikembalikan');
    }
    if (del && confirm('Hapus SPJ ini? Pagu akan dikembalikan. Tindakan ini tidak bisa dibatalkan.')) {
      trxAction('trxRemove', { id: del }, 'SPJ dihapus');
    }
  },
  submit: data => api('trxSave', { data: { ...data, Transaksi_ID: formRecord ? formRecord.Transaksi_ID : '' }, lines: readLines() })
};

/* ---------- interaksi di dalam form ---------- */
$('formFields').addEventListener('input', e => {
  if (current !== 'spj') return;
  const form = $('entityForm').elements;
  if (e.target.name === 'Jenis_Belanja') return jenisChanged(null);
  if (e.target.name === 'Tanggal_Pelaksanaan' && e.target.value) form.Bulan_SPJ.value = String(Number(e.target.value.slice(5, 7)));
  if (e.target.name === 'RAB_ID') {
    const price = rabById(e.target.value).Harga_Satuan || '';
    document.querySelectorAll('[data-f="Harga_Satuan"]').forEach(el => { if (!el.value) el.value = price; });
    if (isPengadaan()) document.querySelectorAll('[data-f="Satuan"]').forEach(el => { if (!el.value) el.value = rabById(e.target.value).Satuan || ''; });
  }
  spjPreview();
});

$('formFields').addEventListener('click', e => {
  if (current !== 'spj') return;
  if (e.target.id === 'addLine') addLine(newLine());
  else if (e.target.hasAttribute('data-delline')) e.target.closest('[data-line]').remove();
  else return;
  spjPreview();
});
