const API = (window.OWNS_CONFIG?.API_BASE_URL || '').replace(/\/$/, '');
const tokenKey = 'owns_session';
const getToken = () => localStorage.getItem(tokenKey);
const saveSession = data => { localStorage.setItem(tokenKey, data.token); localStorage.setItem('owns_user', JSON.stringify(data.user)); };
const clearSession = () => { localStorage.removeItem(tokenKey); localStorage.removeItem('owns_user'); };
async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (getToken()) headers.Authorization = `Bearer ${getToken()}`;
  if (options.body && !(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${API}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}
function currentUser() { try { return JSON.parse(localStorage.getItem('owns_user') || 'null'); } catch { return null; } }
function updateNav() {
  const target = document.querySelector('[data-auth-area]'); if (!target) return;
  const user = currentUser();
  target.innerHTML = user ? `<span class="welcome">${escapeHtml(user.username)}</span><a class="btn btn-small btn-outline" href="${user.role === 'admin' ? 'admin.html' : 'account.html'}">حسابي</a><button class="btn btn-small btn-ghost" id="logoutBtn">خروج</button>` : '<a class="btn btn-small" href="login.html">تسجيل الدخول</a>';
  document.querySelector('#logoutBtn')?.addEventListener('click', () => { clearSession(); location.href = 'index.html'; });
}
function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
async function loadUpdates() {
  const host = document.querySelector('#updatesList'); if (!host) return;
  try {
    const { updates } = await api('/api/updates');
    host.innerHTML = updates.length ? updates.map(u => `<article class="update-card"><div class="update-meta"><b>${escapeHtml(u.product_name)}</b><time>${new Date(u.created_at).toLocaleString('ar-SA')}</time></div><p>${escapeHtml(u.description).replace(/\n/g,'<br>')}</p></article>`).join('') : '<p class="muted">لا توجد تحديثات حالياً.</p>';
  } catch { host.innerHTML = '<p class="muted">تعذر تحميل التحديثات حالياً.</p>'; }
}
updateNav(); loadUpdates();

document.querySelector('#authForm')?.addEventListener('submit', async e => {
  e.preventDefault(); const form = e.currentTarget; const msg = form.querySelector('.form-message');
  const username = form.username.value.trim(); const password = form.password.value;
  try {
    const data = await api(form.dataset.mode === 'register' ? '/api/auth/register' : '/api/auth/login', { method:'POST', body:JSON.stringify({ username, password }) });
    saveSession(data); location.href = data.user.role === 'admin' ? 'admin.html' : 'account.html';
  } catch (err) { msg.textContent = err.message; msg.className = 'form-message error'; }
});

document.querySelector('#orderForm')?.addEventListener('submit', async e => {
  e.preventDefault(); const form=e.currentTarget; const msg=form.querySelector('.form-message');
  if (!getToken()) { location.href='login.html'; return; }
  try { const result=await api('/api/orders',{method:'POST',body:new FormData(form)}); msg.textContent=`تم استلام طلبك. رقم الطلب: ${result.order_id}`; msg.className='form-message success'; form.reset(); }
  catch(err){msg.textContent=err.message;msg.className='form-message error';}
});

if (document.querySelector('#accountOrders')) {
  api('/api/me/orders').then(({orders}) => {
    const host=document.querySelector('#accountOrders');
    host.innerHTML=orders.length?orders.map(o=>`<div class="order-row"><b>${escapeHtml(o.plan_name)}</b><span>${escapeHtml(o.status)}</span><span>${o.amount} SAR</span>${o.license_key?`<code>${escapeHtml(o.license_key)}</code>`:''}${o.download_url?`<a href="${escapeHtml(o.download_url)}" target="_blank" rel="noopener">تحميل</a>`:''}</div>`).join(''):'<p class="muted">ما عندك طلبات حتى الآن.</p>';
  }).catch(err=>{document.querySelector('#accountOrders').textContent=err.message;});
}
