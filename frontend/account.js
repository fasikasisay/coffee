/* ============================================================
   MISRAK COFFEE — CUSTOMER DASHBOARD
   Loaded by account.html after app.js. It reuses app.js for
   authentication (currentUser, handleLogout, updateAuthUI), the
   cart (cart / saveCart / updateCartUI / openCartDrawer), the
   product catalogue (PRODUCT_MAP) and showToast — and calls the
   existing customer API:
     GET  /customers/profile/orders        GET /customers/profile/orders/:id
     PUT  /customers/profile               GET/DELETE /customers/wishlist
     PUT  /customers/auth/password  (new)
   Order statuses are the ones already in the database:
     pending → confirmed → processing ("Preparing") → shipped ("Ready") → delivered
============================================================ */
(function () {
  'use strict';

  const root = document.getElementById('dashboard-ui');
  if (!root) return;

  const $  = (sel, ctx = root) => ctx.querySelector(sel);
  const $$ = (sel, ctx = root) => Array.from(ctx.querySelectorAll(sel));
  const esc = (v) => (typeof escapeHTML === 'function' ? escapeHTML(String(v ?? '')) : String(v ?? ''));
  const toast = (msg, type) => { if (typeof showToast === 'function') showToast(msg, type); };

  /* ---------- constants ---------- */
  const VIEWS = ['dashboard', 'orders', 'wishlist', 'notifications', 'profile', 'settings'];
  const STAGES = [
    { key: 'pending',    label: 'Pending',   icon: 'fa-clock' },
    { key: 'confirmed',  label: 'Confirmed', icon: 'fa-check' },
    { key: 'processing', label: 'Preparing', icon: 'fa-mug-hot' },
    { key: 'shipped',    label: 'Ready',     icon: 'fa-box-open' },
    { key: 'delivered',  label: 'Delivered', icon: 'fa-house-circle-check' },
  ];
  const LABEL = { pending: 'Pending', confirmed: 'Confirmed', processing: 'Preparing', shipped: 'Ready', delivered: 'Delivered', cancelled: 'Cancelled' };
  const NOTE = {
    pending:    'We received your order and it is waiting for confirmation.',
    confirmed:  'Your order has been confirmed.',
    processing: 'Your order is being prepared.',
    shipped:    'Your order is ready.',
    delivered:  'Your order has been delivered.',
    cancelled:  'Your order was cancelled.',
  };
  const NOTE_ICON = { pending: 'fa-clock', confirmed: 'fa-circle-check', processing: 'fa-mug-hot', shipped: 'fa-box-open', delivered: 'fa-house-circle-check', cancelled: 'fa-circle-xmark' };
  const ACTIVE = ['pending', 'confirmed', 'processing', 'shipped'];
  const PAGE = 8;

  /* ---------- state ---------- */
  const S = {
    user: null,
    userId: null,
    orders: [],
    ordersState: 'idle',   // idle | loading | ready | error
    wish: [],
    wishState: 'idle',
    details: new Map(),    // orderId -> full order (with items)
    view: 'dashboard',
    shown: PAGE,
    f: { q: '', status: 'all', range: 'all', sort: 'new' },
    drawerOrder: null,
    lastFocus: null,
    poll: null,
  };

  /* ---------- helpers ---------- */
  const money = (n) => '$' + Number(n || 0).toFixed(2);
  const dateOf = (v) => { const d = new Date(v); return isNaN(d) ? null : d; };
  const fmtDate = (v) => { const d = dateOf(v); return d ? d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'; };
  function ago(v) {
    const d = dateOf(v); if (!d) return '';
    const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    if (s < 86400 * 7) return Math.floor(s / 86400) + ' d ago';
    return fmtDate(v);
  }
  const initial = (u) => ((u && (u.name || u.email)) || 'M').trim().charAt(0).toUpperCase();
  const firstName = (u) => ((u && u.name) || '').trim().split(/\s+/)[0] || 'there';
  const badge = (status) => `<span class="ad-badge ad-badge--${esc(status)}">${esc(LABEL[status] || status)}</span>`;

  async function api(path, opts = {}) {
    const res = await fetch(`${API_BASE}${path}`, {
      credentials: 'include',
      ...opts,
      headers: { ...(opts.body ? { 'Content-Type': 'application/json' } : {}), ...(opts.headers || {}) },
    });
    let data = null;
    try { data = await res.json(); } catch (e) { /* non-JSON error body */ }
    if (!res.ok || (data && data.success === false)) {
      const err = new Error((data && (data.error || data.message)) || 'Something went wrong. Please try again.');
      err.status = res.status;
      throw err;
    }
    return data;
  }

  const skeleton = (n = 3) => Array.from({ length: n }, () => '<div class="ad-skel"></div>').join('');
  const empty = (icon, title, text, cta = '') =>
    `<div class="ad-empty"><i class="fa-solid ${icon}" aria-hidden="true"></i><h4>${esc(title)}</h4><p>${esc(text)}</p>${cta}</div>`;
  const errorBox = (text, retryAttr) =>
    `<div class="ad-empty ad-empty--error"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i><h4>${esc(text)}</h4><button type="button" class="btn btn--ghost" ${retryAttr}>Try again</button></div>`;

  function tracker(status, compact) {
    if (status === 'cancelled') {
      return `<div class="ad-cancelled"><i class="fa-solid fa-circle-xmark" aria-hidden="true"></i> This order was cancelled</div>`;
    }
    const cur = Math.max(0, STAGES.findIndex((s) => s.key === status));
    const pct = (cur / (STAGES.length - 1)) * 100;
    return `
      <ol class="ad-track${compact ? ' ad-track--compact' : ''}" aria-label="Order progress: ${esc(LABEL[status] || status)}" style="--pct:${pct}%">
        ${STAGES.map((s, i) => `
          <li class="ad-track__step ${i < cur ? 'is-done' : i === cur ? 'is-current' : ''}"${i === cur ? ' aria-current="step"' : ''}>
            <span class="ad-track__dot"><i class="fa-solid ${i < cur ? 'fa-check' : s.icon}" aria-hidden="true"></i></span>
            <span class="ad-track__label">${s.label}</span>
          </li>`).join('')}
      </ol>`;
  }

  /* ============================================================
     AVATAR (stored in this browser only — no DB column exists)
  ============================================================ */
  const avatarKey = () => `misrak_avatar_${S.userId}`;
  function getAvatar() { try { return localStorage.getItem(avatarKey()) || ''; } catch (e) { return ''; } }

  function applyAvatars() {
    const src = S.user ? getAvatar() : '';
    const letter = initial(S.user);
    const targets = $$('[data-ad-avatar]');
    const nav = document.getElementById('navAccountAvatar');
    if (nav) targets.push(nav);
    targets.forEach((el) => {
      if (src) {
        el.classList.add('has-photo');
        el.style.backgroundImage = `url("${src}")`;
        el.textContent = '';
      } else {
        el.classList.remove('has-photo');
        el.style.backgroundImage = '';
        el.textContent = letter;
      }
    });
  }

  function resizeToDataURL(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const c = document.createElement('canvas');
        c.width = c.height = size;
        const ctx = c.getContext('2d');
        const side = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file could not be read as an image.')); };
      img.src = url;
    });
  }

  async function onAvatarPicked(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return toast('Please choose a PNG, JPG or WebP image.', 'error');
    if (file.size > 8 * 1024 * 1024) return toast('That image is too large (max 8 MB).', 'error');
    try {
      const data = await resizeToDataURL(file);
      localStorage.setItem(avatarKey(), data);
      applyAvatars();
      toast('Profile photo updated', 'success');
    } catch (err) {
      toast(err.name === 'QuotaExceededError' ? 'Your browser has no space to save the photo.' : err.message, 'error');
    }
  }
  function removeAvatar() {
    try { localStorage.removeItem(avatarKey()); } catch (e) { /* ignore */ }
    applyAvatars();
    toast('Profile photo removed', 'success');
  }

  /* ============================================================
     NAVIGATION
  ============================================================ */
  function go(view, { push = true } = {}) {
    if (view === 'overview') view = 'dashboard';
    if (!VIEWS.includes(view)) view = 'dashboard';
    S.view = view;
    $$('.ad-nav__item[data-view]').forEach((b) => {
      const on = b.dataset.view === view;
      b.classList.toggle('is-active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
      if (on && b.scrollIntoView && window.matchMedia('(max-width: 900px)').matches) {
        b.scrollIntoView({ block: 'nearest', inline: 'center' });
      }
    });
    $$('.ad-view').forEach((v) => v.classList.toggle('is-active', v.dataset.view === view));
    if (push) {
      try { history.replaceState(null, '', '#' + view); } catch (e) { /* file:// etc. */ }
    }
    closeDrawer();
    const top = root.getBoundingClientRect().top + window.scrollY - 84;
    if (window.scrollY > top) window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  function hashView() {
    const h = (location.hash || '').replace('#', '').split('/')[0];
    return h === 'overview' ? 'dashboard' : VIEWS.includes(h) ? h : null;
  }

  /* ============================================================
     DATA LOADING
  ============================================================ */
  async function loadOrders({ silent = false } = {}) {
    if (!silent) { S.ordersState = 'loading'; renderOrdersAll(); }
    try {
      const data = await api('/customers/profile/orders');
      const before = JSON.stringify(S.orders.map((o) => [o.id, o.status, o.updated_at]));
      S.orders = Array.isArray(data.data) ? data.data : [];
      S.ordersState = 'ready';
      const changed = before !== JSON.stringify(S.orders.map((o) => [o.id, o.status, o.updated_at]));
      if (!silent || changed) {
        if (silent && changed) S.details.clear();
        renderOrdersAll();
      }
    } catch (err) {
      if (err.status === 401) return;       // session ended — app.js shows the login screen
      if (!silent) { S.ordersState = 'error'; renderOrdersAll(); }
    }
  }

  async function loadWishlist() {
    S.wishState = 'loading'; renderWishlist();
    try {
      const data = await api('/customers/wishlist');
      S.wish = Array.isArray(data.data) ? data.data : [];
      S.wishState = 'ready';
    } catch (err) {
      if (err.status === 401) return;
      S.wishState = 'error';
    }
    renderWishlist(); renderStats(); renderBadges();
  }

  function renderOrdersAll() {
    renderStats(); renderLatest(); renderRecent(); renderOrders(); renderNotifications(); renderBadges();
  }

  /* ============================================================
     DASHBOARD
  ============================================================ */
  function paintUser() {
    const u = S.user; if (!u) return;
    $('#adSideName').textContent = u.name || 'My Account';
    $('#adSideEmail').textContent = u.email || '';
    const h = new Date().getHours();
    const part = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    $('#adHello').textContent = `${part}, ${firstName(u)}`;
    $('#adHeroDate').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
    $('#adPhotoName').textContent = u.name || '';
    $('#adPhotoEmail').textContent = u.email || '';
    fillProfileForm();
    renderSettings();
    renderSummary();
    applyAvatars();
  }

  function stats() {
    const o = S.orders;
    const live = o.filter((x) => x.status !== 'cancelled');
    return {
      total: o.length,
      active: o.filter((x) => ACTIVE.includes(x.status)).length,
      delivered: o.filter((x) => x.status === 'delivered').length,
      spent: live.reduce((s, x) => s + Number(x.total_amount || 0), 0),
      byStatus: Object.keys(LABEL).map((k) => [k, o.filter((x) => x.status === k).length]),
    };
  }

  function renderStats() {
    const box = $('#adStats');
    if (S.ordersState === 'loading' || S.ordersState === 'idle') { box.innerHTML = skeleton(4).replace(/ad-skel/g, 'ad-skel ad-skel--stat'); return; }
    if (S.ordersState === 'error') { box.innerHTML = ''; return; }
    const st = stats();
    const cards = [
      ['fa-box', 'Total orders', st.total],
      ['fa-truck-fast', 'Active orders', st.active],
      ['fa-house-circle-check', 'Delivered', st.delivered],
      ['fa-sack-dollar', 'Total spent', money(st.spent)],
      ['fa-heart', 'Wishlist items', S.wishState === 'ready' ? S.wish.length : '—'],
    ];
    box.innerHTML = cards.map(([ic, label, val]) =>
      `<div class="ad-stat"><span class="ad-stat__icon"><i class="fa-solid ${ic}" aria-hidden="true"></i></span><div><strong>${esc(val)}</strong><span>${esc(label)}</span></div></div>`).join('') +
      (st.total ? `<div class="ad-breakdown ad-card" aria-label="Orders by status">${st.byStatus.filter(([, n]) => n).map(([k, n]) => `<span>${badge(k)} <b>${n}</b></span>`).join('')}<small>Total spent excludes cancelled orders.</small></div>` : '');
  }

  function latestOrder() {
    return S.orders.find((o) => ACTIVE.includes(o.status)) || S.orders[0] || null;
  }

  function renderLatest() {
    const box = $('#adLatest');
    if (S.ordersState === 'loading' || S.ordersState === 'idle') { box.innerHTML = skeleton(2); return; }
    if (S.ordersState === 'error') { box.innerHTML = errorBox('Could not load your orders', 'data-retry="orders"'); return; }
    const o = latestOrder();
    if (!o) {
      box.innerHTML = empty('fa-mug-hot', 'No orders yet', 'When you place an order you can follow its progress here.',
        '<a class="btn btn--primary" href="index.html#featured">Browse coffee</a>');
      return;
    }
    box.innerHTML = `
      <div class="ad-latest__top">
        <div><strong class="ad-ordno">${esc(o.order_number)}</strong><span class="ad-muted"> · placed ${esc(fmtDate(o.created_at))}</span></div>
        <div class="ad-latest__right">${badge(o.status)}<strong>${money(o.total_amount)}</strong></div>
      </div>
      ${tracker(o.status)}
      <div class="ad-latest__actions">
        <button type="button" class="btn btn--primary" data-open="${o.id}"><i class="fa-solid fa-eye" aria-hidden="true"></i> View details</button>
        <button type="button" class="btn btn--ghost" data-reorder="${o.id}"><i class="fa-solid fa-rotate-right" aria-hidden="true"></i> Reorder</button>
      </div>`;
  }

  function renderRecent() {
    const box = $('#adRecent');
    if (S.ordersState !== 'ready') { box.innerHTML = S.ordersState === 'error' ? errorBox('Could not load orders', 'data-retry="orders"') : skeleton(3); return; }
    const list = S.orders.slice(0, 4);
    if (!list.length) { box.innerHTML = empty('fa-receipt', 'Nothing here yet', 'Your recent orders will appear here.'); return; }
    box.innerHTML = `<ul class="ad-mini">${list.map((o) => `
      <li><button type="button" class="ad-mini__row" data-open="${o.id}">
        <span><strong>${esc(o.order_number)}</strong><small>${esc(fmtDate(o.created_at))}</small></span>
        <span class="ad-mini__end">${badge(o.status)}<b>${money(o.total_amount)}</b></span>
      </button></li>`).join('')}</ul>`;
  }

  const PROFILE_KEYS = [['phone', 'phone number'], ['street', 'street address'], ['city', 'city'], ['postal_code', 'postal code'], ['country', 'country']];
  function completeness() {
    const u = S.user || {};
    const missing = PROFILE_KEYS.filter(([k]) => !String(u[k] || '').trim()).map(([, label]) => label);
    return { pct: Math.round(((PROFILE_KEYS.length - missing.length) / PROFILE_KEYS.length) * 100), missing };
  }
  const addressLines = (u) => [u.street, [u.city, u.postal_code].filter(Boolean).join(' '), u.country].filter((x) => x && String(x).trim());

  function renderSummary() {
    const u = S.user; if (!u) return;
    const c = completeness();
    const addr = addressLines(u);
    $('#adSummary').innerHTML = `
      <div class="ad-sum">
        <span class="ad-avatar ad-avatar--md ${getAvatar() ? 'has-photo' : ''}" data-ad-avatar></span>
        <div><strong>${esc(u.name)}</strong><span class="ad-muted">${esc(u.email)}</span></div>
      </div>
      <ul class="ad-facts">
        <li><i class="fa-solid fa-phone" aria-hidden="true"></i>${u.phone ? esc(u.phone) : '<em>No phone saved</em>'}</li>
        ${u.company ? `<li><i class="fa-solid fa-building" aria-hidden="true"></i>${esc(u.company)}</li>` : ''}
        <li><i class="fa-solid fa-location-dot" aria-hidden="true"></i>${addr.length ? esc(addr.join(', ')) : '<em>No shipping address saved</em>'}</li>
        <li><i class="fa-solid fa-calendar-check" aria-hidden="true"></i>Member since ${esc(memberSince())}</li>
      </ul>
      <div class="ad-meter"><div class="ad-meter__top"><span>Profile completeness</span><strong>${c.pct}%</strong></div>
        <div class="ad-meter__bar"><span style="width:${c.pct}%"></span></div></div>`;
    applyAvatars();
  }

  function memberSince() {
    const d = S.user && dateOf(S.user.created_at);
    return d ? d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : '—';
  }

  /* ============================================================
     ORDERS
  ============================================================ */
  function filteredOrders() {
    const { q, status, range, sort } = S.f;
    const needle = q.trim().toLowerCase();
    const now = Date.now();
    let list = S.orders.filter((o) => {
      if (status !== 'all' && o.status !== status) return false;
      if (range !== 'all') {
        const d = dateOf(o.created_at); if (!d) return false;
        if (range === 'year') { if (d.getFullYear() !== new Date().getFullYear()) return false; }
        else if (now - d.getTime() > Number(range) * 86400000) return false;
      }
      if (needle) {
        const hay = [o.order_number, LABEL[o.status], o.status, Number(o.total_amount).toFixed(2), fmtDate(o.created_at)].join(' ').toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    const t = (o) => dateOf(o.created_at)?.getTime() || 0;
    const amt = (o) => Number(o.total_amount || 0);
    list = list.slice().sort(
      sort === 'old' ? (a, b) => t(a) - t(b)
        : sort === 'high' ? (a, b) => amt(b) - amt(a)
        : sort === 'low' ? (a, b) => amt(a) - amt(b)
        : (a, b) => t(b) - t(a));
    return list;
  }

  function renderChips() {
    const counts = { all: S.orders.length };
    S.orders.forEach((o) => { counts[o.status] = (counts[o.status] || 0) + 1; });
    const keys = ['all', ...Object.keys(LABEL)].filter((k) => k === 'all' || counts[k]);
    if (S.f.status !== 'all' && !counts[S.f.status]) S.f.status = 'all';
    $('#adOrderChips').innerHTML = keys.map((k) =>
      `<button type="button" class="ad-chip ${S.f.status === k ? 'is-active' : ''}" data-status="${k}" aria-pressed="${S.f.status === k}">${k === 'all' ? 'All' : LABEL[k]} <b>${counts[k] || 0}</b></button>`).join('');
  }

  function renderOrders() {
    const box = $('#adOrders'), count = $('#adOrderCount');
    if (S.ordersState === 'loading' || S.ordersState === 'idle') { box.innerHTML = skeleton(3); count.textContent = ''; return; }
    if (S.ordersState === 'error') { box.innerHTML = errorBox('Could not load your orders', 'data-retry="orders"'); count.textContent = ''; return; }
    renderChips();
    if (!S.orders.length) {
      count.textContent = '';
      box.innerHTML = empty('fa-box-open', 'No orders yet', 'Your order history will appear here after your first purchase.',
        '<a class="btn btn--primary" href="index.html#featured">Start shopping</a>');
      return;
    }
    const list = filteredOrders();
    const slice = list.slice(0, S.shown);
    count.textContent = `Showing ${slice.length} of ${list.length} order${list.length === 1 ? '' : 's'}`;
    if (!list.length) {
      box.innerHTML = empty('fa-magnifying-glass', 'No orders match', 'Try a different search or clear the filters.',
        '<button type="button" class="btn btn--ghost" id="adClearFilters">Clear filters</button>');
      return;
    }
    box.innerHTML = slice.map((o) => `
      <article class="ad-order">
        <header class="ad-order__top">
          <div><strong class="ad-ordno">${esc(o.order_number)}</strong><span class="ad-muted">${esc(fmtDate(o.created_at))}</span></div>
          <div class="ad-order__right">${badge(o.status)}<strong class="ad-order__total">${money(o.total_amount)}</strong></div>
        </header>
        ${tracker(o.status, true)}
        <footer class="ad-order__foot">
          <span class="ad-muted">Updated ${esc(ago(o.updated_at || o.created_at))}</span>
          <div class="ad-order__btns">
            <button type="button" class="btn btn--ghost" data-open="${o.id}"><i class="fa-solid fa-eye" aria-hidden="true"></i> Details</button>
            <button type="button" class="btn btn--primary" data-reorder="${o.id}"><i class="fa-solid fa-rotate-right" aria-hidden="true"></i> Reorder</button>
          </div>
        </footer>
      </article>`).join('') +
      (list.length > slice.length ? `<button type="button" class="btn btn--ghost ad-more" id="adMore">Show ${Math.min(PAGE, list.length - slice.length)} more</button>` : '');
  }

  async function getDetails(id) {
    id = Number(id);
    if (S.details.has(id)) return S.details.get(id);
    const data = await api(`/customers/profile/orders/${id}`);
    S.details.set(id, data.data);
    return data.data;
  }

  /* ---------- order drawer ---------- */
  function openDrawer(id, trigger) {
    S.lastFocus = trigger || document.activeElement;
    S.drawerOrder = Number(id);
    const drawer = $('#adDrawer'), body = $('#adDrawerBody');
    const o = S.orders.find((x) => x.id === Number(id));
    $('#adDrawerTitle').textContent = o ? o.order_number : 'Order';
    body.innerHTML = skeleton(4);
    $('#adOverlay').hidden = false;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('ad-lock');
    drawer.focus();
    markRead(Number(id));
    getDetails(id).then((order) => {
      if (S.drawerOrder !== Number(id)) return;
      $('#adDrawerTitle').textContent = order.order_number;
      body.innerHTML = drawerHTML(order);
    }).catch((err) => {
      if (S.drawerOrder !== Number(id)) return;
      body.innerHTML = errorBox(err.status === 404 ? 'This order could not be found' : 'Could not load order details', `data-retry-order="${id}"`);
    });
  }

  function closeDrawer() {
    const drawer = $('#adDrawer');
    if (!drawer.classList.contains('is-open')) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    $('#adOverlay').hidden = true;
    document.body.classList.remove('ad-lock');
    S.drawerOrder = null;
    if (S.lastFocus && S.lastFocus.focus && document.contains(S.lastFocus)) S.lastFocus.focus();
  }

  function drawerHTML(o) {
    const items = o.items || [];
    const subtotal = items.reduce((s, i) => s + Number(i.unit_price) * Number(i.quantity), 0);
    const ship = [o.shipping_street, [o.shipping_city, o.shipping_postal_code].filter(Boolean).join(' '), o.shipping_country].filter((x) => x && String(x).trim());
    return `
      <div class="ad-drawer__status">${badge(o.status)}<span class="ad-muted">Placed ${esc(fmtDate(o.created_at))}${o.updated_at ? ' · updated ' + esc(ago(o.updated_at)) : ''}</span></div>
      ${tracker(o.status)}
      <h4 class="ad-drawer__h">Items (${items.length})</h4>
      <ul class="ad-items">${items.map((it) => {
        const p = (typeof PRODUCT_MAP !== 'undefined') ? PRODUCT_MAP.get(Number(it.product_id)) : null;
        const img = p && typeof resolveProductImage === 'function' ? resolveProductImage(p) : '';
        return `<li class="ad-item">
          ${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : '<span class="ad-item__ph"><i class="fa-solid fa-mug-hot" aria-hidden="true"></i></span>'}
          <div><strong>${esc(it.name)}</strong><small>${Number(it.quantity)} kg × ${money(it.unit_price)}</small></div>
          <b>${money(Number(it.unit_price) * Number(it.quantity))}</b></li>`;
      }).join('')}</ul>
      <div class="ad-totals">
        <div><span>Subtotal</span><span>${money(subtotal)}</span></div>
        <div class="ad-totals__grand"><span>Total</span><strong>${money(o.total_amount)}</strong></div>
      </div>
      ${ship.length ? `<h4 class="ad-drawer__h">Shipping address</h4><p class="ad-addr">${ship.map(esc).join('<br>')}</p>` : ''}
      ${o.notes ? `<h4 class="ad-drawer__h">Order notes</h4><p class="ad-addr">${esc(o.notes)}</p>` : ''}
      <div class="ad-drawer__actions">
        <button type="button" class="btn btn--primary" data-reorder="${o.id}"><i class="fa-solid fa-rotate-right" aria-hidden="true"></i> Reorder these items</button>
        <a class="btn btn--ghost" href="index.html#contact">Need help?</a>
      </div>
      <p class="ad-note"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> Reordering uses today's prices and current availability.</p>`;
  }

  /* ============================================================
     CART — reorder & wishlist
  ============================================================ */
  function whenProductsReady() {
    return new Promise((resolve) => {
      if (typeof PRODUCT_MAP !== 'undefined' && PRODUCT_MAP.size) return resolve(true);
      const done = () => { document.removeEventListener('products:loaded', done); clearTimeout(t); resolve(typeof PRODUCT_MAP !== 'undefined' && PRODUCT_MAP.size > 0); };
      const t = setTimeout(done, 6000);
      document.addEventListener('products:loaded', done);
    });
  }

  // Same cart-item shape as app.js addProductToCart (id, name, price, qty, image)
  function cartAdd(product, qty) {
    const stock = Number(product.stock);
    const have = cart.find((i) => Number(i.id) === Number(product.id));
    const already = have ? have.qty : 0;
    let q = Math.max(1, Number(qty) || 1);
    if (stock > 0 && already + q > stock) q = Math.max(0, stock - already);
    if (q <= 0) return 0;
    if (have) have.qty += q;
    else cart.push({ id: Number(product.id), name: product.name, price: Number(product.pricePerKg), qty: q, image: resolveProductImage(product) });
    return q;
  }
  function finishCart(added) {
    if (!added) return;
    saveCart(); updateCartUI();
    if (typeof bumpBadge === 'function') bumpBadge();
    if (typeof openCartDrawer === 'function') openCartDrawer();
  }

  async function reorder(orderId, btn) {
    if (btn) { btn.disabled = true; btn.classList.add('is-busy'); }
    try {
      const [order] = await Promise.all([getDetails(orderId), whenProductsReady()]);
      const lines = order.items || [];
      if (!lines.length) return toast('This order has no items to reorder.', 'error');
      let added = 0, kinds = 0; const skipped = [];
      lines.forEach((it) => {
        const p = PRODUCT_MAP.get(Number(it.product_id));
        if (!p || p.isAvailable === false || Number(p.stock) <= 0) { skipped.push(it.name); return; }
        const n = cartAdd(p, it.quantity);
        if (n > 0) { added += n; kinds++; if (n < Number(it.quantity)) skipped.push(`${it.name} (only ${n} kg left)`); }
        else skipped.push(it.name);
      });
      finishCart(added);
      if (!added) toast('None of these items are available right now.', 'error');
      else if (skipped.length) toast(`Added ${kinds} item${kinds === 1 ? '' : 's'} to your cart. Not fully available: ${skipped.join(', ')}.`, 'error', 6000);
      else toast(`Added ${kinds} item${kinds === 1 ? '' : 's'} to your cart`, 'success');
    } catch (err) {
      toast(err.status === 401 ? 'Please log in again.' : 'Could not reorder. Please try again.', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.classList.remove('is-busy'); }
    }
  }

  /* ============================================================
     WISHLIST
  ============================================================ */
  const catalogueProduct = (row) => (typeof PRODUCT_MAP !== 'undefined' ? PRODUCT_MAP.get(Number(row.id)) : null) || null;

  function renderWishlist() {
    const box = $('#adWish'), all = $('#adWishAll');
    if (S.wishState === 'loading' || S.wishState === 'idle') { box.innerHTML = skeleton(3); all.hidden = true; return; }
    if (S.wishState === 'error') { box.innerHTML = errorBox('Could not load your wishlist', 'data-retry="wish"'); all.hidden = true; return; }
    if (!S.wish.length) {
      box.innerHTML = empty('fa-heart', 'Your wishlist is empty', 'Tap the heart on any coffee to save it here.',
        '<a class="btn btn--primary" href="index.html#featured">Discover coffee</a>');
      all.hidden = true; return;
    }
    all.hidden = false;
    box.innerHTML = S.wish.map((row) => {
      const p = catalogueProduct(row);
      const name = (p && p.name) || row.name;
      const img = typeof resolveProductImage === 'function' ? resolveProductImage(p || { name: row.name, image: row.image }) : '';
      const price = p ? Number(p.pricePerKg) : Number(row.price_per_kg);
      const out = !p || p.isAvailable === false || Number(p.stock) <= 0;
      const meta = [row.region, row.process].filter(Boolean).join(' · ');
      return `
        <article class="ad-wcard" data-wid="${row.id}">
          <div class="ad-wcard__media"><img src="${esc(img)}" alt="${esc(name)}" loading="lazy">
            ${out ? '<span class="ad-wcard__flag">Unavailable</span>' : ''}</div>
          <div class="ad-wcard__body">
            <h4>${esc(name)}</h4>
            ${meta ? `<p class="ad-muted">${esc(meta)}</p>` : ''}
            <p class="ad-wcard__price">${isFinite(price) ? `<strong>${money(price)}</strong> / kg` : ''}</p>
            <div class="ad-wcard__btns">
              <button type="button" class="btn btn--primary" data-wadd="${row.id}" ${out ? 'disabled' : ''}><i class="fa-solid fa-cart-plus" aria-hidden="true"></i> Add to cart</button>
              <button type="button" class="ad-iconbtn" data-wremove="${row.id}" aria-label="Remove ${esc(name)} from wishlist" title="Remove"><i class="fa-solid fa-trash-can"></i></button>
            </div>
          </div>
        </article>`;
    }).join('');
  }

  async function wishAdd(id) {
    await whenProductsReady();
    if (typeof addProductToCart === 'function' && PRODUCT_MAP.has(Number(id))) {
      addProductToCart(id);          // existing app.js behaviour (+1 kg, toast)
      if (typeof openCartDrawer === 'function') openCartDrawer();
    } else toast('This product is no longer available.', 'error');
  }

  async function wishRemove(id, btn) {
    if (btn) btn.disabled = true;
    try {
      await api(`/customers/wishlist/${id}`, { method: 'DELETE' });
      S.wish = S.wish.filter((r) => Number(r.id) !== Number(id));
      renderWishlist(); renderStats(); renderBadges();
      toast('Removed from your wishlist', 'success');
    } catch (err) {
      if (btn) btn.disabled = false;
      toast(err.message, 'error');
    }
  }

  async function wishAddAll() {
    await whenProductsReady();
    let added = 0; const skipped = [];
    S.wish.forEach((row) => {
      const p = PRODUCT_MAP.get(Number(row.id));
      if (!p || p.isAvailable === false || Number(p.stock) <= 0) return skipped.push(row.name);
      const n = cartAdd(p, Number(p.minOrderKg) || 1);
      if (n > 0) added++; else skipped.push(row.name);
    });
    finishCart(added);
    if (!added) toast('None of your saved coffees are available right now.', 'error');
    else if (skipped.length) toast(`Added ${added} to your cart. Unavailable: ${skipped.join(', ')}.`, 'error', 6000);
    else toast(`Added ${added} coffee${added === 1 ? '' : 's'} to your cart`, 'success');
  }

  /* ============================================================
     NOTIFICATIONS (derived from the real status of each order)
  ============================================================ */
  const seenKey = () => `misrak_notif_seen_${S.userId}`;
  function seenMap() { try { return JSON.parse(localStorage.getItem(seenKey()) || '{}') || {}; } catch (e) { return {}; } }
  const sig = (o) => `${o.status}|${o.updated_at || o.created_at}`;
  const isUnread = (o, seen) => seen[o.id] !== sig(o);

  function markRead(orderId) {
    const o = S.orders.find((x) => x.id === orderId); if (!o) return;
    const seen = seenMap(); if (seen[o.id] === sig(o)) return;
    seen[o.id] = sig(o);
    try { localStorage.setItem(seenKey(), JSON.stringify(seen)); } catch (e) { /* ignore */ }
    renderNotifications(); renderBadges();
  }
  function markAllRead() {
    const seen = {}; S.orders.forEach((o) => { seen[o.id] = sig(o); });
    try { localStorage.setItem(seenKey(), JSON.stringify(seen)); } catch (e) { /* ignore */ }
    renderNotifications(); renderBadges();
  }

  function notifList() {
    const t = (o) => dateOf(o.updated_at || o.created_at)?.getTime() || 0;
    return S.orders.slice().sort((a, b) => t(b) - t(a));
  }
  const notifRow = (o, seen) => `
    <button type="button" class="ad-notif ${isUnread(o, seen) ? 'is-unread' : ''}" data-notif="${o.id}">
      <span class="ad-notif__icon ad-notif__icon--${esc(o.status)}"><i class="fa-solid ${NOTE_ICON[o.status] || 'fa-bell'}" aria-hidden="true"></i></span>
      <span class="ad-notif__text"><strong>${esc(o.order_number)} · ${esc(LABEL[o.status] || o.status)}</strong><span>${esc(NOTE[o.status] || '')}</span></span>
      <time class="ad-notif__time">${esc(ago(o.updated_at || o.created_at))}</time>
    </button>`;

  function renderNotifications() {
    const box = $('#adNotifs'), dash = $('#adDashNotifs'), btn = $('#adNotifRead');
    if (S.ordersState !== 'ready') {
      const html = S.ordersState === 'error' ? errorBox('Could not load updates', 'data-retry="orders"') : skeleton(3);
      box.innerHTML = html; dash.innerHTML = html; btn.hidden = true; return;
    }
    const list = notifList(), seen = seenMap();
    if (!list.length) {
      const e = empty('fa-bell', 'No updates yet', 'Order status updates will show up here.');
      box.innerHTML = e; dash.innerHTML = e; btn.hidden = true; return;
    }
    box.innerHTML = list.map((o) => notifRow(o, seen)).join('');
    dash.innerHTML = `<div class="ad-notifs ad-notifs--compact">${list.slice(0, 3).map((o) => notifRow(o, seen)).join('')}</div>`;
    btn.hidden = !list.some((o) => isUnread(o, seen));
  }

  function renderBadges() {
    const seen = seenMap();
    const unread = S.ordersState === 'ready' ? S.orders.filter((o) => isUnread(o, seen)).length : 0;
    const n = $('#adBadgeNotif'); n.hidden = !unread; n.textContent = unread > 99 ? '99+' : unread;
    const w = $('#adBadgeWishlist'); w.hidden = !(S.wishState === 'ready' && S.wish.length); w.textContent = S.wish.length;
    // mirror unread count in the heading of the dashboard hero
    const sub = $('#adHeroSub');
    if (S.ordersState === 'ready') {
      const act = S.orders.filter((o) => ACTIVE.includes(o.status)).length;
      sub.textContent = act ? `You have ${act} active order${act === 1 ? '' : 's'}${unread ? ` and ${unread} new update${unread === 1 ? '' : 's'}` : ''}.`
        : S.orders.length ? 'All your orders are up to date.' : 'Place your first order to see it tracked here.';
    }
  }

  /* ============================================================
     PROFILE
  ============================================================ */
  const F = { name: 'adfName', email: 'adfEmail', phone: 'adfPhone', company: 'adfCompany', street: 'adfStreet', city: 'adfCity', postal_code: 'adfPostal', country: 'adfCountry' };
  function fillProfileForm() {
    const u = S.user; if (!u) return;
    Object.entries(F).forEach(([k, id]) => { const el = document.getElementById(id); if (el) el.value = u[k] ?? ''; });
    const c = completeness();
    $('#adMeterPct').textContent = c.pct + '%';
    $('#adMeterBar').style.width = c.pct + '%';
    $('#adMeterHint').textContent = c.missing.length ? `Add your ${c.missing.slice(0, 3).join(', ')}${c.missing.length > 3 ? '…' : ''} to speed up checkout.` : 'Your details are complete.';
  }

  function setMsg(el, text, kind) { el.textContent = text || ''; el.className = 'ad-formmsg' + (kind ? ' is-' + kind : ''); }

  async function saveProfile(e) {
    e.preventDefault();
    const msg = $('#adProfileMsg'), btn = $('#adProfileSave');
    const v = (k) => document.getElementById(F[k]).value.trim();
    if (!v('name')) { setMsg(msg, 'Please enter your name.', 'error'); document.getElementById(F.name).focus(); return; }
    if (v('phone') && !/^[+()\d][\d\s().+-]{5,}$/.test(v('phone'))) { setMsg(msg, 'Please enter a valid phone number.', 'error'); document.getElementById(F.phone).focus(); return; }
    const body = { name: v('name'), phone: v('phone'), company: v('company'), street: v('street'), city: v('city'), postal_code: v('postal_code'), country: v('country') };
    btn.disabled = true; setMsg(msg, 'Saving…');
    try {
      const data = await api('/customers/profile', { method: 'PUT', body: JSON.stringify(body) });
      applyUser(data.data);
      setMsg(msg, 'Profile saved.', 'ok');
      toast('Profile updated', 'success');
    } catch (err) {
      setMsg(msg, err.message, 'error');
    } finally { btn.disabled = false; }
  }

  // push a fresh customer record into app.js state + repaint
  function applyUser(u) {
    currentUser = u;                   // app.js global
    S.user = u;
    if (typeof prefillCheckoutForm === 'function') prefillCheckoutForm();
    if (typeof updateAuthUI === 'function') updateAuthUI();   // refreshes navbar name; fires auth:changed
    paintUser();
  }

  /* ============================================================
     SETTINGS
  ============================================================ */
  function renderSettings() {
    const u = S.user; if (!u) return;
    $('#adsName').textContent = u.name || '—';
    $('#adsEmail').textContent = u.email || '—';
    $('#adsSince').textContent = memberSince();
    const addr = addressLines(u);
    $('#adsSaved').innerHTML = `
      <div class="ad-saved">
        <div><span>Phone</span><strong>${u.phone ? esc(u.phone) : '<em>Not set</em>'}</strong></div>
        <div><span>Company</span><strong>${u.company ? esc(u.company) : '<em>Not set</em>'}</strong></div>
        <div class="ad-saved__wide"><span>Shipping address</span><strong>${addr.length ? esc(addr.join(', ')) : '<em>Not set</em>'}</strong></div>
      </div>`;
    $('#adsClear').disabled = !addr.length;
    syncThemeIcon();
  }

  async function clearAddress() {
    if (!window.confirm('Remove your saved shipping address? Your orders are not affected.')) return;
    try {
      const data = await api('/customers/profile', { method: 'PUT', body: JSON.stringify({ street: '', city: '', postal_code: '', country: '' }) });
      // the checkout form was prefilled from the old address — blank those fields too
      ['customerStreet', 'customerCity', 'customerPostal', 'customerCountry'].forEach((id) => { const el = document.getElementById(id); if (el) el.value = ''; });
      applyUser(data.data);
      toast('Saved address removed', 'success');
    } catch (err) { toast(err.message, 'error'); }
  }

  async function changePassword(e) {
    e.preventDefault();
    const msg = $('#adPassMsg'), btn = $('#adPassSave');
    const cur = $('#adpCur').value, nw = $('#adpNew').value, con = $('#adpCon').value;
    if (!cur) return setMsg(msg, 'Enter your current password.', 'error');
    if (nw.length < 8) return setMsg(msg, 'New password must be at least 8 characters.', 'error');
    if (nw === cur) return setMsg(msg, 'New password must be different from your current one.', 'error');
    if (nw !== con) return setMsg(msg, 'The new passwords do not match.', 'error');
    btn.disabled = true; setMsg(msg, 'Updating…');
    try {
      await api('/customers/auth/password', { method: 'PUT', body: JSON.stringify({ currentPassword: cur, newPassword: nw }) });
      $('#adPassForm').reset();
      setMsg(msg, 'Password updated. Use it the next time you log in.', 'ok');
      toast('Password updated', 'success');
    } catch (err) {
      setMsg(msg, err.message, 'error');
    } finally { btn.disabled = false; }
  }

  function syncThemeIcon() {
    const light = document.documentElement.getAttribute('data-theme') === 'light';
    $('#adThemeBtn').innerHTML = `<i class="fa-solid ${light ? 'fa-sun' : 'fa-moon'}"></i>`;
  }

  /* ============================================================
     EVENTS
  ============================================================ */
  function bind() {
    $('#adNav').addEventListener('click', (e) => {
      const b = e.target.closest('.ad-nav__item[data-view]'); if (b) go(b.dataset.view);
    });
    $('#adLogout').addEventListener('click', () => handleLogout());
    $('#adsLogout').addEventListener('click', () => handleLogout());

    root.addEventListener('click', (e) => {
      const t = e.target;
      let el;
      if ((el = t.closest('[data-go]'))) return go(el.dataset.go);
      if ((el = t.closest('[data-reorder]'))) return reorder(el.dataset.reorder, el);
      if ((el = t.closest('[data-open]'))) return openDrawer(el.dataset.open, el);
      if ((el = t.closest('[data-notif]'))) return openDrawer(el.dataset.notif, el);
      if ((el = t.closest('[data-wadd]'))) return wishAdd(el.dataset.wadd);
      if ((el = t.closest('[data-wremove]'))) return wishRemove(el.dataset.wremove, el);
      if ((el = t.closest('[data-retry]'))) return el.dataset.retry === 'wish' ? loadWishlist() : loadOrders();
      if ((el = t.closest('[data-retry-order]'))) return openDrawer(el.dataset.retryOrder, S.lastFocus);
      if ((el = t.closest('[data-eye]'))) {
        const input = document.getElementById(el.dataset.eye); const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        el.innerHTML = `<i class="fa-solid ${show ? 'fa-eye-slash' : 'fa-eye'}"></i>`;
        return el.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      }
      if ((el = t.closest('.ad-chip'))) { S.f.status = el.dataset.status; S.shown = PAGE; return renderOrders(); }
      if (t.closest('#adMore')) { S.shown += PAGE; return renderOrders(); }
      if (t.closest('#adClearFilters')) {
        S.f = { q: '', status: 'all', range: 'all', sort: 'new' }; S.shown = PAGE;
        $('#adOrderSearch').value = ''; $('#adOrderRange').value = 'all'; $('#adOrderSort').value = 'new';
        return renderOrders();
      }
    });

    let st;
    $('#adOrderSearch').addEventListener('input', (e) => { clearTimeout(st); st = setTimeout(() => { S.f.q = e.target.value; S.shown = PAGE; renderOrders(); }, 150); });
    $('#adOrderRange').addEventListener('change', (e) => { S.f.range = e.target.value; S.shown = PAGE; renderOrders(); });
    $('#adOrderSort').addEventListener('change', (e) => { S.f.sort = e.target.value; renderOrders(); });

    $('#adOverlay').addEventListener('click', closeDrawer);
    $('#adDrawerClose').addEventListener('click', closeDrawer);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeDrawer();
      if (e.key === 'Tab' && $('#adDrawer').classList.contains('is-open')) {   // keep focus inside the drawer
        const f = $$('a[href], button:not([disabled]), input, select, [tabindex]:not([tabindex="-1"])', $('#adDrawer')).filter((n) => n.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === $('#adDrawer'))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    $('#adWishAll').addEventListener('click', wishAddAll);
    $('#adNotifRead').addEventListener('click', markAllRead);
    $('#adProfileForm').addEventListener('submit', saveProfile);
    $('#adProfileReset').addEventListener('click', () => { fillProfileForm(); setMsg($('#adProfileMsg'), ''); });
    $('#adPassForm').addEventListener('submit', changePassword);
    $('#adsClear').addEventListener('click', clearAddress);
    $('#adAvatarInput').addEventListener('change', onAvatarPicked);
    $('#adAvatarRemove').addEventListener('click', removeAvatar);
    $('#adThemeBtn').addEventListener('click', () => { if (typeof toggleTheme === 'function') toggleTheme(); syncThemeIcon(); });
    document.getElementById('themeToggle')?.addEventListener('click', () => setTimeout(syncThemeIcon, 0));

    window.addEventListener('hashchange', () => { const v = hashView(); if (v && S.user) go(v, { push: false }); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && S.user) loadOrders({ silent: true }); });
  }

  /* ============================================================
     AUTH LIFECYCLE
  ============================================================ */
  function reset() {
    S.user = null; S.userId = null; S.orders = []; S.wish = []; S.details.clear();
    S.ordersState = 'idle'; S.wishState = 'idle';
    S.f = { q: '', status: 'all', range: 'all', sort: 'new' }; S.shown = PAGE;
    clearInterval(S.poll); S.poll = null;
    closeDrawer();
    applyAvatars();                       // restores the navbar letter
    const nav = document.getElementById('navAccountAvatar');
    if (nav) { nav.classList.remove('has-photo'); nav.style.backgroundImage = ''; }
  }

  function onAuth() {
    const u = (typeof currentUser !== 'undefined') ? currentUser : null;
    if (!u) { if (S.user) reset(); return; }
    const isNewUser = S.userId !== u.id;
    S.user = u; S.userId = u.id;
    paintUser();
    if (isNewUser) {
      go(hashView() || 'dashboard', { push: false });
      loadOrders(); loadWishlist();
      clearInterval(S.poll);
      S.poll = setInterval(() => { if (!document.hidden) loadOrders({ silent: true }); }, 60000);
    }
  }

  bind();
  document.addEventListener('auth:changed', onAuth);
  onAuth();   // covers the case where the session was already resolved before this script ran
})();

