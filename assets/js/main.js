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

let cart = [];
let globalStoreProducts = [];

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
    renderProducts(data);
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

// Використовуємо глобальний масив товарів (allProducts або globalStoreProducts):
searchInput.addEventListener('input', (event) => {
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
});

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

  // Закриваємо модальне вікно кошика (якщо визначена функція з ЛР №12)
  if (typeof closeCartModal === 'function') {
    closeCartModal();
  }
}

/* СТАРИЙ КОД --------------------
Використовуємо .map() щоб перетворити масив об'єктів на масив HTML-рядків
const htmlString = products.map((product) => {
    return `
        <article class="product-card">
            <img src="${product.image}" alt="${product.title}">
            <h3>${product.title}</h3>
            <p class="price">${product.price} грн</p>
            <button class="btn btn-buy" data-id="${product.id}">Купити</button>
        </article>
    `;
  })
  .join(""); // Об'єднуємо масив рядків в ОДИН великий текст

// Вставляємо згенерований текст на сторінку
container.innerHTML = htmlString; */