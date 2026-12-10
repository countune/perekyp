'use strict';

const target = 60000;
const maxBuyerRaises = 2;
const key = 'perekyp-career-v1';
const legacyKey = 'perekyp-save-v1';
const conditions = [
  { label: 'Исправна', value: 1, repair: 0 },
  { label: 'Следы износа', value: .84, repair: .06 },
  { label: 'Нужен ремонт', value: .57, repair: .19 }
];
const homes = {
  grandma: { name: 'У бабушки', icon: '🏡', capacity: 4, rent: 0, note: 'Бесплатно. Бабушка освободила четыре места на полке в твоей комнате.' },
  room: { name: 'Съёмная комната', icon: '🔑', capacity: 9, rent: 2800, note: 'Свой угол и девять мест для техники.' },
  studio: { name: 'Студия', icon: '🏙️', capacity: 18, rent: 5500, note: 'Отдельное жильё и восемнадцать мест для техники.' }
};
const legacyProducts = [
  ['Смартфон Nova 11', 'Смартфоны', '📱', 23000], ['Смартфон Pixel 6a', 'Смартфоны', '📱', 17500],
  ['Планшет Galaxy Tab S6 Lite', 'Планшеты', '▣', 18000], ['Ноутбук ThinkPad T480', 'Компьютеры', '💻', 28500],
  ['Видеокарта GTX 1660 Super', 'Компьютеры', '🖥️', 14500], ['Монитор IPS 24″', 'Компьютеры', '🖥️', 10500],
  ['Консоль Xbox Series S', 'Консоли', '🎮', 27500], ['Геймпад DualSense', 'Консоли', '🎮', 6500],
  ['Наушники Sony WH-CH720N', 'Аудио', '🎧', 8200], ['Колонка JBL Flip 5', 'Аудио', '🔊', 7200]
];
const buyers = ['Алина', 'Марат', 'Костя', 'Вероника', 'Лёша', 'Лиза', 'Никита', 'Олег', 'Маша', 'Ринат',
  'Соня', 'Илья', 'Вика', 'Тимур', 'Саша', 'Даша', 'Артём', 'Полина', 'Антон', 'Катя'];
const buyerStyles = [
  { ceiling: [1.01, 1.17], opening: [.69, .83], line: 'Бюджет ограничен. Уступишь до ' },
  { ceiling: [1.12, 1.34], opening: [.82, .96], line: 'Могу подъехать вечером. Договоримся на ' },
  { ceiling: [1.22, 1.48], opening: [.94, 1.04], line: 'Если всё как в объявлении, заберу за ' }
];
const greetings = ['Привет! Объявление актуально?', 'Добрый день! Ещё продаёте?', 'Здравствуйте, заинтересовался объявлением.'];
const pick = values => values[Math.floor(Math.random() * values.length)];
const rand = (min, max) => min + Math.random() * (max - min);
const round = value => Math.max(100, Math.round(value / 100) * 100);
const format = new Intl.NumberFormat('ru-RU');
const money = value => format.format(value) + ' ₽';
const el = id => document.getElementById(id);
const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
let activeTab = 'desk';
let search = '';
let sort = 'new';
let rarityFilter = '';
let category = '';
let activeThread = '';
let state = normalize(load());

function fresh() {
  return {
    day: 1, batch: 1, cash: 28000, profit: 0, sales: 0, nextItem: 1,
    home: 'grandma', rentDue: null, reached: false, market: Market.generate(1),
    stock: [], threads: [], history: []
  };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && homes[saved.home] && Number.isInteger(saved.day) && Array.isArray(saved.threads) &&
        Array.isArray(saved.stock) && Array.isArray(saved.market)) return saved;
    const old = JSON.parse(localStorage.getItem(legacyKey));
    if (!old || old.version !== 1 || !Array.isArray(old.stock)) return fresh();
    const career = fresh();
    Object.assign(career, { day: old.day, cash: old.cash, profit: old.profit, sales: old.sales, history: old.history });
    career.stock = old.stock.filter(item => legacyProducts[item.product]).map(item => {
      const [name, category, icon, value] = legacyProducts[item.product];
      return { id: 'item-' + career.nextItem++, name, category, icon, value, condition: item.defect,
        cost: item.cost, ask: item.ask, demand: item.demand, buyerDue: career.day + 1 };
    });
    return career;
  } catch {
    return fresh();
  }
}

function normalize(saved) {
  saved.claimed ??= [];
  saved.purchases ??= saved.stock.length + saved.sales;
  saved.workDay ??= 0;
  for (const item of saved.stock) {
    item.ask = Number.isSafeInteger(item.ask) && item.ask >= 100 ? item.ask : null;
    if (item.ask !== null && !Number.isFinite(item.nextBuyerAt)) item.nextBuyerAt = Date.now() + 18000;
    item.listedAt ??= Date.now();
  }
  for (const thread of saved.threads) {
    if (thread.type === 'buyer' && !thread.closed) thread.createdAt ??= Date.now();
    if (thread.offer !== null && (!Number.isFinite(thread.offer) || thread.offer < 100)) {
      thread.closed = true;
      thread.offer = null;
    }
  }
  return saved;
}

const trends = [
  { category: 'Смартфоны', title: 'Телефоны снова в спросе', text: 'Покупатели ищут смартфоны. Сегодня их цена выкупа выше на 12%.' },
  { category: 'Игры', title: 'Вечер для игр', text: 'Консоли и контроллеры разбирают активнее. Цена выкупа выше на 12%.' },
  { category: 'Аудио', title: 'Город слушает музыку', text: 'Наушники и колонки сегодня оцениваются на 12% дороже.' },
  { category: 'Компьютеры', title: 'Пора обновить рабочее место', text: 'Компьютерная техника сегодня в спросе. Цена выкупа выше на 12%.' }
];

function trend() {
  return trends[(state.day - 1) % trends.length];
}

function photo(item) {
  const images = { 'Смартфоны': 'phone', 'Компьютеры': 'computer', 'Аудио': 'audio', 'Игры': 'console',
    'Консоли': 'console', 'Фото и видео': 'camera', 'Техника для дома': 'home', 'Планшеты и часы': 'tablet', 'Планшеты': 'tablet' };
  return 'assets/' + (images[item.category] ?? 'computer') + '.jpg';
}

function itemRarity(item) {
  return Market.rarities.find(rarity => rarity.id === item.rarity) ?? Market.rarities[0];
}

function productPhoto(item) {
  const rarity = itemRarity(item);
  return '<div class="listing-photo"><img src="' + photo(item) + '" alt="' + esc(item.category) +
    ' — иллюстрация категории" loading="lazy"><span class="pill">' + esc(item.category) + '</span>' +
    '<span class="rarity-badge" data-rarity="' + rarity.id + '">' + rarity.label + '</span></div>';
}

function navigate(tab) {
  activeTab = tab;
  if (tab === 'chat') {
    notification.hidden = true;
    const thread = state.threads.find(entry => entry.unread && !entry.closed) ??
      state.threads.find(entry => entry.id === activeThread) ?? state.threads[0];
    if (thread) openThread(thread);
  }
}

function saleStatus(item) {
  if (item.ask === null) return 'На складе · нужно выставить на продажу';
  const replies = state.threads.filter(thread => thread.type === 'buyer' && thread.itemId === item.id && !thread.closed).length;
  if (replies) return 'Есть предложения: ' + replies + ' · открой сообщения';
  const seconds = Math.max(0, Math.ceil((item.nextBuyerAt - Date.now()) / 1000));
  return 'В продаже · следующий просмотр через ' + seconds + ' с';
}

function tasks() {
  return [
    { id: 'first-sale', title: 'Первая сделка', text: 'Продай свой первый товар', done: state.sales >= 1, reward: 500 },
    { id: 'five-sales', title: 'Дело пошло', text: 'Заверши 5 продаж · ' + Math.min(state.sales, 5) + '/5', done: state.sales >= 5, reward: 1500 },
    { id: 'moving', title: 'Самостоятельная жизнь', text: 'Сними своё первое жильё', done: state.everRented || state.home !== 'grandma', reward: 1000 }
  ];
}

function deskView() {
  const listed = state.stock.filter(item => item.ask !== null);
  const waiting = state.stock.filter(item => item.ask === null);
  const interested = state.threads.filter(thread => thread.type === 'buyer' && !thread.closed);
  const heroText = waiting.length ? 'У тебя есть техника для продажи. Назначь цену — покупатели начнут заглядывать в объявление.' :
    listed.length ? 'Твои объявления уже работают. Загляни в переписки или поищи следующую выгодную покупку.' :
    'Найди недооценённую технику, договорись о цене и дай вещам вторую жизнь. Твоё дело начинается здесь.';
  const heroAction = waiting.length ? 'Выставить товар →' : listed.length ? 'Мои объявления →' : 'Найти первую покупку →';
  const top = [...state.market].sort((a, b) => a.price / a.value - b.price / b.value).slice(0, 3);
  return '<div class="section-head"><div><p class="eyebrow">ТВОЯ МАЛЕНЬКАЯ ИМПЕРИЯ</p><h2>Хороший день для сделки.</h2></div><span class="pill">День ' + state.day + '</span></div>' +
    '<section class="dashboard-hero"><div class="hero-copy"><span class="eyebrow">' + esc(homes[state.home].name) +
    '</span><h2>Большое дело.<br>С маленькой полки.</h2><p>' + heroText + '</p><div class="actions">' +
    button(heroAction, 'navigate', waiting.length || listed.length ? 'stock' : 'market', { primary: true }) + '</div></div>' +
    '<img src="assets/room.jpg" alt="Уютная комната с диваном и местом для первых покупок"></section>' +
    '<div class="dashboard-grid"><div class="dashboard-main"><section class="panel"><div class="section-head"><h3>Твоя торговля</h3>' +
    button('На склад →', 'navigate', 'stock') + '</div><div class="trade-summary"><div><strong>' + listed.length +
    '</strong><small>в продаже</small></div><div><strong>' + interested.length + '</strong><small>покупателей</small></div><div><strong>' + state.sales +
    '</strong><small>сделок</small></div></div>' + (waiting.length ? '<div class="tip-card"><strong>Товар ждёт публикации</strong><p>' +
    esc(waiting[0].name) + '</p>' + button('Назначить цену', 'navigate', 'stock', { primary: true }) + '</div>' : '') +
    (listed.length ? listed.slice(0, 3).map(item => '<div class="mini-listing"><img src="' + photo(item) + '" alt=""><div><strong>' + esc(item.name) +
      '</strong><small data-sale-status="' + esc(item.id) + '">' + saleStatus(item) + '</small></div>' +
      button('Чат', 'item-chat', item.id) + '</div>').join('') : '<p class="muted">Опубликуй объявление на складе. Первый отклик придёт через 15–25 секунд или при смене дня.</p>') +
    '</section><section class="panel"><div class="section-head"><h3>Присмотрись к этим</h3>' + button('Весь рынок →', 'navigate', 'market') + '</div>' +
    top.map(item => '<div class="mini-listing"><img src="' + photo(item) + '" alt=""><div><strong>' + esc(item.name) +
      '</strong><small>' + esc(item.seller) + ' · ' + money(item.price) + '</small></div>' + button('Написать', 'seller', item.id) + '</div>').join('') +
    '</section></div><aside class="dashboard-side"><section class="daily-event"><p class="eyebrow">НА РЫНКЕ СЕГОДНЯ</p><h3>' +
    trend().title + '</h3><p>' + trend().text + '</p></section><section class="panel"><h3>Первые шаги</h3><div class="task-list">' +
    tasks().map(task => '<div class="task-row"><div><strong>' + task.title + '</strong><small>' + task.text + '</small></div>' +
      button(state.claimed.includes(task.id) ? 'Получено' : '+' + money(task.reward), 'claim', task.id,
        { disabled: !task.done || state.claimed.includes(task.id), primary: task.done && !state.claimed.includes(task.id) }) + '</div>').join('') +
    '</div></section><section class="panel"><h3>Подработка</h3><p class="muted">Помоги соседу разобрать старую технику. Один раз в игровой день.</p>' +
    button(state.workDay === state.day ? 'Сегодня уже помог' : 'Помочь · +1 000 ₽', 'work', '', { disabled: state.workDay === state.day }) +
    '</section></aside></div>';
}

function save() {
  let archived = 0;
  state.threads = state.threads.filter(thread => {
    if (!thread.closed || thread.id === activeThread) return true;
    archived += 1;
    return archived <= 60;
  });
  try {
    localStorage.setItem(key, JSON.stringify(state));
    el('save-status').textContent = 'Прогресс сохранён в этом браузере.';
  } catch {
    el('save-status').textContent = 'Сохранение недоступно в этом браузере.';
  }
}

function log(message) {
  state.history.unshift('День ' + state.day + ' · ' + message);
  state.history.length = Math.min(state.history.length, 100);
}

function valuation(item) {
  return round(item.value * conditions[item.condition].value * (item.demand ?? 1) * (item.category === trend().category ? 1.12 : 1));
}

function capital() {
  return state.cash + state.stock.reduce((sum, item) => sum + valuation(item), 0);
}

function header(item) {
  return '<div class="product"><span class="icon" aria-hidden="true">' + esc(item.icon) +
    '</span><div><small>' + esc(item.category) + '</small><h3>' + esc(item.name) + '</h3></div></div>';
}

function rows(entries) {
  return '<dl>' + entries.map(([label, value]) => '<div><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>').join('') + '</dl>';
}

function button(label, action, id = '', options = {}) {
  const { primary = false, disabled = false } = options;
  return '<button type="button" data-action="' + action + '" data-id="' + esc(id) + '"' +
    (primary ? ' class="primary"' : '') + (disabled ? ' disabled' : '') + '>' + esc(label) + '</button>';
}

function diagnostics(item) {
  return '<details class="diagnostics"><summary>Отчёт диагностики · ' +
    esc(conditions[item.condition].label) + '</summary>' + rows(Market.diagnose(item)) + '</details>';
}

function marketView() {
  const categories = ['', ...Market.categories];
  const options = categories.map(name => '<option value="' + esc(name) + '"' +
    (name === category ? ' selected' : '') + '>' + esc(name || 'Все категории') + '</option>').join('');
  const rarityOptions = Market.rarities.map(rarity => '<option value="' + rarity.id + '"' +
    (rarity.id === rarityFilter ? ' selected' : '') + '>' + rarity.label + '</option>').join('');
  const filtered = state.market.filter(item => (!category || item.category === category) &&
    (!rarityFilter || itemRarity(item).id === rarityFilter) &&
    item.name.toLocaleLowerCase('ru').includes(search.toLocaleLowerCase('ru')));
  if (sort === 'cheap') filtered.sort((a, b) => a.price - b.price);
  if (sort === 'value') filtered.sort((a, b) => a.price / a.value - b.price / b.value);
  if (sort === 'new') filtered.reverse();
  const cards = filtered.map(item => '<article class="card product-card">' + productPhoto(item) + '<div class="card-body">' +
    '<div class="listing-meta"><small>' + esc(item.seller) + '</small><small>' + (item.checked ? 'Проверено' : 'С рук') + '</small></div>' +
    '<h3>' + esc(item.name) + '</h3><strong class="listing-price">' + money(item.price) + '</strong>' +
    '<p class="muted description">' + esc(item.description) + '</p>' +
    rows([['Исправная на рынке', money(item.value)], ['Диагностика', item.checked ? conditions[item.condition].label : 'Доступна за 400 ₽']]) +
    (item.checked ? diagnostics(item) : '') + '<div class="actions">' + button('Написать продавцу', 'seller', item.id, { primary: true }) +
    button('Проверить', 'check', item.id, { disabled: item.checked || state.cash < 400 }) + '</div></div></article>');
  return '<div class="section-head"><div><p class="eyebrow">НАЙДИ СВОЮ СЛЕДУЮЩУЮ СДЕЛКУ</p><h2>Рынок техники</h2></div><span class="pill">' +
    filtered.length + ' объявлений</span></div><form id="search-form" class="market-toolbar"><input name="search" type="search" aria-label="Поиск техники" placeholder="Телефон, ноутбук, приставка…" value="' + esc(search) + '">' +
    '<button>Найти</button><select id="category" aria-label="Категория техники">' + options + '</select>' +
    '<select id="rarity" aria-label="Редкость"><option value="">Все редкости</option>' + rarityOptions + '</select>' +
    '<select id="sort" aria-label="Сортировка">' +
    [['new', 'Сначала новые'], ['cheap', 'Сначала дешевле'], ['value', 'По цене к оценке']].map(([value, name]) => '<option value="' + value + '"' + (sort === value ? ' selected' : '') + '>' + name + '</option>').join('') +
    '</select></form><p class="muted">' + trend().title + '. Иллюстрации показывают категорию товара. Детали указаны в описании.</p>' +
    (cards.length ? '<div class="grid">' + cards.join('') + '</div>' : '<p class="empty">' +
      (rarityFilter && !category && !search
        ? 'В загруженных объявлениях пока нет этой редкости. Загрузи ещё, чтобы продолжить поиск.'
        : 'По этому запросу объявлений пока нет. Измени поиск или загрузи ещё.') + '</p>') +
    '<div class="market-more">' + button('Загрузить ещё объявления', 'more', '', { primary: true }) + '</div>';
}

function repairCost(item) {
  return item.condition ? round(item.value * conditions[item.condition].repair) : 0;
}

function stockView() {
  const cards = state.stock.map(item => {
    const repair = repairCost(item);
    const listed = item.ask !== null;
    const suggested = round(valuation(item) * 1.17);
    return '<article class="card product-card">' + productPhoto(item) + '<div class="card-body"><h3>' + esc(item.name) + '</h3>' +
      '<p class="sale-status" data-sale-status="' + esc(item.id) + '">' + saleStatus(item) + '</p>' +
      rows([['Состояние', conditions[item.condition].label], ['Вложено', money(item.cost)], ['Выкуп сейчас', money(valuation(item))]]) +
      (item.checked ? diagnostics(item) : '<div class="actions">' + button('Диагностика · 400 ₽', 'stock-check', item.id, { disabled: state.cash < 400 }) + '</div>') +
      '<form class="listing-form" data-item="' + esc(item.id) + '"><label>Цена продажи, ₽<input name="price" type="number" min="100" max="9999999" step="1" required value="' +
      (item.ask ?? suggested) + '"></label><button class="primary">' + (listed ? 'Обновить цену' : 'Выставить на продажу') + '</button></form>' +
      '<p class="price-hint">Ориентир — ' + money(suggested) + '. ' + (item.ask > valuation(item) * 1.45 ? 'Высокая цена замедляет отклики.' : 'Близкая к рынку цена привлекает больше покупателей.') + '</p>' +
      '<div class="actions">' + button('Быстрый выкуп', 'liquidate', item.id) +
      (repair ? button('Ремонт · ' + money(repair), 'repair', item.id, { disabled: state.cash < repair }) : '') +
      button(item.promoted ? 'Фото готовы' : 'Хорошие фото · 200 ₽', 'photos', item.id, { disabled: item.promoted || state.cash < 200 }) +
      (listed ? button('Отклики', 'item-chat', item.id) + button('Снять', 'unlist', item.id) : '') + '</div></div></article>';
  });
  return '<div class="section-head"><div><p class="eyebrow">ТВОЯ ТЕХНИКА</p><h2>Склад и продажи</h2></div><span class="pill">' + state.stock.length + ' / ' + homes[state.home].capacity +
    ' мест</span></div><div class="tip-card"><strong>Покупка → объявление → переписка → продажа</strong><p>Назначь цену и нажми «Выставить на продажу». Первый покупатель заглянет через 15–25 секунд. Можно ускорить ожидание кнопкой «Следующий день».</p></div>' +
    (cards.length ? '<div class="grid">' + cards.join('') + '</div>' : '<div class="empty"><h3>Место для будущих находок</h3><p>Купи что-нибудь на рынке и подготовь своё первое объявление.</p>' + button('На рынок →', 'navigate', 'market', { primary: true }) + '</div>');
}

function chatView() {
  const current = state.threads.find(thread => thread.id === activeThread);
  const threads = state.threads.map(thread => '<button type="button" class="thread" data-action="thread" data-id="' +
    esc(thread.id) + '" aria-pressed="' + (thread === current) + '"><span class="avatar">' + esc(thread.name.slice(0, 1)) + '</span><span class="thread-copy"><strong>' + esc(thread.name) +
    (thread.unread ? ' · новое' : '') + '</strong><small>' + esc(thread.itemName) + '</small><small class="thread-preview">' + (thread.closed ? 'Завершено' : thread.type === 'buyer' ? 'Покупатель · ' + money(thread.offer) : 'Продавец') + '</small></span></button>').join('');
  if (!threads) return '<div class="section-head"><h2>Сообщения</h2></div><p class="empty">Начни чат с продавцом на рынке или выставь товар, чтобы тебе написали покупатели.</p>';
  if (!current) return '<div class="section-head"><h2>Сообщения</h2></div><div class="threads">' + threads + '</div>';
  const messages = current.messages.map(message => '<div class="message' + (message.mine ? ' mine' : '') +
    '"><small>' + (message.mine ? 'Ты' : esc(current.name)) + '</small><p>' + esc(message.text) + '</p></div>').join('');
  const finalPrice = current.type === 'buyer' && (current.agreedPrice || buyerRaises(current) >= maxBuyerRaises);
  const offer = current.offer === null ? '' : '<div class="offer-box"><span>' +
    (finalPrice ? 'Окончательная цена' : 'Предложение по сделке') + '</span><strong>' + money(current.offer) + '</strong></div>';
  const buyerHint = current.type === 'buyer' && !current.closed && !finalPrice
    ? '<p class="muted">Осталось попыток поднять цену: ' + (maxBuyerRaises - buyerRaises(current)) + '</p>'
    : '';
  const actions = current.closed ? '<p class="muted">Переписка завершена.</p>' :
    '<div class="actions">' + (finalPrice ? '' :
      button(current.type === 'seller' ? 'Есть скидка?' : 'Предложить цену объявления', 'discount', current.id)) +
    button(current.type === 'seller' ? 'Какая комплектация?' : 'Когда заберёшь?', 'details', current.id) +
    (current.offer !== null ? button(current.type === 'seller' ? 'Купить за ' + money(current.offer) : 'Продать за ' + money(current.offer),
      'accept', current.id, { primary: true }) : '') +
    (current.type === 'buyer' ? button('Отказаться', 'decline', current.id) : '') + '</div>' +
    '<form class="chat-form" id="chat-form"><label>Твоё сообщение<input name="message" maxlength="240" required placeholder="Например: Могу за 12 000 ₽"></label>' +
    '<button class="primary">Отправить</button></form>';
  return '<div class="section-head"><h2>Сообщения</h2></div><div class="chat-layout"><aside class="threads" aria-label="Переписки">' +
    threads + '</aside><article class="panel"><h3>' + esc(current.name) + '</h3><p class="muted">' +
    esc(current.itemName) + (current.type === 'seller' ? ' · продавец' : ' · покупатель') +
    '</p><div class="messages" id="messages">' + messages + '</div>' + offer + buyerHint + actions + '</article></div>';
}

function homeView() {
  return '<div class="section-head"><h2>Жильё</h2></div><div class="grid">' +
    Object.entries(homes).map(([id, home]) => '<article class="card">' +
    header({ icon: home.icon, name: home.name, category: state.home === id ? 'Твоё жильё' : 'Жильё' }) +
    '<p class="muted">' + home.note + '</p>' + rows([['Стоимость', home.rent ? money(home.rent) + ' / 7 дней' : 'Бесплатно'],
      ['Места для техники', home.capacity], ...(state.home === id && state.rentDue ? [['Следующая оплата', 'День ' + state.rentDue]] : [])]) +
    (state.home === id ? '' : '<div class="actions">' + button(home.rent ? 'Снять за ' + money(home.rent) : 'К бабушке',
      'move', id, { primary: true, disabled: state.cash < home.rent || state.stock.length > home.capacity }) + '</div>') + '</article>').join('') +
    '</div><p class="muted">Аренда списывается каждые 7 игровых дней. Если денег не хватит, бабушка примет тебя обратно, а техника останется у тебя. Новые покупки будут доступны, когда на полках освободится место.</p>';
}

function render(message = '', persist = true) {
  const total = capital();
  if (!state.reached && total >= target) {
    state.reached = true;
    log('Собран первый капитал — ' + money(total) + '.');
    message = [message, 'Первый капитал собран! Можно продолжать торговлю.'].filter(Boolean).join(' ');
  }
  const stats = [['День', state.day], ['Наличные', money(state.cash)],
    ['Жильё', homes[state.home].name], ['На складе', state.stock.length + ' / ' + homes[state.home].capacity]];
  el('stats').innerHTML = stats.map(([label, value]) => '<div class="stat"><small>' + label + '</small><strong>' + esc(value) + '</strong></div>').join('');
  el('goal').textContent = money(total) + ' / ' + money(target) + (state.reached ? ' · достигнут' : '');
  el('progress').value = Math.max(0, total);
  el('notice').textContent = message;
  const unread = state.threads.filter(thread => thread.unread && !thread.closed).length;
  document.querySelectorAll('[data-tab]').forEach(control => {
    control.setAttribute('aria-pressed', control.dataset.tab === activeTab);
    if (control.dataset.tab === 'chat') {
      const label = control.querySelector('.nav-label') ?? control;
      label.textContent = 'Сообщения' + (unread ? ' (' + unread + ')' : '');
    }
  });
  const views = { desk: deskView, market: marketView, stock: stockView, chat: chatView, home: homeView,
    history: () => '<div class="section-head"><h2>Журнал</h2><span>Продаж: ' + state.sales + ' · Прибыль: ' + money(state.profit) +
      '</span></div><div class="panel">' + (state.history.length ? '<ol>' +
      state.history.map(entry => '<li>' + esc(entry) + '</li>').join('') + '</ol>' : 'Здесь появятся сделки и события.') + '</div>' };
  if (el('sidebar-home')) el('sidebar-home').textContent = homes[state.home].name;
  el('view').innerHTML = views[activeTab]();
  const messages = el('messages');
  if (messages) messages.scrollTop = messages.scrollHeight;
  if (persist) save();
}

function openThread(thread) {
  activeTab = 'chat';
  activeThread = thread.id;
  thread.unread = false;
}

function addMessage(thread, text, mine = false) {
  thread.messages.push({ text, mine });
  if (thread.messages.length > 50) thread.messages.shift();
  if (!mine && (activeTab !== 'chat' || activeThread !== thread.id)) thread.unread = true;
}

function startSeller(item) {
  const id = 'seller-' + item.id;
  let thread = state.threads.find(entry => entry.id === id);
  if (!thread) {
    thread = { id, type: 'seller', itemId: item.id, itemName: item.name, name: item.seller,
      offer: item.price, firm: Math.random() < .36, attempts: 0, messages: [], closed: false, unread: false };
    state.threads.unshift(thread);
    addMessage(thread, pick(['Привет! Да, ещё продаю.', 'Добрый день, объявление актуально.', 'На связи. Могу сегодня встретиться.']) +
      ' Цена ' + money(item.price) + '.');
  }
  openThread(thread);
}

function closeChats(type, itemId, reason) {
  for (const thread of state.threads) {
    if (thread.type !== type || thread.itemId !== itemId || thread.closed) continue;
    addMessage(thread, reason);
    thread.closed = true;
    thread.offer = null;
  }
}

function buy(thread) {
  const item = state.market.find(entry => entry.id === thread.itemId);
  if (!item || thread.offer === null) return 'Предложение уже недоступно.';
  if (state.cash < thread.offer) return 'Не хватает наличных.';
  if (state.stock.length >= homes[state.home].capacity) return 'На складе нет места. Освободи полку или сними жильё побольше.';
  state.cash -= thread.offer;
  state.stock.push({ id: 'item-' + state.nextItem++, name: item.name, category: item.category,
    icon: item.icon, rarity: itemRarity(item).id, value: item.value, condition: item.condition, checked: item.checked, cost: thread.offer + (item.checked ? 400 : 0), ask: null, demand: rand(.94, 1.06) });
  state.market = state.market.filter(entry => entry !== item);
  log('Куплено: ' + item.name + ' за ' + money(thread.offer) + '.');
  closeChats('seller', item.id, 'Договорились, техника у тебя.');
  state.purchases += 1;
  activeTab = 'stock';
  return 'Техника у тебя! Выставь объявление ниже, чтобы появились покупатели.';
}

function sell(item, price) {
  state.cash += price;
  state.sales += 1;
  state.profit += price - item.cost;
  state.stock = state.stock.filter(entry => entry !== item);
  closeChats('buyer', item.id, 'Объявление закрыто: техника продана.');
  log('Продано: ' + item.name + ' за ' + money(price) + '. Результат сделки: ' + money(price - item.cost) + '.');
  return 'Продано за ' + money(price) + '.';
}

function incoming(item, maximum = 4) {
  const conversations = state.threads.filter(thread => thread.type === 'buyer' && thread.itemId === item.id);
  for (const thread of conversations) {
    if (!thread.closed && (state.day - (thread.createdDay ?? state.day - 3) >= 3 || Date.now() - (thread.createdAt ?? Date.now()) > 180000)) {
      addMessage(thread, 'Я уже нашёл другой вариант. Удачи с продажей!');
      thread.offer = null;
      thread.closed = true;
    }
  }

  const active = conversations.filter(thread => !thread.closed);
  const recent = new Set(conversations.slice(0, 8).map(thread => thread.name));
  const names = buyers.filter(name => !recent.has(name) && !active.some(thread => thread.name === name));
  const overpriced = item.ask > valuation(item) * 1.45;
  const count = Math.min(names.length, 6 - active.length, maximum, overpriced ? 1 : Math.floor(rand(2, 5)));
  for (let index = 0; index < count; index += 1) {
    const [name] = names.splice(Math.floor(Math.random() * names.length), 1);
    const style = pick(buyerStyles);
    const limit = round(valuation(item) * (rand(...style.ceiling) + (item.promoted ? .05 : 0)));
    const offer = Math.min(item.ask, round(Math.min(limit, item.ask * rand(...style.opening))));
    const thread = { id: 'buyer-' + state.nextItem++, type: 'buyer', itemId: item.id, itemName: item.name,
      createdDay: state.day, createdAt: Date.now(), name, limit, offer, messages: [], closed: false, unread: true };
    state.threads.unshift(thread);
    addMessage(thread, pick(greetings) + (offer < item.ask
      ? ' ' + style.line + money(offer) + '?' : ' Готов забрать за ' + money(offer) + '.'));
  }
  return count;
}

function parsePrice(message) {
  const matches = [...message.matchAll(/(?:^|[^\d])(?:за\s+|до\s+|могу\s+|давай\s+)?(\d{1,3}(?:[ \u00a0]\d{3})+|\d+(?:[.,]\d+)?)(?:\s*(тыс\.?|[кk]|₽|руб\.?))?/giu)];
  if (matches.length !== 1) return null;
  const [, number, suffix] = matches[0];
  const amount = Number(number.replace(/[ \u00a0]/g, '').replace(',', '.')) * (/^(тыс|[кk])/iu.test(suffix ?? '') ? 1000 : 1);
  return Number.isInteger(amount) && amount >= 100 && amount <= 9999999 ? amount : null;
}

function sellerReply(thread, item, amount, discount, message) {
  if (amount !== null || discount) {
    const proposal = amount ?? round(thread.offer * .9);
    if (proposal >= thread.offer) return 'Моя цена — ' + money(thread.offer) + '. Подтверди, если подходит.';
    thread.firm ??= Math.random() < .36;
    thread.attempts = (thread.attempts ?? 0) + 1;
    if (thread.firm || thread.attempts > 3 || proposal < item.floor * .72) {
      return pick(['Нет, дешевле не отдам.', 'Спасибо за предложение, но цена окончательная.',
        'Не готов уступать.']) + ' Моя цена — ' + money(thread.offer) + '.';
    }
    if (proposal >= item.floor) {
      thread.offer = proposal;
      return 'Договорились, отдам за ' + money(thread.offer) + '.';
    }
    const counter = Math.max(item.floor, round(item.floor + (thread.offer - item.floor) * .32));
    if (counter >= thread.offer) return 'Ниже этой цены уже не смогу: ' + money(thread.offer) + '.';
    thread.offer = counter;
    return 'За столько не готов. Могу за ' + money(counter) + '.';
  }
  if (/комплект|состояни|ремонт|работа|дефект|коробк|заряд/iu.test(message)) {
    return 'Вот что указал в объявлении: ' + item.description + (item.checked
      ? ' После диагностики: ' + conditions[item.condition].label.toLowerCase() + '.' : ' Можно проверить перед покупкой.');
  }
  if (/забра|куплю|соглас|беру/iu.test(message)) return 'Хорошо, подтверди покупку кнопкой под перепиской.';
  return pick(['Да, объявление актуально.', 'Могу показать технику сегодня.', 'Я на связи.']) +
    ' Если хочешь поторговаться, напиши свою цену.';
}

function buyerRaises(thread) {
  return thread.priceRaises ?? thread.priceRefusals ?? 0;
}

function buyerReply(thread, item, amount, discount, message) {
  if (amount !== null || discount) {
    const proposal = amount ?? item.ask;
    const raises = buyerRaises(thread);
    if (thread.agreedPrice || raises >= maxBuyerRaises) {
      return 'Цена уже окончательная — ' + money(thread.offer) + '.';
    }
    if (proposal <= thread.offer) {
      thread.agreedPrice = true;
      return 'Договорились на ' + money(thread.offer) + '. Подтверди продажу.';
    }

    thread.priceRaises = raises + 1;
    const lastRaise = thread.priceRaises === maxBuyerRaises;
    if (proposal <= thread.limit) {
      thread.offer = proposal;
      thread.agreedPrice = lastRaise;
      return 'Готов забрать за ' + money(proposal) + (lastRaise ? '. Это моя окончательная цена.' : '.');
    }
    if (raises === 0) {
      const counter = round(thread.offer + (thread.limit - thread.offer) * .45);
      thread.offer = Math.min(thread.limit, Math.max(thread.offer, counter));
    }
    thread.agreedPrice = lastRaise;
    return 'Дороже не возьму. ' + (lastRaise ? 'Моя окончательная цена — ' : 'Могу предложить ') + money(thread.offer) + '.';
  }
  if (/комплект|состояни|ремонт|работа|дефект|коробк|заряд/iu.test(message)) {
    return 'Понял. Если всё как в объявлении, моё предложение ' + money(thread.offer) + '.';
  }
  if (/когда|встреч|заберёшь/iu.test(message)) return pick(['Могу забрать вечером.', 'Подъеду завтра утром.', 'Свободен сегодня после обеда.']);
  if (/соглас|продам|договор|подходит/iu.test(message)) {
    thread.agreedPrice = true;
    return 'Отлично, жду подтверждения продажи.';
  }
  return pick(['Я ещё заинтересован.', 'Могу встретиться и забрать.', 'Да, я на связи.']) +
    ' Мой вариант — ' + money(thread.offer) + '. Напиши, если хочешь предложить другую цену.';
}

function send(thread, message) {
  if (!thread || thread.closed || !message) return '';
  const seller = thread.type === 'seller';
  const item = (seller ? state.market : state.stock).find(entry => entry.id === thread.itemId);
  if (!item) return 'Объявление уже недоступно.';
  addMessage(thread, message, true);
  const discount = /скид|сброс|скин|уступ|дешев/iu.test(message);
  const amount = parsePrice(message);
  if (seller) addMessage(thread, sellerReply(thread, item, amount, discount, message));
  else addMessage(thread, buyerReply(thread, item, amount, discount, message));
  return '';
}

function refreshMarket() {
  for (const thread of state.threads) {
    if (thread.type !== 'seller' || thread.closed) continue;
    addMessage(thread, 'Объявление больше недоступно.');
    thread.closed = true;
    thread.offer = null;
  }
  state.batch += 1;
  state.market = Market.generate(state.batch);
}

function move(id) {
  const home = homes[id];
  if (!home || id === state.home || state.cash < home.rent || state.stock.length > home.capacity) return '';
  state.home = id;
  if (id !== 'grandma') state.everRented = true;
  state.cash -= home.rent;
  state.rentDue = home.rent ? state.day + 7 : null;
  const message = 'Переезд: ' + home.name + (home.rent ? '. Оплачено за неделю: ' + money(home.rent) + '.' : '.');
  log(message);
  return message;
}

function advance() {
  state.day += 1;
  const notices = [];
  if (state.rentDue !== null && state.day >= state.rentDue) {
    const rent = homes[state.home].rent;
    if (state.cash >= rent) {
      state.cash -= rent;
      state.rentDue = state.day + 7;
      notices.push('Аренда оплачена: ' + money(rent) + '.');
    } else {
      state.home = 'grandma';
      state.rentDue = null;
      notices.push('На аренду не хватило. Ты вернулся к бабушке, техника осталась у тебя.');
    }
    log(notices[0]);
  }
  refreshMarket();
  let count = 0;
  for (const item of state.stock) {
    item.demand = rand(.90, 1.10);
    if (item.ask !== null && state.day >= (item.buyerDue ?? state.day)) {
      count += incoming(item);
      item.nextBuyerAt = Date.now() + buyerDelay(item);
      item.buyerDue = state.day + (item.ask > valuation(item) * 1.45 ? 2 : 1);
    }
  }
  notices.push(count ? 'Новые переписки с покупателями: ' + count + '.' : 'На рынке новая подборка.');
  return notices.join(' ');
}

function buyerDelay(item) {
  const slow = item.ask > valuation(item) * 1.45;
  return Math.round(rand(slow ? 45000 : 18000, slow ? 65000 : 32000) * (item.promoted ? .75 : 1));
}

function handleAction(action, id) {
  if (action === 'navigate') { navigate(id); return ''; }
  if (action === 'item-chat') {
    const thread = state.threads.find(entry => entry.type === 'buyer' && entry.itemId === id && !entry.closed);
    if (thread) { openThread(thread); return ''; }
    return 'Пока нет активных предложений. Статус ожидания виден на складе.';
  }
  if (action === 'claim') {
    const task = tasks().find(entry => entry.id === id);
    if (!task?.done || state.claimed.includes(id)) return '';
    state.claimed.push(id);
    state.cash += task.reward;
    log('Награда «' + task.title + '»: ' + money(task.reward) + '.');
    return 'Награда получена: ' + money(task.reward) + '.';
  }
  if (action === 'work') {
    if (state.workDay === state.day) return '';
    state.workDay = state.day;
    state.cash += 1000;
    log('Подработка у соседа: +1 000 ₽.');
    return 'Сосед поблагодарил за помощь. Ты заработал 1 000 ₽.';
  }
  const thread = state.threads.find(entry => entry.id === id);
  if (action === 'more') {
    state.batch += 1;
    state.market.push(...Market.generate(state.batch));
    return 'Добавлены новые объявления. Предыдущие остались в ленте.';
  }
  if (action === 'move') return move(id);
  if (thread) {
    if (action === 'thread') openThread(thread);
    if (action === 'discount') {
      const item = state.stock.find(entry => entry.id === thread.itemId);
      return send(thread, thread.type === 'seller' ? 'Есть скидка?' : 'Могу продать за ' + money(item.ask));
    }
    if (action === 'details') return send(thread, thread.type === 'seller' ? 'Какая комплектация и состояние?' : 'Когда заберёшь?');
    if (action === 'accept' && !thread.closed && thread.offer !== null) {
      if (thread.type === 'seller') return buy(thread);
      const item = state.stock.find(entry => entry.id === thread.itemId);
      if (item?.ask != null) return sell(item, thread.offer);
    }
    if (action === 'decline') {
      addMessage(thread, 'Спасибо, пока не договорились.', true);
      thread.closed = true;
      thread.offer = null;
      return 'Предложение отклонено.';
    }
    return '';
  }
  const offer = state.market.find(entry => entry.id === id);
  if (offer) {
    if (action === 'seller') startSeller(offer);
    if (action === 'check' && !offer.checked && state.cash >= 400) {
      offer.checked = true;
      state.cash -= 400;
      const message = 'Диагностика: ' + conditions[offer.condition].label + '. Потрачено 400 ₽.';
      log(message);
      return message;
    }
    return '';
  }
  const item = state.stock.find(entry => entry.id === id);
  if (!item) return '';
  if (action === 'stock-check' && !item.checked && state.cash >= 400) {
    item.checked = true; state.cash -= 400; item.cost += 400;
    log('Диагностика ' + item.name + ': ' + conditions[item.condition].label + '.');
    return 'Проверка завершена. Открой отчёт диагностики на карточке.';
  }
  if (action === 'photos' && !item.promoted && state.cash >= 200) {
    item.promoted = true; state.cash -= 200; item.cost += 200;
    log('Подготовлены фотографии для ' + item.name + ': 200 ₽.');
    return 'Объявление стало привлекательнее. Покупатели будут писать чаще.';
  }
  if (action === 'liquidate') return sell(item, valuation(item));
  if (action === 'unlist') {
    item.ask = null;
    closeChats('buyer', item.id, 'Объявление снято.');
    return 'Объявление снято.';
  }
  if (action === 'repair') {
    const cost = repairCost(item);
    if (cost && state.cash >= cost) {
      state.cash -= cost;
      item.cost += cost;
      item.condition = 0;
      log('Отремонтировано: ' + item.name + ' за ' + money(cost) + '.');
      return 'Ремонт завершён.';
    }
  }
  return '';
}

el('view').addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (control) render(handleAction(control.dataset.action, control.dataset.id));
});

el('view').addEventListener('submit', event => {
  const form = event.target;
  event.preventDefault();
  if (form.id === 'search-form') {
    search = form.elements.search.value.trim();
    render();
  } else if (form.id === 'chat-form') {
    const thread = state.threads.find(entry => entry.id === activeThread);
    const message = form.elements.message.value.trim();
    if (message) render(send(thread, message));
    el('chat-form')?.elements.message.focus();
  } else if (form.classList.contains('listing-form')) {
    const item = state.stock.find(entry => entry.id === form.dataset.item);
    if (!item || !form.reportValidity()) return;
    const first = item.ask === null;
    item.ask = form.elements.price.valueAsNumber;
    if (first) {
      item.buyerDue = state.day + 1;
      item.listedAt = Date.now();
      item.nextBuyerAt = Date.now() + Math.round(rand(15000, 25000));
    }
    log('Объявление: ' + item.name + ' за ' + money(item.ask) + '.');
    render(first ? 'Объявление опубликовано. Первый отклик ожидается через 15–25 секунд.' : 'Цена обновлена.');
  }
});

el('view').addEventListener('change', event => {
  if (event.target.id === 'category') category = event.target.value;
  else if (event.target.id === 'rarity') rarityFilter = event.target.value;
  else if (event.target.id === 'sort') sort = event.target.value;
  else return;
  const id = event.target.id;
  render();
  el(id).focus();
});

document.querySelector('.tabs').addEventListener('click', event => {
  const control = event.target.closest('[data-tab]');
  if (!control) return;
  navigate(control.dataset.tab);
  render();
});

el('next').addEventListener('click', () => render(advance()));
el('restart').addEventListener('click', () => {
  if (!confirm('Начать заново? Текущий прогресс будет сброшен.')) return;
  notification.hidden = true;
  state = normalize(fresh());
  activeTab = 'desk';
  activeThread = '';
  category = '';
  search = '';
  rarityFilter = '';
  render('Ты снова начинаешь у бабушки.');
});

const notification = document.createElement('div');
let notificationTimeout;
notification.className = 'notification';
notification.hidden = true;
notification.addEventListener('click', event => {
  notification.hidden = true;
  if (event.target.closest('[data-dismiss]')) return;
  navigate('chat');
  render();
});
document.body.append(notification);

function tick() {
  if (document.hidden) return;
  let count = 0;
  let processed = false;
  const now = Date.now();
  for (const item of state.stock) {
    if (item.ask === null || now < item.nextBuyerAt) continue;
    processed = true;
    count += incoming(item, 1);
    item.nextBuyerAt = now + buyerDelay(item);
  }
  document.querySelectorAll('[data-sale-status]').forEach(node => {
    const item = state.stock.find(entry => entry.id === node.dataset.saleStatus);
    if (item) node.textContent = saleStatus(item);
  });
  if (!processed) return;
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
  if (!typing) render();
  else save();
  const label = document.querySelector('[data-tab="chat"] .nav-label') ?? document.querySelector('[data-tab="chat"]');
  label.textContent = 'Сообщения (' + state.threads.filter(thread => thread.unread && !thread.closed).length + ')';
  if (!count) return;
  notification.innerHTML = '<button class="notification-open">Новое предложение покупателя · открыть →</button><button data-dismiss aria-label="Закрыть уведомление">×</button>';
  notification.hidden = false;
  clearTimeout(notificationTimeout);
  notificationTimeout = setTimeout(() => { notification.hidden = true; }, 12000);
}

window.addEventListener('storage', event => {
  if (event.key !== key || !event.newValue) return;
  state = normalize(load());
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
  if (!typing) render('', false);
});
setInterval(tick, 1000);
render();
