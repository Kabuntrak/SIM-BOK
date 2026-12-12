// Fase 2: halaman Master RAB, Rencana Penarikan Dana (RPD), dan Penerimaan Kas
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const JENIS_KAS = ['Saldo Awal', 'Tahap I', 'Tahap II', 'Tahap III'];

let anggaran = { rab: [], rpd: [], kas: [] };
let formRecord = null;

const hasRole = (...roles) => roles.includes(Session.get().user.role);
const canEditRab = () => hasRole('super_admin', 'pptk');
const canEditKas = () => hasRole('super_admin', 'bendahara');
const total = (list, field) => list.reduce((s, r) => s + (Number(r[field]) || 0), 0);
const matches = r => Object.values(r).join(' ').toLowerCase().includes($('search').value.toLowerCase());
const rpdOf = id => anggaran.rpd.filter(r => r.RAB_ID === id);

const stat = (label, value, warn) => `<div class="rounded-xl border bg-white p-4">
  <p class="text-sm text-slate-500">${label}</p><p class="text-xl font-extrabold ${warn ? 'text-red-700' : 'text-teal-900'}">${value}</p></div>`;
const empty = text => `<p class="rounded-xl border bg-white p-6">${text}</p>`;
const button = (attr, id, label, danger) =>
  `<button class="mr-3 underline ${danger ? 'text-red-700' : 'font-semibold text-teal-800'}" data-${attr}="${esc(id)}">${label}</button>`;
const table = (heads, body) => `<div class="overflow-x-auto rounded-xl border bg-white"><table class="w-full text-sm">
  <thead class="bg-teal-50 text-left"><tr>${heads.map(h => `<th class="p-3">${h}</th>`).join('')}</tr></thead>
  <tbody>${body}</tbody></table></div>`;
const money = n => `<td class="p-3 whitespace-nowrap text-right">${rupiah(n)}</td>`;

function showForm(title, html, readOnly) {
  $('formTitle').textContent = title;
  $('formFields').innerHTML = html;
  $('saveButton').classList.toggle('hidden', !!readOnly);
  $('saveButton').disabled = false;
  $('formDialog').showModal();
}

function input(name, label, value, attr = '') {
  return `<label class="block text-sm">${label}<input name="${name}" value="${esc(value)}" ${attr} autocomplete="off" class="mt-1 w-full rounded-md border p-2"></label>`;
}

/* ---------- Master RAB ---------- */
const RAB_FIELDS = [
  ['Kode_Rekening', 'Kode rekening', 'required'], ['Nama_Rekening', 'Nama rekening'], ['Menu', 'Menu'], ['Sub_Menu', 'Sub menu'],
  ['Komponen', 'Komponen'], ['Kode_Sub_Komponen', 'Kode sub komponen'], ['Sub_Komponen', 'Sub komponen'],
  ['Uraian_Kegiatan', 'Uraian kegiatan', 'required'],
  ['Vol_Org', 'Volume orang', 'required type="number" min="1" step="1"'],
  ['Vol_Keg', 'Volume kegiatan', 'required type="number" min="1" step="1"'],
  ['Satuan', 'Satuan (mis. OK, OH, Kotak)', 'required'],
  ['Harga_Satuan', 'Harga satuan (Rp)', 'required type="number" min="1" step="1"']
];

function rabForm(record, copy) {
  formRecord = copy ? null : record;
  const fields = RAB_FIELDS.map(([name, label, attr = '']) => {
    const value = record ? record[name] ?? '' : name === 'Vol_Org' ? 1 : '';
    const suggest = attr.includes('number') ? '' : `list="list_${name}"`;
    const options = suggest ? [...new Set(anggaran.rab.map(r => r[name]).filter(Boolean))] : [];
    return input(name, label, value, attr + ' ' + suggest) +
      (suggest ? `<datalist id="list_${name}">${options.map(o => `<option value="${esc(o)}"></option>`).join('')}</datalist>` : '');
  }).join('');
  showForm((formRecord ? 'Ubah' : 'Tambah') + ' item RAB', fields + '<p id="preview" class="sm:col-span-2 font-bold"></p>');
  rabPreview();
}

function rabPreview() {
  const value = n => Number($('entityForm').elements[n].value) || 0;
  $('preview').textContent = 'Total pagu: ' + rupiah(value('Vol_Org') * value('Vol_Keg') * value('Harga_Satuan'));
}

function renderRab() {
  const list = anggaran.rab.filter(matches);
  const summary = `<div class="mb-4 grid gap-3 sm:grid-cols-3">
    ${stat('Total pagu', rupiah(total(list, 'Total_Pagu')))}${stat('Realisasi', rupiah(total(list, 'Total_Realisasi')))}${stat('Sisa pagu', rupiah(total(list, 'Sisa_Pagu')))}</div>`;
  if (!list.length) {
    $('content').innerHTML = summary + empty(anggaran.rab.length ? 'Tidak ada data yang cocok.' : 'Belum ada item RAB.');
    return;
  }
  const body = list.map(r => `<tr class="border-t align-top">
    <td class="p-3">${esc(r.Kode_Rekening)}<div class="text-slate-500">${esc(r.Kode_Sub_Komponen)}</div></td>
    <td class="p-3 min-w-[16rem]">${esc(r.Uraian_Kegiatan)}<div class="text-slate-500">${esc([r.Menu, r.Sub_Komponen].filter(Boolean).join(' / '))}</div></td>
    <td class="p-3 whitespace-nowrap">${esc(r.Vol_Org)} × ${esc(r.Vol_Keg)} ${esc(r.Satuan)}<div class="text-slate-500">@ ${rupiah(r.Harga_Satuan)}</div></td>
    ${money(r.Total_Pagu)}${money(r.Total_Realisasi)}${money(r.Sisa_Pagu)}
    ${canEditRab() ? `<td class="p-3 whitespace-nowrap">${button('edit', r.RAB_ID, 'Ubah')}${button('copy', r.RAB_ID, 'Salin')}${button('delete', r.RAB_ID, 'Hapus', true)}</td>` : ''}</tr>`).join('');
  $('content').innerHTML = summary + table(
    ['Kode', 'Uraian kegiatan', 'Volume', 'Pagu', 'Realisasi', 'Sisa'].concat(canEditRab() ? ['Aksi'] : []), body);
}

PAGES.rab = {
  label: 'RAB', title: 'Master RAB', roles: ['super_admin', 'pptk', 'bendahara', 'petugas'],
  canAdd: canEditRab,
  load: data => { anggaran = data; renderRab(); },
  render: renderRab,
  add: () => rabForm(null),
  async click({ edit, copy, delete: id }) {
    const find = key => anggaran.rab.find(r => r.RAB_ID === key);
    if (edit) rabForm(find(edit));
    if (copy) rabForm(find(copy), true);
    if (id && confirm('Hapus item RAB ini beserta RPD-nya? Tindakan ini tidak bisa dibatalkan.')) {
      try {
        await api('rabRemove', { id });
        toast('Data dihapus');
        openPage('rab');
      } catch (err) { toast(err.message, true); }
    }
  },
  submit: data => api('rabSave', { data: { ...data, RAB_ID: formRecord ? formRecord.RAB_ID : '' } })
};

/* ---------- RPD 12 bulan ---------- */
function rpdForm(rab) {
  formRecord = rab;
  const readOnly = !canEditRab();
  const fields = BULAN.map((name, i) => {
    const row = rpdOf(rab.RAB_ID).find(r => Number(r.Bulan) === i + 1);
    return input('m' + (i + 1), name, row ? row.Nominal_RPD : 0,
      `type="number" min="0" step="1" required ${readOnly ? 'disabled' : ''}`);
  }).join('');
  showForm('RPD: ' + rab.Uraian_Kegiatan, `<p class="sm:col-span-2">Total pagu <b>${rupiah(rab.Total_Pagu)}</b></p>` + fields +
    `<p id="preview" class="sm:col-span-2 font-bold"></p>` +
    (readOnly ? '' : `<div class="sm:col-span-2 flex gap-4 text-sm">
      <button type="button" id="splitButton" class="underline">Bagi rata 12 bulan</button>
      <button type="button" id="clearButton" class="underline">Kosongkan</button></div>`), readOnly);
  rpdPreview();
}

const monthInputs = () => BULAN.map((_, i) => $('entityForm').elements['m' + (i + 1)]);

function rpdPreview() {
  const planned = monthInputs().reduce((s, el) => s + (Number(el.value) || 0), 0);
  const rest = Number(formRecord.Total_Pagu) - planned;
  $('preview').textContent = 'Dijadwalkan ' + rupiah(planned) + (rest < 0 ? ', melebihi pagu ' + rupiah(-rest) : ', belum dijadwalkan ' + rupiah(rest));
  $('preview').classList.toggle('text-red-700', rest < 0);
  $('saveButton').disabled = rest < 0;
}

function renderRpd() {
  const list = anggaran.rab.filter(matches);
  const ids = new Set(list.map(r => r.RAB_ID));
  const planned = anggaran.rpd.filter(r => ids.has(r.RAB_ID));
  const months = `<div class="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">${BULAN.map((name, i) =>
    stat(name, rupiah(total(planned.filter(r => Number(r.Bulan) === i + 1), 'Nominal_RPD')))).join('')}</div>`;
  if (!list.length) {
    $('content').innerHTML = empty(anggaran.rab.length ? 'Tidak ada data yang cocok.' : 'Isi Master RAB terlebih dahulu.');
    return;
  }
  const body = list.map(r => {
    const sum = total(rpdOf(r.RAB_ID), 'Nominal_RPD');
    return `<tr class="border-t align-top"><td class="p-3 min-w-[16rem]">${esc(r.Uraian_Kegiatan)}<div class="text-slate-500">${esc(r.Kode_Rekening)}</div></td>
      ${money(r.Total_Pagu)}${money(sum)}${money(Number(r.Total_Pagu) - sum)}
      <td class="p-3 whitespace-nowrap">${button('plan', r.RAB_ID, canEditRab() ? 'Susun RPD' : 'Lihat')}</td></tr>`;
  }).join('');
  $('content').innerHTML = months + table(['Uraian kegiatan', 'Pagu', 'Dijadwalkan', 'Belum dijadwalkan', 'Aksi'], body);
}

PAGES.rpd = {
  label: 'RPD', title: 'Rencana Penarikan Dana', roles: ['super_admin', 'pptk', 'bendahara'],
  canAdd: () => false,
  load: data => { anggaran = data; renderRpd(); },
  render: renderRpd,
  add: () => {},
  click({ plan }) { if (plan) rpdForm(anggaran.rab.find(r => r.RAB_ID === plan)); },
  submit: data => api('rpdSave', { rabId: formRecord.RAB_ID, months: BULAN.map((_, i) => Number(data['m' + (i + 1)])) })
};

/* ---------- Penerimaan Kas ---------- */
function kasForm(record) {
  formRecord = record;
  const v = record || {};
  const codes = [...new Set(anggaran.rab.map(r => r.Kode_Rekening).filter(Boolean))];
  showForm((record ? 'Ubah' : 'Tambah') + ' penerimaan kas',
    input('Tanggal_Transfer', 'Tanggal transfer', v.Tanggal_Transfer || '', 'type="date" required') +
    `<label class="block text-sm">Keterangan<select name="Keterangan" class="mt-1 w-full rounded-md border p-2">${JENIS_KAS.map(j =>
      `<option ${j === v.Keterangan ? 'selected' : ''}>${j}</option>`).join('')}</select></label>` +
    input('Kode_Rekening', 'Kode rekening (boleh kosong)', v.Kode_Rekening || '', 'list="list_kas"') +
    `<datalist id="list_kas">${codes.map(c => `<option value="${esc(c)}"></option>`).join('')}</datalist>` +
    input('Nominal', 'Nominal (Rp)', v.Nominal || '', 'type="number" min="1" step="1" required'));
}

function renderKas() {
  const list = anggaran.kas.filter(matches).sort((a, b) => String(a.Tanggal_Transfer).localeCompare(String(b.Tanggal_Transfer)));
  const received = total(anggaran.kas, 'Nominal');
  const balance = received - total(anggaran.rab, 'Total_Realisasi');
  const summary = `<div class="mb-3 grid gap-3 sm:grid-cols-3">
      ${stat('Total diterima', rupiah(received))}${stat('Diterima dikurangi realisasi', rupiah(balance), balance < 0)}${stat('Total pagu RAB', rupiah(total(anggaran.rab, 'Total_Pagu')))}</div>
    <div class="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">${JENIS_KAS.map(j =>
      stat(j, rupiah(total(anggaran.kas.filter(r => r.Keterangan === j), 'Nominal')))).join('')}</div>`;
  if (!list.length) {
    $('content').innerHTML = summary + empty(anggaran.kas.length ? 'Tidak ada data yang cocok.' : 'Belum ada penerimaan kas.');
    return;
  }
  const body = list.map(r => `<tr class="border-t"><td class="p-3 whitespace-nowrap">${esc(r.Tanggal_Transfer)}</td><td class="p-3">${esc(r.Keterangan)}</td>
    <td class="p-3">${esc(r.Kode_Rekening)}</td>${money(r.Nominal)}
    ${canEditKas() ? `<td class="p-3 whitespace-nowrap">${button('edit', r.Penerimaan_ID, 'Ubah')}${button('delete', r.Penerimaan_ID, 'Hapus', true)}</td>` : ''}</tr>`).join('');
  $('content').innerHTML = summary + table(['Tanggal', 'Keterangan', 'Kode rekening', 'Nominal'].concat(canEditKas() ? ['Aksi'] : []), body);
}

PAGES.kas = {
  label: 'Penerimaan Kas', title: 'Penerimaan Kas BOK', roles: ['super_admin', 'pptk', 'bendahara'],
  canAdd: canEditKas,
  load: data => { anggaran = data; renderKas(); },
  render: renderKas,
  add: () => kasForm(null),
  async click({ edit, delete: id }) {
    if (edit) kasForm(anggaran.kas.find(r => r.Penerimaan_ID === edit));
    if (id && confirm('Hapus penerimaan kas ini? Tindakan ini tidak bisa dibatalkan.')) {
      try {
        await api('kasRemove', { id });
        toast('Data dihapus');
        openPage('kas');
      } catch (err) { toast(err.message, true); }
    }
  },
  submit: data => api('kasSave', { data: { ...data, Penerimaan_ID: formRecord ? formRecord.Penerimaan_ID : '' } })
};

/* ---------- interaksi di dalam form ---------- */
$('formFields').addEventListener('input', () => {
  if (current === 'rab') rabPreview();
  if (current === 'rpd') rpdPreview();
});

$('formFields').addEventListener('click', e => {
  if (current !== 'rpd' || !['splitButton', 'clearButton'].includes(e.target.id)) return;
  const pagu = Number(formRecord.Total_Pagu);
  const part = e.target.id === 'splitButton' ? Math.floor(pagu / 12) : 0;
  monthInputs().forEach((el, i) => (el.value = i === 11 && part ? pagu - part * 11 : part));
  rpdPreview();
});
