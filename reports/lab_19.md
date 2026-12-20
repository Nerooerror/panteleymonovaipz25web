# Лабораторна робота №18

## Фрагменти коду 

### Підключення CDN у index.html
```HTML
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css" crossorigin="anonymous">
<link rel="stylesheet" href="https://unpkg.com/aos@2.3.4/dist/aos.css" crossorigin="anonymous">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/toastify-js/src/toastify.min.css" crossorigin="anonymous">

<link rel="stylesheet" href="assets/css/style.css">
...
<script src="https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js" crossorigin="anonymous"></script>
<script src="https://unpkg.com/aos@2.3.4/dist/aos.js" crossorigin="anonymous"></script>
<script src="https://cdn.jsdelivr.net/npm/toastify-js" crossorigin="anonymous"></script>
<script src="https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js" crossorigin="anonymous"></script>

<!-- Локальні скрипти проєкту -->
<script src="./assets/js/orderService.js"></script>
<script src="./assets/js/uiPlugins.js"></script>
<script src="./assets/js/main.js"></script>
```
* **Підключає CSS бібліотек у <head> до style.css для коректної кастомізації під теми, а JS бібліотек — перед локальними модулями**


## ініціалізація ПромоСлайдера()
```JavaScript
function initPromoSlider() {
  const sliderEl = document.getElementById('promoSwiper');
  if (!sliderEl || typeof window.Swiper === 'undefined') {
    console.warn('ЛР №19: Swiper не завантажено або елемент #promoSwiper відсутній.');
    return null;
  }

  return new window.Swiper('#promoSwiper', {
    slidesPerView: 1,
    spaceBetween: 16,
    loop: true,
    autoplay: {
      delay: 4000,
      disableOnInteraction: false,
      pauseOnMouseEnter: true
    },
    pagination: {
      el: '.swiper-pagination',
      clickable: true
    },
    navigation: {
      nextEl: '.swiper-button-next',
      prevEl: '.swiper-button-prev'
    },
    breakpoints: {
      640: { slidesPerView: 2, spaceBetween: 20 },
      1024: { slidesPerView: 3, spaceBetween: 24 }
    }
  });
}
```
* **Безпечно перевіряє наявність #promoSwiper і window.Swiper, після чого запускає адаптивний промо-слайдер з автопрокруткою, пагінацією та стрілками.**

## refreshIcons()
```JavaScript
function refreshIcons() {
  if (typeof window.lucide !== 'undefined' && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}
```
* **Перетворює елементи data-lucide на SVG-іконки та повторно оновлює їх після динамічного перемальовування DOM.**


## показати Тост()
```JavaScript
function showToast(message, type = 'info') {
  if (typeof window.Toastify !== 'function') {
    console.log(`[Toast ${type}]:`, message);
    return;
  }

  const backgroundByType = {
    success: 'linear-gradient(135deg, #16a34a, #15803d)',
    error: 'linear-gradient(135deg, #dc2626, #b91c1c)',
    info: 'linear-gradient(135deg, #2563eb, #1d4ed8)'
  };

  window.Toastify({
    text: message,
    duration: 3200,
    close: true,
    gravity: 'top',
    position: 'right',
    stopOnFocus: true,
    style: {
      background: backgroundByType[type] || backgroundByType.info,
      borderRadius: '8px',
      boxShadow: '0 8px 20px rgba(0, 0, 0, 0.18)',
      fontSize: '14px'
    }
  }).showToast();
}
```
* **Замінює стандартний alert() на неблокуюче сповіщення Toastify з кольоровою схемою під тип повідомлення та fallback у консоль.**

![Світла тема](lab19_light_theme.png)
![Темна тема](lab19_dark_theme.png)
![Тоаст](lab19_order_toast.png)
![Network](lab19_devtools_network.png)

## Відповіді на контрольні запитання

* **що таке CDN (Content Delivery Network) і які переваги та ризики має підключення UI-бібліотек через публічні CDN порівняно з локальним зберіганням файлів?**
  CDN — це мережа серверів, які віддають файли з найближчого вузла. Плюси: швидше завантаження, менше навантаження на свій сервер, спільний кеш. Мінуси: залежність від доступності CDN, блокування мережею/адблоком і ризики безпеки

* **чому в URL CDN-посилань рекомендується явно фіксувати версію бібліотеки (наприклад, @11 або @2.3.4), а не використовувати тег @latest?**
  Щоб автооновлення не принесло несумісних змін і не зламало верстку чи код. Фіксована версія дає стабільний результат

* **для чого призначені атрибути integrity (Subresource Integrity, SRI) та crossorigin="anonymous" у тегах <link> та <script>?**
  integrity перевіряє хеш файлу й блокує його при підміні, а crossorigin="anonymous" дозволяє CORS-запит без передачі cookies для цієї перевірки

* **чому CSS-файли сторонніх бібліотек потрібно підключати у <head> перед власним style.css, а JS-файли бібліотек — перед локальними скриптами uiPlugins.js і main.js?**
  CSS до style.css дає змогу перевизначити стилі плагінів під свої теми. JS до локальних скриптів гарантує, що глобальні об'єкти вже існують на момент запуску

* **чому після динамічного оновлення списку товарів або кошика через innerHTML необхідно повторно викликати lucide.createIcons() та AOS.refresh()?**
  innerHTML перестворює DOM і зносить старі SVG-іконки, а AOS.refresh() перераховує позиції нових карток після фільтрації чи зміни сторінки

* **навіщо обгортати ініціалізацію зовнішніх плагінів у перевірки на кшталт typeof window.Swiper !== 'undefined' (принцип graceful degradation)?**
  Щоб при збої CDN не виникало ReferenceError, а каталог, кошик і форма продовжували працювати

* **у яких випадках доцільно використовувати готові рішення через CDN, а коли краще перейти на локальне встановлення пакетів через npm та збирач модулів?**
  CDN — для лабораторних, прототипів і простих сторінок. npm і збирач — для продакшену, tree-shaking, офлайн-збірок і жорсткого контролю залежностей
