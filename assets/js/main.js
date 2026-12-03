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
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (cartCounter) {
    cartCounter.textContent = totalItems;
  }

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
              <p>${item.price} грн</p>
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

    // 4. Малюємо карточки товарів (як у ПР №9)
    const htmlString = data 
      .map(
        (product) => `
            <article class="product-card">
            <img src="${product.image}" alt="${product.title}">
            <h3>${product.title}</h3>
            <p class="price">$${product.price}</p>
            <button class="btn btn-buy" data-id="${product.id}">Купити</button>
            </article>
        `,)
      .join("");

    container.innerHTML = htmlString;
  } catch (error) {
    // Якщо сталася помилка сервера (reject)
    loader.classList.add("hidden");
    container.innerHTML = `<p class="error">Помилка: ${error.message}</p>`;
  }
}

// Запускаємо наш "двигун"
initShop();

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
  }});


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
