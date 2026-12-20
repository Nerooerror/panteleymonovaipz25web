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

// 1. Функція встановлення та синхронізації теми
function applyTheme(themeName) {
  const themeIcon = themeToggleBtn?.querySelector('.theme-icon');
  const themeText = themeToggleBtn?.querySelector('.theme-text');

  if (themeName === 'dark') {
    document.body.classList.add('dark-theme');
    if (themeIcon) themeIcon.textContent = '☀️';
    if (themeText) themeText.textContent = 'Світла тема';
  } else {
    document.body.classList.remove('dark-theme');
    if (themeIcon) themeIcon.textContent = '🌙';
    if (themeText) themeText.textContent = 'Темна тема';
  }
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
  // Практично так само метод reduce для рахунку загальної кількості товарів (включаючи > 1 одного типу)
  /*const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (cartCounter) {
    cartCounter.textContent = totalItems;
  }*/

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
    return;
  }

  container.innerHTML = products
    .map(
      (product) => `
        <article class="product-card" draggable="true" data-id="${product.id}">
          <img src="${product.image}" alt="${product.title}" draggable="false">
          <h3>${product.title}</h3>
          <p class="price">${product.price} $</p>
          <button class="btn btn-buy" data-id="${product.id}">Купити</button>
        </article>
      `
    )
    .join("");
}

function renderCartItems() {
  const cartContainer = document.getElementById("cartItemsContainer");
  const cartTotalSum = document.getElementById("cartTotalSum");

  if (!cartContainer) return;

  if (cart.length === 0) {
    cartContainer.innerHTML = "<p>Кошик порожній.</p>";
  } else {
    // ШАБЛОН СПИСКА КОШИК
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
}

// Зразок структури елементів у кошику:
// cart = [{ id: 1, title: "Рюкзак", price: 109.95, quantity: 2 }, ...];

function updateCartSummary() {
  // 1. Розрахунок загальної кількості штук товарів у кошику через reduce
  const totalItems = cart.reduce((total, item) => total + item.quantity, 0);

  // 2. Розрахунок повної вартості всіх обраних позицій (використовуємо наш calculateTotal() або прямий reduce)
  const subtotalSum = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  // 3. Оновлення числових бейджів у шапці та суми в модальному вікні:
  const cartBadge = document.querySelector('.cart-counter') || document.getElementById('num') || document.getElementById('cartCountBadge');
  const cartPriceElement = document.getElementById('total') || document.getElementById('cartTotalPrice');
  const modalTotalElement = document.getElementById('cartTotalSum');

  if (cartBadge) cartBadge.textContent = totalItems;
  if (cartPriceElement) cartPriceElement.textContent = `${subtotalSum.toFixed(2)} $`;
  if (modalTotalElement) modalTotalElement.textContent = subtotalSum.toFixed(2);

  return subtotalSum;
}

function addToCart(product) {
  // Перевіряємо (через метод find) чи існує вже такий товар
  const existingItem = cart.find((item) => item.id === product.id);

  if (existingItem) {
    // Якщо товар вже в кошику, просто збільшуємо кількість у властивості `quantity`
    existingItem.quantity += 1;
  } else {
    // Інакше додаємо новий об'єкт у масив, встановлюючи початкову кількість = 1 (Spread оператор)
    cart.push({ ...product, quantity: 1 });
  }

  saveCartToStorage();
  updateUI(); // Викликаємо оновлення екрану
}

/*
// симуляція сервера через promise
function fetchProducts() {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      // Штучно симулюємо успішну відповідь від сервера
      resolve(products);

      // Можна також симулювати помилку розкоментувавши рядок нижче:
      // reject(new Error("Не вдалося підключитися до бази даних"));
    }, 1500); // 1.5 секунди затримки
  });
}*/

const cartButton = document.querySelector(".btn-cart"); // Ваша кнопка в Header з SVG (ПР №7)
const cartOverlay = document.getElementById("cartOverlay");
const closeBtn = document.getElementById("closeCartBtn");

// Функція відкриття
function openCartModal() {
  cartOverlay.classList.remove("hidden");
  renderCartItems(); // Оновлюємо список перед тим як показати
}

// Функція закриття
function closeCartModal() {
  cartOverlay.classList.add("hidden");
}

// Вішаємо слухачі
cartButton.addEventListener("click", openCartModal);
closeBtn.addEventListener("click", closeCartModal);

// Закриття кліком по темному фону (оверлею) повз вікно
cartOverlay.addEventListener("click", (event) => {
  if (event.target === cartOverlay) {
    closeCartModal();
  }
});

// 3. Оновлення функції зміни кількості (changeQuantity):
function changeCartQuantity(productId, delta) {
  const itemIndex = cart.findIndex(item => item.id === Number(productId));
  if (itemIndex === -1) return;

  cart[itemIndex].quantity += delta;

  // Якщо кількість впала до 0 або менше — видаляємо позицію з кошика
  if (cart[itemIndex].quantity <= 0) {
    cart.splice(itemIndex, 1);
  }

  // Синхронізуємо зі сховищем та оновлюємо екран
  saveCartToStorage();
  updateCartSummary();
  if (typeof renderCartItems === 'function') {
    renderCartItems();
  }
}

// 4. Оновлення функції повного очищення кошика (clearCart):
function clearCart() {
  cart = [];
  // Очищаємо запис кошика з localStorage
  localStorage.removeItem(CART_STORAGE_KEY);
  updateCartSummary();
  if (typeof renderCartItems === 'function') {
    renderCartItems();
  }
}

const FAVORITES_STORAGE_KEY = 'techshop_favorites';

// 1. Завантаження масиву ID улюблених товарів
function loadFavoritesFromStorage() {
  try {
    const rawData = localStorage.getItem(FAVORITES_STORAGE_KEY);
    return rawData ? JSON.parse(rawData) : [];
  } catch (error) {
    console.error('Помилка завантаження Favorites:', error);
    return [];
  }
}

// Глобальний масив збережених ID улюблених товарів:
let favoriteProductIds = loadFavoritesFromStorage();

// 2. Збереження масиву ID у сховище
function saveFavoritesToStorage() {
  localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteProductIds));
}

// 3. Функція візуального відображення зони улюбленого
function renderFavoritesZone() {
  const favoritesZone = document.getElementById('favoritesZone');
  if (!favoritesZone) return;

  if (favoriteProductIds.length === 0) {
    favoritesZone.innerHTML = '<p class="empty-fav">Перетягніть сюди товари в Улюблене</p>';
    return;
  }

  // Знаходимо повні об'єкти товарів із завантаженого каталогу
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
}

// 4. Оновлення обробника події Drop з ЛР №14:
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

  // Видалення товару з улюбленого за кліком на хрестик (делегування)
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

  // 1. Показуємо спінер (він і так видимий по замовчуванню, але переконаємось)
  loader.classList.remove("hidden");
  container.innerHTML = ""; // Очищаємо сітку

  try {
    // 2. ЧЕКАЄМО 1.5 секунди на "відповідь сервера"
    const data = await fetchProducts();
    globalStoreProducts = data;

    // 3. Сервер відповів (успіх)! Ховаємо спінер
    loader.classList.add("hidden");

    // 4. Малюємо карточки товарів
    //renderProducts(data);

    populateCategorySelect(globalStoreProducts);

    catalogState = readStateFromURL();
    catalogState.category = validateCategory(catalogState.category);

    applyStateToControls();
    updateCatalog('replace');

    renderFavoritesZone();

  } catch (error) {
    // Якщо сталася помилка сервера (reject)
    loader.classList.add("hidden");
    container.innerHTML = `<p class="error">Помилка: ${error.message}</p>`;
  }
}

// Запускаємо наш "двигун"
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

// Використовуємо глобальний масив товарів (allProducts або globalStoreProducts):
/*searchInput.addEventListener('input', (event) => {
  // 1. Нормалізація введеного тексту: прибираємо зайві пробіли та зводимо до нижнього регістру
  const searchQuery = event.target.value.trim().toLowerCase();

  // 2. Фільтруємо масив товарів за назвою за допомогою методів filter() та includes()
  const matchedProducts = globalStoreProducts.filter(product => {
    return product.title.toLowerCase().includes(searchQuery);
  });

  // 3. Інформуємо користувача про кількість знайдених збігів
  if (searchQuery.length > 0) {
    searchResultCount.textContent = `Знайдено товарів: ${matchedProducts.length}`;
  } else {
    searchResultCount.textContent = '';
  }

  // 4. Перемальовуємо вітрину каталогу, передаючи відфільтрований масив
  renderProducts(matchedProducts);
});*/

// -----------------------------------------------------------------------------------

container.addEventListener("click", (event) => {
  // Якщо клік був на елементі з класом 'btn-buy'
  if (event.target.classList.contains("btn-buy")) {
    // 1. Отримуємо ID товару з data-атрибута кнопки (рядок конвертуємо в число)
    const productId = Number(event.target.dataset.id);

    // 2. Шукаємо весь об'єкт товару в оригінальному масиві `products`
    const selectedProduct = globalStoreProducts.find((p) => p.id === productId);

    //const selectedProduct = products.find((p) => p.id === productId);

    // 3. Додаємо в Кошик
    addToCart(selectedProduct);
  }
});

// ------  ФОРМА  --------
const orderForm = document.getElementById('checkoutOrderForm');

/*
if (orderForm) {
  orderForm.addEventListener('submit', (event) => {
    // 1. Зупиняємо дефолтне перезавантаження браузера
    event.preventDefault();

    // 2. Збираємо значення форми за допомогою FormData
    const formData = new FormData(orderForm);

    const rawName = formData.get('clientName') || '';
    const rawPhone = formData.get('clientPhone') || '';
    const rawEmail = formData.get('clientEmail') || '';
    const rawPromo = formData.get('orderPromo') || '';

    // 3. Санітизація та очищення введених даних методами рядків:
    // - видаляємо пробіли з країв та прибираємо дублюючі пробіли всередині:
    const cleanName = rawName.trim().replace(/\s+/g, ' ');

    // - очищаємо номер телефону від дефісів, пробілів та дужок за допомогою RegExp:
    const cleanPhone = rawPhone.replaceAll(/[\s\(\)\-]/g, '');

    // - приводимо поштову адресу до нижнього регістру:
    const cleanEmail = rawEmail.trim().toLowerCase();

    // - нормалізуємо промокод до верхнього регістру:
    const cleanPromo = rawPromo.trim().toUpperCase();

    // 4. Перевірка валідності даних
    const isFormValid = validateCheckoutForm(cleanName, cleanPhone, cleanEmail);
    if (!isFormValid) {
      return; // якщо є помилки, припиняємо обробку
    }

    // 5. Оформлення фінального замовлення
    completeCheckoutProcess(cleanName, cleanPhone, cleanEmail, cleanPromo);
  });
}

function validateCheckoutForm(name, phone, email) {
  let isValid = true;

  // Очищаємо попередні повідомлення про помилки
  document.getElementById('nameError').textContent = '';
  document.getElementById('phoneError').textContent = '';
  document.getElementById('emailError').textContent = '';

  // 1. Валідація імені: щонайменше два слова (ім'я та прізвище) довжиною від 2 символів
  const words = name.split(' ').filter(Boolean);
  if (words.length < 2 || name.length < 5) {
    document.getElementById('nameError').textContent = "Введіть повне ім'я та прізвище (щонайменше 2 слова).";
    isValid = false;
  }

  // 2. Валідація українського мобільного номера через регулярний вираз
  const phonePattern = /^\+?380\d{9}$/;
  if (!phonePattern.test(phone)) {
    document.getElementById('phoneError').textContent = "Введіть коректний номер у форматі +380XXXXXXXXX.";
    isValid = false;
  }

  // 3. Валідація електронної пошти
  const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailPattern.test(email)) {
    document.getElementById('emailError').textContent = "Введіть дійсну поштову адресу (наприклад, user@mail.com).";
    isValid = false;
  }

  return isValid;
}

function completeCheckoutProcess(name, phone, email, promo) {
  if (cart.length === 0) {
    alert("Ваш кошик порожній! Спочатку додайте товари до кошика.");
    return;
  }

  // 1. Базова вартість товарів через метод reduce()
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  // 2. Застосування знижки за промокодом
  let discountPercent = 0;
  if (promo === 'SALE10') {
    discountPercent = 10;
  }

  const discountAmount = Math.round(subtotal * (discountPercent / 100));
  const finalAmount = Math.max(0, subtotal - discountAmount);

  // 3. Формування підсумкового об'єкта замовлення
  const orderData = {
    customer: {
      name: name,
      phone: phone,
      email: email
    },
    // Трансформуємо елементи кошика в оптимізований масив рядків чека за допомогою map():
    items: cart.map(item => ({
      id: item.id,
      title: item.title,
      quantity: item.quantity,
      price: item.price,
      cost: Number((item.price * item.quantity).toFixed(2))
    })),
    promoCode: promo || null,
    discountAmount: discountAmount,
    totalToPay: Number(finalAmount.toFixed(2)),
    createdAt: new Date().toISOString()
  };

  console.log("Замовлення сформовано (JSON Payload):", orderData);
  alert(`Дякуємо, ${name}! Замовлення на суму ${finalAmount} $ успішно прийнято.`);

  // Очищаємо кошик та скидаємо поля форми
  cart = [];
  updateCartSummary();
  orderForm.reset();

  sessionStorage.removeItem(DRAFT_ORDER_KEY);

  // Закриваємо модальне вікно кошика (якщо визначена функція з ЛР №12)
  if (typeof closeCartModal === 'function') {
    closeCartModal();
  }
}
*/

const DRAFT_ORDER_KEY = 'techshop_order_draft';

// 1. Функція збереження поточного стану полів форми у sessionStorage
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

// 2. Функція відновлення полів форми з sessionStorage при відкритті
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

// 3. Відстеження введення даних користувачем у формі (подія input з делегуванням)
if (orderForm) {
  orderForm.addEventListener('input', () => {
    // Автоматично записуємо кожну зміну в sessionStorage
    saveOrderFormDraft();
  });
}

// Слухач синхронізації між паралельними вкладками одного браузера
window.addEventListener('storage', (event) => {
  // 1. Якщо змінився стан кошика в іншій вкладці:
  if (event.key === CART_STORAGE_KEY) {
    console.log('Виявлено зміну кошика в сусідній вкладці!');
    // Перечитуємо масив кошика з оновленого localStorage
    cart = loadCartFromStorage();
    // Оновлюємо бейдж та суму у поточному вікні
    updateCartSummary();
    if (typeof renderCartItems === 'function') {
      renderCartItems();
    }
  }

  // 2. Якщо користувач перемкнув тему в сусідній вкладці:
  if (event.key === THEME_STORAGE_KEY) {
    applyTheme(event.newValue || 'light');
  }

  // 3. Якщо змінився список "Улюблене":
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
    } catch (error) {
      console.error('Не вдалося скопіювати посилання:', error);
      window.prompt('Скопіюйте посилання вручну:', window.location.href);
    }

    setTimeout(() => {
      shareLinkBtn.textContent = originalText;
    }, 1800);
  });
}

// ===================== ЛР №18: інтеграція сервісу замовлення =====================
const orderService = new OrderProcessingService();
const dtoPreviewOutput = document.getElementById('dtoPreviewOutput');
const checkoutForm = document.getElementById('checkoutOrderForm');

if (checkoutForm) {
  checkoutForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const formData = Object.fromEntries(new FormData(checkoutForm).entries());

    try {
      const orderDTO = orderService.buildOrderDTO(formData, cart);
      window.lastOrderDTO = orderDTO;
      
      const requestConfig = orderService.prepareRequestPayload(orderDTO);
      const formattedJson = JSON.stringify(orderDTO, null, 2);

      console.log('ЛР №18 — Заморожений DTO:', orderDTO);
      console.log('ЛР №18 — Payload для fetch():', requestConfig);

      if (dtoPreviewOutput) {
        dtoPreviewOutput.textContent = formattedJson;
      }

      const mockServerResponse = {
        success: true,
        status: 201,
        data: {
          order_id: `ORD-${Date.now()}`,
          created_at: new Date().toISOString()
        }
      };

      const result = orderService.parseServerResponse(mockServerResponse);

      if (result.success) {
        alert(result.confirmationMessage);
        cart = [];
        saveCartToStorage();
        updateCartSummary();
        sessionStorage.removeItem('checkoutDraft');
        checkoutForm.reset();
      } else {
        alert(result.error);
      }
    } catch (error) {
      console.error('Помилка підготовки замовлення:', error.message);
      alert(error.message);
    }
  });
}