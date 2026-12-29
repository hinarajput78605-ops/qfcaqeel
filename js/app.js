/* ==========================================================================
   NutriBite – Interactive Application Logic
   Cart (localStorage), Wishlist, Search/Filter/Sort, Modals, Slider & Forms
   ========================================================================== */

(function () {
  'use strict';

  // State Management
  const STORAGE_KEYS = {
    CART: 'nutribite_cart_v1',
    WISHLIST: 'nutribite_wishlist_v1',
    PROMO: 'nutribite_promo_v1'
  };

  const FREE_DELIVERY_THRESHOLD = 2500;
  const BASE_DELIVERY_FEE = 150;

  let cart = loadStorage(STORAGE_KEYS.CART, []);
  let wishlist = loadStorage(STORAGE_KEYS.WISHLIST, []);
  let activePromo = loadStorage(STORAGE_KEYS.PROMO, '');

  let activeCategory = 'All';
  let searchQuery = '';
  let sortBy = 'featured';
  let wishlistOnly = false;
  let activeSpotlightTab = 'popular';
  let currentTipIndex = 0;
  let reviewSlideIndex = 0;
  let reviewAutoTimer = null;

  // Helpers
  function loadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveStorage(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // Ignore quota errors
    }
  }

  function formatPKR(amount) {
    return `PKR ${Number(amount).toLocaleString('en-PK')}`;
  }

  function showToast(message) {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span>🌿</span><span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 2800);
  }

  // =========================================================================
  // 1. Preloader, Scroll Effects & Navigation
  // =========================================================================
  function initPreloader() {
    const preloader = document.getElementById('preloader');
    const hide = () => preloader && preloader.classList.add('fade-out');
    window.addEventListener('load', () => setTimeout(hide, 350));
    setTimeout(hide, 1400);
  }

  function initHeaderAndScroll() {
    const header = document.getElementById('header');
    const backToTop = document.getElementById('backToTopBtn');
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileNav = document.getElementById('mobileNav');
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('main section[id]');

    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      header.classList.toggle('scrolled', y > 24);
      backToTop.classList.toggle('visible', y > 500);

      // Active nav link highlight
      let current = 'home';
      sections.forEach((sec) => {
        if (y >= sec.offsetTop - 140) {
          current = sec.getAttribute('id');
        }
      });
      navLinks.forEach((link) => {
        link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
      });
    }, { passive: true });

    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = mobileNav.classList.toggle('open');
      mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
      mobileNav.setAttribute('aria-hidden', String(!isOpen));
    });

    document.querySelectorAll('.mobile-link, .mobile-cta').forEach((el) => {
      el.addEventListener('click', () => {
        mobileNav.classList.remove('open');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        mobileNav.setAttribute('aria-hidden', 'true');
      });
    });

    // Quick search icon jumps smoothly to menu search input
    document.getElementById('quickSearchBtn').addEventListener('click', () => {
      const input = document.getElementById('menuSearchInput');
      document.getElementById('menu').scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => input.focus(), 480);
    });

    // Hero "Order Now" button adds chef's pick or scrolls to menu
    document.getElementById('heroOrderNowBtn').addEventListener('click', () => {
      document.getElementById('menu').scrollIntoView({ behavior: 'smooth' });
      showToast('Pick your favorite fresh meals below or add a Special Offer!');
    });

    // Promo code copy chip in top bar
    const copyPromoBtn = document.getElementById('copyPromoBtn');
    if (copyPromoBtn) {
      copyPromoBtn.addEventListener('click', () => {
        if (navigator.clipboard) {
          navigator.clipboard.writeText('NUTRI10').catch(() => {});
        }
        document.getElementById('promoInput').value = 'NUTRI10';
        showToast('Promo code NUTRI10 copied! Apply it in your cart for 10% off.');
      });
    }

    // Footer category shortcuts
    document.querySelectorAll('[data-footer-cat]').forEach((link) => {
      link.addEventListener('click', () => {
        setCategoryFilter(link.getAttribute('data-footer-cat'));
      });
    });
  }

  // =========================================================================
  // 2. Daily Healthy Eating Tip Cycling
  // =========================================================================
  function initDailyTips() {
    const tipText = document.getElementById('dailyTipText');
    const nextBtn = document.getElementById('nextTipBtn');
    if (!tipText || !nextBtn) return;

    nextBtn.addEventListener('click', () => {
      currentTipIndex = (currentTipIndex + 1) % DAILY_HEALTHY_TIPS.length;
      tipText.style.opacity = '0';
      setTimeout(() => {
        tipText.textContent = DAILY_HEALTHY_TIPS[currentTipIndex];
        tipText.style.opacity = '1';
      }, 160);
    });
    tipText.style.transition = 'opacity 0.2s ease';
  }

  // =========================================================================
  // 3. Spotlight: Healthy Food of the Day & Featured / Popular
  // =========================================================================
  function renderDishOfTheDay() {
    const container = document.getElementById('dishOfTheDayCard');
    const dish = MENU_ITEMS.find((item) => item.dishOfTheDay) || MENU_ITEMS[2];
    if (!container || !dish) return;

    container.innerHTML = `
      <div>
        <span class="dotd-badge">✨ Healthy Food of the Day</span>
        <h2 class="dotd-title">${dish.name}</h2>
        <p class="dotd-desc">${dish.description}</p>
        <div class="dotd-macros">
          <span class="dotd-macro">🔥 ${dish.calories} kcal</span>
          <span class="dotd-macro">💪 ${dish.protein}g Protein</span>
          <span class="dotd-macro">★ ${dish.rating.toFixed(1)} (${dish.reviewsCount})</span>
        </div>
        <div class="dotd-price-row">
          <span class="dotd-price">${formatPKR(dish.price)}</span>
          <button class="btn btn-yellow btn-sm" data-add-id="${dish.id}">+ Add to Cart</button>
          <button class="btn btn-secondary btn-sm" data-detail-id="${dish.id}">View Details</button>
        </div>
      </div>
      <div class="dotd-media">
        <img src="${dish.image}" alt="${dish.name}" loading="lazy" />
      </div>
    `;
  }

  function renderFeaturedMiniGrid() {
    const grid = document.getElementById('featuredMiniGrid');
    if (!grid) return;

    let items = [];
    if (activeSpotlightTab === 'popular') {
      items = MENU_ITEMS.filter((i) => i.popular).slice(0, 4);
    } else if (activeSpotlightTab === 'featured') {
      items = MENU_ITEMS.filter((i) => i.featured).slice(0, 4);
    } else {
      items = [...MENU_ITEMS].sort((a, b) => b.protein - a.protein).slice(0, 4);
    }

    grid.innerHTML = items
      .map(
        (item) => `
      <div class="mini-dish-card" data-detail-id="${item.id}" role="button" tabindex="0">
        <img src="${item.image}" alt="${item.name}" loading="lazy" />
        <div class="mini-dish-info">
          <h4>${item.name}</h4>
          <div class="mini-dish-meta">${item.calories} kcal • ${item.protein}g protein</div>
          <div class="mini-dish-price">${formatPKR(item.price)}</div>
        </div>
      </div>
    `
      )
      .join('');
  }

  function initSpotlightTabs() {
    document.querySelectorAll('.seg-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.seg-tab').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        activeSpotlightTab = btn.dataset.tab;
        renderFeaturedMiniGrid();
      });
    });
  }

  // =========================================================================
  // 4. Categories (10 Cards + Filter Pills)
  // =========================================================================
  function getCategoryCount(catId) {
    if (catId === 'All') return MENU_ITEMS.length;
    return MENU_ITEMS.filter((m) => m.categories.includes(catId)).length;
  }

  function renderCategories() {
    const grid = document.getElementById('categoriesGrid');
    const pills = document.getElementById('categoryFilterPills');

    grid.innerHTML = CATEGORIES.map((cat) => {
      const count = getCategoryCount(cat.id);
      const isActive = activeCategory === cat.id;
      return `
        <button class="category-card reveal ${isActive ? 'active' : ''}" data-category="${cat.id}" type="button">
          <div class="category-img-wrap">
            <img src="${cat.image}" alt="${cat.name}" loading="lazy" />
            <span class="category-emoji" aria-hidden="true">${cat.emoji}</span>
          </div>
          <div class="category-body">
            <h3>${cat.name}</h3>
            <span>${count} fresh options</span>
          </div>
        </button>
      `;
    }).join('');

    const allCats = [{ id: 'All', name: 'All Meals' }, ...CATEGORIES];
    pills.innerHTML = allCats
      .map(
        (cat) => `
      <button
        class="cat-pill ${activeCategory === cat.id ? 'active' : ''}"
        data-category-pill="${cat.id}"
        role="tab"
        aria-selected="${activeCategory === cat.id}"
      >
        ${cat.name} (${getCategoryCount(cat.id)})
      </button>
    `
      )
      .join('');

    // Wire events
    grid.querySelectorAll('.category-card').forEach((card) => {
      card.addEventListener('click', () => {
        setCategoryFilter(card.dataset.category);
        document.getElementById('menu').scrollIntoView({ behavior: 'smooth' });
      });
    });

    pills.querySelectorAll('.cat-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        setCategoryFilter(pill.dataset.categoryPill);
      });
    });

    observeReveals();
  }

  function setCategoryFilter(catId) {
    activeCategory = catId;
    document.querySelectorAll('.category-card').forEach((c) => {
      c.classList.toggle('active', c.dataset.category === activeCategory);
    });
    document.querySelectorAll('.cat-pill').forEach((p) => {
      const match = p.dataset.categoryPill === activeCategory;
      p.classList.toggle('active', match);
      p.setAttribute('aria-selected', String(match));
    });
    renderMenu();
  }

  // =========================================================================
  // 5. Healthy Food Menu (20 Products + Search + Sort + Wishlist Filter)
  // =========================================================================
  function getFilteredMenu() {
    let list = [...MENU_ITEMS];

    if (activeCategory !== 'All') {
      list = list.filter((item) => item.categories.includes(activeCategory));
    }

    if (wishlistOnly) {
      list = list.filter((item) => wishlist.includes(item.id));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.ingredients.some((ing) => ing.toLowerCase().includes(q))
      );
    }

    switch (sortBy) {
      case 'price-asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'calories-asc':
        list.sort((a, b) => a.calories - b.calories);
        break;
      case 'protein-desc':
        list.sort((a, b) => b.protein - a.protein);
        break;
      case 'rating-desc':
        list.sort((a, b) => b.rating - a.rating);
        break;
      default:
        break;
    }
    return list;
  }

  function renderMenu() {
    const grid = document.getElementById('menuGrid');
    const emptyState = document.getElementById('menuEmptyState');
    const resultCount = document.getElementById('menuResultCount');
    const resetBtn = document.getElementById('resetFiltersBtn');

    const items = getFilteredMenu();
    const hasFilters = activeCategory !== 'All' || searchQuery.trim() !== '' || wishlistOnly || sortBy !== 'featured';
    resetBtn.classList.toggle('hidden', !hasFilters);

    resultCount.textContent =
      activeCategory === 'All'
        ? `Showing ${items.length} of ${MENU_ITEMS.length} healthy meals`
        : `Showing ${items.length} meals in "${activeCategory}"`;

    if (items.length === 0) {
      grid.innerHTML = '';
      emptyState.classList.remove('hidden');
      return;
    }

    emptyState.classList.add('hidden');
    grid.innerHTML = items
      .map((item, idx) => {
        const isSaved = wishlist.includes(item.id);
        return `
          <article class="product-card" style="animation-delay: ${Math.min(idx * 35, 280)}ms">
            <div class="product-media">
              <img src="${item.image}" alt="${item.name}" loading="lazy" />
              <span class="product-badge">${item.badge}</span>
              <button
                class="wishlist-heart ${isSaved ? 'active' : ''}"
                data-wishlist-id="${item.id}"
                aria-label="${isSaved ? 'Remove from favorites' : 'Save to favorites'}"
                title="${isSaved ? 'Saved in Wishlist' : 'Save to Wishlist'}"
              >
                ${isSaved ? '♥' : '♡'}
              </button>
              <span class="rating-chip">★ ${item.rating.toFixed(1)}</span>
            </div>
            <div class="product-body">
              <h3 class="product-title">${item.name}</h3>
              <p class="product-desc">${item.description}</p>
              <div class="nutrition-strip">
                <span class="macro-pill cal">🔥 ${item.calories} kcal</span>
                <span class="macro-pill">💪 ${item.protein}g protein</span>
              </div>
              <div class="product-price-row">
                <span class="product-price">${formatPKR(item.price)}</span>
              </div>
              <div class="product-actions">
                <button class="btn-card-add" data-add-id="${item.id}">+ Add to Cart</button>
                <button class="btn-card-details" data-detail-id="${item.id}">View Details</button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function initMenuControls() {
    const searchInput = document.getElementById('menuSearchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const sortSelect = document.getElementById('menuSortSelect');
    const wishlistFilterBtn = document.getElementById('wishlistFilterBtn');
    const resetBtn = document.getElementById('resetFiltersBtn');
    const emptyResetBtn = document.getElementById('emptyResetBtn');

    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      clearSearchBtn.classList.toggle('hidden', !searchQuery);
      renderMenu();
    });

    clearSearchBtn.addEventListener('click', () => {
      searchQuery = '';
      searchInput.value = '';
      clearSearchBtn.classList.add('hidden');
      renderMenu();
    });

    sortSelect.addEventListener('change', (e) => {
      sortBy = e.target.value;
      renderMenu();
    });

    wishlistFilterBtn.addEventListener('click', () => {
      wishlistOnly = !wishlistOnly;
      wishlistFilterBtn.classList.toggle('active', wishlistOnly);
      wishlistFilterBtn.setAttribute('aria-pressed', String(wishlistOnly));
      renderMenu();
    });

    const resetAll = () => {
      activeCategory = 'All';
      searchQuery = '';
      sortBy = 'featured';
      wishlistOnly = false;
      searchInput.value = '';
      clearSearchBtn.classList.add('hidden');
      sortSelect.value = 'featured';
      wishlistFilterBtn.classList.remove('active');
      wishlistFilterBtn.setAttribute('aria-pressed', 'false');
      setCategoryFilter('All');
    };

    resetBtn.addEventListener('click', resetAll);
    emptyResetBtn.addEventListener('click', resetAll);
  }

  // =========================================================================
  // 6. Special Offers Section
  // =========================================================================
  function renderSpecialOffers() {
    const grid = document.getElementById('offersGrid');
    grid.innerHTML = SPECIAL_OFFERS.map(
      (offer) => `
      <article class="offer-card reveal ${offer.featured ? 'featured-offer' : ''}">
        <div class="offer-media">
          <img src="${offer.image}" alt="${offer.name}" loading="lazy" />
          <span class="discount-badge">${offer.discount}</span>
        </div>
        <div class="offer-body">
          <span class="offer-tag">${offer.tag}</span>
          <h3>${offer.name}</h3>
          <p>${offer.description}</p>
          <div class="offer-price-row">
            <span class="offer-price">${formatPKR(offer.price)}</span>
            <span class="offer-old-price">${formatPKR(offer.originalPrice)}</span>
          </div>
          <button class="btn btn-primary btn-full" data-offer-id="${offer.id}">
            Order Now
          </button>
        </div>
      </article>
    `
    ).join('');
  }

  // =========================================================================
  // 7. Customer Reviews Slider
  // =========================================================================
  function initReviewsSlider() {
    const track = document.getElementById('reviewsTrack');
    const dotsContainer = document.getElementById('reviewsDots');
    const prevBtn = document.getElementById('prevReviewBtn');
    const nextBtn = document.getElementById('nextReviewBtn');

    track.innerHTML = CUSTOMER_REVIEWS.map(
      (rev) => `
      <article class="review-card">
        <div class="review-stars" aria-label="${rev.rating} out of 5 stars">${'★'.repeat(rev.rating)}</div>
        <p class="review-text">“${rev.text}”</p>
        <div class="review-author">
          <div class="review-avatar" style="background: ${rev.color}">${rev.initials}</div>
          <div>
            <strong>${rev.name}</strong>
            <span>${rev.role}</span>
          </div>
        </div>
      </article>
    `
    ).join('');

    function getVisibleCards() {
      if (window.innerWidth <= 640) return 1;
      if (window.innerWidth <= 900) return 2;
      return 3;
    }

    function getMaxIndex() {
      return Math.max(0, CUSTOMER_REVIEWS.length - getVisibleCards());
    }

    function renderDots() {
      const maxIdx = getMaxIndex();
      dotsContainer.innerHTML = Array.from({ length: maxIdx + 1 }, (_, i) => {
        return `<button class="slider-dot ${i === reviewSlideIndex ? 'active' : ''}" data-slide="${i}" aria-label="Go to slide ${i + 1}"></button>`;
      }).join('');

      dotsContainer.querySelectorAll('.slider-dot').forEach((dot) => {
        dot.addEventListener('click', () => {
          reviewSlideIndex = Number(dot.dataset.slide);
          updateSlider();
        });
      });
    }

    function updateSlider() {
      const maxIdx = getMaxIndex();
      if (reviewSlideIndex > maxIdx) reviewSlideIndex = 0;
      if (reviewSlideIndex < 0) reviewSlideIndex = maxIdx;

      const card = track.querySelector('.review-card');
      if (!card) return;
      const gap = 24;
      const offset = reviewSlideIndex * (card.offsetWidth + gap);
      track.style.transform = `translateX(-${offset}px)`;

      dotsContainer.querySelectorAll('.slider-dot').forEach((dot, i) => {
        dot.classList.toggle('active', i === reviewSlideIndex);
      });
    }

    prevBtn.addEventListener('click', () => {
      reviewSlideIndex--;
      updateSlider();
    });

    nextBtn.addEventListener('click', () => {
      reviewSlideIndex++;
      updateSlider();
    });

    window.addEventListener('resize', () => {
      renderDots();
      updateSlider();
    });

    const startAuto = () => {
      stopAuto();
      reviewAutoTimer = setInterval(() => {
        reviewSlideIndex = reviewSlideIndex >= getMaxIndex() ? 0 : reviewSlideIndex + 1;
        updateSlider();
      }, 5000);
    };

    const stopAuto = () => {
      if (reviewAutoTimer) clearInterval(reviewAutoTimer);
    };

    track.addEventListener('mouseenter', stopAuto);
    track.addEventListener('mouseleave', startAuto);

    renderDots();
    updateSlider();
    startAuto();
  }

  // =========================================================================
  // 8. Shopping Cart (localStorage, Promo, Free Delivery Progress & Checkout)
  // =========================================================================
  function addToCart(itemObj, qty = 1) {
    const existing = cart.find((c) => c.id === itemObj.id);
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({
        id: itemObj.id,
        name: itemObj.name,
        price: itemObj.price,
        image: itemObj.image,
        calories: itemObj.calories,
        protein: itemObj.protein,
        qty
      });
    }
    saveStorage(STORAGE_KEYS.CART, cart);
    renderCart();

    const trigger = document.getElementById('openCartBtn');
    trigger.classList.remove('bump');
    void trigger.offsetWidth;
    trigger.classList.add('bump');

    showToast(`Added "${itemObj.name}" to your cart!`);
  }

  function updateCartQty(id, delta) {
    const item = cart.find((c) => String(c.id) === String(id));
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      cart = cart.filter((c) => String(c.id) !== String(id));
    }
    saveStorage(STORAGE_KEYS.CART, cart);
    renderCart();
  }

  function removeFromCart(id) {
    cart = cart.filter((c) => String(c.id) !== String(id));
    saveStorage(STORAGE_KEYS.CART, cart);
    renderCart();
  }

  function getCartTotals() {
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const discount = activePromo === 'NUTRI10' ? Math.round(subtotal * 0.1) : 0;
    const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : BASE_DELIVERY_FEE;
    const total = Math.max(0, subtotal - discount + delivery);
    return { count, subtotal, discount, delivery, total };
  }

  function renderCart() {
    const { count, subtotal, discount, delivery, total } = getCartTotals();

    document.getElementById('cartBadge').textContent = count;
    document.getElementById('cartDrawerSubtitle').textContent = `${count} ${count === 1 ? 'item' : 'items'} selected`;

    // Free Delivery Progress Bar
    const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
    const pct = Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));
    document.getElementById('freeDeliveryFill').style.width = `${pct}%`;
    document.getElementById('freeDeliveryText').innerHTML =
      subtotal >= FREE_DELIVERY_THRESHOLD
        ? '🎉 Awesome! You unlocked <strong>FREE Delivery</strong>!'
        : `Add <strong>${formatPKR(remaining)}</strong> more for <strong>FREE Delivery</strong>`;

    const container = document.getElementById('cartItemsContainer');
    if (cart.length === 0) {
      container.innerHTML = `
        <div class="drawer-empty">
          <div class="drawer-empty-icon">🥗</div>
          <h3>Your cart is empty</h3>
          <p>Explore our 20+ fresh healthy dishes and build your nourishing meal!</p>
        </div>
      `;
    } else {
      container.innerHTML = cart
        .map(
          (item) => `
        <div class="cart-item">
          <img src="${item.image}" alt="${item.name}" />
          <div class="cart-item-info">
            <div class="cart-item-top">
              <h4>${item.name}</h4>
              <button class="remove-item-btn" data-remove-id="${item.id}" aria-label="Remove ${item.name}">✕</button>
            </div>
            <div class="cart-item-meta">${item.calories} kcal • ${item.protein}g protein</div>
            <div class="cart-item-bottom">
              <div class="qty-control">
                <button class="qty-btn" data-qty-id="${item.id}" data-delta="-1" aria-label="Decrease quantity">−</button>
                <span class="qty-val">${item.qty}</span>
                <button class="qty-btn" data-qty-id="${item.id}" data-delta="1" aria-label="Increase quantity">+</button>
              </div>
              <strong class="text-green">${formatPKR(item.price * item.qty)}</strong>
            </div>
          </div>
        </div>
      `
        )
        .join('');
    }

    document.getElementById('cartSubtotal').textContent = formatPKR(subtotal);
    const discountRow = document.getElementById('discountRow');
    if (discount > 0) {
      discountRow.classList.remove('hidden');
      document.getElementById('cartDiscount').textContent = `-${formatPKR(discount)}`;
    } else {
      discountRow.classList.add('hidden');
    }
    document.getElementById('cartDelivery').textContent = delivery === 0 ? 'FREE' : formatPKR(delivery);
    document.getElementById('cartTotal').textContent = formatPKR(total);
    document.getElementById('checkoutBtn').disabled = cart.length === 0;
  }

  // =========================================================================
  // 9. Wishlist (Saved Favorites)
  // =========================================================================
  function toggleWishlist(productId) {
    const id = Number(productId);
    const idx = wishlist.indexOf(id);
    if (idx > -1) {
      wishlist.splice(idx, 1);
      showToast('Removed from saved favorites');
    } else {
      wishlist.push(id);
      const prod = MENU_ITEMS.find((m) => m.id === id);
      showToast(`Saved "${prod ? prod.name : 'Meal'}" to your wishlist ♥`);
    }
    saveStorage(STORAGE_KEYS.WISHLIST, wishlist);
    renderWishlist();
    renderMenu();
  }

  function renderWishlist() {
    document.getElementById('wishlistBadge').textContent = wishlist.length;
    document.getElementById('wishlistDrawerSubtitle').textContent = `${wishlist.length} ${wishlist.length === 1 ? 'meal' : 'meals'} saved`;

    const container = document.getElementById('wishlistItemsContainer');
    const savedItems = MENU_ITEMS.filter((m) => wishlist.includes(m.id));

    if (savedItems.length === 0) {
      container.innerHTML = `
        <div class="drawer-empty">
          <div class="drawer-empty-icon">💚</div>
          <h3>No favorites saved yet</h3>
          <p>Tap the heart icon on any healthy meal to save it here for quick reordering.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = savedItems
      .map(
        (item) => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}" />
        <div class="cart-item-info">
          <div class="cart-item-top">
            <h4>${item.name}</h4>
            <button class="remove-item-btn" data-wishlist-id="${item.id}" aria-label="Remove favorite">✕</button>
          </div>
          <div class="cart-item-meta">${item.calories} kcal • ${item.protein}g protein</div>
          <div class="cart-item-bottom">
            <strong class="text-green">${formatPKR(item.price)}</strong>
            <button class="btn btn-primary btn-sm" data-add-id="${item.id}">+ Add to Cart</button>
          </div>
        </div>
      </div>
    `
      )
      .join('');
  }

  // =========================================================================
  // 10. Product Details Modal & Checkout Modal & Drawers
  // =========================================================================
  const backdrop = document.getElementById('drawerBackdrop');
  const cartDrawer = document.getElementById('cartDrawer');
  const wishlistDrawer = document.getElementById('wishlistDrawer');
  const productModal = document.getElementById('productModal');
  const checkoutModal = document.getElementById('checkoutModal');

  function openDrawer(drawer) {
    closeAllOverlays();
    backdrop.classList.remove('hidden');
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeAllOverlays() {
    backdrop.classList.add('hidden');
    cartDrawer.classList.remove('open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    wishlistDrawer.classList.remove('open');
    wishlistDrawer.setAttribute('aria-hidden', 'true');
    productModal.classList.add('hidden');
    checkoutModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function openProductModal(productId) {
    const item = MENU_ITEMS.find((m) => m.id === Number(productId));
    if (!item) return;

    const isSaved = wishlist.includes(item.id);
    const content = document.getElementById('productModalContent');
    content.innerHTML = `
      <div class="modal-product-grid">
        <div class="modal-product-img">
          <img src="${item.image}" alt="${item.name}" />
        </div>
        <div class="modal-product-body">
          <span class="section-tag">${item.category} • ★ ${item.rating.toFixed(1)} (${item.reviewsCount})</span>
          <h2 id="modalTitle" class="modal-heading">${item.name}</h2>
          <p class="product-desc">${item.description}</p>

          <div class="modal-macros-grid">
            <div class="modal-macro-box"><strong>${item.calories}</strong><span>kcal</span></div>
            <div class="modal-macro-box"><strong>${item.protein}g</strong><span>Protein</span></div>
            <div class="modal-macro-box"><strong>${item.carbs}g</strong><span>Carbs</span></div>
            <div class="modal-macro-box"><strong>${item.fats}g</strong><span>Healthy Fats</span></div>
          </div>

          <strong style="font-size: 0.85rem; color: var(--ink-700);">Fresh Ingredients:</strong>
          <div class="ingredients-list">
            ${item.ingredients.map((ing) => `<span class="ingredient-tag">${ing}</span>`).join('')}
          </div>

          <div class="product-price-row">
            <span class="product-price" style="font-size: 1.45rem;">${formatPKR(item.price)}</span>
            <button class="btn btn-secondary btn-sm" data-wishlist-id="${item.id}">
              ${isSaved ? '♥ Saved' : '♡ Save'}
            </button>
          </div>

          <button class="btn btn-primary btn-full btn-lg" data-modal-add-id="${item.id}">
            Add to Cart — ${formatPKR(item.price)}
          </button>
        </div>
      </div>
    `;
    closeAllOverlays();
    productModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function openCheckoutModal() {
    const { count, total } = getCartTotals();
    if (count === 0) return;
    closeAllOverlays();
    document.getElementById('checkoutFormView').classList.remove('hidden');
    document.getElementById('checkoutSuccessView').classList.add('hidden');
    document.getElementById('checkoutItemCount').textContent = `${count} ${count === 1 ? 'item' : 'items'}`;
    document.getElementById('checkoutTotalAmount').textContent = formatPKR(total);
    checkoutModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function initOverlaysAndDelegation() {
    document.getElementById('openCartBtn').addEventListener('click', () => openDrawer(cartDrawer));
    document.getElementById('closeCartBtn').addEventListener('click', closeAllOverlays);
    document.getElementById('openWishlistBtn').addEventListener('click', () => openDrawer(wishlistDrawer));
    document.getElementById('closeWishlistBtn').addEventListener('click', closeAllOverlays);
    document.getElementById('closeProductModalBtn').addEventListener('click', closeAllOverlays);
    document.getElementById('closeCheckoutModalBtn').addEventListener('click', closeAllOverlays);
    backdrop.addEventListener('click', closeAllOverlays);

    [productModal, checkoutModal].forEach((m) => {
      m.addEventListener('click', (e) => {
        if (e.target === m) closeAllOverlays();
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllOverlays();
    });

    // Apply promo code
    const promoInput = document.getElementById('promoInput');
    const promoFeedback = document.getElementById('promoFeedback');
    if (activePromo) promoInput.value = activePromo;

    document.getElementById('applyPromoBtn').addEventListener('click', () => {
      const code = promoInput.value.trim().toUpperCase();
      if (code === 'NUTRI10') {
        activePromo = 'NUTRI10';
        saveStorage(STORAGE_KEYS.PROMO, activePromo);
        promoFeedback.textContent = '✓ 10% discount applied!';
        promoFeedback.style.color = 'var(--green-700)';
        renderCart();
      } else {
        activePromo = '';
        saveStorage(STORAGE_KEYS.PROMO, '');
        promoFeedback.textContent = 'Try code NUTRI10 for 10% off your order.';
        promoFeedback.style.color = 'var(--danger)';
        renderCart();
      }
    });

    document.getElementById('checkoutBtn').addEventListener('click', openCheckoutModal);

    // Checkout form submit
    document.getElementById('checkoutForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('checkoutName').value.trim();
      const orderNum = `NB-${Math.floor(100000 + Math.random() * 900000)}`;
      document.getElementById('orderIdDisplay').textContent = `Order #${orderNum}`;
      document.getElementById('orderConfirmMessage').textContent = `Thank you, ${name}! Our chefs are freshly preparing your NutriBite order for express delivery.`;
      document.getElementById('checkoutFormView').classList.add('hidden');
      document.getElementById('checkoutSuccessView').classList.remove('hidden');

      cart = [];
      activePromo = '';
      saveStorage(STORAGE_KEYS.CART, cart);
      saveStorage(STORAGE_KEYS.PROMO, '');
      renderCart();
      e.target.reset();
    });

    document.getElementById('continueShoppingBtn').addEventListener('click', () => {
      closeAllOverlays();
      document.getElementById('menu').scrollIntoView({ behavior: 'smooth' });
    });

    // Global event delegation for dynamic cards, cart, wishlist & offers
    document.addEventListener('click', (e) => {
      const addBtn = e.target.closest('[data-add-id]');
      if (addBtn) {
        const item = MENU_ITEMS.find((m) => m.id === Number(addBtn.dataset.addId));
        if (item) addToCart(item, 1);
        return;
      }

      const modalAddBtn = e.target.closest('[data-modal-add-id]');
      if (modalAddBtn) {
        const item = MENU_ITEMS.find((m) => m.id === Number(modalAddBtn.dataset.modalAddId));
        if (item) {
          addToCart(item, 1);
          openDrawer(cartDrawer);
        }
        return;
      }

      const offerBtn = e.target.closest('[data-offer-id]');
      if (offerBtn) {
        const offer = SPECIAL_OFFERS.find((o) => o.id === offerBtn.dataset.offerId);
        if (offer) {
          addToCart(offer, 1);
          openDrawer(cartDrawer);
        }
        return;
      }

      const wishBtn = e.target.closest('[data-wishlist-id]');
      if (wishBtn) {
        e.stopPropagation();
        toggleWishlist(wishBtn.dataset.wishlistId);
        if (!productModal.classList.contains('hidden')) {
          openProductModal(wishBtn.dataset.wishlistId);
        }
        return;
      }

      const detailBtn = e.target.closest('[data-detail-id]');
      if (detailBtn) {
        openProductModal(detailBtn.dataset.detailId);
        return;
      }

      const qtyBtn = e.target.closest('[data-qty-id]');
      if (qtyBtn) {
        updateCartQty(qtyBtn.dataset.qtyId, Number(qtyBtn.dataset.delta));
        return;
      }

      const removeBtn = e.target.closest('[data-remove-id]');
      if (removeBtn) {
        removeFromCart(removeBtn.dataset.removeId);
      }
    });
  }

  // =========================================================================
  // 11. Contact & Newsletter Forms
  // =========================================================================
  function initForms() {
    const contactForm = document.getElementById('contactForm');
    const contactStatus = document.getElementById('contactFormStatus');

    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('contactName').value.trim();
      const email = document.getElementById('contactEmail').value.trim();
      const message = document.getElementById('contactMessage').value.trim();

      if (!name || !email || !message) {
        contactStatus.textContent = 'Please complete all fields before sending.';
        contactStatus.style.color = 'var(--danger)';
        return;
      }
      contactStatus.textContent = `✓ Thank you, ${name}! Your message has been received. Our nutrition team will reply shortly.`;
      contactStatus.style.color = 'var(--green-700)';
      showToast('Message sent to NutriBite team!');
      contactForm.reset();
    });

    const newsletterForm = document.getElementById('newsletterForm');
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailInput = document.getElementById('newsletterEmail');
      if (emailInput.value.trim()) {
        showToast('Welcome to the NutriBite Wellness Club! Check your inbox for 15% off.');
        newsletterForm.reset();
      }
    });
  }

  // =========================================================================
  // 12. Scroll Reveal & Animated Statistics Counters
  // =========================================================================
  let revealObserver = null;

  function observeReveals() {
    const els = document.querySelectorAll('.reveal:not(.visible)');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('visible'));
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('visible');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
      );
    }

    els.forEach((el) => revealObserver.observe(el));
  }

  function initAnimatedStats() {
    const statEls = document.querySelectorAll('.stat-num');
    if (!statEls.length) return;

    const animateCounter = (el) => {
      const target = Number(el.dataset.target);
      const suffix = el.dataset.suffix || '';
      const duration = 1400;
      const start = performance.now();

      function tick(now) {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(target * eased);
        el.textContent = `${current.toLocaleString()}${suffix}`;
        if (progress < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    };

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 }
    );

    statEls.forEach((el) => obs.observe(el));
  }

  // =========================================================================
  // Bootstrap Application
  // =========================================================================
  function init() {
    initPreloader();
    initHeaderAndScroll();
    initDailyTips();
    renderDishOfTheDay();
    renderFeaturedMiniGrid();
    initSpotlightTabs();
    renderCategories();
    initMenuControls();
    renderMenu();
    renderSpecialOffers();
    initReviewsSlider();
    initOverlaysAndDelegation();
    initForms();
    renderCart();
    renderWishlist();
    observeReveals();
    initAnimatedStats();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
