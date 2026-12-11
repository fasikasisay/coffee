'use strict';

/* ============================================================
   CONFIG
============================================================ */

const API_HOST = window.location.hostname === '127.0.0.1'
  ? '127.0.0.1'
  : 'localhost';

const API_BASE = `http://${API_HOST}:5001/api/v1`;

const STORAGE_KEYS = {
  CART: 'misrak_cart',
  THEME: 'misrak_theme',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;


/* ============================================================
   SERVICES DATA
============================================================ */

const SERVICES = [
  {
    serviceKey: 'svc-export-packaging',
    name: 'Coffee Export Packaging',
    price: 120.00,
    desc: 'Professional export packaging with international shipping standards.',
    image: 'images/packeage.jpg',
    icon: 'fa-box-open',
    features: ['Export-grade bags and cartons', 'Suited to international shipping', 'Clear labelling for each lot'],
  },
  {
    serviceKey: 'svc-cleaning-sorting',
    name: 'Coffee Cleaning & Sorting',
    price: 95.00,
    desc: 'Advanced defect sorting and grading services.',
    image: 'images/coffee-beans-after-cleaning.jpg',
    icon: 'fa-filter',
    features: ['Defect removal and sorting', 'Grading to your specification', 'Cleaner, more consistent lots'],
  },
  {
    serviceKey: 'svc-private-label-roasting',
    name: 'Private Label Roasting',
    price: 180.00,
    desc: 'Custom roasting and branding solutions for cafés and coffee brands.',
    image: 'images/how-to-roast-coffee.jpg',
    icon: 'fa-fire-flame-curved',
    features: ['Roast profile to your taste', 'Your own brand on the pack', 'Ideal for cafés and new brands'],
  },
  {
    serviceKey: 'svc-international-export',
    name: 'International Export Service',
    price: 250.00,
    desc: 'End-to-end export logistics and shipment handling.',
    image: 'images/Exports-1mer3rn.jpg',
    icon: 'fa-earth-africa',
    features: ['Shipment handling start to finish', 'Export logistics support', 'One team for the whole process'],
  },
];

const SERVICE_MAP = new Map(
  SERVICES.map(service => [service.serviceKey, service])
);


/* ============================================================
   LIVE PRODUCTS FROM BACKEND
============================================================ */

let PRODUCTS = [];

let PRODUCT_MAP = new Map();


/* ============================================================
   HELPERS
============================================================ */

function escapeHTML(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}


function resolveProductImage(product) {

  // Keep all your existing product images
  const imageMap = {
    'Yirgacheffe Grade 1':
      'images/greencoffeebeans.webp',

    'Sidama Natural Export':
      'images/green-coffee-beans-01.jpg',

    'Harar Longberry':
      'images/Raw-Green-Unprocessed-Coffee-Beans-Whole-5.jpg',

    'Dark Roast Espresso Blend':
      'images/rosted.jpg',

    'Premium Filter Roast':
      'images/rosted2.webp',

    'Bulk Commercial Supply':
      'images/large package.webp',

    'Washed Process Beans':
      'images/cleaning coffe.jpg',

    'Natural Process Beans':
      'images/high-angle-view-beans.jpg'
  };

  // Original products keep their existing images
  if (imageMap[product.name]) {
    return imageMap[product.name];
  }

  // No image
  if (!product.image || typeof product.image !== 'string') {
    return 'images/greencoffeebeans.webp';
  }

  const image = product.image.trim();

  if (!image) {
    return 'images/greencoffeebeans.webp';
  }

  
  // Full external URL
  if (image.startsWith('http://') || image.startsWith('https://')) {
    return image;
  }

  // Uploaded backend image
  if (image.startsWith('/uploads/')) {
    const backendUrl = API_BASE.replace('/api/v1', '');
    console.log('Product image:', product.image);
console.log('Final image URL:', `${backendUrl}${image}`);
    return `${backendUrl}${image}`;
  }

  return image;
}
function withImageFallback(img) {
  img.addEventListener(
    'error',
    () => {
      img.src = 'images/greencoffeebeans.webp';
    },
    { once: true }
  );
}


/* SECTION 1 — THEME SYSTEM */

const themeToggleBtn = document.getElementById('themeToggle');


function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);

  localStorage.setItem(
    STORAGE_KEYS.THEME,
    theme
  );

  if (themeToggleBtn) {
    themeToggleBtn.setAttribute(
      'aria-label',
      `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`
    );
  }
}


function toggleTheme() {
  const current =
    document.documentElement.getAttribute('data-theme') || 'dark';

  applyTheme(
    current === 'dark' ? 'light' : 'dark'
  );
}


function initTheme() {
  const saved =
    localStorage.getItem(STORAGE_KEYS.THEME);

  applyTheme(saved || 'dark');
}


if (themeToggleBtn) {
  themeToggleBtn.addEventListener(
    'click',
    toggleTheme
  );
}

initTheme();

/* SECTION 2 — NAVBAR */

const navbar = document.getElementById('navbar');
const navLinks = document.querySelectorAll('.nav-link');
const allSections = document.querySelectorAll('section[id]');
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');


function handleNavScroll() {
  if (!navbar) return;

  navbar.classList.toggle(
    'scrolled',
    window.scrollY > 60
  );
}


function updateActiveLink() {
  let current = '';

  allSections.forEach(section => {
    if (
      window.scrollY >=
      section.offsetTop - 130
    ) {
      current = section.getAttribute('id');
    }
  });

  navLinks.forEach(link => {
    link.classList.toggle(
      'active',
      link.getAttribute('href') === `#${current}`
    );
  });
}


window.addEventListener(
  'scroll',
  () => {
    handleNavScroll();
    updateActiveLink();
  },
  { passive: true }
);


if (hamburger && mobileMenu) {
  hamburger.addEventListener('click', () => {
    const isOpen =
      mobileMenu.classList.toggle('open');

    hamburger.classList.toggle(
      'open',
      isOpen
    );

    hamburger.setAttribute(
      'aria-expanded',
      String(isOpen)
    );
  });
}


document
  .querySelectorAll('.mobile-nav-link')
  .forEach(link => {

    link.addEventListener('click', () => {
      if (mobileMenu) {
        mobileMenu.classList.remove('open');
      }

      if (hamburger) {
        hamburger.classList.remove('open');

        hamburger.setAttribute(
          'aria-expanded',
          'false'
        );
      }
    });

  });


/* SECTION 3 — CART */

let cart = [];


const cartDrawer =
  document.getElementById('cartDrawer');

const cartOverlay =
  document.getElementById('cartOverlay');

const cartToggleBtn =
  document.getElementById('cartToggle');

const closeCartBtn =
  document.getElementById('closeCart');

const continueShoppingBtn =
  document.getElementById('continueShopping');

const cartItemsEl =
  document.getElementById('cartItems');

const cartBadge =
  document.getElementById('cartBadge');

const cartCount =
  document.getElementById('cartCount');

const cartTotalAmountEl =
  document.getElementById('cartTotalAmount');

const checkoutBtn =
  document.getElementById('checkoutBtn');


function saveCart() {
  localStorage.setItem(
    STORAGE_KEYS.CART,
    JSON.stringify(cart)
  );
}


function loadCart() {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEYS.CART);

    if (!raw) return;

    const parsed = JSON.parse(raw);

    if (Array.isArray(parsed)) {
      cart = parsed;
    }

  } catch (error) {
    console.error('Cart loading error:', error);

    cart = [];
  }
}


/* ADD PRODUCT TO CART */

function addProductToCart(id) {

  const product =
    PRODUCT_MAP.get(Number(id));

  if (!product) {
    showToast(
      'Product not found.',
      'error'
    );

    return;
  }


  const existing =
    cart.find(
      item =>
        Number(item.id) === Number(id)
    );


  if (existing) {

    existing.qty += 1;

  } else {

    cart.push({
      id: Number(product.id),
      name: product.name,
      price: Number(product.pricePerKg),
      qty: 1,
      image: resolveProductImage(product),
    });

  }


  saveCart();

  updateCartUI();

  bumpBadge();

  showToast(
    `${product.name} added to cart`,
    'success'
  );

  openCartDrawer();
}


function changeQty(id, delta) {

  const existing =
    cart.find(
      item =>
        Number(item.id) === Number(id)
    );

  if (!existing) return;

  existing.qty += delta;

  if (existing.qty < 1) {
    removeFromCart(id);
    return;
  }

  saveCart();

  updateCartUI();
}


function removeFromCart(id) {

  cart = cart.filter(
    item =>
      Number(item.id) !== Number(id)
  );

  saveCart();

  updateCartUI();
}


/* CART UI */

function updateCartUI() {

  if (
    !cartBadge ||
    !cartCount ||
    !cartTotalAmountEl ||
    !cartItemsEl
  ) {
    return;
  }


  const total =
    cart.reduce(
      (sum, item) =>
        sum +
        Number(item.price) *
        Number(item.qty),
      0
    );


  const itemCount =
    cart.reduce(
      (sum, item) =>
        sum + Number(item.qty),
      0
    );


  if (itemCount > 0) {

    cartBadge.textContent =
      itemCount > 99
        ? '99+'
        : String(itemCount);

    cartBadge.classList.add('visible');

    cartBadge.setAttribute(
      'aria-label',
      `${itemCount} items in cart`
    );

  } else {

    cartBadge.textContent = '0';

    cartBadge.classList.remove('visible');

    cartBadge.setAttribute(
      'aria-label',
      '0 items in cart'
    );
  }


  cartCount.textContent =
    `${itemCount} ${
      itemCount === 1
        ? 'item'
        : 'items'
    }`;


  cartTotalAmountEl.textContent =
    `$${total.toFixed(2)}`;


  if (cart.length === 0) {

    cartItemsEl.innerHTML = `
      <div class="cart-empty-state">
        <i
          class="fa-solid fa-bag-shopping"
          aria-hidden="true"
        ></i>

        <p>
          Your cart is empty.
          <br>
          Add something delicious!
        </p>
      </div>
    `;

    return;
  }


  cartItemsEl.innerHTML =
    cart.map(item => `

      <div
        class="cart-item"
        data-id="${item.id}"
      >

        <img
          class="cart-item__img"
          src="${escapeHTML(item.image)}"
          alt="${escapeHTML(item.name)}"
          loading="lazy"
        >

        <div class="cart-item__info">

          <p
            class="cart-item__name"
            title="${escapeHTML(item.name)}"
          >
            ${escapeHTML(item.name)}
          </p>

          <p class="cart-item__price">
            $${(
              Number(item.price) *
              Number(item.qty)
            ).toFixed(2)}
          </p>

        </div>


        <div class="cart-item__controls">

          <div
            class="qty-controls"
            aria-label="Quantity controls"
          >

            <button
              class="qty-btn"
              data-action="decrease"
              data-id="${item.id}"
              aria-label="Decrease quantity"
            >
              −
            </button>


            <span class="qty-value">
              ${item.qty}
            </span>


            <button
              class="qty-btn"
              data-action="increase"
              data-id="${item.id}"
              aria-label="Increase quantity"
            >
              +
            </button>

          </div>


          <button
            class="cart-item__remove"
            data-id="${item.id}"
            aria-label="Remove item"
          >
            <i
              class="fa-solid fa-trash-can"
              aria-hidden="true"
            ></i>
          </button>

        </div>

      </div>

    `).join('');


  cartItemsEl
    .querySelectorAll('.cart-item__img')
    .forEach(withImageFallback);


  cartItemsEl
    .querySelectorAll('.qty-btn')
    .forEach(btn => {

      btn.addEventListener('click', () => {

        const id =
          Number(btn.dataset.id);

        const delta =
          btn.dataset.action === 'increase'
            ? 1
            : -1;

        changeQty(id, delta);

      });

    });


  cartItemsEl
    .querySelectorAll('.cart-item__remove')
    .forEach(btn => {

      btn.addEventListener('click', () => {

        removeFromCart(
          Number(btn.dataset.id)
        );

      });

    });

}


function bumpBadge() {

  if (!cartBadge) return;

  cartBadge.classList.remove('bump');

  void cartBadge.offsetWidth;

  cartBadge.classList.add('bump');
}


/*  CART DRAWER */

function openCartDrawer() {

  if (!cartDrawer || !cartOverlay) return;

  cartDrawer.classList.add('open');

  cartDrawer.setAttribute(
    'aria-hidden',
    'false'
  );

  cartOverlay.classList.add('visible');

  cartOverlay.setAttribute(
    'aria-hidden',
    'false'
  );

  document.body.style.overflow = 'hidden';
}


function closeCartDrawer() {

  if (!cartDrawer || !cartOverlay) return;

  cartDrawer.classList.remove('open');

  cartDrawer.setAttribute(
    'aria-hidden',
    'true'
  );

  cartOverlay.classList.remove('visible');

  cartOverlay.setAttribute(
    'aria-hidden',
    'true'
  );

  document.body.style.overflow = '';
}


if (cartToggleBtn) {
  cartToggleBtn.addEventListener(
    'click',
    openCartDrawer
  );
}


if (closeCartBtn) {
  closeCartBtn.addEventListener(
    'click',
    closeCartDrawer
  );
}


if (cartOverlay) {
  cartOverlay.addEventListener(
    'click',
    closeCartDrawer
  );
}


if (continueShoppingBtn) {
  continueShoppingBtn.addEventListener(
    'click',
    closeCartDrawer
  );
}


loadCart();

updateCartUI();


/*  SECTION 4 — PRODUCT */

const menuGrid =
  document.getElementById('menuGrid');


/* The cart is saved in the browser, so a product renamed or repriced by the
   admin would otherwise keep its old name/price there. Refresh those lines
   from the live catalogue (the server always charges the current price). */
function syncCartWithCatalogue() {
  let changed = false;

  cart.forEach(item => {
    const product = PRODUCT_MAP.get(Number(item.id));
    if (!product) return;

    const price = Number(product.pricePerKg);

    if (item.price !== price || item.name !== product.name) {
      item.price = price;
      item.name = product.name;
      changed = true;
    }
  });

  if (changed) {
    saveCart();
    updateCartUI();
  }
}


async function fetchProducts() {

  // Pages without a product grid (e.g. account.html) still need the catalogue
  // for Reorder / Wishlist, so we no longer bail out here.

  try {

    if (menuGrid) {
      menuGrid.innerHTML = `
        <p class="empty-message">
          Loading products...
        </p>
      `;
    }


    const response =
      await fetch(
        `${API_BASE}/products?available=true`
      );


    const result =
      await response.json();


    if (!response.ok) {

      throw new Error(
        result.error ||
        result.message ||
        'Failed to load products.'
      );

    }


    PRODUCTS =
      Array.isArray(result.data)
        ? result.data
        : [];


    PRODUCT_MAP =
      new Map(
        PRODUCTS.map(product => [
          Number(product.id),
          product
        ])
      );

    syncCartWithCatalogue();

    renderProducts();

    // Homepage sections (home.js) build on this same catalogue: one request, one source of truth
    document.dispatchEvent(new CustomEvent('products:loaded', { detail: PRODUCTS }));


  } catch (error) {

    console.error(
      'Product loading error:',
      error
    );

    document.dispatchEvent(new CustomEvent('products:error'));


    if (menuGrid) {
      menuGrid.innerHTML = `
        <p class="empty-message">
          Failed to load products.
        </p>
      `;
    }

  }

}

function createProductHTML(product) {
  const available =
    product.isAvailable !== false;
  const buttonText =
    available
      ? 'Add To Cart'
      : 'Unavailable';
  return `
  <div class="product-slide">
    <img
        src="${escapeHTML(
          resolveProductImage(product)
        )}"
        alt="${escapeHTML(product.name)}"
        loading="lazy"
      >
      <div class="product-overlay">
      <h3>
          ${escapeHTML(product.name)}
        </h3>
        <p>
          $${Number(
            product.pricePerKg
          ).toFixed(2)}
        </p>
        <button
          class="menu-item__add"
          data-id="${product.id}"
          ${available ? '' : 'disabled'}
        >
          ${buttonText}
        </button>
        <button class="wishlist-btn" data-id="${product.id}" onclick="toggleWishlist(${product.id}, this)">
          <i class="fa-solid fa-heart"></i>
        </button>
      </div>

    </div>

  `;
}


/* Catalogue card used by the homepage "All Our Coffees" grid.
   (createProductHTML above is still used by the wishlist grid.) */
const CATALOGUE_LABELS = {
  'green-beans': 'Green Beans',
  roasted: 'Roasted',
  specialty: 'Specialty',
  blend: 'Blend',
};
const CATALOGUE_FALLBACK_DESC = {
  'green-beans': 'Export-grade Ethiopian green coffee beans.',
  roasted: 'Freshly roasted Ethiopian coffee, ready to brew.',
  specialty: 'Specialty-grade Ethiopian coffee.',
  blend: 'Ethiopian coffee blend for commercial supply.',
};

function createCatalogueCardHTML(product) {
  const out = product.isAvailable === false || Number(product.stock) <= 0;
  const low = !out && Number(product.lowStockThreshold) > 0 &&
    Number(product.stock) <= Number(product.lowStockThreshold);
  const process = product.process
    ? String(product.process).charAt(0).toUpperCase() + String(product.process).slice(1)
    : '';
  const origin = [
    product.region,
    process,
    product.grade && product.grade !== 'None' ? product.grade : null,
  ].filter(Boolean).join(' \u00B7 ');
  const desc = product.description || CATALOGUE_FALLBACK_DESC[product.category] || '';
  const price = Number(product.pricePerKg || 0);
  const search = [product.name, product.region, product.process, product.grade, product.category]
    .filter(Boolean).join(' ').toLowerCase();

  return `
    <article class="fc cat-card hp-reveal"
      data-cat="${escapeHTML(product.category || '')}"
      data-price="${price}"
      data-name="${escapeHTML(String(product.name || '').toLowerCase())}"
      data-search="${escapeHTML(search)}">
      <div class="fc__media">
        <img
          src="${escapeHTML(resolveProductImage(product))}"
          alt="${escapeHTML(product.name)}"
          loading="lazy"
          decoding="async"
        >
        <span class="fc__tag">${escapeHTML(CATALOGUE_LABELS[product.category] || product.category || '')}</span>
        <button type="button" class="wishlist-btn fc__wish" data-id="${product.id}"
          aria-label="Add ${escapeHTML(product.name)} to wishlist"
          onclick="toggleWishlist(${product.id}, this)">
          <i class="fa-solid fa-heart"></i>
        </button>
      </div>
      <div class="fc__body">
        <div class="fc__meta">
          <span class="fc__origin">${escapeHTML(origin)}</span>
          ${low ? '<span class="fc__flag">Limited stock</span>' : ''}
        </div>
        <h3 class="fc__name">${escapeHTML(product.name)}</h3>
        <p class="fc__desc">${escapeHTML(desc)}</p>
        <div class="fc__foot">
          <div class="fc__price"><strong>$${price.toFixed(2)}</strong><span>/ kg</span>
            <small>Min. order ${escapeHTML(product.minOrderKg || 1)} kg</small></div>
          <button type="button" class="menu-item__add fc__add" data-id="${product.id}" ${out ? 'disabled' : ''}>
            ${out ? 'Out of stock' : 'Add To Cart'}
          </button>
        </div>
      </div>
    </article>
  `;
}


function renderProducts() {

  if (!menuGrid) return;


  if (PRODUCTS.length === 0) {

    menuGrid.innerHTML = `
      <p class="empty-message">
        No products available at the moment.
      </p>
    `;

    return;
  }


  menuGrid.innerHTML =
    PRODUCTS
      .map(createCatalogueCardHTML)
      .join('');

  menuGrid.removeAttribute('aria-busy');

  menuGrid
    .querySelectorAll('.fc__media img')
    .forEach(withImageFallback);

}


/*  SECTION 5 — SERVICES */

const serviceGrid =
  document.getElementById('serviceGrid');


function createServiceHTML(service) {

  const feats = (service.features || [])
    .map(f => `<li><i class="fa-solid fa-check" aria-hidden="true"></i>${escapeHTML(f)}</li>`)
    .join('');

  return `
    <article class="sv-card hp-reveal">
      <div class="sv-card__media">
        <img
          src="${escapeHTML(service.image)}"
          alt="${escapeHTML(service.name)}"
          loading="lazy"
          decoding="async"
        >
        <span class="sv-card__icon">
          <i class="fa-solid ${escapeHTML(service.icon || 'fa-mug-hot')}" aria-hidden="true"></i>
        </span>
      </div>

      <div class="sv-card__body">
        <h3>${escapeHTML(service.name)}</h3>
        <p class="sv-card__desc">${escapeHTML(service.desc)}</p>
        <ul class="sv-card__list">${feats}</ul>

        <div class="sv-card__foot">
          <div class="sv-card__price">
            <span>Starting at</span>
            <strong>$${Number(service.price).toFixed(2)}</strong>
          </div>
          <button class="service-btn" data-id="${service.serviceKey}">
            Enquire <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </article>
  `;
}


function renderServices() {

  if (!serviceGrid) return;


  serviceGrid.innerHTML =
    SERVICES
      .map(createServiceHTML)
      .join('');


  serviceGrid
    .querySelectorAll('.sv-card__media img')
    .forEach(withImageFallback);


  serviceGrid
    .querySelectorAll('.service-btn')
    .forEach(btn => {

      btn.addEventListener('click', () => {

        const service =
          SERVICE_MAP.get(
            btn.dataset.id
          );

        if (service) {
          openServiceModal(service);
        }

      });

    });

}


/* SECTION 6 — MODALS */

function openModal(id) {

  const el =
    document.getElementById(id);

  if (!el) return;

  el.classList.add('show');

  el.setAttribute(
    'aria-hidden',
    'false'
  );

  document.body.style.overflow = 'hidden';
}


function closeModal(id) {

  const el =
    document.getElementById(id);

  if (!el) return;

  el.classList.remove('show');

  el.setAttribute(
    'aria-hidden',
    'true'
  );

  document.body.style.overflow = '';
}


/* CHECKOUT */

const checkoutModal =
  document.getElementById('checkoutModal');

const checkoutForm =
  document.getElementById('checkoutForm');

const closeCheckoutBtn =
  document.getElementById('closeCheckout');


const customerName =
  document.getElementById('customerName');

const customerEmail =
  document.getElementById('customerEmail');

const customerPhone =
  document.getElementById('customerPhone');

const customerCompany =
  document.getElementById('customerCompany');

const customerCountry =
  document.getElementById('customerCountry');


let checkoutCustomer = null;


if (checkoutBtn) {

  checkoutBtn.addEventListener(
    'click',
    () => {

      if (cart.length === 0) {

        showToast(
          'Your cart is empty.',
          'error'
        );

        return;
      }


      closeCartDrawer();

      openModal('checkoutModal');

    }
  );

}


if (closeCheckoutBtn) {

  closeCheckoutBtn.addEventListener(
    'click',
    () => {
      closeModal('checkoutModal');
    }
  );

}


if (checkoutForm) {

  checkoutForm.addEventListener(
    'submit',
    event => {

      event.preventDefault();


      const name =
        customerName.value.trim();

      const email =
        customerEmail.value.trim();


      if (!name) {

        showToast(
          'Please enter your full name.',
          'error'
        );

        return;
      }


      if (!EMAIL_REGEX.test(email)) {

        showToast(
          'Please enter a valid email address.',
          'error'
        );

        return;
      }


      checkoutCustomer = {
        name,
        email,
        phone:
          customerPhone.value.trim(),
        company:
          customerCompany.value.trim(),
        country:
          customerCountry.value.trim(),
      };


      closeModal('checkoutModal');


      selectedPayment = '';


      paymentCards.forEach(card => {

        card.classList.remove('active');

        card.setAttribute(
          'aria-checked',
          'false'
        );

      });


      openModal('paymentModal');

    }
  );

}


/* PAYMENT */

const paymentModal =
  document.getElementById('paymentModal');

const closePaymentBtn =
  document.getElementById('closePayment');

const paymentCards =
  document.querySelectorAll('.payment-card');

const payNowBtn =
  document.getElementById('payNowBtn');


let selectedPayment = '';


if (closePaymentBtn) {

  closePaymentBtn.addEventListener(
    'click',
    () => {
      closeModal('paymentModal');
    }
  );

}


paymentCards.forEach(card => {

  card.addEventListener('click', () => {

    paymentCards.forEach(c => {

      c.classList.remove('active');

      c.setAttribute(
        'aria-checked',
        'false'
      );

    });


    card.classList.add('active');

    card.setAttribute(
      'aria-checked',
      'true'
    );


    selectedPayment =
      card.dataset.method;

  });


  card.addEventListener(
    'keydown',
    event => {

      if (
        event.key === 'Enter' ||
        event.key === ' '
      ) {

        event.preventDefault();

        card.click();

      }

    }
  );

});


/*CREATE ORDER — ONLY ONE EVENT LISTEN */

if (payNowBtn) {

  payNowBtn.addEventListener(
    'click',
    async () => {

      if (!selectedPayment) {

        showToast(
          'Please select a payment method.',
          'error'
        );

        return;
      }


      if (!checkoutCustomer) {

        showToast(
          'Customer information is missing.',
          'error'
        );

        closeModal('paymentModal');

        openModal('checkoutModal');

        return;
      }


      if (cart.length === 0) {

        showToast(
          'Your cart is empty.',
          'error'
        );

        closeModal('paymentModal');

        return;
      }


      const items =
        cart.map(item => ({
          productId: Number(item.id),
          quantity: Number(item.qty),
        }));


      payNowBtn.classList.add('loading');

      payNowBtn.disabled = true;


      try {

        const response =
          await fetch(
            `${API_BASE}/orders`,
            {

              method: 'POST',

              headers: {
                'Content-Type':
                  'application/json',
              },

              credentials: 'include',

              body: JSON.stringify({

                customer:
                  checkoutCustomer,

                items,

                notes:
                  `Payment method: ${selectedPayment}`,

              }),

            }
          );


        const result =
          await response.json();


        if (
          !response.ok ||
          !result.success
        ) {

          throw new Error(
            result.error ||
            result.message ||
            'Failed to create order.'
          );

        }


        /* Clear cart ONLY after success */

        cart = [];

        saveCart();

        updateCartUI();


        closeModal('paymentModal');


        showToast(
          `Order ${
            result.data?.orderNumber || ''
          } created successfully! 🎉`,
          'success'
        );


        checkoutCustomer = null;


        if (checkoutForm) {
          checkoutForm.reset();
        }


        selectedPayment = '';


        paymentCards.forEach(card => {

          card.classList.remove('active');

          card.setAttribute(
            'aria-checked',
            'false'
          );

        });


      } catch (error) {

        console.error(
          'Order error:',
          error
        );


        showToast(
          error.message ||
          'Failed to create order. Please try again.',
          'error'
        );


      } finally {

        payNowBtn.classList.remove('loading');

        payNowBtn.disabled = false;

      }

    }
  );

}


/* SECTION 7 — SERVICE ENQUIRY */

const serviceModal =
  document.getElementById('serviceModal');

const serviceContent =
  document.getElementById('serviceContent');


function openServiceModal(service) {

  if (
    !serviceModal ||
    !serviceContent
  ) {
    return;
  }


  serviceContent.innerHTML = `

    <button
      id="closeServiceModal"
      class="modal__close"
      aria-label="Close service modal"
    >
      <i
        class="fa-solid fa-xmark"
        aria-hidden="true"
      ></i>
    </button>


    <h2 class="service-title">
      ${escapeHTML(service.name)}
    </h2>


    <p class="service-desc">
      ${escapeHTML(service.desc)}
    </p>


    <form id="serviceForm">

      <div class="custom-grid">


        <div class="custom-group">

          <label for="serviceCustomerName">
            Full Name
          </label>

          <input
            type="text"
            id="serviceCustomerName"
            placeholder="Enter your full name"
            required
          >

        </div>


        <div class="custom-group">

          <label for="serviceCustomerEmail">
            Email Address
          </label>

          <input
            type="email"
            id="serviceCustomerEmail"
            placeholder="Enter your email"
            required
          >

        </div>


        <div class="custom-group">

          <label for="serviceQty">
            Quantity (kg)
          </label>

          <input
            type="number"
            id="serviceQty"
            value="1"
            min="1"
          >

        </div>


        <div class="custom-group">

          <label for="servicePackage">
            Packaging Type
          </label>

          <select id="servicePackage">

            <option>
              Export Bags
            </option>

            <option>
              Vacuum Packaging
            </option>

            <option>
              Retail Packaging
            </option>

            <option>
              Private Label Packaging
            </option>

          </select>

        </div>


        <div class="custom-group">

          <label for="serviceRoast">
            Roast Level
          </label>

          <select id="serviceRoast">

            <option>
              Light Roast
            </option>

            <option>
              Medium Roast
            </option>

            <option>
              Dark Roast
            </option>

          </select>

        </div>


        <div class="custom-group">

          <label for="serviceNotes">
            Special Instructions
          </label>

          <textarea
            id="serviceNotes"
            placeholder="Additional requests or notes..."
          ></textarea>

        </div>

      </div>


      <button
        type="submit"
        class="btn btn--primary btn--full"
        id="customOrderBtn"
        style="margin-top:1.5rem;"
      >
        Send Service Enquiry
      </button>

    </form>

  `;


  openModal('serviceModal');


  const closeServiceModalBtn =
    document.getElementById(
      'closeServiceModal'
    );


  if (closeServiceModalBtn) {

    closeServiceModalBtn.addEventListener(
      'click',
      () => {
        closeModal('serviceModal');
      }
    );

  }


  const serviceForm =
    document.getElementById('serviceForm');


  if (!serviceForm) return;


  serviceForm.addEventListener(
    'submit',
    async event => {

      event.preventDefault();


      const name =
        document
          .getElementById('serviceCustomerName')
          .value
          .trim();


      const email =
        document
          .getElementById('serviceCustomerEmail')
          .value
          .trim();


      const quantity =
        Math.max(
          1,
          parseInt(
            document
              .getElementById('serviceQty')
              .value,
            10
          ) || 1
        );


      const packageType =
        document
          .getElementById('servicePackage')
          .value;


      const roast =
        document
          .getElementById('serviceRoast')
          .value;


      const notes =
        document
          .getElementById('serviceNotes')
          .value
          .trim();


      if (!name) {

        showToast(
          'Please enter your name.',
          'error'
        );

        return;
      }


      if (
        !email ||
        !EMAIL_REGEX.test(email)
      ) {

        showToast(
          'Please enter a valid email address.',
          'error'
        );

        return;
      }


      const message = `
Service Request: ${service.name}

Quantity: ${quantity} kg
Packaging: ${packageType}
Roast Level: ${roast}

Special Instructions:
${notes || 'None'}
      `.trim();


      const button =
        document.getElementById(
          'customOrderBtn'
        );


      button.disabled = true;

      button.textContent =
        'Sending...';


      try {

        const response =
          await fetch(
            `${API_BASE}/enquiries`,
            {

              method: 'POST',

              headers: {
                'Content-Type':
                  'application/json'
              },

              body: JSON.stringify({
                name,
                email,
                message
              })

            }
          );


        const data =
          await response.json();


        if (
          !response.ok ||
          !data.success
        ) {

          throw new Error(
            data.error ||
            data.message ||
            'Failed to send service enquiry.'
          );

        }


        showToast(
          'Service enquiry sent successfully! We will contact you soon.',
          'success'
        );


        closeModal('serviceModal');


      } catch (error) {

        console.error(
          'Service enquiry error:',
          error
        );


        showToast(
          error.message ||
          'Failed to send enquiry. Please try again.',
          'error'
        );


      } finally {

        button.disabled = false;

        button.textContent =
          'Send Service Enquiry';

      }

    }
  );

}


/* SECTION 8 — CONTACT FOR */
const contactForm =
  document.getElementById('contactForm');
const submitBtn =
  document.getElementById('submitBtn');
const contactSuccess =
  document.getElementById('contactSuccess');
const contactError =
  document.getElementById('contactError');
function validateField(field, value) {
  const v = value.trim();
  switch (field) {
    case 'name':
      if (!v) {
        return 'Full name is required.';
      }
      if (v.length < 2) {
        return 'Name must be at least 2 characters.';
      }
      return '';
    case 'email':
      if (!v) {
        return 'Email address is required.';
      }
      if (!EMAIL_REGEX.test(v)) {
        return 'Please enter a valid email address.';
      }
      return '';
    case 'message':
      if (!v) {
        return 'Message cannot be empty.';
      }
      if (v.length < 10) {
        return 'Message is too short (min 10 characters).';
      }
      return '';
    default:
      return '';
  }
}function setFieldError(
  fieldId,
  errorId,
  message
) {
  const input =
    document.getElementById(fieldId);
  const error =
    document.getElementById(errorId);
  if (!input || !error) return;
  if (message) {
    error.textContent =
      message;
    input.classList.add('error');
    input.setAttribute(
      'aria-invalid',
      'true'
    );
  } else {
    error.textContent = '';
    input.classList.remove('error');
    input.setAttribute(
      'aria-invalid',
      'false'
    );
  }
}
function clearFormErrors() {
  setFieldError(
    'cName',
    'cNameError',
    ''
  );
  setFieldError(
    'cEmail',
    'cEmailError',
    ''
  );
  setFieldError(
    'cMessage',
    'cMessageError',
    ''
  );
}
function hideFormFeedback() {
  if (contactSuccess) {
    contactSuccess.hidden = true;
  }
  if (contactError) {
    contactError.hidden = true;
  }
}
['cName', 'cEmail', 'cMessage']
  .forEach(id => {
    const input =
      document.getElementById(id);
    if (!input) return;
    const fieldMap = {
      cName: 'name',
      cEmail: 'email',
      cMessage: 'message'
    };
    const errorMap = {
      cName: 'cNameError',
      cEmail: 'cEmailError',
      cMessage: 'cMessageError'
    };
    input.addEventListener(
      'blur',
      () => {

        const error =
          validateField(
            fieldMap[id],
            input.value
          );
        setFieldError(
          id,
          errorMap[id],
          error
        );
      }
    );
  });
if (contactForm) {
  contactForm.addEventListener(
    'submit',
    event => {
      event.preventDefault();
      hideFormFeedback();
      clearFormErrors();

      const nameVal =
        document.getElementById('cName').value;

      const emailVal =
        document.getElementById('cEmail').value;

      const messageVal =
        document.getElementById('cMessage').value;

      const nameErr =
        validateField('name', nameVal);

      const emailErr =
        validateField('email', emailVal);

      const messageErr =
        validateField('message', messageVal);

      setFieldError(
        'cName',
        'cNameError',
        nameErr
      );

      setFieldError(
        'cEmail',
        'cEmailError',
        emailErr
      );

      setFieldError(
        'cMessage',
        'cMessageError',
        messageErr
      );

      if (
        nameErr ||
        emailErr ||
        messageErr
      ) {
        return;
      }

      if (submitBtn) {
        submitBtn.classList.add('loading');
        submitBtn.disabled = true;
      }

      fetch(
        'http://127.0.0.1:5000/api/v1/enquiries',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: nameVal.trim(),
            email: emailVal.trim(),
            message: messageVal.trim()
          })
        }
      )
        .then(async response => {
          const data = await response.json();

          if (!response.ok) {
            throw new Error(
              data.message ||
              data.error ||
              'Failed to send message.'
            );
          }

          contactForm.reset();

          if (contactSuccess) {
            contactSuccess.hidden = false;
          }

          showToast(
            'Message sent successfully!',
            'success'
          );
        })
        .catch(error => {
          console.error(
            'Message error:',
            error
          );

          if (contactError) {
            contactError.hidden = false;
          }

          showToast(
            error.message ||
            'Failed to send message.',
            'error'
          );
        })
        .finally(() => {
          if (submitBtn) {
            submitBtn.classList.remove(
              'loading'
            );

            submitBtn.disabled = false;
          }
        });
    }
  );
}

/* SECTION 9 — PRODUCT AND SERVICE SLIDERS */

const menuSlider =
  document.getElementById('menuGrid');
const menuPrev =
  document.getElementById('menuPrev');
const menuNext =
  document.getElementById('menuNext');
if (
  menuPrev &&
  menuNext &&
  menuSlider
) {
  menuPrev.addEventListener(
    'click',
    () => {
      menuSlider.scrollBy({
        left: -350,
        behavior: 'smooth'
      });
    }
  );
  menuNext.addEventListener(
    'click',
    () => {
      menuSlider.scrollBy({
        left: 350,
        behavior: 'smooth'
      });
    }
  );
}
const serviceSlider =
  document.getElementById('serviceGrid');
const servicePrev =
  document.getElementById('servicePrev');
const serviceNext =
  document.getElementById('serviceNext');
if (
  servicePrev &&
  serviceNext &&
  serviceSlider
) {
  servicePrev.addEventListener(
    'click',
    () => {
      serviceSlider.scrollBy({
        left: -350,
        behavior: 'smooth'
      });
    }
  );
  serviceNext.addEventListener(
    'click',
    () => {
      serviceSlider.scrollBy({
        left: 350,
        behavior: 'smooth'
      });
    }
  );
}
/* SECTION 10 — TOAST */
const toastEl =
  document.getElementById('toast');
let toastTimer = null;
function showToast(
  message,
  type = '',
  duration = 3000
) {
  if (!toastEl) return;
  clearTimeout(toastTimer);
const iconMap = {
    success:
      '<i class="fa-solid fa-circle-check" aria-hidden="true"></i>',
    error:
      '<i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>',
  };
  toastEl.innerHTML = `
    ${iconMap[type] || ''}
    <span>${escapeHTML(message)}</span>
  `;
  toastEl.className =
    `toast ${type} show`;
  toastTimer =
    setTimeout(() => {
      toastEl.classList.remove('show');
    }, duration);
}

/* ABOUT SLIDER */

const slides =
  document.querySelectorAll('.about-slide');
let currentSlide = 0;
if (slides.length > 0) {
  setInterval(() => {
    slides[currentSlide]
      .classList.remove('active');
    currentSlide =
      (currentSlide + 1) %
      slides.length;
    slides[currentSlide]
      .classList.add('active');

  }, 4000);

}
/*  ESCAPE KEY */
document.addEventListener(
  'keydown',
  event => {
    if (event.key === 'Escape') {
      closeCartDrawer();
      closeModal('serviceModal');
      closeModal('checkoutModal');
      closeModal('paymentModal');
    }
  }
);
/* INITIALIZATION */
function initializeApp() {
  handleNavScroll();
  updateActiveLink();
  renderServices();
  fetchProducts();

  initCustomerNavbar();
  initCustomerState();
}

/* ============================================================
   CUSTOMER ACCOUNT SYSTEM
============================================================ */
let currentUser = null;

async function initCustomerState() {
  try {
    const res = await fetch(`${API_BASE}/customers/auth/me`, {credentials: 'include'});
    if(res.ok) {
      const data = await res.json();
      if(data.success && data.data) {
        currentUser = data.data;
      }
    }
  } catch(e) {}
  
  updateAuthUI();
  
  if(currentUser) {
    loadMyOrders();
    loadWishlist();
    prefillCheckoutForm();
  }

  // Tells the homepage whether a customer is signed in (used to show saved wishlist hearts)
  document.dispatchEvent(new CustomEvent('customer:ready'));
}

function updateAccountStat(elementId, value) {
  const el = document.getElementById(elementId);
  if (el) el.textContent = value;
}

function updateAuthUI() {
  const authUI = document.getElementById('auth-ui');
  const dashboardUI = document.getElementById('dashboard-ui');

  const navAccount = document.getElementById('nav-account');
  const mobileNavAccount = document.getElementById('mobile-nav-account');

  const loggedOutAccount =
    document.getElementById('loggedOutAccount');

  const loggedInAccount =
    document.getElementById('loggedInAccount');

  const navAccountName =
    document.getElementById('navAccountName');

  const navAccountAvatar =
    document.getElementById('navAccountAvatar');

  const mobileLogoutBtn =
    document.getElementById('mobileLogoutBtn');

  if (currentUser) {

    /* -----------------------------------------
       ACCOUNT PAGE UI
    ----------------------------------------- */

    if (authUI) {
      authUI.style.display = 'none';
    }

    if (dashboardUI) {
      dashboardUI.style.display = 'block';
    }

    if (navAccount) {
      navAccount.textContent = 'Dashboard';
    }

    if (mobileNavAccount) {
      mobileNavAccount.innerHTML =
        '<i class="fa-regular fa-user"></i> My Account';
    }

    /* -----------------------------------------
       NAVBAR — LOGGED IN
    ----------------------------------------- */

    if (loggedOutAccount) {
      loggedOutAccount.style.display = 'none';
    }

    if (loggedInAccount) {
      loggedInAccount.style.display = 'block';
    }

    const displayName =
      (currentUser.name || currentUser.email || 'Account').trim();

    const firstName =
      displayName.split(' ')[0] || 'Account';

    if (navAccountName) {
      navAccountName.textContent = firstName;
    }

    if (navAccountAvatar) {
      navAccountAvatar.textContent =
        displayName.charAt(0).toUpperCase();
    }

    if (mobileLogoutBtn) {
      mobileLogoutBtn.style.display = 'flex';
    }

    /* -----------------------------------------
       PROFILE INFORMATION
    ----------------------------------------- */

    const profileFieldMap = {
      name: 'prof-name',
      company: 'prof-company',
      phone: 'prof-phone',
      street: 'prof-street',
      city: 'prof-city',
      postal_code: 'prof-postal',
      country: 'prof-country'
    };

    Object.entries(profileFieldMap).forEach(
      ([field, elementId]) => {

        const el =
          document.getElementById(elementId);

        if (
          el &&
          currentUser[field] != null
        ) {
          el.value = currentUser[field];
        }

      }
    );

    /* -----------------------------------------
       ACCOUNT DASHBOARD PERSONALIZATION
    ----------------------------------------- */

    const greetingEl =
      document.getElementById('acct-greeting');

    if (greetingEl) {
      greetingEl.textContent =
        firstName
          ? `Welcome back, ${firstName}`
          : 'My Account';
    }

    const avatarInitialEl =
      document.getElementById('acct-avatar-initial');

    if (avatarInitialEl) {
      avatarInitialEl.textContent =
        displayName.charAt(0).toUpperCase();
    }

    const settingsEmailEl =
      document.getElementById('acct-settings-email');

    if (settingsEmailEl) {
      settingsEmailEl.textContent =
        currentUser.email || '—';
    }

    let memberSince = '—';

    if (currentUser.created_at) {

      const joined =
        new Date(currentUser.created_at);

      if (!isNaN(joined)) {

        memberSince =
          joined.toLocaleDateString(
            undefined,
            {
              month: 'short',
              year: 'numeric'
            }
          );
      }
    }

    updateAccountStat(
      'acct-stat-member-since',
      memberSince
    );

    updateAccountStat(
      'acct-settings-member-since',
      memberSince
    );

  } else {

    /* -----------------------------------------
       ACCOUNT PAGE UI
    ----------------------------------------- */

    if (authUI) {
      authUI.style.display = 'block';
    }

    if (dashboardUI) {
      dashboardUI.style.display = 'none';
    }

    if (navAccount) {
      navAccount.textContent = 'Account';
    }

    if (mobileNavAccount) {
      mobileNavAccount.innerHTML =
        '<i class="fa-regular fa-user"></i> My Account';
    }

    /* -----------------------------------------
       NAVBAR — LOGGED OUT
    ----------------------------------------- */

    if (loggedOutAccount) {
      loggedOutAccount.style.display = 'block';
    }

    if (loggedInAccount) {
      loggedInAccount.style.display = 'none';
    }

    if (mobileLogoutBtn) {
      mobileLogoutBtn.style.display = 'none';
    }
  }

  // Lets the account dashboard (account.js) react to login / logout / profile changes
  document.dispatchEvent(new CustomEvent('auth:changed'));
}
/* ============================================================
   CUSTOMER NAVBAR ACCOUNT MENU
============================================================ */

function initCustomerNavbar() {

  const signInTrigger =
    document.getElementById('signInTrigger');

  const signInDropdown =
    document.getElementById('signInDropdown');

  const accountMenuTrigger =
    document.getElementById('accountMenuTrigger');

  const accountDropdown =
    document.getElementById('accountDropdown');

  const navLogoutBtn =
    document.getElementById('navLogoutBtn');

  const mobileLogoutBtn =
    document.getElementById('mobileLogoutBtn');


  function closeAllDropdowns() {

    if (signInDropdown) {
      signInDropdown.classList.remove('open');
    }

    if (accountDropdown) {
      accountDropdown.classList.remove('open');
    }

    if (signInTrigger) {
      signInTrigger.setAttribute(
        'aria-expanded',
        'false'
      );
    }

    if (accountMenuTrigger) {
      accountMenuTrigger.setAttribute(
        'aria-expanded',
        'false'
      );
    }
  }


  signInTrigger?.addEventListener(
    'click',
    event => {

      event.stopPropagation();

      const isOpen =
        signInDropdown?.classList.contains('open');

      closeAllDropdowns();

      if (!isOpen && signInDropdown) {

        signInDropdown.classList.add('open');

        signInTrigger.setAttribute(
          'aria-expanded',
          'true'
        );
      }
    }
  );


  accountMenuTrigger?.addEventListener(
    'click',
    event => {

      event.stopPropagation();

      const isOpen =
        accountDropdown?.classList.contains('open');

      closeAllDropdowns();

      if (!isOpen && accountDropdown) {

        accountDropdown.classList.add('open');

        accountMenuTrigger.setAttribute(
          'aria-expanded',
          'true'
        );
      }
    }
  );


  document.addEventListener(
    'click',
    event => {

      if (
        !event.target.closest('.nav-account-menu')
      ) {
        closeAllDropdowns();
      }

    }
  );


  navLogoutBtn?.addEventListener(
    'click',
    async () => {

      closeAllDropdowns();

      await handleLogout();

    }
  );


  mobileLogoutBtn?.addEventListener(
    'click',
    async () => {

      const mobileMenu =
        document.getElementById('mobileMenu');

      const hamburger =
        document.getElementById('hamburger');

      if (mobileMenu) {
        mobileMenu.classList.remove('open');
      }

      if (hamburger) {
        hamburger.classList.remove('open');
        hamburger.setAttribute(
          'aria-expanded',
          'false'
        );
      }

      await handleLogout();

    }
  );


  /* Close mobile menu after navigation */

  document
    .querySelectorAll('.mobile-nav-link')
    .forEach(link => {

      link.addEventListener(
        'click',
        () => {

          const mobileMenu =
            document.getElementById('mobileMenu');

          const hamburger =
            document.getElementById('hamburger');

          if (mobileMenu) {
            mobileMenu.classList.remove('open');
          }

          if (hamburger) {
            hamburger.classList.remove('open');

            hamburger.setAttribute(
              'aria-expanded',
              'false'
            );
          }

        }
      );

    });
}
function switchAuthTab(tab) {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const tabs = document.querySelectorAll('.auth-tab');
  
  tabs.forEach(t => t.classList.remove('active'));
  
  if(tab === 'login') {
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
    tabs[0].classList.add('active');
  } else {
    loginForm.style.display = 'none';
    registerForm.style.display = 'block';
    tabs[1].classList.add('active');
  }
}

async function handleLogin(e) {

  e.preventDefault();


  const email =
    document
      .getElementById('login-email')
      .value
      .trim();

  const password =
    document
      .getElementById('login-password')
      .value;


  console.log(
    'Sending login request for:',
    email
  );


  try {

    const res = await fetch(
      `${API_BASE}/customers/auth/login`,
      {

        method: 'POST',

        headers: {
          'Content-Type':
            'application/json'
        },

        body: JSON.stringify({
          email,
          password
        }),

        credentials: 'include'

      }
    );


    const data =
      await res.json();


    console.log(
      'Login response:',
      res.status,
      data
    );


    if (!res.ok) {

      throw new Error(

        data.error ||
        data.message ||
        'Login failed'

      );

    }


    currentUser = data.data;


    if (!currentUser) {

      throw new Error(
        'Login succeeded but user data was not returned'
      );

    }


    showToast(
      'Logged in successfully',
      'success'
    );


    updateAuthUI();

    loadMyOrders();

    loadWishlist();

    prefillCheckoutForm();


  } catch (err) {

    console.error(
      'Login error:',
      err
    );


    showToast(

      err.message ||
      'Unable to log in',

      'error'

    );

  }

}
async function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('reg-name').value;
  const email = document.getElementById('reg-email').value;
  const password = document.getElementById('reg-password').value;
  
  try {
    const res = await fetch(`${API_BASE}/customers/auth/register`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({name, email, password}),
      credentials: 'include'
    });
    const data = await res.json();
    if(!res.ok) throw new Error(data.error || 'Registration failed');
    
    currentUser = data.data;
    showToast('Account created', 'success');
    updateAuthUI();
  } catch(err) {
    showToast(err.message, 'error');
  }
}

async function handleLogout() {

  try {

    await fetch(
      `${API_BASE}/customers/auth/logout`,
      {
        credentials: 'include'
      }
    );

  } catch (e) {

    console.error(
      'Logout request failed:',
      e
    );

  } finally {

    currentUser = null;

    updateAuthUI();

    const ordersList =
      document.getElementById('orders-list');

    const wishlistGrid =
      document.getElementById('wishlist-grid');

    if (ordersList) {
      ordersList.innerHTML = '';
    }

    if (wishlistGrid) {
      wishlistGrid.innerHTML = '';
    }

    showToast(
      'Logged out successfully',
      'success'
    );

  }
}

async function handleProfileUpdate(e) {
  e.preventDefault();
  const body = {
    name: document.getElementById('prof-name').value,
    company: document.getElementById('prof-company').value,
    phone: document.getElementById('prof-phone').value,
    street: document.getElementById('prof-street').value,
    city: document.getElementById('prof-city').value,
    postal_code: document.getElementById('prof-postal').value,
    country: document.getElementById('prof-country').value,
  };
  
  try {
    const res = await fetch(`${API_BASE}/customers/profile`, {
      method: 'PUT',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(body),
      credentials: 'include'
    });
    const data = await res.json();
    if(!res.ok) throw new Error(data.error);
    currentUser = data.data;
    showToast('Profile updated', 'success');
    prefillCheckoutForm();
  } catch(err) {
    showToast(err.message, 'error');
  }
}

function prefillCheckoutForm() {
  if(!currentUser) return;
  const map = {
    'customerName': currentUser.name,
    'customerEmail': currentUser.email,
    'customerPhone': currentUser.phone,
    'customerCompany': currentUser.company,
    'customerCountry': currentUser.country,
    'customerStreet': currentUser.street,
    'customerCity': currentUser.city,
    'customerPostal': currentUser.postal_code,
  };
  for(const [id, val] of Object.entries(map)) {
    const el = document.getElementById(id);
    if(el && val) el.value = val;
  }
}

/* ============================================================
   ORDER TRACKING & HISTORY
============================================================ */
async function loadMyOrders() {
  const tbody = document.getElementById('orders-list');

  if(tbody) {
    tbody.innerHTML = `
      <tr class="acct-state-row">
        <td colspan="5">
          <div class="acct-empty-inline">
            <span class="acct-spinner"></span>
            <p>Loading your orders…</p>
          </div>
        </td>
      </tr>
    `;
  }

  try {
    const res = await fetch(`${API_BASE}/customers/profile/orders`, {credentials:'include'});
    const data = await res.json();
    if(!data.success) return;

    if(!tbody) return;

    updateAccountStat('acct-stat-orders-total', data.data.length);

    const totalSpent = data.data.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
    updateAccountStat('acct-stat-total-spent', `$${totalSpent.toFixed(2)}`);

    if(data.data.length === 0) {
      tbody.innerHTML = `
        <tr class="acct-state-row">
          <td colspan="5">
            <div class="acct-empty-inline">
              <i class="fa-regular fa-rectangle-list"></i>
              <p>No orders yet</p>
              <span>Your order history will show up here once you place an order.</span>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = data.data.map(o => `
      <tr>
        <td data-label="Order ID"><span class="acct-order-id">${o.order_number}</span></td>
        <td data-label="Date">${new Date(o.created_at).toLocaleDateString()}</td>
        <td data-label="Status"><span class="status-pill status-pill--${o.status}">${o.status}</span></td>
        <td data-label="Total">$${Number(o.total_amount).toFixed(2)}</td>
        <td data-label="Action"><button class="acct-view-btn" onclick="openOrderModal(${o.id})"><i class="fa-solid fa-eye"></i> View</button></td>
      </tr>
    `).join('');
  } catch(e) {
    if(tbody) {
      tbody.innerHTML = `
        <tr class="acct-state-row">
          <td colspan="5">
            <div class="acct-empty-inline acct-empty-inline--error">
              <i class="fa-solid fa-triangle-exclamation"></i>
              <p>Couldn't load your orders</p>
              <span>Please refresh the page to try again.</span>
            </div>
          </td>
        </tr>
      `;
    }
  }
}

async function openOrderModal(id) {
  try {
    const res = await fetch(`${API_BASE}/customers/profile/orders/${id}`, {credentials:'include'});
    const data = await res.json();
    if(!data.success) throw new Error();
    
    const order = data.data;
    document.getElementById('modal-order-id').textContent = `Order ${order.order_number}`;
    
    renderOrderTracker(order.status);
    
    const ul = document.getElementById('modal-order-items');
    ul.innerHTML = order.items.map(item => {
      const product = PRODUCT_MAP.get(Number(item.product_id));
      const img = product ? resolveProductImage(product) : null;
      const lineTotal = Number(item.unit_price * item.quantity).toFixed(2);

      return `
        <li class="acct-order-item">
          ${img
            ? `<img src="${escapeHTML(img)}" alt="" class="acct-order-item__img">`
            : `<span class="acct-order-item__img acct-order-item__img--placeholder"><i class="fa-solid fa-mug-hot"></i></span>`
          }
          <div class="acct-order-item__info">
            <span class="acct-order-item__name">${escapeHTML(item.name)}</span>
            <span class="acct-order-item__meta">Qty ${item.quantity} &times; $${Number(item.unit_price).toFixed(2)}</span>
          </div>
          <span class="acct-order-item__total">$${lineTotal}</span>
        </li>
      `;
    }).join('');
    
    document.getElementById('modal-order-total').innerHTML = `<strong>Total: $${Number(order.total_amount).toFixed(2)}</strong>`;
    
    document.getElementById('reorder-btn').onclick = () => handleReorder(order.items);
    
    const modal = document.getElementById('order-modal');
    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
  } catch(e) {
    showToast('Failed to load order', 'error');
  }
}

function closeOrderModal() {
  const modal = document.getElementById('order-modal');
  if(modal) {
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
  }
}

function renderOrderTracker(status) {
  const container = document.getElementById('order-progress');
  const statuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
  const labels = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Delivered'];
  const icons = ['fa-clock', 'fa-check', 'fa-box', 'fa-truck', 'fa-home'];
  
  // canceled status check
  if(status === 'cancelled') {
    container.innerHTML = '<div class="acct-order-cancelled"><i class="fa-solid fa-circle-xmark"></i> This order was cancelled</div>';
    return;
  }
  
  let currentIndex = statuses.indexOf(status);
  if(currentIndex === -1) currentIndex = 0;
  
  container.innerHTML = statuses.map((s, i) => {
    let stateClass = '';
    if(i < currentIndex) stateClass = 'completed';
    else if(i === currentIndex) stateClass = 'current';
    
    return `
      <div class="progress-step ${stateClass}">
        <div class="step-icon"><i class="fa-solid ${icons[i]}"></i></div>
        <div class="step-label">${labels[i]}</div>
      </div>
    `;
  }).join('');
}

function handleReorder(items) {

  if (!Array.isArray(items) || items.length === 0) {

    showToast(
      'No items available to reorder',
      'error'
    );

    return;

  }


  let addedCount = 0;


  items.forEach(item => {

    const product =
      PRODUCT_MAP.get(
        Number(item.product_id)
      );


    if (!product) {

      console.warn(
        'Product no longer exists:',
        item.product_id
      );

      return;

    }


    const existingItem =
      cart.find(
        cartItem =>
          Number(cartItem.id) ===
          Number(product.id)
      );


    if (existingItem) {

      existingItem.qty +=
        Number(item.quantity);

    } else {

      cart.push({

        id: Number(product.id),

        name: product.name,

        price: Number(
          product.pricePerKg
        ),

        qty: Number(item.quantity),

        image:
          resolveProductImage(product)

      });

    }


    addedCount +=
      Number(item.quantity);

  });


  saveCart();

  updateCartUI();

  bumpBadge();


  closeOrderModal();

  openCartDrawer();


  if (addedCount > 0) {

    showToast(
      'Items added to your cart',
      'success'
    );

  } else {

    showToast(
      'Some products are no longer available',
      'error'
    );

  }

}

/* ============================================================
   WISHLIST
============================================================ */
async function toggleWishlist(productId, btnNode) {
  if (!currentUser) {
    showToast('Please log in to save favorites', 'error');
    return;
  }

  const isActive = btnNode.classList.contains('active');

  try {
    if (isActive) {
      const res = await fetch(`${API_BASE}/customers/wishlist/${productId}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (!res.ok) {
        throw new Error('Failed to remove from wishlist');
      }

      btnNode.classList.remove('active');
      showToast('Removed from your wishlist', 'success');

    } else {
      const res = await fetch(`${API_BASE}/customers/wishlist`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ productId }),
        credentials: 'include'
      });

      if (!res.ok) {
        throw new Error('Failed to add to wishlist');
      }

      btnNode.classList.add('active');
      showToast('Added to your wishlist ❤️', 'success');
    }

    loadWishlist();

  } catch (e) {
    console.error('Wishlist error:', e);
    showToast(e.message || 'Something went wrong', 'error');
  }
}

async function loadWishlist() {
  if(!currentUser) return;
  try {
    const res = await fetch(`${API_BASE}/customers/wishlist`, {credentials:'include'});
    const data = await res.json();
    if(!data.success) return;
    
    const grid = document.getElementById('wishlist-grid');
    const emptyMsg = document.getElementById('wishlist-empty');

    updateAccountStat('acct-stat-wishlist-total', data.data.length);

    if(!grid || !emptyMsg) return;
    
    // Update product buttons active state
    document.querySelectorAll('.wishlist-btn').forEach(btn => {
      const id = Number(btn.getAttribute('data-id'));
      if(data.data.some(w => w.id === id)) btn.classList.add('active');
      else btn.classList.remove('active');
    });
    
    if(data.data.length === 0) {
      emptyMsg.style.display = 'block';
      grid.innerHTML = '';
    } else {
      emptyMsg.style.display = 'none';
      grid.innerHTML = data.data.map(createProductHTML).join('');
    grid
  .querySelectorAll('.product-slide img') .forEach(withImageFallback);  
    }
  } catch(e) {}
}

/* ============================================================
   ACCOUNT DASHBOARD — SIDEBAR TABS & MICRO-INTERACTIONS
   (Presentation-only: no API calls, safe to run on any page)
============================================================ */
function initAccountDashboardUI() {
  const dashboard = document.getElementById('dashboard-ui');
  if (!dashboard) return;

  const navButtons = dashboard.querySelectorAll('.acct-nav__item');
  const quickLinks = dashboard.querySelectorAll('.acct-quicklink');
  const panels = dashboard.querySelectorAll('.acct-panel');

  function activateTab(tabId) {
    if (!tabId) return;
    navButtons.forEach(btn => btn.classList.toggle('is-active', btn.dataset.tab === tabId));
    panels.forEach(panel => panel.classList.toggle('is-active', panel.dataset.panel === tabId));
    try { sessionStorage.setItem('misrak_account_tab', tabId); } catch (e) {}
  }

  navButtons.forEach(btn => {
    btn.addEventListener('click', () => activateTab(btn.dataset.tab));
  });

  quickLinks.forEach(link => {
    link.addEventListener('click', () => activateTab(link.dataset.tab));
  });

  let startTab = 'overview';
  try {
    const saved = sessionStorage.getItem('misrak_account_tab');
    if (saved && dashboard.querySelector(`.acct-panel[data-panel="${saved}"]`)) {
      startTab = saved;
    }
  } catch (e) {}
  activateTab(startTab);
  /* Handle navbar links such as:
     account.html#login
     account.html#register
     account.html#orders
     account.html#wishlist
     account.html#settings
  */

  const accountHash =
    window.location.hash.replace('#', '');

  if (
    accountHash === 'login' ||
    accountHash === 'register'
  ) {

    if (
      typeof switchAuthTab === 'function'
    ) {
      switchAuthTab(accountHash);
    }

  } else if (
    ['overview', 'profile', 'orders', 'wishlist', 'settings']
      .includes(accountHash)
  ) {

    activateTab(accountHash);

  }
  // Password visibility toggles (login / register forms)
  document.querySelectorAll('.acct-toggle-pass').forEach(toggle => {
    toggle.addEventListener('click', () => {
      const input = document.getElementById(toggle.dataset.target);
      if (!input) return;
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      toggle.innerHTML = isHidden
        ? '<i class="fa-solid fa-eye-slash"></i>'
        : '<i class="fa-solid fa-eye"></i>';
      toggle.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
    });
  });

  // Settings panel theme toggle mirrors the navbar theme toggle
  const settingsThemeBtn = document.getElementById('acctThemeToggle');
  if (settingsThemeBtn) {
    const syncIcon = () => {
      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      settingsThemeBtn.innerHTML = isLight
        ? '<i class="fa-solid fa-sun"></i>'
        : '<i class="fa-solid fa-moon"></i>';
    };
    syncIcon();
    settingsThemeBtn.addEventListener('click', () => {
      if (typeof toggleTheme === 'function') toggleTheme();
      syncIcon();
    });
  }
}

initAccountDashboardUI();

window.switchAuthTab = switchAuthTab;
window.handleLogin = handleLogin;
window.handleRegister = handleRegister;
window.handleLogout = handleLogout;
window.handleProfileUpdate = handleProfileUpdate;
window.openOrderModal = openOrderModal;
window.closeOrderModal = closeOrderModal;
window.toggleWishlist = toggleWishlist;

// Global Add to Cart listener
document.addEventListener('click', event => {

  const addButton = event.target.closest('.menu-item__add');

  if (!addButton) return;

  if (addButton.disabled) return;

  const productId = Number(addButton.dataset.id);

  if (!productId) return;

  addProductToCart(productId);

});

initializeApp();

