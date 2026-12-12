const Session = {
  get: () => JSON.parse(sessionStorage.getItem('simbok') || 'null'),
  set: s => sessionStorage.setItem('simbok', JSON.stringify(s)),
  clear: () => sessionStorage.removeItem('simbok')
};

async function api(action, payload = {}) {
  const session = Session.get();
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, token: session && session.token, ...payload })
  });
  if (!res.ok) throw new Error('Server tidak dapat dihubungi (' + res.status + ').');
  const out = await res.json();
  if (out.ok) return out.data;
  if (out.error === 'SESSION_EXPIRED') {
    Session.clear();
    location.reload();
  }
  throw new Error(out.error);
}

const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function toast(message, isError) {
  const el = $('toast');
  // dialog menutupi elemen lain, jadi toast dipindah ke dalamnya saat terbuka
  ($('formDialog').open ? $('formDialog') : document.body).appendChild(el);
  el.textContent = message;
  el.className = 'fixed bottom-4 right-4 left-4 sm:left-auto z-50 rounded-lg px-4 py-3 text-white shadow-lg ' + (isError ? 'bg-red-700' : 'bg-teal-800');
  clearTimeout(el.timer);
  el.timer = setTimeout(() => el.classList.add('hidden'), 4000);
}
