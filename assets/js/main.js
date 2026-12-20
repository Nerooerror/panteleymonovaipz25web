//дані
/*
const products = [
  {
    id: 1,
    title: "Ноутбук Apple MacBook Pro 16",
    price: 99999,
    category: "laptops",
    image: "https://via.placeholder.com/300x200",
  },
  {
    id: 2,
    title: "Смартфон Samsung Galaxy S24",
    price: 39999,
    category: "smartphones",
    image: "https://via.placeholder.com/300x200",
  },


  {
    id: 3,
    title: "Планшет Samsung Galaxy Tab A11",
    price: 9999, 
    category: "tablet",
    image: "https://via.placeholder.com/300x200",
  },
  {
    id: 4,
    title: "Apple iPhone 17 Pro Max",
    price: 67999,
    category: "smartphones",
    image: "https://via.placeholder.com/300x200",
  },
  {
    id: 5,
    title: "Apple Watch SE 3",
    price: 16999,
    category: "smartwatches",
    image: "https://via.placeholder.com/300x200",
  },
  {
    id: 6,
    title: "Монітор 24 Xiaomi Monitor A24i",
    price: 4199,
    category: "monitor",
    image: "https://via.placeholder.com/300x200",
  },

  
];*/

// Нова функція завантаження:
async function fetchProducts() {
  try {
    // 1. Надсилаємо мережевий GET-запит
    const response = await fetch(
      "https://fakestoreapi.com/products?limit=8",
    );

    // 2. Перевіряємо чи статус відповіді ОК (200-299)
    if (!response.ok) {
      throw new Error(`HTTP помилка: ${response.status}`);
    }

    // 3. Розпаковуємо тіло відповіді з JSON у звичайний масив JavaScript
    const realProducts = await response.json();

    // Розкоментуйте, щоб побачити масив у консолі:
    // console.log("Дані з сервера:", realProducts);

    // Повертаємо масив, щоб ним міг скористатися initShop()
    return realProducts;
  } catch (error) {
    console.error("Помилка завантаження товарів:", error.message);
    // Прокидаємо помилку далі, щоб спінер зник і користувач побачив "Помилка мережі"
    throw error;
  }
}

const themeToggleBtn = document.getElementById('themeToggleBtn');
const THEME_STORAGE_KEY = 'techshop_theme';

// 1. Функція встановлення та синхронізації теми (через іконку Lucide без статичного емодзі)
function applyTheme(themeName) {
  const isDark = themeName === 'dark';

  if (isDark) {
    document.body.classList.add('dark-theme');
  } else {
    document.body.classList.remove('dark-theme');
  }

  if (themeToggleBtn) {
    const iconName = isDark ? 'sun' : 'moon';
    const labelText = isDark ? 'Світла тема' : 'Темна тема';
    themeToggleBtn.innerHTML = `
      <i data-lucide="${iconName}" class="ui-icon"></i>
      <span class="theme-text">${labelText}</span>
    `;
  }

  if (typeof refreshIcons === 'function') refreshIcons();
}

// 2. Ініціалізація теми при старті сторінки (перевірка сховища та системних налаштувань ОС)
function initTheme() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);

  if (savedTheme) {
    // Якщо користувач уже вибирав тему раніше — застосовуємо її
    applyTheme(savedTheme);
  } else {
    // Якщо вибору немає — перевіряємо системне налаштування темної теми в ОС користувача
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(prefersDark ? 'dark' : 'light');
  }
}

// 3. Обробник кліку на перемикач
if (themeToggleBtn) {
  themeToggleBtn.addEventListener('click', () => {
    const isCurrentlyDark = document.body.classList.contains('dark-theme');
    const newTheme = isCurrentlyDark ? 'light' : 'dark';

    applyTheme(newTheme);
    // Зберігаємо вибір у localStorage для довготривалої пам'яті
    localStorage.setItem(THEME_STORAGE_KEY, newTheme);
  });
}

// Викликаємо ініціалізацію теми на початку роботи
initTheme();

const CART_STORAGE_KEY = 'techshop_cart';

// 1. Безпечне зчитування кошика з localStorage із захистом від пошкодженого JSON
function loadCartFromStorage() {
  const rawData = localStorage.getItem(CART_STORAGE_KEY);
  if (!rawData) {
    return []; // якщо сховище порожнє — повертаємо чистий масив
  }

  try {
    const parsedCart = JSON.parse(rawData);
    // Переконуємося, що в сховищі дійсно зберігся масив, а не довільний об'єкт чи примітив
    if (Array.isArray(parsedCart)) {
      return parsedCart;
    }
    return [];
  } catch (error) {
    console.error('Помилка парсингу кошика з localStorage:', error);
    // У разі пошкодження формату безпечно очищаємо некоректний запис
    localStorage.removeItem(CART_STORAGE_KEY);
    return [];
  }
}

// 2. Серіалізація та запис актуального масиву cart у сховище
function saveCartToStorage() {
  try {
    const serializedData = JSON.stringify(cart);
    localStorage.setItem(CART_STORAGE_KEY, serializedData);
  } catch (error) {
    console.error('Помилка збереження кошика у Web Storage:', error);
  }
}

let cart = loadCartFromStorage();
let globalStoreProducts = [];
let lastOrderDTO = null;

// ===================== ЛР №17: стан каталогу =====================
const CATALOG_DEFAULTS = Object.freeze({
  q: '',            // пошуковий запит
  category: 'all',  // категорія товару
  sort: 'default',  // критерій сортування
  page: 1           // номер сторінки пагінації
});

const ALLOWED_SORTS = ['default', 'price_asc', 'price_desc', 'title_asc', 'rating_desc'];
const PRODUCTS_PER_PAGE = 6;
const MAX_QUERY_LENGTH = 50;

let catalogState = { ...CATALOG_DEFAULTS };

// ===================== ЛР №18: імутабельне оновлення кошика =====================
function toCartItemSnapshot(product) {
  const { description, rating, ...cleanFields } = product;
  return {
    ...cleanFields,
    quantity: 1
  };
}

function updateCartQuantityImmutable(currentCart, productId, delta) {
  return currentCart
    .map((item) => {
      if (item.id !== productId) {
        return item;
      }
      return {
        ...item,
        quantity: item.quantity + delta
      };
    })
    .filter((item) => item.quantity > 0);
}

const categorySelect = document.getElementById('categorySelect');
const sortSelect = document.getElementById('sortSelect');
const resetFiltersBtn = document.getElementById('resetFiltersBtn');
const shareLinkBtn = document.getElementById('shareLinkBtn');
const paginationContainer = document.getElementById('pagination');
const catalogInfo = document.getElementById('catalogInfo');

function readStateFromURL() {
  const params = new URLSearchParams(window.location.search);

  const q = (params.get('q') || '').trim().slice(0, MAX_QUERY_LENGTH);
  const category = params.get('category') || CATALOG_DEFAULTS.category;

  const rawSort = params.get('sort');
  const sort = ALLOWED_SORTS.includes(rawSort) ? rawSort : CATALOG_DEFAULTS.sort;

  const rawPage = Number.parseInt(params.get('page'), 10);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : CATALOG_DEFAULTS.page;

  return { q, category, sort, page };
}

function getAvailableCategories(products) {
  return [...new Set(products.map(product => product.category))];
}

function validateCategory(category) {
  const categories = getAvailableCategories(globalStoreProducts);
  return categories.includes(category) ? category : CATALOG_DEFAULTS.category;
}

function buildCatalogURL(state) {
  const url = new URL(window.location.href);
  const params = new URLSearchParams();

  if (state.q) params.set('q', state.q);
  if (state.category !== CATALOG_DEFAULTS.category) params.set('category', state.category);
  if (state.sort !== CATALOG_DEFAULTS.sort) params.set('sort', state.sort);
  if (state.page !== CATALOG_DEFAULTS.page) params.set('page', String(state.page));

  url.search = params.toString();
  return url;
}

function syncURL(mode = 'push') {
  const newURL = buildCatalogURL(catalogState);

  if (newURL.href === window.location.href) return;

  const stateSnapshot = { ...catalogState };

  if (mode === 'replace') {
    history.replaceState(stateSnapshot, '', newURL);
  } else {
    history.pushState(stateSnapshot, '', newURL);
  }
}

function filterProducts(products, { q, category }) {
  const normalizedQuery = q.toLowerCase();

  return products.filter(product => {
    const matchesQuery = product.title.toLowerCase().includes(normalizedQuery);
    const matchesCategory = category === 'all' || product.category === category;
    return matchesQuery && matchesCategory;
  });
}

function sortProducts(products, sort) {
  const sorted = [...products];

  switch (sort) {
    case 'price_asc':
      return sorted.sort((a, b) => a.price - b.price);
    case 'price_desc':
      return sorted.sort((a, b) => b.price - a.price);
    case 'title_asc':
      return sorted.sort((a, b) => a.title.localeCompare(b.title));
    case 'rating_desc':
      return sorted.sort((a, b) => (b.rating?.rate ?? 0) - (a.rating?.rate ?? 0));
    default:
      return sorted;
  }
}

function paginateProducts(products, page, perPage) {
  const totalItems = products.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const currentPage = Math.min(Math.max(page, 1), totalPages);

  const startIndex = (currentPage - 1) * perPage;
  const endIndex = startIndex + perPage;

  return {
    items: products.slice(startIndex, endIndex),
    totalItems,
    totalPages,
    currentPage,
    startIndex
  };
}

function updateCatalog(historyMode = null) {
  const filtered = filterProducts(globalStoreProducts, catalogState);
  const sorted = sortProducts(filtered, catalogState.sort);
  const { items, totalItems, totalPages, currentPage, startIndex } =
    paginateProducts(sorted, catalogState.page, PRODUCTS_PER_PAGE);

  if (currentPage !== catalogState.page) {
    catalogState.page = currentPage;
    historyMode = historyMode || 'replace';
  }

  renderProducts(items);
  renderPagination(currentPage, totalPages);
  renderCatalogInfo(totalItems, startIndex, items.length);

  if (historyMode) {
    syncURL(historyMode);
  }
}

function renderCatalogInfo(totalItems, startIndex, shownCount) {
  if (!catalogInfo) return;

  if (totalItems === 0) {
    catalogInfo.textContent = catalogState.q
      ? `За запитом «${catalogState.q}» нічого не знайдено`
      : 'У цій категорії поки немає товарів';
    return;
  }

  const from = startIndex + 1;
  const to = startIndex + shownCount;
  catalogInfo.textContent = `Показано ${from}–${to} з ${totalItems} товарів`;
}

function renderPagination(currentPage, totalPages) {
  if (!paginationContainer) return;

  if (totalPages <= 1) {
    paginationContainer.innerHTML = '';
    return;
  }

  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1);

  paginationContainer.innerHTML = `
    <button class="page-btn" data-page="${currentPage - 1}"
      ${currentPage === 1 ? 'disabled' : ''} aria-label="Попередня сторінка">‹</button>

    ${pageNumbers.map(number => `
      <button class="page-btn ${number === currentPage ? 'is-active' : ''}"
        data-page="${number}"
        ${number === currentPage ? 'aria-current="page"' : ''}>${number}</button>
    `).join('')}

    <button class="page-btn" data-page="${currentPage + 1}"
      ${currentPage === totalPages ? 'disabled' : ''} aria-label="Наступна сторінка">›</button>
  `;
}

if (paginationContainer) {
  paginationContainer.addEventListener('click', (event) => {
    const button = event.target.closest('.page-btn');
    if (!button || button.disabled) return;

    const targetPage = Number(button.dataset.page);
    if (targetPage === catalogState.page) return;

    catalogState.page = targetPage;
    updateCatalog('push');

    document.querySelector('.catalog-toolbar')?.scrollIntoView({ behavior: 'smooth' });
  });
}

function populateCategorySelect(products) {
  if (!categorySelect) return;

  const categories = getAvailableCategories(products);
  categorySelect.innerHTML = '<option value="all">Усі категорії</option>';

  categories.forEach(category => {
    const option = document.createElement('option');
    option.value = category;
    option.textContent = category.charAt(0).toUpperCase() + category.slice(1);
    categorySelect.append(option);
  });
}

//обробка
const container = document.querySelector(".products-grid");

// ---------- КОШИК ----------- 

function updateUI() {
  const cartCounter = document.querySelector(".cart-counter");
  updateCartSummary();

  console.log("Поточний кошик:", cart);
  console.log("Загальна сума:", calculateTotal(), "$");

  renderCartItems();
}

function calculateTotal() {
  return cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
}

// функція генерації карток товарів
function renderProducts(products) {
  const container = document.querySelector(".products-grid");
  if (!container) return;

  if (!products || products.length === 0) {
    container.innerHTML = '<p class="no-products">Товарів не знайдено</p>';
    if (typeof refreshIcons === 'function') refreshIcons();
    if (typeof refreshScrollAnimations === 'function') refreshScrollAnimations();
    return;
  }

  container.innerHTML = products
    .map(
      (product, index) => `
        <article class="product-card" draggable="true" data-id="${product.id}" data-aos="fade-up" data-aos-delay="${Math.min(index * 60, 300)}">
          <img src="${product.image}" alt="${product.title}" draggable="false">
          <h3>${product.title}</h3>
          <p class="price">${product.price} $</p>
          <button class="btn btn-buy" data-id="${product.id}">Купити</button>
        </article>
      `
    )
    .join("");

  if (typeof refreshIcons === 'function') refreshIcons();
  if (typeof refreshScrollAnimations === 'function') refreshScrollAnimations();
}

function renderCartItems() {
  const cartContainer = document.getElementById("cartItemsContainer");
  const cartTotalSum = document.getElementById("cartTotalSum");

  if (!cartContainer) return;

  if (cart.length === 0) {
    cartContainer.innerHTML = "<p>Кошик порожній.</p>";
  } else {
    cartContainer.innerHTML = cart
      .map(
        (item) => `
          <div class="cart-item">
            <img src="${item.image}" alt="${item.title}" width="60">
            <div>
              <h4>${item.title}</h4>
              <p>${item.price} $</p>
            </div>
            <div class="cart-controls">
              <button class="btn-minus" data-id="${item.id}">-</button>
              <span>${item.quantity}</span>
              <button class="btn-plus" data-id="${item.id}">+</button>
            </div>
          </div>
        `
      )
      .join("");
  }

  if (cartTotalSum) {
    cartTotalSum.textContent = calculateTotal();
  }

  if (typeof refreshIcons === 'function') refreshIcons();
}

function updateCartSummary() {
  const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotalSum = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const cartBadge = document.querySelector('.cart-counter') || document.getElementById('num') || document.getElementById('cartCountBadge');
  const cartPriceElement = document.getElementById('total') || document.getElementById('cartTotalPrice');
  const modalTotalElement = document.getElementById('cartTotalSum');

  if (cartBadge) cartBadge.textContent = totalItems;
  if (cartPriceElement) cartPriceElement.textContent = `${subtotalSum.toFixed(2)} $`;
  if (modalTotalElement) modalTotalElement.textContent = subtotalSum.toFixed(2);

  return subtotalSum;
}

function addToCart(product) {
  if (!product) return;

  const existingItem = cart.find((item) => item.id === product.id);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({ ...product, quantity: 1 });
  }

  saveCartToStorage();
  updateUI();
  if (typeof showToast === 'function') {
    showToast(`Додано до кошика: ${product.title}`, 'success');
  }
}

const cartButton = document.querySelector(".btn-cart");
const cartOverlay = document.getElementById("cartOverlay");
const closeBtn = document.getElementById("closeCartBtn");

function openCartModal() {
  cartOverlay?.classList.remove("hidden");
  renderCartItems();
}

function closeCartModal() {
  cartOverlay?.classList.add("hidden");
}

cartButton?.addEventListener("click", openCartModal);
closeBtn?.addEventListener("click", closeCartModal);

cartOverlay?.addEventListener("click", (event) => {
  if (event.target === cartOverlay) {
    closeCartModal();
  }
});

function changeCartQuantity(productId, delta) {
  const itemIndex = cart.findIndex(item => item.id === Number(productId));
  if (itemIndex === -1) return;

  cart[itemIndex].quantity += delta;

  if (cart[itemIndex].quantity <= 0) {
    cart.splice(itemIndex, 1);
  }

  saveCartToStorage();
  updateCartSummary();
  if (typeof renderCartItems === 'function') {
    renderCartItems();
  }
}

function clearCart() {
  cart = [];
  localStorage.removeItem(CART_STORAGE_KEY);
  updateCartSummary();
  if (typeof renderCartItems === 'function') {
    renderCartItems();
  }
}

const FAVORITES_STORAGE_KEY = 'techshop_favorites';

function loadFavoritesFromStorage() {
  try {
    const rawData = localStorage.getItem(FAVORITES_STORAGE_KEY);
    return rawData ? JSON.parse(rawData) : [];
  } catch (error) {
    console.error('Помилка завантаження Favorites:', error);
    return [];
  }
}

let favoriteProductIds = loadFavoritesFromStorage();

function saveFavoritesToStorage() {
  localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteProductIds));
}

function renderFavoritesZone() {
  const favoritesZone = document.getElementById('favoritesZone');
  if (!favoritesZone) return;

  if (favoriteProductIds.length === 0) {
    favoritesZone.innerHTML = '<p class="empty-fav">Перетягніть сюди товари в Улюблене</p>';
    if (typeof refreshIcons === 'function') refreshIcons();
    return;
  }

  const favoriteItems = globalStoreProducts.filter(product => favoriteProductIds.includes(product.id));

  favoritesZone.innerHTML = `
    <h4>Обрані товари (${favoriteItems.length}):</h4>
    <div class="fav-chips" style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px;">
      ${favoriteItems.map(item => `
        <span class="fav-chip" style="background: var(--bg-primary); border: 1px solid var(--border-color); padding: 4px 10px; border-radius: 20px; font-size: 13px; display: inline-flex; align-items: center; gap: 6px;">
          ${item.title.substring(0, 18)}...
          <button class="btn-remove-fav" data-id="${item.id}" style="border:none; background:none; cursor:pointer; color:red;">×</button>
        </span>
      `).join('')}
    </div>
  `;

  if (typeof refreshIcons === 'function') refreshIcons();
}

const favoritesZone = document.getElementById('favoritesZone');
if (favoritesZone) {
  favoritesZone.addEventListener('dragover', (event) => event.preventDefault());

  favoritesZone.addEventListener('drop', (event) => {
    event.preventDefault();
    const productId = Number(event.dataTransfer.getData('text/plain'));

    if (productId && !favoriteProductIds.includes(productId)) {
      favoriteProductIds.push(productId);
      saveFavoritesToStorage();
      renderFavoritesZone();
    }
  });

  favoritesZone.addEventListener('click', (event) => {
    if (event.target.classList.contains('btn-remove-fav')) {
      const idToRemove = Number(event.target.dataset.id);
      favoriteProductIds = favoriteProductIds.filter(id => id !== idToRemove);
      saveFavoritesToStorage();
      renderFavoritesZone();
    }
  });
}

//------------ LOADER ----------------
async function initShop() {
  const loader = document.getElementById("loader");
  const container = document.querySelector(".products-grid");

  loader?.classList.remove("hidden");
  if (container) container.innerHTML = "";

  try {
    const data = await fetchProducts();
    globalStoreProducts = data;

    loader?.classList.add("hidden");

    populateCategorySelect(globalStoreProducts);

    catalogState = readStateFromURL();
    catalogState.category = validateCategory(catalogState.category);

    applyStateToControls();
    updateCatalog('replace');

    renderFavoritesZone();

    const promoSwiperEl = document.getElementById('promoSwiper');
    if (promoSwiperEl && typeof initPromoSlider === 'function') {
      initPromoSlider();
      promoSwiperEl.addEventListener('click', (event) => {
        const promoBtn = event.target.closest('[data-promo-add]');
        if (!promoBtn) return;
        const selectedProduct = globalStoreProducts.find(
          (p) => String(p.id) === String(promoBtn.dataset.productId)
        );
        if (selectedProduct) addToCart(selectedProduct);
      });
    }
    if (typeof initScrollAnimations === 'function') initScrollAnimations();
    if (typeof refreshIcons === 'function') refreshIcons();

  } catch (error) {
    loader?.classList.add("hidden");
    if (container) container.innerHTML = `<p class="error">Помилка: ${error.message}</p>`;
  }
}

initShop();

const searchInput = document.getElementById('searchInput');
const searchResultCount = document.getElementById('searchResultCount');

function debounce(callback, delay = 300) {
  let timerId = null;
  return (...args) => {
    clearTimeout(timerId);
    timerId = setTimeout(() => callback(...args), delay);
  };
}

function applyStateToControls() {
  if (searchInput) searchInput.value = catalogState.q;
  if (categorySelect) categorySelect.value = catalogState.category;
  if (sortSelect) sortSelect.value = catalogState.sort;
}

if (searchInput) {
  const handleSearch = debounce((value) => {
    catalogState.q = value.trim().slice(0, MAX_QUERY_LENGTH);
    catalogState.page = 1;
    updateCatalog('replace');
  }, 300);

  searchInput.addEventListener('input', (event) => handleSearch(event.target.value));
}

if (categorySelect) {
  categorySelect.addEventListener('change', (event) => {
    catalogState.category = event.target.value;
    catalogState.page = 1;
    updateCatalog('push');
  });
}

if (sortSelect) {
  sortSelect.addEventListener('change', (event) => {
    catalogState.sort = event.target.value;
    catalogState.page = 1;
    updateCatalog('push');
  });
}

if (resetFiltersBtn) {
  resetFiltersBtn.addEventListener('click', () => {
    catalogState = { ...CATALOG_DEFAULTS };
    applyStateToControls();
    updateCatalog('push');
  });
}

container?.addEventListener("click", (event) => {
  if (event.target.classList.contains("btn-buy")) {
    const productId = Number(event.target.dataset.id);
    const selectedProduct = globalStoreProducts.find((p) => p.id === productId);
    addToCart(selectedProduct);
  }
});

// ------  ФОРМА  --------
const orderForm = document.getElementById('checkoutOrderForm');
const dtoPreviewOutput = document.getElementById('dtoPreviewOutput');
const copyDtoBtn = document.getElementById('copyDtoBtn');

const DRAFT_ORDER_KEY = 'techshop_order_draft';

function saveOrderFormDraft() {
  if (!orderForm) return;

  const draftData = {
    clientName: document.getElementById('clientName')?.value || '',
    clientPhone: document.getElementById('clientPhone')?.value || '',
    clientEmail: document.getElementById('clientEmail')?.value || '',
    orderPromo: document.getElementById('orderPromo')?.value || ''
  };

  sessionStorage.setItem(DRAFT_ORDER_KEY, JSON.stringify(draftData));
}

function restoreOrderFormDraft() {
  const rawDraft = sessionStorage.getItem(DRAFT_ORDER_KEY);
  if (!rawDraft || !orderForm) return;

  try {
    const draft = JSON.parse(rawDraft);

    if (draft.clientName) document.getElementById('clientName').value = draft.clientName;
    if (draft.clientPhone) document.getElementById('clientPhone').value = draft.clientPhone;
    if (draft.clientEmail) document.getElementById('clientEmail').value = draft.clientEmail;
    if (draft.orderPromo) document.getElementById('orderPromo').value = draft.orderPromo;
  } catch (error) {
    console.error('Помилка відновлення чернетки замовлення:', error);
  }
}

restoreOrderFormDraft();

if (orderForm) {
  orderForm.addEventListener('input', () => {
    saveOrderFormDraft();
  });

  orderForm.addEventListener('submit', (event) => {
    event.preventDefault();

    if (cart.length === 0) {
      if (typeof showToast === 'function') {
        showToast('Неможливо оформити порожнє замовлення!', 'error');
      }
      return;
    }

    try {
      const formData = new FormData(orderForm);
      const formValues = Object.fromEntries(formData.entries());
      const service =
        typeof window.orderService !== 'undefined'
          ? window.orderService
          : new window.OrderProcessingService();
      const dto = service.buildOrderDTO(formValues, cart);
      lastOrderDTO = dto;

      if (dtoPreviewOutput) {
        dtoPreviewOutput.textContent = JSON.stringify(dto, null, 2);
      }

      const itemsSum = Array.isArray(dto.items)
        ? dto.items.reduce(
            (sum, item) => sum + (Number(item.client_unit_cost) || 0) * (Number(item.quantity) || 0),
            0
          )
        : calculateTotal();
      const formattedSum = itemsSum.toFixed(2);
      const promoNote = dto.promo_code ? ` (промокод: ${dto.promo_code})` : '';

      if (typeof showToast === 'function') {
        showToast(
          `Замовлення успішно оформлено! Сума: ${formattedSum} $${promoNote}`,
          'success'
        );
      }
      clearCart();
      sessionStorage.removeItem(DRAFT_ORDER_KEY);
      orderForm.reset();
      if (typeof refreshIcons === 'function') refreshIcons();
    } catch (error) {
      if (typeof showToast === 'function') {
        showToast(error.message || 'Помилка підготовки замовлення!', 'error');
      }
    }
  });
}

if (copyDtoBtn) {
  copyDtoBtn.addEventListener('click', async () => {
    if (!lastOrderDTO) {
      if (typeof showToast === 'function') {
        showToast('Спочатку оформіть замовлення, щоб згенерувати DTO', 'info');
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(JSON.stringify(lastOrderDTO, null, 2));
      if (typeof showToast === 'function') {
        showToast('DTO скопійовано в буфер обміну', 'info');
      }
    } catch (error) {
      console.error('Помилка копіювання DTO:', error);
    }
  });
}

window.addEventListener('storage', (event) => {
  if (event.key === CART_STORAGE_KEY) {
    console.log('Виявлено зміну кошика в сусідній вкладці!');
    cart = loadCartFromStorage();
    updateCartSummary();
    if (typeof renderCartItems === 'function') {
      renderCartItems();
    }
  }

  if (event.key === THEME_STORAGE_KEY) {
    applyTheme(event.newValue || 'light');
  }

  if (event.key === FAVORITES_STORAGE_KEY) {
    favoriteProductIds = loadFavoritesFromStorage();
    renderFavoritesZone();
  }
});

window.addEventListener('popstate', (event) => {
  console.log('popstate → history.state:', event.state);

  catalogState = readStateFromURL();
  catalogState.category = validateCategory(catalogState.category);

  applyStateToControls();
  updateCatalog();
});

if (shareLinkBtn) {
  shareLinkBtn.addEventListener('click', async () => {
    const originalText = shareLinkBtn.textContent;

    try {
      await navigator.clipboard.writeText(window.location.href);
      shareLinkBtn.textContent = '✅ Скопійовано';
      if (typeof showToast === 'function') {
        showToast('Посилання скопійовано', 'info');
      }
    } catch (error) {
      console.error('Не вдалося скопіювати посилання:', error);
      window.prompt('Скопіюйте посилання вручну:', window.location.href);
    }

    setTimeout(() => {
      shareLinkBtn.textContent = originalText;
      if (typeof refreshIcons === 'function') refreshIcons();
    }, 1500);
  });
}