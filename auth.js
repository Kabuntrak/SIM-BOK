function showApp() {
  const session = Session.get();
  $('loginView').classList.toggle('hidden', !!session);
  $('appView').classList.toggle('hidden', !session);
  if (!session) return;
  $('userInfo').textContent = session.user.nama + ' (' + session.user.role.replace('_', ' ') + ')';
  buildMenu(session.user.role);
  openPage('dashboard');
}

$('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const button = $('loginButton');
  button.disabled = true;
  button.textContent = 'Memeriksa…';
  try {
    Session.set(await api('login', { username: $('username').value, password: $('password').value }));
    $('loginForm').reset();
    showApp();
  } catch (err) {
    toast(err.message, true);
  } finally {
    button.disabled = false;
    button.textContent = 'Masuk';
  }
});

$('logoutButton').addEventListener('click', async () => {
  try { await api('logout'); } catch (err) { /* sesi lokal tetap dihapus */ }
  Session.clear();
  location.reload();
});

showApp();
