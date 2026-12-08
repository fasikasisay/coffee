/* =========================================================
   MISRAK COFFEE — HOMEPAGE (home.js)
   Presentation layer for the redesigned homepage. It does NOT
   talk to the backend itself for products: app.js already loads
   the catalogue (GET /products) and announces it with the
   `products:loaded` event, so there is a single source of truth
   and a single request. Cart, wishlist and auth stay in app.js.
========================================================= */
(function () {
  'use strict';

  document.documentElement.classList.add('hp-js');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

  /* ── Scroll reveal ─────────────────────────────────── */
  const revealIO = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries, io) => {
        entries.forEach((e) => {
          if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })
    : null;

  function observeReveal(scope = document) {
    $$('.hp-reveal:not(.is-in)', scope).forEach((el) => {
      if (el.dataset.d) el.style.setProperty('--d', el.dataset.d + 's');
      if (revealIO && !reduceMotion) revealIO.observe(el); else el.classList.add('is-in');
    });
  }

  // Cards that app.js renders after this script has run (catalogue, services) still get revealed
  if ('MutationObserver' in window) {
    let queued = false;
    new MutationObserver(() => {
      if (queued) return; queued = true;
      requestAnimationFrame(() => { queued = false; observeReveal(); });
    }).observe(document.body, { childList: true, subtree: true });
  }

  /* ── Editable content (home-content.json) ──────────── */
  // Pinned featured products, achievements and testimonials live in a plain JSON file so the
  // owner can edit them without touching code. Nothing is invented: empty = section hidden.
  let content = { featuredProductIds: [], achievements: [], testimonials: [] };
  const contentReady = fetch('home-content.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
    .then((j) => {
      if (j && typeof j === 'object') {
        ['featuredProductIds', 'achievements', 'testimonials'].forEach((k) => {
          if (Array.isArray(j[k])) content[k] = j[k];
        });
      }
    });

  /* ── Static knowledge: the growing regions we showcase ─ */
  // `key` is matched (case-insensitively) against each product's `region` from the API.
  const ORIGINS = ['yirgacheffe', 'sidama', 'harar'];

  /* ── Catalogue hand-off from app.js ────────────────── */
  let products = null;           // null until app.js has loaded the catalogue
  let customerReady = false;

  document.addEventListener('products:loaded', (e) => { products = e.detail || []; onCatalogue(); });
  document.addEventListener('products:error',  ()  => { products = [];             onCatalogue(true); });
  document.addEventListener('customer:ready',  ()  => { customerReady = true; syncHearts(); });
  // app.js may already have finished before this script ran
  if (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS) && PRODUCTS.length) {
    products = PRODUCTS; Promise.resolve().then(() => onCatalogue());
  }

  function onCatalogue(failed) {
    contentReady.then(() => {
      renderFeatured(failed);
      initCatalogue(failed);
      renderOriginCounts();
      renderStats(failed);
      syncHearts();
    });
  }

  /* ── Featured coffees ──────────────────────────────── */
  const CATEGORY_LABEL = { 'green-beans': 'Green Beans', roasted: 'Roasted', specialty: 'Specialty', blend: 'Blend' };
  const FALLBACK_DESC = {
    'green-beans': 'Export-grade Ethiopian green coffee beans.',
    roasted: 'Freshly roasted Ethiopian coffee, ready to brew.',
    specialty: 'Specialty-grade Ethiopian coffee.',
    blend: 'Ethiopian coffee blend for commercial supply.',
  };

  // Which products are "featured": your pins first (home-content.json → featuredProductIds), then
  // one coffee from each showcased growing region, then a ready-roasted option, up to 4 cards.
  function pickFeatured(list) {
    const avail = list.filter((p) => p.isAvailable !== false);
    const out = [];
    const add = (p) => { if (p && !out.includes(p)) out.push(p); };
    const byId = new Map(avail.map((p) => [Number(p.id), p]));
    content.featuredProductIds.forEach((id) => add(byId.get(Number(id))));
    if (out.length >= 4) return out.slice(0, 8);
    ORIGINS.forEach((key) => add(avail.find((p) => new RegExp(key, 'i').test(p.region || '') && !out.includes(p))));
    add(avail.find((p) => p.category === 'roasted' && !out.includes(p)));
    avail.forEach((p) => { if (out.length < 4) add(p); });
    return out.slice(0, Math.max(4, Math.min(out.length, 8)));
  }

  function cardHTML(p) {
    const img = typeof resolveProductImage === 'function' ? resolveProductImage(p) : p.image;
    const origin = [p.region, cap(p.process), p.grade && p.grade !== 'None' ? p.grade : null].filter(Boolean).join(' · ');
    const price = Number(p.pricePerKg || 0).toFixed(2);
    const out = p.isAvailable === false || Number(p.stock) <= 0;
    const low = !out && Number(p.lowStockThreshold) > 0 && Number(p.stock) <= Number(p.lowStockThreshold);
    const desc = p.description || FALLBACK_DESC[p.category] || '';
    return `
      <article class="fc hp-reveal">
        <div class="fc__media">
          <img src="${esc(img)}" alt="${esc(p.name)}" loading="lazy" decoding="async"
               onerror="this.onerror=null;this.src='images/greencoffeebeans.webp'">
          <span class="fc__tag">${esc(CATEGORY_LABEL[p.category] || cap(p.category))}</span>
          <button type="button" class="wishlist-btn fc__wish" data-id="${esc(p.id)}"
                  aria-label="Add ${esc(p.name)} to wishlist"><i class="fa-solid fa-heart"></i></button>
        </div>
        <div class="fc__body">
          <div class="fc__meta">
            <span class="fc__origin">${esc(origin)}</span>
            ${low ? '<span class="fc__flag">Limited stock</span>' : ''}
          </div>
          <h3 class="fc__name">${esc(p.name)}</h3>
          <p class="fc__desc">${esc(desc)}</p>
          <div class="fc__foot">
            <div class="fc__price"><strong>$${price}</strong><span>/ kg</span>
              <small>Min. order ${esc(p.minOrderKg || 1)} kg</small></div>
            <button type="button" class="menu-item__add fc__add" data-id="${esc(p.id)}" ${out ? 'disabled' : ''}>
              ${out ? 'Out of stock' : 'Add to Cart'}</button>
          </div>
        </div>
      </article>`;
  }

  function renderFeatured(failed) {
    const grid = $('#featuredGrid');
    if (!grid) return;
    const picks = failed || !products ? [] : pickFeatured(products);
    if (!picks.length) {
      grid.removeAttribute('aria-busy');
      grid.innerHTML = `<p class="hp-state">${failed
        ? 'We could not load our coffees right now. Please refresh the page or try again shortly.'
        : 'New harvest coffees are coming soon.'}</p>`;
      return;
    }
    grid.innerHTML = picks.map(cardHTML).join('');
    grid.removeAttribute('aria-busy');
    $$('.fc__wish', grid).forEach((btn) => btn.addEventListener('click', () => {
      if (typeof toggleWishlist === 'function') toggleWishlist(Number(btn.dataset.id), btn);
    }));
    observeReveal(grid);
  }

  /* wishlist hearts on this page reflect what the signed-in customer actually saved */
  async function syncHearts() {
    if (!customerReady || !products || typeof currentUser === 'undefined' || !currentUser) return;
    try {
      const res = await fetch(`${API_BASE}/customers/wishlist`, { credentials: 'include' });
      if (!res.ok) return;
      const json = await res.json();
      const ids = new Set((json.data || []).map((w) => Number(w.productId ?? w.product_id ?? w.id)));
      $$('.wishlist-btn[data-id]').forEach((b) => b.classList.toggle('active', ids.has(Number(b.dataset.id))));
    } catch (_) { /* hearts simply stay un-filled */ }
  }

  /* ── Origins: live availability + jump to that region's coffee ── */
  function renderOriginCounts() {
    $$('.oc').forEach((card) => {
      const key = card.dataset.region;
      const badge = $('.oc__badge', card);
      const link = $('.oc__link', card);
      const matches = (products || []).filter((p) => p.isAvailable !== false && new RegExp(key, 'i').test(p.region || ''));
      if (badge) {
        badge.innerHTML = matches.length
          ? `<i class="fa-solid fa-circle-check"></i> ${matches.length} coffee${matches.length > 1 ? 's' : ''} available`
          : '';
      }
      if (link) {
        link.onclick = () => {
          setCatalogueQuery(key);   // narrow "All Our Coffees" to that region; the #menu anchor does the scrolling
        };
      }
    });
  }

  /* ── "All Our Coffees": filter chips, search and sort ── */
  // app.js renders the cards; this only shows/hides/reorders them, so cart + wishlist stay untouched.
  const cat = { cat: 'all', q: '', sort: 'default' };
  let catWired = false;

  function applyCatalogue() {
    const grid = $('#menuGrid');
    if (!grid) return;
    const cards = $$('.cat-card', grid);
    if (!cards.length) return;
    const q = cat.q.trim().toLowerCase();
    const sorted = cards.slice();
    const num = (c) => Number(c.dataset.price) || 0;
    if (cat.sort === 'price-asc') sorted.sort((a, b) => num(a) - num(b));
    else if (cat.sort === 'price-desc') sorted.sort((a, b) => num(b) - num(a));
    else if (cat.sort === 'name') sorted.sort((a, b) => a.dataset.name.localeCompare(b.dataset.name));
    const rank = new Map(sorted.map((c, i) => [c, i]));
    let shown = 0;
    cards.forEach((c) => {
      const ok = (cat.cat === 'all' || c.dataset.cat === cat.cat) && (!q || c.dataset.search.includes(q));
      c.hidden = !ok;
      c.style.order = rank.get(c);
      if (ok) shown++;
    });
    const count = $('#catCount');
    if (count) count.textContent = `Showing ${shown} of ${cards.length} coffee${cards.length === 1 ? '' : 's'}`;
    const empty = $('#catEmpty');
    if (empty) empty.hidden = shown !== 0;
    $$('.cat-chip').forEach((b) => {
      const on = b.dataset.cat === cat.cat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function setCatalogueQuery(text) {
    cat.q = text || ''; cat.cat = 'all';
    const input = $('#catSearch'); if (input) input.value = cat.q;
    applyCatalogue();
  }

  function initCatalogue(failed) {
    const grid = $('#menuGrid');
    if (!grid) return;
    const cards = $$('.cat-card', grid);
    if (failed || !cards.length) {
      const bar = $('.cat-bar'); if (bar) bar.hidden = true;
      return;
    }
    $$('.cat-chip').forEach((b) => {
      const n = b.dataset.cat === 'all' ? cards.length : cards.filter((c) => c.dataset.cat === b.dataset.cat).length;
      const badge = $('.cat-chip__n', b); if (badge) badge.textContent = n;
      b.hidden = b.dataset.cat !== 'all' && n === 0;
    });
    if (!catWired) {
      catWired = true;
      $$('.cat-chip').forEach((b) => b.addEventListener('click', () => { cat.cat = b.dataset.cat; applyCatalogue(); }));
      const input = $('#catSearch');
      if (input) input.addEventListener('input', () => { cat.q = input.value; applyCatalogue(); });
      const sort = $('#catSort');
      if (sort) sort.addEventListener('change', () => { cat.sort = sort.value; applyCatalogue(); });
      const reset = $('#catReset');
      if (reset) reset.addEventListener('click', () => {
        cat.cat = 'all'; cat.q = ''; cat.sort = 'default';
        if (input) input.value = ''; if (sort) sort.value = 'default';
        applyCatalogue();
      });
    }
    applyCatalogue();
  }

  /* ── Statistics (live from the catalogue) + optional achievements ── */
  const statTargets = new Map();   // element -> { to, suffix, prefix }
  let statsVisible = false;

  function setStat(key, value, opts = {}) {
    const el = $(`[data-stat="${key}"] .stat__num`);
    if (!el) return;
    statTargets.set(el, { to: value, ...opts });
    if (statsVisible) runCount(el);
  }

  function runCount(el) {
    const t = statTargets.get(el);
    if (!t) return;
    const fmt = (n) => `${t.prefix || ''}${Math.round(n).toLocaleString('en-US')}${t.suffix || ''}`;
    if (reduceMotion || t.to <= 1) { el.textContent = fmt(t.to); return; }
    const start = performance.now(), dur = 1400;
    (function tick(now) {
      const p = Math.min((now - start) / dur, 1);
      el.textContent = fmt(t.to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    })(start);
  }

  function renderStats(failed) {
    const band = $('#hpStats');
    if (!band) return;
    const list = failed || !products ? [] : products.filter((p) => p.isAvailable !== false);
    const live = $('#statLive');
    if (live) {
      if (!list.length) live.hidden = true;
      else {
        live.hidden = false;
        const regions = ORIGINS.filter((k) => list.some((p) => new RegExp(k, 'i').test(p.region || '')));
        const ethiopian = list.filter((p) => /ethiopia/i.test(p.origin || 'Ethiopia')).length;
        const minKg = Math.min(...list.map((p) => Number(p.minOrderKg) || 1));
        setStat('products', list.length);
        setStat('regions', regions.length);
        setStat('origin', Math.round((ethiopian / list.length) * 100), { suffix: '%' });
        setStat('minorder', minKg, { suffix: ' kg' });
      }
    }
    // achievements are only shown when the owner has supplied real figures
    const ach = $('#statAchievements');
    if (ach) {
      const items = content.achievements.filter((a) => a && a.label && a.value !== undefined);
      ach.hidden = !items.length;
      if (items.length) {
        $('.stat-grid', ach).innerHTML = items.map((a, i) => `
          <div class="stat" data-stat="ach${i}">
            <span class="stat__num">0</span>
            <div class="stat__label">${esc(a.label)}</div>
            ${a.hint ? `<div class="stat__hint">${esc(a.hint)}</div>` : ''}
          </div>`).join('');
        items.forEach((a, i) => {
          const n = Number(a.value);
          if (Number.isFinite(n)) setStat('ach' + i, n, { suffix: a.suffix || '', prefix: a.prefix || '' });
          else $(`[data-stat="ach${i}"] .stat__num`).textContent = String(a.value);
        });
      }
    }
    band.hidden = !((live && !live.hidden) || (ach && !ach.hidden));
  }

  const statsBand = $('#hpStats');
  if (statsBand && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries, io) => {
      if (entries.some((e) => e.isIntersecting)) {
        statsVisible = true; io.disconnect();
        statTargets.forEach((_, el) => runCount(el));
      }
    }, { threshold: 0.25 }).observe(statsBand);
  } else { statsVisible = true; }

  /* ── Testimonials (real quotes only, from home-content.json) ── */
  function renderTestimonials() {
    const sec = $('#hpTestimonials');
    if (!sec) return;
    const items = content.testimonials.filter((t) => t && t.quote && t.name);
    sec.hidden = !items.length;
    if (!items.length) return;
    const stars = (n) => {
      n = Math.max(0, Math.min(5, Math.round(Number(n) || 0)));
      return n ? `<div class="tm__stars" aria-label="${n} out of 5 stars">${'<i class="fa-solid fa-star"></i>'.repeat(n)}</div>` : '';
    };
    $('#tmTrack').innerHTML = items.map((t) => `
      <figure class="tm">
        ${stars(t.rating)}
        <blockquote>${esc(t.quote)}</blockquote>
        <figcaption class="tm__who">
          <span class="tm__avatar" aria-hidden="true">${esc(t.name.trim().charAt(0).toUpperCase())}</span>
          <span><span class="tm__name">${esc(t.name)}</span><br>
          <span class="tm__role">${esc([t.role, t.company, t.country].filter(Boolean).join(' · '))}</span></span>
        </figcaption>
      </figure>`).join('');
    const nav = $('.tm-nav', sec);
    if (nav) nav.hidden = items.length < 2;
  }
  contentReady.then(() => { renderTestimonials(); renderStats(!products); });

  $$('[data-tm]').forEach((btn) => btn.addEventListener('click', () => {
    const track = $('#tmTrack');
    if (track) track.scrollBy({ left: Number(btn.dataset.tm) * Math.min(440, track.clientWidth * 0.86), behavior: 'smooth' });
  }));

  observeReveal();
})();
