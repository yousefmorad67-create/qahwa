/* =========================================================
   Samra Roastery — Interactive Storefront Controller
   Handles AR/EN language toggle, live search & filtering,
   Quick View modal, persistent Cart & Wishlist, promo code,
   Brew Guide tabs, Checkout validation & confirmation.
   ========================================================= */

(() => {
  'use strict';

  const STORAGE_KEYS = {
    lang: 'samra_lang_v1',
    cart: 'samra_cart_v1',
    wishlist: 'samra_wishlist_v1',
    promo: 'samra_promo_v1',
  };

  const state = {
    lang: localStorage.getItem(STORAGE_KEYS.lang) || 'ar',
    category: 'all',
    roast: 'all',
    sort: 'featured',
    search: '',
    brew: 'espresso',
    promoCode: localStorage.getItem(STORAGE_KEYS.promo) || null,
    cart: safeParse(localStorage.getItem(STORAGE_KEYS.cart), []),
    wishlist: safeParse(localStorage.getItem(STORAGE_KEYS.wishlist), []),
    quickView: {
      productId: null,
      weightId: '250g',
      grindId: 'whole',
      qty: 1,
    },
  };

  // Cached DOM references
  const els = {
    html: document.documentElement,
    header: document.getElementById('siteHeader'),
    langToggle: document.getElementById('langToggle'),
    footerLangBtn: document.getElementById('footerLangBtn'),
    mobileMenuBtn: document.getElementById('mobileMenuBtn'),
    mobileNav: document.getElementById('mobileNav'),
    searchFocusBtn: document.getElementById('searchFocusBtn'),
    searchInput: document.getElementById('searchInput'),
    categoryTabs: document.getElementById('categoryTabs'),
    roastFilter: document.getElementById('roastFilter'),
    sortSelect: document.getElementById('sortSelect'),
    resultsCount: document.getElementById('resultsCount'),
    clearFiltersBtn: document.getElementById('clearFiltersBtn'),
    emptyResetBtn: document.getElementById('emptyResetBtn'),
    emptyState: document.getElementById('emptyState'),
    productGrid: document.getElementById('productGrid'),
    brewTabs: document.getElementById('brewTabs'),
    brewDose: document.getElementById('brewDose'),
    brewWater: document.getElementById('brewWater'),
    brewTemp: document.getElementById('brewTemp'),
    brewTime: document.getElementById('brewTime'),
    brewNote: document.getElementById('brewNote'),
    wishlistOpenBtn: document.getElementById('wishlistOpenBtn'),
    wishlistCount: document.getElementById('wishlistCount'),
    wishlistDrawer: document.getElementById('wishlistDrawer'),
    wishlistCloseBtn: document.getElementById('wishlistCloseBtn'),
    wishlistItemsContainer: document.getElementById('wishlistItemsContainer'),
    cartOpenBtn: document.getElementById('cartOpenBtn'),
    cartCount: document.getElementById('cartCount'),
    cartDrawer: document.getElementById('cartDrawer'),
    cartCloseBtn: document.getElementById('cartCloseBtn'),
    cartItemsContainer: document.getElementById('cartItemsContainer'),
    cartFooter: document.getElementById('cartFooter'),
    shippingProgress: document.getElementById('shippingProgress'),
    shippingProgressText: document.getElementById('shippingProgressText'),
    shippingProgressFill: document.getElementById('shippingProgressFill'),
    promoForm: document.getElementById('promoForm'),
    promoInput: document.getElementById('promoInput'),
    promoFeedback: document.getElementById('promoFeedback'),
    cartSubtotal: document.getElementById('cartSubtotal'),
    cartDiscountRow: document.getElementById('cartDiscountRow'),
    cartDiscount: document.getElementById('cartDiscount'),
    cartShipping: document.getElementById('cartShipping'),
    cartTotal: document.getElementById('cartTotal'),
    checkoutOpenBtn: document.getElementById('checkoutOpenBtn'),
    overlayBackdrop: document.getElementById('overlayBackdrop'),
    quickViewModal: document.getElementById('quickViewModal'),
    qvCloseBtn: document.getElementById('qvCloseBtn'),
    qvContent: document.getElementById('qvContent'),
    checkoutModal: document.getElementById('checkoutModal'),
    checkoutCloseBtn: document.getElementById('checkoutCloseBtn'),
    checkoutFormView: document.getElementById('checkoutFormView'),
    checkoutSuccessView: document.getElementById('checkoutSuccessView'),
    checkoutForm: document.getElementById('checkoutForm'),
    checkoutSummary: document.getElementById('checkoutSummary'),
    checkoutError: document.getElementById('checkoutError'),
    cardDetailsFields: document.getElementById('cardDetailsFields'),
    orderRefCode: document.getElementById('orderRefCode'),
    successDescText: document.getElementById('successDescText'),
    continueShoppingBtn: document.getElementById('continueShoppingBtn'),
    newsletterForm: document.getElementById('newsletterForm'),
    newsletterEmail: document.getElementById('newsletterEmail'),
    toastRegion: document.getElementById('toastRegion'),
  };

  /* -------------------- Helpers -------------------- */
  function safeParse(str, fallback) {
    try {
      const parsed = JSON.parse(str);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  function t(key) {
    return window.SAMRA_I18N[state.lang]?.[key] ?? key;
  }

  function formatPrice(amount) {
    const rounded = Math.round(amount);
    const num = rounded.toLocaleString('en-US');
    return state.lang === 'ar' ? `${num} ${window.SAMRA_CONFIG.currency.ar}` : `${window.SAMRA_CONFIG.currency.en} ${num}`;
  }

  function getUnitPrice(product, weightId) {
    const weight = window.SAMRA_WEIGHTS.find((w) => w.id === weightId) || window.SAMRA_WEIGHTS[0];
    return Math.round((product.basePrice * weight.multiplier) / 10) * 10;
  }

  function getProduct(id) {
    return window.SAMRA_PRODUCTS.find((p) => p.id === id);
  }

  function getWeightLabel(weightId) {
    const w = window.SAMRA_WEIGHTS.find((x) => x.id === weightId);
    return w ? w.label[state.lang] : weightId;
  }

  function getGrindLabel(grindId) {
    const g = window.SAMRA_GRINDS.find((x) => x.id === grindId);
    return g ? g.label[state.lang] : grindId;
  }

  function getRoastLabel(roastKey) {
    const map = {
      light: 'roast.light',
      medium: 'roast.medium',
      'medium-dark': 'roast.mediumDark',
      dark: 'roast.dark',
    };
    return t(map[roastKey] || 'roast.medium');
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEYS.lang, state.lang);
    localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(state.cart));
    localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(state.wishlist));
    if (state.promoCode) {
      localStorage.setItem(STORAGE_KEYS.promo, state.promoCode);
    } else {
      localStorage.removeItem(STORAGE_KEYS.promo);
    }
  }

  function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    els.toastRegion.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 220ms ease';
      setTimeout(() => toast.remove(), 240);
    }, 2600);
  }

  function computeCartTotals() {
    const subtotal = state.cart.reduce((sum, item) => {
      const product = getProduct(item.productId);
      if (!product) return sum;
      return sum + getUnitPrice(product, item.weightId) * item.qty;
    }, 0);

    const discountRate = state.promoCode ? window.SAMRA_CONFIG.promoCodes[state.promoCode] || 0 : 0;
    const discount = Math.round(subtotal * discountRate);
    const afterDiscount = subtotal - discount;
    const threshold = window.SAMRA_CONFIG.freeShippingThreshold;
    const shipping =
      subtotal === 0 || afterDiscount >= threshold ? 0 : window.SAMRA_CONFIG.flatShippingFee;
    const total = afterDiscount + shipping;

    return { subtotal, discount, shipping, total, afterDiscount, threshold };
  }

  /* -------------------- Language / i18n -------------------- */
  function applyLanguage() {
    const isAr = state.lang === 'ar';
    els.html.lang = state.lang;
    els.html.dir = isAr ? 'rtl' : 'ltr';
    document.title = t('pageTitle');

    // Update lang toggle active state
    els.langToggle.querySelectorAll('.lang-option').forEach((span) => {
      span.classList.toggle('active', span.dataset.langLabel === state.lang);
    });

    // Update static elements
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      const value = t(key);
      if (value !== key) {
        if (value.includes('<')) {
          el.innerHTML = value;
        } else {
          el.textContent = value;
        }
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });

    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      el.setAttribute('aria-label', t(el.dataset.i18nAria));
    });

    renderProducts();
    renderBrewGuide();
    renderCart();
    renderWishlist();
    if (!els.quickViewModal.hidden) renderQuickViewContent();
    if (!els.checkoutModal.hidden && !els.checkoutFormView.hidden) renderCheckoutSummary();
  }

  function toggleLanguage() {
    state.lang = state.lang === 'ar' ? 'en' : 'ar';
    saveState();
    applyLanguage();
  }

  /* -------------------- Product Grid & Filters -------------------- */
  function getFilteredProducts() {
    const q = state.search.trim().toLowerCase();

    let list = window.SAMRA_PRODUCTS.filter((p) => {
      if (state.category !== 'all' && p.category !== state.category) return false;
      if (state.roast !== 'all' && p.roast !== state.roast) return false;
      if (!q) return true;

      const haystack = [
        p.name.ar,
        p.name.en,
        p.origin.ar,
        p.origin.en,
        p.description.ar,
        p.description.en,
        ...p.notes.ar,
        ...p.notes.en,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    if (state.sort === 'price-asc') {
      list = [...list].sort((a, b) => a.basePrice - b.basePrice);
    } else if (state.sort === 'price-desc') {
      list = [...list].sort((a, b) => b.basePrice - a.basePrice);
    } else if (state.sort === 'rating') {
      list = [...list].sort((a, b) => b.rating - a.rating);
    }

    return list;
  }

  function renderProducts() {
    const products = getFilteredProducts();
    const isFiltered =
      state.category !== 'all' || state.roast !== 'all' || state.search.trim() !== '';

    els.clearFiltersBtn.hidden = !isFiltered;
    els.resultsCount.textContent =
      state.lang === 'ar'
        ? `عرض ${products.length} من ${window.SAMRA_PRODUCTS.length} محاصيل`
        : `Showing ${products.length} of ${window.SAMRA_PRODUCTS.length} coffees`;

    if (products.length === 0) {
      els.productGrid.innerHTML = '';
      els.emptyState.hidden = false;
      return;
    }

    els.emptyState.hidden = true;
    const currencyLabel = window.SAMRA_CONFIG.currency[state.lang];
    const weightLabel = getWeightLabel('250g');

    els.productGrid.innerHTML = products
      .map((p) => {
        const isWished = state.wishlist.includes(p.id);
        const notesText = p.notes[state.lang].join(' • ');
        const dots = Array.from({ length: 5 }, (_, i) => {
          return `<span class="roast-dot ${i < p.roastLevel ? 'filled' : ''}"></span>`;
        }).join('');

        return `
          <article class="product-card" data-product-id="${p.id}">
            <div class="card-media">
              <img src="${p.image}" alt="${p.name[state.lang]}" loading="lazy" />
              <span class="card-badge">${p.badge[state.lang]}</span>
              <button
                type="button"
                class="wishlist-card-btn ${isWished ? 'active' : ''}"
                data-action="toggle-wish"
                data-id="${p.id}"
                aria-label="${t('aria.wishlist')}"
                aria-pressed="${isWished}"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
              </button>
              <div class="card-overlay-actions">
                <button type="button" class="btn btn-quick" data-action="quick-view" data-id="${p.id}">
                  ${t('card.quickView')}
                </button>
                <button type="button" class="btn btn-primary" data-action="quick-add" data-id="${p.id}">
                  ${t('card.quickAdd')}
                </button>
              </div>
            </div>

            <div class="card-body">
              <div class="card-meta-row">
                <span class="card-origin">${p.origin[state.lang]}</span>
                <span class="card-rating" aria-label="Rating ${p.rating}">
                  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.8l2.47 5.01 5.53.8-4 3.9.94 5.5L10 14.42l-4.94 2.6.94-5.5-4-3.9 5.53-.8L10 1.8z"/></svg>
                  ${p.rating.toFixed(1)}
                </span>
              </div>

              <button type="button" class="card-title" data-action="quick-view" data-id="${p.id}">
                ${p.name[state.lang]}
              </button>

              <p class="card-notes">${notesText}</p>

              <div class="roast-meter">
                <span class="roast-label">${t('card.roast')}: ${getRoastLabel(p.roast)}</span>
                <div class="roast-dots" aria-hidden="true">${dots}</div>
              </div>

              <div class="card-footer-row">
                <div class="card-price-block">
                  <span class="card-price">${p.basePrice.toLocaleString('en-US')}</span>
                  <span class="card-currency">${currencyLabel}</span>
                  <span class="card-weight">${weightLabel}</span>
                </div>
                <button type="button" class="card-add-btn" data-action="quick-add" data-id="${p.id}">
                  ${t('card.addBtn')}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function resetFilters() {
    state.category = 'all';
    state.roast = 'all';
    state.sort = 'featured';
    state.search = '';
    els.searchInput.value = '';
    els.roastFilter.value = 'all';
    els.sortSelect.value = 'featured';
    updateCategoryTabsUI();
    renderProducts();
  }

  function updateCategoryTabsUI() {
    els.categoryTabs.querySelectorAll('.tab-btn').forEach((btn) => {
      const active = btn.dataset.category === state.category;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  /* -------------------- Brew Guide -------------------- */
  function renderBrewGuide() {
    const recipe = window.SAMRA_BREW_GUIDE[state.brew] || window.SAMRA_BREW_GUIDE.espresso;
    els.brewDose.textContent = recipe.dose;
    els.brewWater.textContent = recipe.water;
    els.brewTemp.textContent = recipe.temp;
    els.brewTime.textContent = recipe.time;
    els.brewNote.textContent = recipe.note[state.lang];

    els.brewTabs.querySelectorAll('.brew-tab').forEach((btn) => {
      const active = btn.dataset.brew === state.brew;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  /* -------------------- Overlays / Drawers -------------------- */
  function closeAllOverlays() {
    els.overlayBackdrop.hidden = true;
    els.quickViewModal.hidden = true;
    els.cartDrawer.hidden = true;
    els.wishlistDrawer.hidden = true;
    els.checkoutModal.hidden = true;
    document.body.classList.remove('no-scroll');
  }

  function openOverlay(targetEl) {
    closeAllOverlays();
    els.overlayBackdrop.hidden = false;
    targetEl.hidden = false;
    document.body.classList.add('no-scroll');
  }

  /* -------------------- Quick View Modal -------------------- */
  function openQuickView(productId) {
    state.quickView = {
      productId,
      weightId: '250g',
      grindId: productId === 'yemen-cardamom' ? 'turkish' : 'whole',
      qty: 1,
    };
    renderQuickViewContent();
    openOverlay(els.quickViewModal);
  }

  function renderQuickViewContent() {
    const p = getProduct(state.quickView.productId);
    if (!p) return;

    const unitPrice = getUnitPrice(p, state.quickView.weightId);
    const totalPrice = unitPrice * state.quickView.qty;
    const isWished = state.wishlist.includes(p.id);

    const weightBtns = window.SAMRA_WEIGHTS.map(
      (w) => `
        <button type="button" class="opt-pill ${state.quickView.weightId === w.id ? 'active' : ''}" data-qv-weight="${w.id}">
          ${w.label[state.lang]}
        </button>
      `
    ).join('');

    const grindBtns = window.SAMRA_GRINDS.map(
      (g) => `
        <button type="button" class="opt-pill ${state.quickView.grindId === g.id ? 'active' : ''}" data-qv-grind="${g.id}">
          ${g.label[state.lang]}
        </button>
      `
    ).join('');

    els.qvContent.innerHTML = `
      <div class="qv-media">
        <img src="${p.image}" alt="${p.name[state.lang]}" />
      </div>
      <div class="qv-details">
        <div>
          <p class="eyebrow">${p.origin[state.lang]}</p>
          <h2 class="qv-title" id="qvTitle">${p.name[state.lang]}</h2>
        </div>

        <div class="qv-price">${formatPrice(totalPrice)}</div>
        <p class="qv-desc">${p.description[state.lang]}</p>

        <div class="qv-specs">
          <div class="qv-spec">
            <span>${t('qv.altitude')}</span>
            <strong>${p.specs.altitude[state.lang]}</strong>
          </div>
          <div class="qv-spec">
            <span>${t('qv.process')}</span>
            <strong>${p.specs.process[state.lang]}</strong>
          </div>
          <div class="qv-spec">
            <span>${t('qv.variety')}</span>
            <strong>${p.specs.variety[state.lang]}</strong>
          </div>
          <div class="qv-spec">
            <span>${t('qv.score')}</span>
            <strong>${p.specs.score} / 100</strong>
          </div>
        </div>

        <div class="option-group">
          <label>${t('qv.weight')}</label>
          <div class="option-pills">${weightBtns}</div>
        </div>

        <div class="option-group">
          <label>${t('qv.grind')}</label>
          <div class="option-pills">${grindBtns}</div>
        </div>

        <div class="qv-action-row">
          <div class="qty-stepper" aria-label="Quantity">
            <button type="button" data-qv-qty="-1" aria-label="Decrease">−</button>
            <span>${state.quickView.qty}</span>
            <button type="button" data-qv-qty="1" aria-label="Increase">+</button>
          </div>
          <button type="button" class="btn btn-primary" data-qv-add="true">
            ${t('qv.addToCart')}
          </button>
          <button type="button" class="qv-wish-btn ${isWished ? 'active' : ''}" data-action="toggle-wish" data-id="${p.id}" aria-label="${t('aria.wishlist')}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </button>
        </div>
      </div>
    `;
  }

  /* -------------------- Cart & Wishlist -------------------- */
  function addToCart(productId, weightId = '250g', grindId = 'whole', qty = 1) {
    const product = getProduct(productId);
    if (!product) return;

    const existing = state.cart.find(
      (item) =>
        item.productId === productId && item.weightId === weightId && item.grindId === grindId
    );
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        key: `${productId}_${weightId}_${grindId}`,
        productId,
        weightId,
        grindId,
        qty,
      });
    }

    saveState();
    renderCart();
    showToast(`${t('toast.addedCart')} ${product.name[state.lang]}`);
  }

  function updateCartQty(itemKey, delta) {
    const item = state.cart.find((i) => i.key === itemKey);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      state.cart = state.cart.filter((i) => i.key !== itemKey);
    }
    saveState();
    renderCart();
  }

  function removeCartItem(itemKey) {
    state.cart = state.cart.filter((i) => i.key !== itemKey);
    saveState();
    renderCart();
  }

  function renderCart() {
    const totalCount = state.cart.reduce((sum, i) => sum + i.qty, 0);
    els.cartCount.textContent = totalCount;
    els.cartCount.hidden = totalCount === 0;

    if (state.cart.length === 0) {
      els.shippingProgress.hidden = true;
      els.cartFooter.hidden = true;
      els.cartItemsContainer.innerHTML = `
        <div class="drawer-empty">
          <p>${t('cart.empty')}</p>
          <button type="button" class="btn btn-outline" id="cartBrowseBtn">${t('cart.shopNow')}</button>
        </div>
      `;
      const browseBtn = document.getElementById('cartBrowseBtn');
      if (browseBtn) {
        browseBtn.addEventListener('click', () => {
          closeAllOverlays();
          document.getElementById('collection').scrollIntoView({ behavior: 'smooth' });
        });
      }
      return;
    }

    const { subtotal, discount, shipping, total, afterDiscount, threshold } = computeCartTotals();

    // Free shipping progress bar
    els.shippingProgress.hidden = false;
    const remaining = Math.max(0, threshold - afterDiscount);
    const pct = Math.min(100, Math.round((afterDiscount / threshold) * 100));
    els.shippingProgressFill.style.width = `${pct}%`;
    els.shippingProgressText.textContent =
      remaining === 0
        ? state.lang === 'ar'
          ? 'مبروك! حصلت على شحن مجاني لطلبك.'
          : 'You have unlocked complimentary shipping!'
        : state.lang === 'ar'
        ? `أضف ${formatPrice(remaining)} أخرى للحصول على شحن مجاني`
        : `Add ${formatPrice(remaining)} more for complimentary shipping`;

    // Items
    els.cartItemsContainer.innerHTML = state.cart
      .map((item) => {
        const p = getProduct(item.productId);
        if (!p) return '';
        const unit = getUnitPrice(p, item.weightId);
        return `
          <div class="drawer-item">
            <img src="${p.image}" alt="${p.name[state.lang]}" />
            <div class="drawer-item-info">
              <div class="drawer-item-top">
                <h3 class="drawer-item-title">${p.name[state.lang]}</h3>
                <button type="button" class="item-remove-btn" data-cart-remove="${item.key}" aria-label="${t('cart.remove')}">
                  ${t('cart.remove')}
                </button>
              </div>
              <p class="drawer-item-meta">${getWeightLabel(item.weightId)} • ${getGrindLabel(item.grindId)}</p>
              <div class="drawer-item-bottom">
                <div class="qty-stepper">
                  <button type="button" data-cart-qty="${item.key}" data-delta="-1" aria-label="Decrease">−</button>
                  <span>${item.qty}</span>
                  <button type="button" data-cart-qty="${item.key}" data-delta="1" aria-label="Increase">+</button>
                </div>
                <span class="drawer-item-price">${formatPrice(unit * item.qty)}</span>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    // Totals
    els.cartFooter.hidden = false;
    els.cartSubtotal.textContent = formatPrice(subtotal);
    els.cartDiscountRow.hidden = discount === 0;
    els.cartDiscount.textContent = `−${formatPrice(discount)}`;
    els.cartShipping.textContent = shipping === 0 ? t('cart.shippingFree') : formatPrice(shipping);
    els.cartTotal.textContent = formatPrice(total);

    if (state.promoCode) {
      els.promoInput.value = state.promoCode;
      els.promoFeedback.hidden = false;
      els.promoFeedback.className = 'promo-feedback ok';
      els.promoFeedback.textContent = t('cart.promoApplied');
    }
  }

  function toggleWishlist(productId) {
    const idx = state.wishlist.indexOf(productId);
    if (idx >= 0) {
      state.wishlist.splice(idx, 1);
      showToast(t('toast.removedWish'));
    } else {
      state.wishlist.push(productId);
      showToast(t('toast.addedWish'));
    }
    saveState();
    renderProducts();
    renderWishlist();
    if (!els.quickViewModal.hidden) renderQuickViewContent();
  }

  function renderWishlist() {
    els.wishlistCount.textContent = state.wishlist.length;
    els.wishlistCount.hidden = state.wishlist.length === 0;

    if (state.wishlist.length === 0) {
      els.wishlistItemsContainer.innerHTML = `
        <div class="drawer-empty">
          <p>${t('wishlist.empty')}</p>
        </div>
      `;
      return;
    }

    els.wishlistItemsContainer.innerHTML = state.wishlist
      .map((id) => {
        const p = getProduct(id);
        if (!p) return '';
        return `
          <div class="drawer-item">
            <img src="${p.image}" alt="${p.name[state.lang]}" />
            <div class="drawer-item-info">
              <div class="drawer-item-top">
                <h3 class="drawer-item-title">${p.name[state.lang]}</h3>
                <button type="button" class="item-remove-btn" data-wish-remove="${p.id}">
                  ${t('cart.remove')}
                </button>
              </div>
              <p class="drawer-item-meta">${p.origin[state.lang]} • ${getWeightLabel('250g')}</p>
              <div class="drawer-item-bottom">
                <button type="button" class="card-add-btn" data-wish-move="${p.id}">
                  ${t('wishlist.moveToCart')}
                </button>
                <span class="drawer-item-price">${formatPrice(p.basePrice)}</span>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  /* -------------------- Checkout -------------------- */
  function openCheckout() {
    if (state.cart.length === 0) return;
    els.checkoutFormView.hidden = false;
    els.checkoutSuccessView.hidden = true;
    els.checkoutError.hidden = true;
    renderCheckoutSummary();
    openOverlay(els.checkoutModal);
  }

  function renderCheckoutSummary() {
    const { subtotal, discount, shipping, total } = computeCartTotals();

    const itemsHtml = state.cart
      .map((item) => {
        const p = getProduct(item.productId);
        if (!p) return '';
        const line = getUnitPrice(p, item.weightId) * item.qty;
        return `
          <div class="summary-item">
            <span>${p.name[state.lang]} × ${item.qty} <small>(${getWeightLabel(item.weightId)})</small></span>
            <strong>${formatPrice(line)}</strong>
          </div>
        `;
      })
      .join('');

    els.checkoutSummary.innerHTML = `
      <h3>${t('checkout.summaryTitle')}</h3>
      ${itemsHtml}
      <div class="cart-totals">
        <div class="total-row">
          <span>${t('cart.subtotal')}</span>
          <span>${formatPrice(subtotal)}</span>
        </div>
        ${
          discount > 0
            ? `<div class="total-row discount-row">
                 <span>${t('cart.discount')}</span>
                 <span>−${formatPrice(discount)}</span>
               </div>`
            : ''
        }
        <div class="total-row">
          <span>${t('cart.shipping')}</span>
          <span>${shipping === 0 ? t('cart.shippingFree') : formatPrice(shipping)}</span>
        </div>
        <div class="total-row grand-total">
          <span>${t('cart.total')}</span>
          <span>${formatPrice(total)}</span>
        </div>
      </div>
    `;
  }

  /* -------------------- Event Listeners -------------------- */
  function bindEvents() {
    // Sticky header elevation
    window.addEventListener(
      'scroll',
      () => {
        els.header.classList.toggle('scrolled', window.scrollY > 24);
      },
      { passive: true }
    );

    // Language toggle
    els.langToggle.addEventListener('click', toggleLanguage);
    els.footerLangBtn.addEventListener('click', toggleLanguage);

    // Mobile menu
    els.mobileMenuBtn.addEventListener('click', () => {
      const open = els.mobileNav.hidden;
      els.mobileNav.hidden = !open;
      els.mobileMenuBtn.setAttribute('aria-expanded', String(open));
    });
    els.mobileNav.addEventListener('click', (e) => {
      if (e.target.closest('a')) {
        els.mobileNav.hidden = true;
        els.mobileMenuBtn.setAttribute('aria-expanded', 'false');
      }
    });

    // Quick category anchor links in nav/footer
    document.querySelectorAll('[data-filter-link]').forEach((link) => {
      link.addEventListener('click', () => {
        state.category = link.dataset.filterLink;
        updateCategoryTabsUI();
        renderProducts();
      });
    });

    // Search icon scrolls & focuses search box
    els.searchFocusBtn.addEventListener('click', () => {
      document.getElementById('collection').scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => els.searchInput.focus(), 420);
    });

    // Filter controls
    els.categoryTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.tab-btn');
      if (!btn) return;
      state.category = btn.dataset.category;
      updateCategoryTabsUI();
      renderProducts();
    });

    els.searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      renderProducts();
    });

    els.roastFilter.addEventListener('change', (e) => {
      state.roast = e.target.value;
      renderProducts();
    });

    els.sortSelect.addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderProducts();
    });

    els.clearFiltersBtn.addEventListener('click', resetFilters);
    els.emptyResetBtn.addEventListener('click', resetFilters);

    // Product grid delegated actions
    els.productGrid.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-action]');
      if (!trigger) return;
      const { action, id } = trigger.dataset;
      if (action === 'toggle-wish') toggleWishlist(id);
      if (action === 'quick-view') openQuickView(id);
      if (action === 'quick-add') {
        const defaultGrind = id === 'yemen-cardamom' ? 'turkish' : 'whole';
        addToCart(id, '250g', defaultGrind, 1);
      }
    });

    // Brew guide tabs
    els.brewTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.brew-tab');
      if (!btn) return;
      state.brew = btn.dataset.brew;
      renderBrewGuide();
    });

    // Overlay open/close
    els.cartOpenBtn.addEventListener('click', () => {
      renderCart();
      openOverlay(els.cartDrawer);
    });
    els.wishlistOpenBtn.addEventListener('click', () => {
      renderWishlist();
      openOverlay(els.wishlistDrawer);
    });
    els.cartCloseBtn.addEventListener('click', closeAllOverlays);
    els.wishlistCloseBtn.addEventListener('click', closeAllOverlays);
    els.qvCloseBtn.addEventListener('click', closeAllOverlays);
    els.checkoutCloseBtn.addEventListener('click', closeAllOverlays);
    els.overlayBackdrop.addEventListener('click', closeAllOverlays);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllOverlays();
    });

    // Quick view modal delegated actions
    els.qvContent.addEventListener('click', (e) => {
      const weightBtn = e.target.closest('[data-qv-weight]');
      if (weightBtn) {
        state.quickView.weightId = weightBtn.dataset.qvWeight;
        renderQuickViewContent();
        return;
      }
      const grindBtn = e.target.closest('[data-qv-grind]');
      if (grindBtn) {
        state.quickView.grindId = grindBtn.dataset.qvGrind;
        renderQuickViewContent();
        return;
      }
      const qtyBtn = e.target.closest('[data-qv-qty]');
      if (qtyBtn) {
        state.quickView.qty = Math.max(1, state.quickView.qty + Number(qtyBtn.dataset.qvQty));
        renderQuickViewContent();
        return;
      }
      if (e.target.closest('[data-qv-add]')) {
        addToCart(
          state.quickView.productId,
          state.quickView.weightId,
          state.quickView.grindId,
          state.quickView.qty
        );
        openOverlay(els.cartDrawer);
        return;
      }
      const wishBtn = e.target.closest('[data-action="toggle-wish"]');
      if (wishBtn) {
        toggleWishlist(wishBtn.dataset.id);
      }
    });

    // Cart drawer delegated actions
    els.cartItemsContainer.addEventListener('click', (e) => {
      const qtyBtn = e.target.closest('[data-cart-qty]');
      if (qtyBtn) {
        updateCartQty(qtyBtn.dataset.cartQty, Number(qtyBtn.dataset.delta));
        return;
      }
      const remBtn = e.target.closest('[data-cart-remove]');
      if (remBtn) {
        removeCartItem(remBtn.dataset.cartRemove);
      }
    });

    // Wishlist drawer delegated actions
    els.wishlistItemsContainer.addEventListener('click', (e) => {
      const remBtn = e.target.closest('[data-wish-remove]');
      if (remBtn) {
        toggleWishlist(remBtn.dataset.wishRemove);
        return;
      }
      const moveBtn = e.target.closest('[data-wish-move]');
      if (moveBtn) {
        const id = moveBtn.dataset.wishMove;
        addToCart(id, '250g', id === 'yemen-cardamom' ? 'turkish' : 'whole', 1);
        openOverlay(els.cartDrawer);
      }
    });

    // Promo code form
    els.promoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = els.promoInput.value.trim().toUpperCase();
      els.promoFeedback.hidden = false;

      if (window.SAMRA_CONFIG.promoCodes[code]) {
        state.promoCode = code;
        saveState();
        els.promoFeedback.className = 'promo-feedback ok';
        els.promoFeedback.textContent = t('cart.promoApplied');
        renderCart();
      } else {
        state.promoCode = null;
        saveState();
        els.promoFeedback.className = 'promo-feedback err';
        els.promoFeedback.textContent = t('cart.promoInvalid');
        renderCart();
      }
    });

    // Checkout open & payment switch
    els.checkoutOpenBtn.addEventListener('click', openCheckout);

    els.checkoutForm.querySelectorAll('input[name="paymentMethod"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        els.checkoutForm.querySelectorAll('.payment-card').forEach((card) => {
          card.classList.toggle('active', card.contains(radio) && radio.checked);
        });
        els.cardDetailsFields.hidden = radio.value !== 'card';
      });
    });

    // Checkout submit
    els.checkoutForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('coName').value.trim();
      const phone = document.getElementById('coPhone').value.trim();
      const address = document.getElementById('coAddress').value.trim();
      const citySelect = document.getElementById('coCity');
      const cityLabel = citySelect.options[citySelect.selectedIndex].textContent;

      if (!name || !phone || !address) {
        els.checkoutError.textContent = t('checkout.validationError');
        els.checkoutError.hidden = false;
        return;
      }

      els.checkoutError.hidden = true;
      const refNum = `QHW-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      els.orderRefCode.textContent = refNum;
      els.successDescText.textContent =
        state.lang === 'ar'
          ? `شكراً يا ${name}! سنقوم بتحميص طلبك وتجهيزه للشحن إلى ${cityLabel} خلال 24 ساعة، وسنتواصل معك على ${phone}.`
          : `Thank you, ${name}! Your coffee is queued for small-batch roasting and dispatch to ${cityLabel} within 24 hours. We will confirm on ${phone}.`;

      // Reset cart & promo
      state.cart = [];
      state.promoCode = null;
      els.promoInput.value = '';
      els.promoFeedback.hidden = true;
      saveState();
      renderCart();

      els.checkoutForm.reset();
      els.checkoutForm.querySelectorAll('.payment-card').forEach((card) => {
        const input = card.querySelector('input[name="paymentMethod"]');
        card.classList.toggle('active', Boolean(input && input.checked));
      });
      els.cardDetailsFields.hidden = true;
      els.checkoutFormView.hidden = true;
      els.checkoutSuccessView.hidden = false;
    });

    els.continueShoppingBtn.addEventListener('click', closeAllOverlays);

    // Newsletter signup
    els.newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!els.newsletterEmail.value.trim()) return;
      showToast(t('toast.newsletter'));
      els.newsletterForm.reset();
    });
  }

  /* -------------------- Initialize -------------------- */
  bindEvents();
  applyLanguage();
})();
