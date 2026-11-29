// =========================================================================
    // 1. PRODUCT CATALOG DATA (JS Objects rendered dynamically into the DOM)
    // =========================================================================
    const PRODUCTS = [
      {
        id: 'prod-headphones',
        name: 'Aether Studio ANC Headphones',
        category: 'Audio & Tech',
        price: 4999,
        originalPrice: 6499,
        rating: 4.8,
        reviews: 142,
        badge: 'Bestseller',
        description: 'Over-ear wireless headphones with hybrid active noise cancellation, 40-hour battery life, and memory-foam ear cushions.',
        specs: ['Bluetooth 5.3 Multipoint', '40h Battery + USB-C Fast Charge', 'Active Noise Cancellation (-38dB)'],
        image: 'images/headphones.jpg'
      },
      {
        id: 'prod-watch',
        name: 'Pulse Minimalist Smart Watch',
        category: 'Audio & Tech',
        price: 3499,
        originalPrice: 4299,
        rating: 4.6,
        reviews: 98,
        badge: 'New',
        description: 'Brushed aluminum round smartwatch with SpO2 tracking, 100+ workout modes, and a soft midnight navy silicone strap.',
        specs: ['AMOLED Always-On Display', '5 ATM Water Resistant', '10-Day Battery Life'],
        image: 'images/watch.jpg'
      },
      {
        id: 'prod-coffee',
        name: 'Terracotta Pour-Over Coffee Set',
        category: 'Home & Desk',
        price: 1850,
        originalPrice: 2200,
        rating: 4.9,
        reviews: 76,
        badge: 'Handcrafted',
        description: 'Wheel-thrown speckled stoneware coffee dripper paired with two matching terracotta-base mugs for slow morning brews.',
        specs: ['Lead-Free Stoneware Clay', 'Includes Dripper + 2 Mugs (280ml)', 'Dishwasher & Microwave Safe'],
        image: 'images/coffee-set.jpg'
      },
      {
        id: 'prod-backpack',
        name: 'Cognac Heritage Leather Backpack',
        category: 'Lifestyle',
        price: 3899,
        originalPrice: 4999,
        rating: 4.7,
        reviews: 64,
        badge: 'Top Pick',
        description: 'Structured full-grain tan leather everyday backpack with a padded 15-inch laptop sleeve and brass hardware.',
        specs: ['Fits up to 15.6" Laptop', 'Water-Resistant Cotton Lining', 'Quick-Access Front Zip Pocket'],
        image: 'images/backpack.jpg'
      },
      {
        id: 'prod-keyboard',
        name: 'Kanso 75% Mechanical Keyboard',
        category: 'Audio & Tech',
        price: 5499,
        originalPrice: 6799,
        rating: 4.9,
        reviews: 118,
        badge: 'Popular',
        description: 'Hot-swappable compact wireless mechanical keyboard with warm retro PBT keycaps, tactile switches, and a rotary volume knob.',
        specs: ['Tri-Mode: 2.4GHz / BT 5.1 / USB-C', 'Hot-Swappable Tactile Switches', 'CNC Aluminum Volume Knob'],
        image: 'images/keyboard.jpg'
      },
      {
        id: 'prod-lamp',
        name: 'Walnut & Brass LED Desk Lamp',
        category: 'Home & Desk',
        price: 2299,
        originalPrice: 2899,
        rating: 4.8,
        reviews: 89,
        badge: 'Studio Pick',
        description: 'Articulated walnut wood and matte brass desk lamp offering flicker-free warm ambient lighting with touch dimming.',
        specs: ['3 Color Temperatures (3000K–5000K)', 'Stepless Touch Dimmer', 'Solid Walnut Arm & Brass Joints'],
        image: 'images/desk-lamp.jpg'
      }
    ];

    const PROMO_CODES = {
      WELCOME10: { type: 'percent', value: 10, minOrder: 0, label: '10% Off (WELCOME10)' },
      BAZAAR500: { type: 'flat', value: 500, minOrder: 3000, label: '₹500 Off (BAZAAR500)' }
    };

    const FREE_SHIPPING_THRESHOLD = 2500;
    const FLAT_SHIPPING_FEE = 149;

    // =========================================================================
    // 2. APPLICATION STATE
    // =========================================================================
    const state = {
      cart: {},         // { [productId]: quantity }
      wishlist: new Set(),
      activeCategory: 'All',
      searchQuery: '',
      sortBy: 'featured',
      onlyWishlist: false,
      appliedPromo: null
    };

    // Currency formatter for Indian Rupees (₹) with Indian comma grouping (e.g., ₹12,499)
    const formatINR = (amount) => {
      const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
      }).format(safeAmount);
    };

    // Safe localStorage persistence
    function loadPersistedState() {
      try {
        const savedCart = JSON.parse(localStorage.getItem('bazaarly_cart_v1') || '{}');
        if (savedCart && typeof savedCart === 'object') {
          Object.entries(savedCart).forEach(([id, qty]) => {
            if (PRODUCTS.some(p => p.id === id) && Number.isInteger(qty) && qty > 0) {
              state.cart[id] = qty;
            }
          });
        }
        const savedWish = JSON.parse(localStorage.getItem('bazaarly_wish_v1') || '[]');
        if (Array.isArray(savedWish)) {
          savedWish.forEach(id => {
            if (PRODUCTS.some(p => p.id === id)) state.wishlist.add(id);
          });
        }
      } catch (e) {
        // Fallback to in-memory state when storage is unavailable
      }
    }

    function persistState() {
      try {
        localStorage.setItem('bazaarly_cart_v1', JSON.stringify(state.cart));
        localStorage.setItem('bazaarly_wish_v1', JSON.stringify(Array.from(state.wishlist)));
      } catch (e) {
        // Ignore storage quota or privacy-mode errors
      }
    }

    // =========================================================================
    // 3. CART CALCULATIONS
    // =========================================================================
    function getCartItems() {
      return Object.entries(state.cart)
        .filter(([, qty]) => qty > 0)
        .map(([id, qty]) => {
          const product = PRODUCTS.find(p => p.id === id);
          return product ? { ...product, qty, lineTotal: product.price * qty } : null;
        })
        .filter(Boolean);
    }

    function calculateTotals() {
      const items = getCartItems();
      const itemCount = items.reduce((sum, item) => sum + item.qty, 0);
      const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);

      let discount = 0;
      let promoLabel = '';
      if (state.appliedPromo && PROMO_CODES[state.appliedPromo]) {
        const promo = PROMO_CODES[state.appliedPromo];
        if (subtotal >= promo.minOrder) {
          discount = promo.type === 'percent'
            ? Math.round((subtotal * promo.value) / 100)
            : Math.min(promo.value, subtotal);
          promoLabel = promo.label;
        }
      }

      const afterDiscount = Math.max(0, subtotal - discount);
      const shipping = itemCount === 0 ? 0 : (afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE);
      const grandTotal = afterDiscount + shipping;
      const gstIncluded = Math.round((afterDiscount * 18) / 118);

      return { items, itemCount, subtotal, discount, promoLabel, shipping, grandTotal, gstIncluded };
    }

    // =========================================================================
    // 4. RENDERING FUNCTIONS
    // =========================================================================
    function renderCategories() {
      const categories = ['All', ...new Set(PRODUCTS.map(p => p.category))];
      const container = document.getElementById('categoryTabs');
      container.innerHTML = categories.map(cat => {
        const isActive = !state.onlyWishlist && state.activeCategory === cat;
        return `
          <button
            type="button"
            data-category="${cat}"
            class="px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
              isActive
                ? 'bg-stone-900 text-white shadow-sm'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
            }"
          >
            ${cat}
          </button>
        `;
      }).join('');
    }

    function getFilteredProducts() {
      const q = state.searchQuery.trim().toLowerCase();
      let list = PRODUCTS.filter(p => {
        if (state.onlyWishlist && !state.wishlist.has(p.id)) return false;
        if (!state.onlyWishlist && state.activeCategory !== 'All' && p.category !== state.activeCategory) return false;
        if (q) {
          const hay = `${p.name} ${p.category} ${p.description}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (state.sortBy === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
      if (state.sortBy === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
      if (state.sortBy === 'rating-desc') list = [...list].sort((a, b) => b.rating - a.rating);
      return list;
    }

    function renderProducts() {
      const grid = document.getElementById('productGrid');
      const emptyState = document.getElementById('emptyState');
      const resultCount = document.getElementById('resultCount');
      const filtered = getFilteredProducts();

      resultCount.textContent = `${filtered.length} ${filtered.length === 1 ? 'product' : 'products'}${state.onlyWishlist ? ' saved' : ''}`;

      if (filtered.length === 0) {
        grid.innerHTML = '';
        emptyState.classList.remove('hidden');
        lucide.createIcons();
        return;
      }

      emptyState.classList.add('hidden');
      grid.innerHTML = filtered.map(product => {
        const qtyInCart = state.cart[product.id] || 0;
        const isSaved = state.wishlist.has(product.id);
        const savingsPct = Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);

        return `
          <article class="product-card bg-white rounded-2xl border border-stone-200 overflow-hidden flex flex-col">
            <!-- Image Header -->
            <div class="relative aspect-[4/3] bg-stone-100 overflow-hidden group">
              <img
                src="${product.image}"
                alt="${product.name}"
                data-action="quickview"
                data-id="${product.id}"
                class="product-img w-full h-full object-cover cursor-pointer"
              />
              <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/95 text-stone-800 shadow-sm">
                ${product.badge}
              </span>
              <button
                type="button"
                data-action="wishlist"
                data-id="${product.id}"
                aria-label="Save ${product.name}"
                class="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 hover:bg-white flex items-center justify-center shadow-sm transition ${
                  isSaved ? 'text-rose-600' : 'text-stone-500 hover:text-rose-600'
                }"
              >
                <i data-lucide="heart" class="w-4 h-4 ${isSaved ? 'fill-current' : ''}"></i>
              </button>
              <button
                type="button"
                data-action="quickview"
                data-id="${product.id}"
                class="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-stone-900/80 hover:bg-stone-900 text-white text-xs font-medium opacity-95 transition"
              >
                Quick View
              </button>
            </div>

            <!-- Card Body -->
            <div class="p-4 flex-1 flex flex-col">
              <div class="flex items-center justify-between gap-2 text-xs text-stone-500 mb-1">
                <span class="font-medium">${product.category}</span>
                <span class="inline-flex items-center gap-1 font-semibold text-stone-700">
                  <i data-lucide="star" class="w-3.5 h-3.5 text-amber-500 fill-amber-500"></i>
                  ${product.rating} <span class="text-stone-400 font-normal">(${product.reviews})</span>
                </span>
              </div>

              <h3
                data-action="quickview"
                data-id="${product.id}"
                class="font-bold text-stone-900 text-base leading-snug cursor-pointer hover:text-orange-700 transition"
              >
                ${product.name}
              </h3>

              <p class="text-xs text-stone-500 mt-1.5 line-clamp-2 leading-relaxed flex-1">
                ${product.description}
              </p>

              <!-- Price + Action Row -->
              <div class="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
                <div>
                  <div class="flex items-baseline gap-1.5">
                    <span class="text-lg font-extrabold text-stone-900">${formatINR(product.price)}</span>
                    <span class="text-xs text-stone-400 line-through">${formatINR(product.originalPrice)}</span>
                  </div>
                  <span class="text-[11px] font-semibold text-emerald-700">Save ${savingsPct}%</span>
                </div>

                ${qtyInCart === 0 ? `
                  <button
                    type="button"
                    data-action="add"
                    data-id="${product.id}"
                    class="px-3.5 py-2 rounded-xl bg-orange-700 hover:bg-orange-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm transition"
                  >
                    <i data-lucide="plus" class="w-4 h-4"></i>
                    <span>Add to Cart</span>
                  </button>
                ` : `
                  <div class="inline-flex items-center rounded-xl border border-orange-200 bg-orange-50 overflow-hidden">
                    <button
                      type="button"
                      data-action="dec"
                      data-id="${product.id}"
                      aria-label="Decrease quantity"
                      class="w-8 h-9 flex items-center justify-center text-orange-800 hover:bg-orange-100 font-bold transition"
                    >−</button>
                    <span class="w-8 text-center text-sm font-bold text-orange-900">${qtyInCart}</span>
                    <button
                      type="button"
                      data-action="inc"
                      data-id="${product.id}"
                      aria-label="Increase quantity"
                      class="w-8 h-9 flex items-center justify-center text-orange-800 hover:bg-orange-100 font-bold transition"
                    >+</button>
                  </div>
                `}
              </div>
            </div>
          </article>
        `;
      }).join('');

      lucide.createIcons();
    }

    function renderCart() {
      const totals = calculateTotals();

      // Update Header Badges
      document.getElementById('cartCountBadge').textContent = totals.itemCount;
      document.getElementById('headerCartTotal').textContent = formatINR(totals.grandTotal);
      document.getElementById('wishlistBadge').textContent = state.wishlist.size;

      const wishlistBtn = document.getElementById('wishlistFilterBtn');
      if (state.onlyWishlist) {
        wishlistBtn.classList.add('bg-rose-50', 'border-rose-300', 'text-rose-700');
      } else {
        wishlistBtn.classList.remove('bg-rose-50', 'border-rose-300', 'text-rose-700');
      }

      // Drawer Header
      document.getElementById('drawerItemCount').textContent = `${totals.itemCount} ${totals.itemCount === 1 ? 'item' : 'items'}`;
      document.getElementById('clearCartBtn').classList.toggle('hidden', totals.itemCount === 0);

      // Shipping Progress Bar
      const afterDiscount = Math.max(0, totals.subtotal - totals.discount);
      const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - afterDiscount);
      const pct = Math.min(100, Math.round((afterDiscount / FREE_SHIPPING_THRESHOLD) * 100));
      document.getElementById('shippingProgress').style.width = `${pct}%`;
      document.getElementById('shippingPercent').textContent = `${pct}%`;
      document.getElementById('shippingText').innerHTML = remaining === 0 && totals.itemCount > 0
        ? '<span class="text-emerald-700 font-semibold">Unlocked! You get FREE delivery.</span>'
        : `Add <strong>${formatINR(remaining)}</strong> more for Free Delivery`;

      // Cart Items
      const container = document.getElementById('cartItemsContainer');
      if (totals.items.length === 0) {
        container.innerHTML = `
          <div class="h-full flex flex-col items-center justify-center text-center py-12 px-4">
            <div class="w-14 h-14 rounded-2xl bg-stone-100 text-stone-400 flex items-center justify-center mb-3">
              <i data-lucide="shopping-bag" class="w-7 h-7"></i>
            </div>
            <p class="font-bold text-stone-800">Your cart is empty</p>
            <p class="text-xs text-stone-500 mt-1 max-w-[220px]">Browse the catalog and add products to preview live INR totals and checkout.</p>
          </div>
        `;
      } else {
        container.innerHTML = totals.items.map(item => `
          <div class="flex gap-3 p-3 rounded-xl border border-stone-200 bg-white">
            <img src="${item.image}" alt="${item.name}" class="w-20 h-16 rounded-lg object-cover bg-stone-100 shrink-0" />
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-2">
                <h4 class="text-sm font-bold text-stone-900 truncate">${item.name}</h4>
                <button
                  type="button"
                  data-cart-action="remove"
                  data-id="${item.id}"
                  aria-label="Remove ${item.name}"
                  class="text-stone-400 hover:text-red-600 p-0.5 transition"
                >
                  <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
              </div>
              <p class="text-xs text-stone-500 mt-0.5">${formatINR(item.price)} each</p>
              <div class="mt-2 flex items-center justify-between">
                <div class="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50">
                  <button
                    type="button"
                    data-cart-action="dec"
                    data-id="${item.id}"
                    class="w-7 h-7 text-sm font-bold text-stone-700 hover:bg-stone-200 rounded-l-lg transition"
                  >−</button>
                  <span class="w-7 text-center text-xs font-bold text-stone-900">${item.qty}</span>
                  <button
                    type="button"
                    data-cart-action="inc"
                    data-id="${item.id}"
                    class="w-7 h-7 text-sm font-bold text-stone-700 hover:bg-stone-200 rounded-r-lg transition"
                  >+</button>
                </div>
                <span class="text-sm font-bold text-stone-900">${formatINR(item.lineTotal)}</span>
              </div>
            </div>
          </div>
        `).join('');
      }

      // Promo Feedback
      const promoFeedback = document.getElementById('promoFeedback');
      if (state.appliedPromo) {
        const promo = PROMO_CODES[state.appliedPromo];
        const meetsMin = totals.subtotal >= promo.minOrder;
        promoFeedback.classList.remove('hidden');
        promoFeedback.innerHTML = meetsMin
          ? `<span class="text-emerald-700 font-medium">Applied: ${promo.label}</span>
             <button type="button" id="removePromoBtn" class="text-stone-500 hover:text-red-600 underline">Remove</button>`
          : `<span class="text-amber-700 font-medium">Add ${formatINR(promo.minOrder - totals.subtotal)} more to use ${state.appliedPromo}</span>
             <button type="button" id="removePromoBtn" class="text-stone-500 hover:text-red-600 underline">Remove</button>`;
        const rmBtn = document.getElementById('removePromoBtn');
        if (rmBtn) {
          rmBtn.addEventListener('click', () => {
            state.appliedPromo = null;
            document.getElementById('promoInput').value = '';
            renderCart();
            showToast('Promo code removed');
          });
        }
      } else {
        promoFeedback.classList.add('hidden');
      }

      // Summary Figures
      document.getElementById('summarySubtotal').textContent = formatINR(totals.subtotal);
      const discountRow = document.getElementById('discountRow');
      if (totals.discount > 0) {
        discountRow.classList.remove('hidden');
        discountRow.classList.add('flex');
        document.getElementById('discountLabel').textContent = totals.promoLabel;
        document.getElementById('summaryDiscount').textContent = `-${formatINR(totals.discount)}`;
      } else {
        discountRow.classList.add('hidden');
        discountRow.classList.remove('flex');
      }
      document.getElementById('summaryShipping').textContent = totals.itemCount === 0
        ? '₹0'
        : (totals.shipping === 0 ? 'FREE' : formatINR(totals.shipping));
      document.getElementById('summaryGst').textContent = formatINR(totals.gstIncluded);
      document.getElementById('summaryTotal').textContent = formatINR(totals.grandTotal);
      document.getElementById('openCheckoutBtn').disabled = totals.itemCount === 0;

      lucide.createIcons();
    }

    function renderAll() {
      renderCategories();
      renderProducts();
      renderCart();
    }

    // =========================================================================
    // 5. STATE MUTATIONS & MODALS
    // =========================================================================
    function updateCartQuantity(productId, delta) {
      const current = state.cart[productId] || 0;
      const next = current + delta;
      const product = PRODUCTS.find(p => p.id === productId);
      if (next <= 0) {
        delete state.cart[productId];
        if (product && current > 0) showToast(`Removed ${product.name}`);
      } else {
        state.cart[productId] = next;
        if (product && current === 0) showToast(`Added ${product.name} to cart`);
      }
      persistState();
      renderAll();
    }

    function removeFromCart(productId) {
      const product = PRODUCTS.find(p => p.id === productId);
      delete state.cart[productId];
      persistState();
      renderAll();
      if (product) showToast(`Removed ${product.name}`);
    }

    function toggleWishlist(productId) {
      const product = PRODUCTS.find(p => p.id === productId);
      if (state.wishlist.has(productId)) {
        state.wishlist.delete(productId);
        if (product) showToast(`Removed from Saved`);
      } else {
        state.wishlist.add(productId);
        if (product) showToast(`Saved ${product.name}`);
      }
      persistState();
      renderAll();
    }

    function openCartDrawer() {
      const overlay = document.getElementById('cartOverlay');
      const drawer = document.getElementById('cartDrawer');
      overlay.classList.remove('hidden');
      requestAnimationFrame(() => {
        drawer.classList.remove('translate-x-full');
      });
    }

    function closeCartDrawer() {
      const overlay = document.getElementById('cartOverlay');
      const drawer = document.getElementById('cartDrawer');
      drawer.classList.add('translate-x-full');
      setTimeout(() => overlay.classList.add('hidden'), 260);
    }

    function openQuickView(productId) {
      const product = PRODUCTS.find(p => p.id === productId);
      if (!product) return;
      const qty = state.cart[product.id] || 0;
      const modal = document.getElementById('quickViewModal');
      const body = document.getElementById('quickViewBody');

      body.innerHTML = `
        <div class="bg-stone-100 flex items-center justify-center">
          <img src="${product.image}" alt="${product.name}" class="w-full h-full object-cover min-h-[240px]" />
        </div>
        <div class="p-6 flex flex-col justify-between">
          <div>
            <span class="text-xs font-semibold uppercase tracking-wider text-orange-700">${product.category}</span>
            <h3 class="text-xl font-extrabold text-stone-900 mt-1">${product.name}</h3>
            <div class="flex items-center gap-2 mt-2">
              <span class="text-2xl font-extrabold text-stone-900">${formatINR(product.price)}</span>
              <span class="text-sm text-stone-400 line-through">${formatINR(product.originalPrice)}</span>
            </div>
            <p class="text-sm text-stone-600 mt-3 leading-relaxed">${product.description}</p>
            <ul class="mt-4 space-y-1.5">
              ${product.specs.map(s => `
                <li class="flex items-center gap-2 text-xs font-medium text-stone-700">
                  <i data-lucide="check" class="w-4 h-4 text-emerald-600 shrink-0"></i>
                  <span>${s}</span>
                </li>
              `).join('')}
            </ul>
          </div>
          <div class="mt-6 flex items-center gap-3">
            <button
              type="button"
              id="qvAddBtn"
              class="flex-1 py-2.5 px-4 rounded-xl bg-orange-700 hover:bg-orange-800 text-white text-sm font-semibold transition"
            >
              ${qty > 0 ? `Add Another (${qty} in Cart)` : 'Add to Cart'}
            </button>
          </div>
        </div>
      `;

      modal.classList.remove('hidden');
      modal.classList.add('flex');
      lucide.createIcons();

      document.getElementById('qvAddBtn').addEventListener('click', () => {
        updateCartQuantity(product.id, 1);
        closeQuickView();
      });
    }

    function closeQuickView() {
      const modal = document.getElementById('quickViewModal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function openCheckoutModal() {
      const totals = calculateTotals();
      if (totals.itemCount === 0) return;

      closeCartDrawer();
      document.getElementById('checkoutFormView').classList.remove('hidden');
      document.getElementById('checkoutSuccessView').classList.add('hidden');
      document.getElementById('checkoutError').classList.add('hidden');

      document.getElementById('checkoutItemsList').innerHTML = totals.items.map(item => `
        <div class="flex items-center gap-2.5">
          <img src="${item.image}" alt="${item.name}" class="w-11 h-9 rounded-lg object-cover shrink-0 bg-stone-200" />
          <div class="flex-1 min-w-0">
            <p class="text-xs font-semibold text-stone-900 truncate">${item.name}</p>
            <p class="text-[11px] text-stone-500">Qty ${item.qty} × ${formatINR(item.price)}</p>
          </div>
          <span class="text-xs font-bold text-stone-900 shrink-0">${formatINR(item.lineTotal)}</span>
        </div>
      `).join('');

      document.getElementById('chkSubtotal').textContent = formatINR(totals.subtotal);
      const chkDiscountRow = document.getElementById('chkDiscountRow');
      if (totals.discount > 0) {
        chkDiscountRow.classList.remove('hidden');
        chkDiscountRow.classList.add('flex');
        document.getElementById('chkDiscount').textContent = `-${formatINR(totals.discount)}`;
      } else {
        chkDiscountRow.classList.add('hidden');
        chkDiscountRow.classList.remove('flex');
      }
      document.getElementById('chkShipping').textContent = totals.shipping === 0 ? 'FREE' : formatINR(totals.shipping);
      document.getElementById('chkTotal').textContent = formatINR(totals.grandTotal);

      const modal = document.getElementById('checkoutModal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      lucide.createIcons();
    }

    function closeCheckoutModal() {
      const modal = document.getElementById('checkoutModal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function showToast(message) {
      const container = document.getElementById('toastContainer');
      const toast = document.createElement('div');
      toast.className = 'toast-enter pointer-events-auto bg-stone-900 text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2';
      toast.innerHTML = `<span class="w-2 h-2 rounded-full bg-orange-500"></span><span>${message}</span>`;
      container.appendChild(toast);
      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.2s ease';
        setTimeout(() => toast.remove(), 220);
      }, 2400);
    }

    // =========================================================================
    // 6. EVENT LISTENERS
    // =========================================================================
    document.addEventListener('DOMContentLoaded', () => {
      loadPersistedState();
      renderAll();

      // Category Tabs (delegation)
      document.getElementById('categoryTabs').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-category]');
        if (!btn) return;
        state.onlyWishlist = false;
        state.activeCategory = btn.dataset.category;
        renderAll();
      });

      // Product Grid Actions (delegation)
      document.getElementById('productGrid').addEventListener('click', (e) => {
        const target = e.target.closest('[data-action]');
        if (!target) return;
        const { action, id } = target.dataset;
        if (action === 'add' || action === 'inc') updateCartQuantity(id, 1);
        else if (action === 'dec') updateCartQuantity(id, -1);
        else if (action === 'wishlist') toggleWishlist(id);
        else if (action === 'quickview') openQuickView(id);
      });

      // Cart Drawer Item Actions (delegation)
      document.getElementById('cartItemsContainer').addEventListener('click', (e) => {
        const target = e.target.closest('[data-cart-action]');
        if (!target) return;
        const { cartAction, id } = target.dataset;
        if (cartAction === 'inc') updateCartQuantity(id, 1);
        else if (cartAction === 'dec') updateCartQuantity(id, -1);
        else if (cartAction === 'remove') removeFromCart(id);
      });

      // Search Inputs (synced)
      const desktopSearch = document.getElementById('searchInputDesktop');
      const mobileSearch = document.getElementById('searchInputMobile');
      const clearSearchDesktop = document.getElementById('clearSearchDesktop');

      function handleSearch(val) {
        state.searchQuery = val;
        desktopSearch.value = val;
        mobileSearch.value = val;
        clearSearchDesktop.classList.toggle('hidden', !val);
        renderProducts();
      }

      desktopSearch.addEventListener('input', (e) => handleSearch(e.target.value));
      mobileSearch.addEventListener('input', (e) => handleSearch(e.target.value));
      clearSearchDesktop.addEventListener('click', () => handleSearch(''));

      // Sort Select
      document.getElementById('sortSelect').addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        renderProducts();
      });

      // Wishlist Filter Toggle
      document.getElementById('wishlistFilterBtn').addEventListener('click', () => {
        state.onlyWishlist = !state.onlyWishlist;
        renderAll();
      });

      // Reset Filters
      document.getElementById('resetFiltersBtn').addEventListener('click', () => {
        state.activeCategory = 'All';
        state.onlyWishlist = false;
        handleSearch('');
        renderAll();
      });

      // Copy Promo Code
      document.getElementById('copyPromoBtn').addEventListener('click', () => {
        const code = 'WELCOME10';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).catch(() => {});
        } else {
          const temp = document.createElement('input');
          temp.value = code;
          document.body.appendChild(temp);
          temp.select();
          try { document.execCommand('copy'); } catch (e) {}
          temp.remove();
        }
        document.getElementById('promoInput').value = code;
        showToast('Copied promo code WELCOME10');
      });

      // Cart Drawer Open / Close / Clear
      document.getElementById('openCartBtn').addEventListener('click', openCartDrawer);
      document.getElementById('closeCartBtn').addEventListener('click', closeCartDrawer);
      document.getElementById('cartBackdrop').addEventListener('click', closeCartDrawer);
      document.getElementById('clearCartBtn').addEventListener('click', () => {
        state.cart = {};
        state.appliedPromo = null;
        persistState();
        renderAll();
        showToast('Cart cleared');
      });

      // Apply Promo Code
      document.getElementById('applyPromoBtn').addEventListener('click', () => {
        const code = document.getElementById('promoInput').value.trim().toUpperCase();
        if (!code) return;
        if (PROMO_CODES[code]) {
          state.appliedPromo = code;
          renderCart();
          showToast(`Promo code ${code} applied!`);
        } else {
          showToast('Invalid code. Try WELCOME10 or BAZAAR500');
        }
      });

      // Quick View Modal Close
      document.getElementById('closeQuickViewBtn').addEventListener('click', closeQuickView);
      document.getElementById('quickViewBackdrop').addEventListener('click', closeQuickView);

      // Checkout Modal Open / Close / Submit
      document.getElementById('openCheckoutBtn').addEventListener('click', openCheckoutModal);
      document.getElementById('closeCheckoutBtn').addEventListener('click', closeCheckoutModal);
      document.getElementById('checkoutBackdrop').addEventListener('click', closeCheckoutModal);

      document.getElementById('checkoutForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('custName').value.trim();
        const phone = document.getElementById('custPhone').value.trim();
        const email = document.getElementById('custEmail').value.trim();
        const address = document.getElementById('custAddress').value.trim();
        const city = document.getElementById('custCity').value.trim();
        const pin = document.getElementById('custPin').value.trim();
        const payment = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'UPI';
        const errorBox = document.getElementById('checkoutError');

        if (!name || !phone || !email || !address || !city || !pin) {
          errorBox.textContent = 'Please complete all required delivery fields before placing your demo order.';
          errorBox.classList.remove('hidden');
          return;
        }
        if (!/^\d{6}$/.test(pin)) {
          errorBox.textContent = 'Please enter a valid 6-digit Indian PIN code (e.g., 201301).';
          errorBox.classList.remove('hidden');
          return;
        }
        errorBox.classList.add('hidden');

        const totals = calculateTotals();
        const orderId = `#BZR-${Math.floor(100000 + Math.random() * 900000)}`;

        document.getElementById('confCustomerName').textContent = name;
        document.getElementById('confOrderId').textContent = orderId;
        document.getElementById('confPayment').textContent = payment;
        document.getElementById('confAddress').textContent = `${address}, ${city} - ${pin}`;
        document.getElementById('confTotal').textContent = formatINR(totals.grandTotal);

        document.getElementById('checkoutFormView').classList.add('hidden');
        document.getElementById('checkoutSuccessView').classList.remove('hidden');

        // Clear cart after order confirmation
        state.cart = {};
        state.appliedPromo = null;
        persistState();
        renderAll();
      });

      document.getElementById('continueShoppingBtn').addEventListener('click', () => {
        document.getElementById('checkoutForm').reset();
        closeCheckoutModal();
      });

      // Escape key closes open modals/drawers
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          closeQuickView();
          closeCheckoutModal();
          closeCartDrawer();
        }
      });
    });
