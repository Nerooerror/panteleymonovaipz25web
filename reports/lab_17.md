# Лабораторна робота №9

## Фрагменти коду 

## readStateFromURL()
```javascript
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
```
* **Зчитує параметри з адресного рядка через URLSearchParams, обрізає q до MAX_QUERY_LENGTH, перевіряє sort за білим списком ALLOWED_SORTS і приводить page до додатного цілого числа (інакше повертає значення за замовчуванням).**


## syncURL()
```JavaScript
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
```
* **Оновлює URL без перезавантаження сторінки: записує лише параметри, що відрізняються від дефолтних, і обирає між replaceState (для живого пошуку/нормалізації) та pushState (для дискретних змін фільтрів, сортування і сторінки).**

## paginateProducts()
```JavaScript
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
```
* **Обчислює кількість сторінок, обмежує поточну сторінку межами [1; totalPages] і повертає зріз товарів поточної сторінки через slice().**


## Обробник події popstate
```JavaScript
window.addEventListener('popstate', (event) => {
  console.log('popstate → history.state:', event.state);

  catalogState = readStateFromURL();
  catalogState.category = validateCategory(catalogState.category);

  applyStateToControls();
  updateCatalog();
});
```
* **Відновлює стан каталогу з URL під час натискання «Назад / Вперед», перевіряє категорію, оновлює поля фільтрів і перемальовує вітрину без виклику pushState().**


![Результат guest](lab9_1result.png)
![Результат admin](lab9_2result.png)

## 3. Відповіді на контрольні запитання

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