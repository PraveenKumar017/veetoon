(function () {
  const data = window.VEETOON_DATA;
  if (!data) return;

  const brand = data.brand;
  const symbol = brand.currency_symbol || '₹';

  const CATEGORY_COLORS = {
    'good-morning': '#C18936',
    'breakfast': '#0E7C44',
    'mid-morning': '#6E180F',
    'lunch': '#3B2314',
    'evening': '#143D29',
    'dinner': '#4E7B3E',
    'good-night': '#5A432B'
  };

  const VALUE_GLYPHS = ['✦', '❋', '◈', '✧'];

  const categories = data.catalog.map((cat) => ({
    ...cat,
    color: CATEGORY_COLORS[cat.category_id] || brandColor()
  }));

  function brandColor() {
    return '#143D29';
  }

  const products = categories.flatMap((cat) =>
    cat.products.map((p) => ({ ...p, category: cat }))
  );
  const productById = new Map(products.map((p) => [p.id, p]));

  const state = {
    category: 'all',
    query: '',
    sort: 'featured',
    selectedVariant: {},
    cart: loadCart()
  };

  const el = {
    ribbon: document.getElementById('values-ribbon'),
    valuesGrid: document.getElementById('values-grid'),
    categoryNav: document.getElementById('category-nav'),
    catalogTitle: document.getElementById('catalog-title'),
    catalogSubtitle: document.getElementById('catalog-subtitle'),
    resultMeta: document.getElementById('result-meta'),
    grid: document.getElementById('product-grid'),
    emptyState: document.getElementById('empty-state'),
    searchForm: document.getElementById('search-form'),
    searchInput: document.getElementById('search-input'),
    searchClear: document.getElementById('search-clear'),
    sortSelect: document.getElementById('sort-select'),
    resetFilters: document.getElementById('reset-filters'),
    cartToggle: document.getElementById('cart-toggle'),
    cartCount: document.getElementById('cart-count'),
    cartDrawer: document.getElementById('cart-drawer'),
    cartOverlay: document.getElementById('cart-overlay'),
    cartClose: document.getElementById('cart-close'),
    cartItems: document.getElementById('cart-items'),
    cartFooter: document.getElementById('cart-footer'),
    cartSubtotal: document.getElementById('cart-subtotal'),
    checkoutBtn: document.getElementById('checkout-btn'),
    continueShopping: document.getElementById('continue-shopping'),
    checkoutModal: document.getElementById('checkout-modal'),
    checkoutClose: document.getElementById('checkout-close'),
    checkoutView: document.getElementById('checkout-view'),
    checkoutSummary: document.getElementById('checkout-summary'),
    checkoutForm: document.getElementById('checkout-form'),
    confirmation: document.getElementById('order-confirmation'),
    confirmationMessage: document.getElementById('confirmation-message'),
    doneBtn: document.getElementById('done-btn'),
    toast: document.getElementById('toast')
  };

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);
  }

  function formatPrice(amount) {
    return symbol + Number(amount).toLocaleString('en-IN');
  }

  function loadCart() {
    try {
      const saved = JSON.parse(localStorage.getItem('veetoon-cart-v1') || '[]');
      return Array.isArray(saved) ? saved.filter((item) =>
        productById.has(item.productId) &&
        Number.isInteger(item.variantIndex) &&
        item.variantIndex >= 0 &&
        item.variantIndex < productById.get(item.productId).variants.length &&
        Number.isInteger(item.qty) && item.qty > 0
      ) : [];
    } catch (err) {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem('veetoon-cart-v1', JSON.stringify(state.cart));
    } catch (err) {
      // Storage unavailable; cart remains in memory for this session.
    }
  }

  let toastTimer;
  function showToast(message) {
    el.toast.textContent = message;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.hidden = true; }, 2400);
  }

  function renderBrandValues() {
    el.ribbon.innerHTML = brand.core_values
      .map((value) => `<span>${escapeHtml(value)}</span>`)
      .join('');

    el.valuesGrid.innerHTML = brand.core_values
      .map((value, i) => `
        <div class="value-card">
          <div class="value-icon" aria-hidden="true">${VALUE_GLYPHS[i % VALUE_GLYPHS.length]}</div>
          <h3>${escapeHtml(value)}</h3>
        </div>
      `)
      .join('');
  }

  function renderCategoryNav() {
    const all = [{ id: 'all', name: 'All Blends', count: products.length }].concat(
      categories.map((cat) => ({ id: cat.category_id, name: cat.category_name, count: cat.products.length }))
    );
    el.categoryNav.innerHTML = all.map((cat) => `
      <button type="button" class="category-pill ${state.category === cat.id ? 'is-active' : ''}"
              data-category="${escapeHtml(cat.id)}" aria-pressed="${state.category === cat.id}">
        ${escapeHtml(cat.name)} <small>${cat.count}</small>
      </button>
    `).join('');
  }

  function getFilteredProducts() {
    const q = state.query.trim().toLowerCase();
    let list = products.filter((p) => {
      if (state.category !== 'all' && p.category.category_id !== state.category) return false;
      if (!q) return true;
      const haystack = [
        p.name, p.full_name, p.tamil_name || '', p.benefit_tag,
        p.category.category_name, ...p.highlights
      ].join(' ').toLowerCase();
      return haystack.includes(q);
    });

    const currentVariant = (p) => p.variants[state.selectedVariant[p.id] || 0].price;

    if (state.sort === 'price-asc') list.sort((a, b) => currentVariant(a) - currentVariant(b));
    else if (state.sort === 'price-desc') list.sort((a, b) => currentVariant(b) - currentVariant(a));
    else if (state.sort === 'name-asc') list.sort((a, b) => a.name.localeCompare(b.name));

    return list;
  }

  function cardHtml(product) {
    const variantIndex = state.selectedVariant[product.id] || 0;
    const variant = product.variants[variantIndex];
    const cat = product.category;
    const color = cat.color;
    const shortName = product.name.replace(/\s*Mix$|\s*Podi$|\s*Powder$/, '');

    return `
      <article class="product-card" data-product-id="${escapeHtml(product.id)}" style="--cat: ${color}">
        <div class="card-visual">
          <span class="benefit-tag">${escapeHtml(product.benefit_tag)}</span>
          <div class="mini-pack" aria-hidden="true">
            <span class="mini-pack-brand">VEETOON</span>
            <span class="mini-pack-leaf">&#10047;</span>
            <span class="mini-pack-name">${escapeHtml(shortName)}</span>
            <span class="mini-pack-foot">${escapeHtml(cat.category_name.toUpperCase())}</span>
          </div>
        </div>
        <div class="card-body">
          ${product.tamil_name ? `<p class="card-tamil" lang="ta">${escapeHtml(product.tamil_name)}</p>` : ''}
          <h3 class="card-title">${escapeHtml(product.name)}</h3>
          <p class="card-fullname">${escapeHtml(product.full_name)}</p>
          <div class="highlights">
            ${product.highlights.map((h) => `<span class="highlight-chip">${escapeHtml(h)}</span>`).join('')}
          </div>
          ${product.variants.length > 1 ? `
            <p class="variant-label">Choose size</p>
            <div class="variant-options" role="group" aria-label="Size for ${escapeHtml(product.name)}">
              ${product.variants.map((v, i) => `
                <button type="button" class="variant-btn ${i === variantIndex ? 'is-selected' : ''}"
                        data-variant="${i}" aria-pressed="${i === variantIndex}">${v.weight_g}g</button>
              `).join('')}
            </div>
          ` : ''}
          <div class="card-bottom">
            <div class="card-price">
              <span class="price-value">${formatPrice(variant.price)}</span>
              <small>${variant.weight_g}g pack</small>
            </div>
            <button type="button" class="add-btn" data-add="${escapeHtml(product.id)}">Add to Cart</button>
          </div>
        </div>
      </article>
    `;
  }

  function renderProducts() {
    const activeCat = categories.find((c) => c.category_id === state.category);
    el.catalogTitle.textContent = activeCat ? activeCat.category_name : 'All Blends';
    el.catalogSubtitle.textContent = activeCat
      ? activeCat.subtitle
      : 'From your first sip in the morning to a warm cup before bed.';

    const list = getFilteredProducts();
    el.resultMeta.textContent = `${list.length} ${list.length === 1 ? 'blend' : 'blends'}${state.query ? ` matching "${state.query.trim()}"` : ''}`;
    el.grid.innerHTML = list.map(cardHtml).join('');
    el.grid.hidden = list.length === 0;
    el.emptyState.hidden = list.length !== 0;
  }

  function updateCard(card, product, variantIndex) {
    state.selectedVariant[product.id] = variantIndex;
    const variant = product.variants[variantIndex];
    card.querySelectorAll('.variant-btn').forEach((btn) => {
      const selected = Number(btn.dataset.variant) === variantIndex;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-pressed', String(selected));
    });
    card.querySelector('.price-value').textContent = formatPrice(variant.price);
    card.querySelector('.card-price small').textContent = `${variant.weight_g}g pack`;
  }

  function cartSubtotal() {
    return state.cart.reduce((sum, item) => {
      const p = productById.get(item.productId);
      return sum + p.variants[item.variantIndex].price * item.qty;
    }, 0);
  }

  function cartItemCount() {
    return state.cart.reduce((sum, item) => sum + item.qty, 0);
  }

  function renderCart() {
    const count = cartItemCount();
    el.cartCount.textContent = count;
    el.cartToggle.setAttribute('aria-label', `Open cart, ${count} ${count === 1 ? 'item' : 'items'}`);

    if (state.cart.length === 0) {
      el.cartItems.innerHTML = `
        <div class="cart-empty">
          <strong>Your basket is empty</strong>
          <p>Explore our blends and add your favourites.</p>
        </div>
      `;
      el.cartFooter.hidden = true;
      return;
    }

    el.cartFooter.hidden = false;
    el.cartItems.innerHTML = state.cart.map((item) => {
      const p = productById.get(item.productId);
      const v = p.variants[item.variantIndex];
      return `
        <div class="cart-item" data-key="${escapeHtml(item.key)}" style="--cat: ${p.category.color}">
          <div class="cart-swatch" aria-hidden="true">${escapeHtml(p.name.charAt(0))}</div>
          <div>
            <div class="cart-item-top">
              <span class="cart-item-name">${escapeHtml(p.name)}</span>
              <span class="cart-item-price">${formatPrice(v.price * item.qty)}</span>
            </div>
            <p class="cart-item-meta">${v.weight_g}g · ${formatPrice(v.price)} each</p>
            <div class="cart-item-controls">
              <div class="qty-control">
                <button type="button" data-qty="-1" aria-label="Decrease quantity of ${escapeHtml(p.name)}">&minus;</button>
                <span>${item.qty}</span>
                <button type="button" data-qty="1" aria-label="Increase quantity of ${escapeHtml(p.name)}">+</button>
              </div>
              <button type="button" class="remove-btn" data-remove>Remove</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    el.cartSubtotal.textContent = formatPrice(cartSubtotal());
  }

  function addToCart(productId, variantIndex) {
    const key = `${productId}::${variantIndex}`;
    const existing = state.cart.find((item) => item.key === key);
    if (existing) existing.qty += 1;
    else state.cart.push({ key, productId, variantIndex, qty: 1 });
    saveCart();
    renderCart();
    showToast(`${productById.get(productId).name} added to cart`);
  }

  function openCart() {
    el.cartOverlay.hidden = false;
    el.cartDrawer.classList.add('is-open');
    el.cartDrawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
  }

  function closeCart() {
    el.cartDrawer.classList.remove('is-open');
    el.cartDrawer.setAttribute('aria-hidden', 'true');
    el.cartOverlay.hidden = true;
    document.body.classList.remove('no-scroll');
  }

  function openCheckout() {
    if (state.cart.length === 0) return;
    const count = cartItemCount();
    el.checkoutSummary.textContent = `${count} ${count === 1 ? 'item' : 'items'} · Total ${formatPrice(cartSubtotal())}`;
    el.checkoutView.hidden = false;
    el.confirmation.hidden = true;
    closeCart();
    el.checkoutModal.hidden = false;
    document.body.classList.add('no-scroll');
  }

  function closeCheckout() {
    el.checkoutModal.hidden = true;
    document.body.classList.remove('no-scroll');
  }

  function resetFilters() {
    state.category = 'all';
    state.query = '';
    el.searchInput.value = '';
    el.searchClear.hidden = true;
    renderCategoryNav();
    renderProducts();
  }

  el.categoryNav.addEventListener('click', (e) => {
    const btn = e.target.closest('.category-pill');
    if (!btn) return;
    state.category = btn.dataset.category;
    renderCategoryNav();
    renderProducts();
  });

  el.grid.addEventListener('click', (e) => {
    const card = e.target.closest('.product-card');
    if (!card) return;
    const product = productById.get(card.dataset.productId);
    if (!product) return;

    const variantBtn = e.target.closest('.variant-btn');
    if (variantBtn) {
      updateCard(card, product, Number(variantBtn.dataset.variant));
      return;
    }
    const addBtn = e.target.closest('.add-btn');
    if (addBtn) {
      const variantIndex = state.selectedVariant[product.id] || 0;
      addToCart(product.id, variantIndex);
      addBtn.classList.add('is-added');
      addBtn.textContent = 'Added ✓';
      setTimeout(() => {
        addBtn.classList.remove('is-added');
        addBtn.textContent = 'Add to Cart';
      }, 900);
    }
  });

  el.searchInput.addEventListener('input', () => {
    state.query = el.searchInput.value;
    el.searchClear.hidden = !state.query;
    renderProducts();
  });

  el.searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
  });

  el.searchClear.addEventListener('click', () => {
    state.query = '';
    el.searchInput.value = '';
    el.searchClear.hidden = true;
    renderProducts();
    el.searchInput.focus();
  });

  el.sortSelect.addEventListener('change', () => {
    state.sort = el.sortSelect.value;
    renderProducts();
  });

  el.resetFilters.addEventListener('click', resetFilters);

  el.cartToggle.addEventListener('click', openCart);
  el.cartClose.addEventListener('click', closeCart);
  el.cartOverlay.addEventListener('click', closeCart);
  el.continueShopping.addEventListener('click', closeCart);
  el.checkoutBtn.addEventListener('click', openCheckout);

  el.cartItems.addEventListener('click', (e) => {
    const row = e.target.closest('.cart-item');
    if (!row) return;
    const index = state.cart.findIndex((item) => item.key === row.dataset.key);
    if (index === -1) return;

    const qtyBtn = e.target.closest('[data-qty]');
    if (qtyBtn) {
      state.cart[index].qty += Number(qtyBtn.dataset.qty);
      if (state.cart[index].qty <= 0) state.cart.splice(index, 1);
    } else if (e.target.closest('[data-remove]')) {
      state.cart.splice(index, 1);
    } else {
      return;
    }
    saveCart();
    renderCart();
  });

  el.checkoutClose.addEventListener('click', closeCheckout);
  el.checkoutModal.addEventListener('click', (e) => {
    if (e.target === el.checkoutModal) closeCheckout();
  });

  el.checkoutForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const name = form.elements.name.value.trim();
    const payment = form.elements.payment.value;
    const total = formatPrice(cartSubtotal());
    const orderId = 'VT-' + String(Date.now()).slice(-6);

    state.cart = [];
    saveCart();
    renderCart();
    form.reset();

    el.confirmationMessage.textContent =
      `Thank you, ${name}! Order ${orderId} for ${total} (${payment}) has been recorded.`;
    el.checkoutView.hidden = true;
    el.confirmation.hidden = false;
  });

  el.doneBtn.addEventListener('click', closeCheckout);

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!el.checkoutModal.hidden) closeCheckout();
    else if (el.cartDrawer.classList.contains('is-open')) closeCart();
  });

  renderBrandValues();
  renderCategoryNav();
  renderProducts();
  renderCart();
})();
