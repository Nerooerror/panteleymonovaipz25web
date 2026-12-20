# Лабораторна робота №18

## Фрагменти коду 

### convertKeysToSnakeCase()
```javascript
function convertKeysToSnakeCase(data) {
  if (Array.isArray(data)) {
    return data.map(item => convertKeysToSnakeCase(item));
  }

  if (data !== null && typeof data === 'object' && !(data instanceof Date)) {
    return Object.fromEntries(
      Object.entries(data).map(([key, value]) => [
        toSnakeCase(key),
        convertKeysToSnakeCase(value)
      ])
    );
  }

  return data;
}
```
* **Рекурсивно перетворює ключі об'єктів і масивів об'єктів із camelCase у snake_case, зберігаючи примітиви та об'єкти Date.**


## deepFreeze() 
```JavaScript
function deepFreeze(targetObject) {
  if (targetObject === null || typeof targetObject !== 'object') {
    return targetObject;
  }

  const propNames = Object.getOwnPropertyNames(targetObject);

  for (const name of propNames) {
    const value = targetObject[name];
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  }

  return Object.freeze(targetObject);
}
```
* **Рекурсивно заморожує об'єкт і всі вкладені структури, щоб після формування DTO ніхто не міг змінити ні верхній рівень, ні customer чи items.**

## buildOrderDTO()
```JavaScript
buildOrderDTO(rawFormData, rawCartItems) {
  const safeCart = structuredClone(rawCartItems);

  if (!Array.isArray(safeCart) || safeCart.length === 0) {
    throw new Error('Неможливо оформити порожнє замовлення!');
  }

  const {
    client_name: rawName = '',
    client_phone: rawPhone = '',
    client_email: rawEmail = '',
    delivery_city: rawCity = '',
    delivery_branch: rawBranch = '',
    payment_type: rawPayment = 'card_online',
    order_comment: rawComment = '',
    promo_code: rawPromo = ''
  } = rawFormData || {};

  const cleanCustomer = {
    fullName: rawName.trim(),
    phone: rawPhone.replace(/[^\d+]/g, '').trim(),
    email: rawEmail.trim().toLowerCase()
  };

  if (!cleanCustomer.fullName || cleanCustomer.phone.length < 10) {
    throw new Error('Перевірте коректність імені та номера телефону!');
  }

  const paymentMethod = this.allowedPaymentMethods.includes(rawPayment)
    ? rawPayment
    : 'card_online';

  const cleanItems = safeCart.map(({ id, quantity = 1, price }) => {
    const parsedQty = Number.parseInt(quantity, 10);
    const parsedPrice = Number.parseFloat(price);

    if (Number.isNaN(parsedQty) || parsedQty <= 0) {
      throw new Error(`Некоректна кількість товару з ID ${id}`);
    }

    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      throw new Error(`Некоректна ціна товару з ID ${id}`);
    }

    return {
      productId: id,
      quantity: parsedQty,
      clientUnitCost: Number(parsedPrice.toFixed(2))
    };
  });

  const parsedBranch = Number.parseInt(rawBranch, 10);
  const clientOrderObject = {
    customer: cleanCustomer,
    delivery: {
      city: rawCity.trim(),
      branchId: Number.isInteger(parsedBranch) && parsedBranch > 0 ? parsedBranch : null
    },
    paymentMethod,
    comment: rawComment.trim() || null,
    promoCode: rawPromo.trim() ? rawPromo.trim().toUpperCase() : null,
    items: cleanItems,
    currency: this.currency,
    clientTimestamp: new Date().toISOString()
  };

  const sanitizedOrder = Object.fromEntries(
    Object.entries(clientOrderObject).filter(([_, value]) => value !== null)
  );

  const serverPayloadDTO = convertKeysToSnakeCase(sanitizedOrder);

  return deepFreeze(serverPayloadDTO);
}
```
* **Ізолює кошик через structuredClone(), деструктурує й чистить поля форми, перевіряє оплату за білим списком, прибирає null-поля, переводить ключі у snake_case і повертає глибоко заморожений DTO.**


## Обробник відправки форми
```JavaScript
if (checkoutForm) {
  checkoutForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const formData = Object.fromEntries(new FormData(checkoutForm).entries());

    try {
      const orderDTO = orderService.buildOrderDTO(formData, cart);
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
```
* **Перехоплює submit, збирає дані форми через FormData, будує й показує DTO, перевіряє відповідь сервера та очищає кошик і чернетку лише після успіху.**

![Копіювання](lab18_copy.png)
![Попередній перегляд DTO](lab18_dto_preview.png)
![Глибоке заморожування DTO](lab18_deep_freeze.png)

## Відповіді на контрольні запитання

* **чому стан фільтрів, сортування та номер сторінки каталогу зберігається в URL, а вміст кошика і тема оформлення — у localStorage?**
  Фільтри й сторінка — це стан конкретної вибірки, щоб працювали F5, «Назад/Вперед» і обмін посиланням. Кошик і тема — персональні налаштування користувача, які мають лишатися між сесіями

* **у чому різниця між методами URLSearchParams.get(), set(), append() і delete(), та чому для формування адреси зручніше використовувати URLSearchParams, ніж склеювати рядок вручну?**
  get() читає значення, set() перезаписує або додає, append() додає ще одне з тим самим ключем, delete() прибирає. Через URLSearchParams пробіли, кирилиця й спецсимволи кодуються автоматично.

* **чому зміна window.location.search призводить до перезавантаження сторінки, а виклик history.pushState() — ні?**
  Зміна window.location.search запускає нове завантаження сторінки, а pushState() міняє лише запис в історії й адресний рядок без запиту на перезавантаження.

* **за яким принципом у роботі обрано pushState() для зміни категорії та сторінки і replaceState() для живого пошуку?**
  pushState() — для окремих дій, куди хочеться повернутися кнопкою «Назад» (категорія, сортування, сторінка). replaceState() — для набору тексту в пошуку, щоб не плодити записи на кожну літеру

* **у який момент генерується подія popstate, чому вона не спрацьовує під час виклику pushState() і чому в її обробнику не можна записувати нові стани в історію?**
  popstate спрацьовує при переході по історії («Назад/Вперед», back(), go()), а pushState() просто додає запис. Нові стани там писати не можна, бо зламається «Вперед» і виникне цикл

* **чому в конвеєрі обробки нарізка сторінки slice() виконується після фільтрації та сортування, а не до них?**
  Спочатку треба відібрати й відсортувати всі потрібні товари, і лише потім брати шматок для поточної сторінки — інакше пошук і сортування діяли б тільки на одну сторінку

* **як обчислюються startIndex, endIndex і загальна кількість сторінок, і що поверне slice(), якщо endIndex перевищує довжину масиву?**
  totalPages = Math.max(1, Math.ceil(totalItems / perPage)), startIndex = (currentPage - 1) * perPage, endIndex = startIndex + perPage. Якщо endIndex більший за довжину масиву, slice() просто поверне елементи до кінця без помилки

* **навіщо в функції sortProducts() створюється копія масиву [...products] перед викликом sort()?**
  sort() змінює масив на місці, тому копія зберігає початковий масив незмінним

* **які загрози виникають при використанні параметрів URL без валідації і які прийоми захисту застосовано в роботі (білий список, parseInt з перевіркою, textContent)?**
  Можливі NaN, неіснуючі сторінки, зайві режими сортування та XSS. Захист - білий список ALLOWED_SORTS, перевірка числа після parseInt і виведення через textContent.

* **чому при зміні пошукового запиту, категорії або сортування номер сторінки обов’язково скидається на 1?**
  У новій вибірці може бути менше сторінок, і старий номер здатний дати порожній екран

* **як працює прийом debounce і яку проблему він вирішує під час живого пошуку?**
  debounce чекає паузу (300 мс) перед викликом і скидає таймер при кожній новій літері, щоб не робити зайві перерендери й replaceState()