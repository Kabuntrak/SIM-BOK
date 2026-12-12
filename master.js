let current = 'dashboard';
let rows = [];
let editing = null;
const PAGES = {}; // halaman khusus, diisi oleh anggaran.js

const isAdmin = () => Session.get().user.role === 'super_admin';
const rupiah = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

function buildMenu(role) {
  const items = [['dashboard', 'Ringkasan']].concat(
    Object.entries(PAGES).filter(([, p]) => p.roles.includes(role)).map(([id, p]) => [id, p.label]),
    Object.entries(ENTITIES).filter(([, c]) => c.roles.includes(role)).map(([id, c]) => [id, c.label]));
  $('menu').innerHTML = items.map(([id, label]) =>
    `<button data-page="${id}" class="whitespace-nowrap rounded-md px-3 py-2 text-left">${label}</button>`).join('');
}

async function openPage(page) {
  current = page;
  document.querySelectorAll('[data-page]').forEach(b => b.classList.toggle('active', b.dataset.page === page));
  const custom = PAGES[page];
  $('pageTitle').textContent = page === 'dashboard' ? 'Ringkasan' : custom ? custom.title : 'Data ' + ENTITIES[page].label;
  $('toolbar').classList.toggle('hidden', page === 'dashboard');
  $('addButton').classList.toggle('hidden', custom ? !custom.canAdd() : !isAdmin());
  $('search').value = '';
  $('content').innerHTML = '<p class="text-slate-500">Memuat data…</p>';
  try {
    const data = page === 'dashboard' ? await api('dashboard')
      : custom ? await api(custom.action || 'anggaran') : await api('list', { entity: page });
    if (current !== page) return; // pengguna sudah pindah halaman
    if (page === 'dashboard') return renderDashboard(data);
    if (custom) return custom.load(data);
    rows = data;
    renderTable();
  } catch (err) {
    if (current === page) $('content').innerHTML = `<p class="text-red-700">${esc(err.message)}</p>`;
  }
}

function renderDashboard(d) {
  const percent = d.pagu ? Math.min(100, Math.round(d.realisasi / d.pagu * 100)) : 0;
  const line = (label, value) => `<div class="flex justify-between gap-4 border-b py-3"><span>${label}</span><b>${value}</b></div>`;
  $('content').innerHTML = `
    <section class="rounded-xl bg-white p-5 border">
      <p>Penyerapan anggaran BOK</p>
      <p class="text-4xl font-extrabold text-teal-900">${percent}%</p>
      <div class="my-3 h-3 rounded-full bg-slate-200"><div class="h-3 rounded-full bg-amber-500" style="width:${percent}%"></div></div>
      ${line('Total pagu', rupiah(d.pagu))}${line('Realisasi', rupiah(d.realisasi))}${line('Sisa pagu', rupiah(d.sisa))}
    </section>
    <div class="mt-4 grid gap-4 md:grid-cols-2">
      <section class="rounded-xl bg-white p-5 border"><h3 class="font-bold">Status SPJ</h3>
        ${Object.entries(d.status).map(([k, v]) => line(k.replace('_', ' '), v)).join('')}</section>
      <section class="rounded-xl bg-white p-5 border"><h3 class="font-bold">Data master</h3>
        ${line('SDM', d.sdm)}${line('Penyedia', d.penyedia)}</section>
    </div>`;
}

function renderTable() {
  const cfg = ENTITIES[current];
  const q = $('search').value.toLowerCase();
  const list = rows.filter(r => Object.values(r).join(' ').toLowerCase().includes(q));
  if (!list.length) {
    $('content').innerHTML = `<p class="rounded-xl border bg-white p-6">${q ? 'Tidak ada data yang cocok.' : 'Belum ada data.'}</p>`;
    return;
  }
  const action = r => `<button class="font-semibold text-teal-800 underline" data-edit="${esc(r[cfg.key])}">Ubah</button>` +
    (current === 'users' ? '' : ` <button class="ml-3 text-red-700 underline" data-delete="${esc(r[cfg.key])}">Hapus</button>`);
  $('content').innerHTML = `<div class="overflow-x-auto rounded-xl border bg-white"><table class="w-full text-sm">
    <thead class="bg-teal-50 text-left"><tr>${cfg.cols.map(c => `<th class="p-3">${c.replace(/_/g, ' ')}</th>`).join('')}${isAdmin() ? '<th class="p-3">Aksi</th>' : ''}</tr></thead>
    <tbody>${list.map(r => `<tr class="border-t">${cfg.cols.map(c => `<td class="p-3">${esc(r[c])}</td>`).join('')}${isAdmin() ? `<td class="p-3 whitespace-nowrap">${action(r)}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
}

function openForm(record) {
  editing = record;
  const cfg = ENTITIES[current];
  $('formTitle').textContent = (record ? 'Ubah ' : 'Tambah ') + cfg.label;
  $('formFields').innerHTML = cfg.fields.map(([name, label, type = 'text', required]) => {
    const value = record ? record[name] || '' : '';
    const locked = record && name === cfg.key ? 'readonly' : '';
    const attr = `name="${name}" class="mt-1 w-full rounded-md border p-2" ${required ? 'required' : ''}`;
    const input = Array.isArray(type)
      ? `<select ${attr}>${type.map(o => `<option ${o === value ? 'selected' : ''}>${o}</option>`).join('')}</select>`
      : `<input ${attr} type="${type}" value="${esc(value)}" ${locked} autocomplete="${type === 'password' ? 'new-password' : 'off'}">`;
    return `<label class="block text-sm">${label}${input}</label>`;
  }).join('');
  $('formDialog').showModal();
}

$('menu').addEventListener('click', e => { if (e.target.dataset.page) openPage(e.target.dataset.page); });
$('search').addEventListener('input', () => PAGES[current] ? PAGES[current].render() : renderTable());
$('addButton').addEventListener('click', () => PAGES[current] ? PAGES[current].add() : openForm(null));
$('cancelButton').addEventListener('click', () => $('formDialog').close());

$('content').addEventListener('click', async e => {
  if (PAGES[current]) return PAGES[current].click(e.target.dataset);
  const { edit, delete: id } = e.target.dataset;
  const key = current !== 'dashboard' && ENTITIES[current].key;
  if (edit) openForm(rows.find(r => r[key] === edit));
  if (id && confirm('Hapus data ini? Tindakan ini tidak bisa dibatalkan.')) {
    try {
      await api('remove', { entity: current, id });
      toast('Data dihapus');
      openPage(current);
    } catch (err) { toast(err.message, true); }
  }
});

$('entityForm').addEventListener('submit', async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  $('saveButton').disabled = true;
  try {
    if (PAGES[current]) {
      await PAGES[current].submit(data);
    } else {
      const key = ENTITIES[current].key;
      if (editing) data[key] = editing[key];
      await api('save', { entity: current, data, isNew: !editing });
    }
    $('formDialog').close();
    toast('Data disimpan');
    openPage(current);
  } catch (err) {
    toast(err.message, true);
  } finally {
    $('saveButton').disabled = false;
  }
});
