'use strict';

const target = 60000;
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
let activeTab = 'market';
let category = '';
let activeThread = '';
let state = load();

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
  return round(item.value * conditions[item.condition].value * (item.demand ?? 1));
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
  return '<details class="diagnostics" open><summary>Отчёт диагностики · ' +
    esc(conditions[item.condition].label) + '</summary>' + rows(Market.diagnose(item)) + '</details>';
}

function marketView() {
  const categories = ['', ...Market.categories];
  const options = categories.map(name => '<option value="' + esc(name) + '"' +
    (name === category ? ' selected' : '') + '>' + esc(name || 'Все категории') + '</option>').join('');
  const cards = state.market.filter(item => !category || item.category === category).map(item =>
    '<article class="card">' + header(item) + '<p class="muted">' + esc(item.description) + '</p>' +
    rows([['Продавец', item.seller], ['Цена', money(item.price)], ['Исправная на рынке', money(item.value)],
      ['Диагностика', item.checked ? 'Проведена' : 'Не проводилась']]) +
    (item.checked ? diagnostics(item) : '') +
    '<div class="actions">' + button('Написать', 'seller', item.id, { primary: true }) +
    button('Проверить · 400 ₽', 'check', item.id, { disabled: item.checked || state.cash < 400 }) + '</div></article>'
  );
  return '<div class="section-head"><h2>Рынок</h2><div class="actions"><select id="category" aria-label="Категория техники">' +
    options + '</select></div></div>' +
    '<p class="muted">У каждого продавца свои условия. Напиши, чтобы обсудить цену или договориться о покупке.</p>' +
    (cards.length ? '<div class="grid">' + cards.join('') + '</div>' : '<p class="empty">В этой категории сейчас нет объявлений.</p>') +
    '<div class="market-more">' + button('Загрузить ещё объявления', 'more', '', { primary: true }) + '</div>';
}

function repairCost(item) {
  return item.condition ? round(item.value * conditions[item.condition].repair) : 0;
}

function stockView() {
  const cards = state.stock.map(item => {
    const repair = repairCost(item);
    const listed = item.ask !== null;
    return '<article class="card">' + header(item) +
      rows([['Состояние', conditions[item.condition].label], ['Вложено', money(item.cost)],
        ['Выкуп', money(valuation(item))], ['Статус', listed ? 'В продаже за ' + money(item.ask) : 'На складе']]) +
      (item.checked ? diagnostics(item) : '') +
      '<form class="listing-form" data-item="' + esc(item.id) + '"><label>Цена объявления, ₽<input name="price" type="number" min="100" max="9999999" step="1" required value="' +
      (item.ask ?? round(valuation(item) * 1.17)) + '"></label><button class="primary">' + (listed ? 'Обновить цену' : 'Выставить') + '</button></form>' +
      '<div class="actions">' + button('Быстрый выкуп', 'liquidate', item.id) +
      (repair ? button('Ремонт · ' + money(repair), 'repair', item.id, { disabled: state.cash < repair }) : '') +
      (listed ? button('Снять объявление', 'unlist', item.id) : '') + '</div></article>';
  });
  return '<div class="section-head"><h2>Склад</h2><span>' + state.stock.length + ' / ' + homes[state.home].capacity +
    ' мест</span></div><p class="muted">Выставь технику по своей цене. Покупатели начнут писать со следующего игрового дня.</p>' +
    (cards.length ? '<div class="grid">' + cards.join('') + '</div>' : '<p class="empty">Склад пока пуст. Начни с объявления на рынке.</p>');
}

function chatView() {
  const current = state.threads.find(thread => thread.id === activeThread);
  const threads = state.threads.map(thread => '<button type="button" class="thread" data-action="thread" data-id="' +
    esc(thread.id) + '" aria-pressed="' + (thread === current) + '"><strong>' + esc(thread.name) +
    (thread.unread ? ' · новое' : '') + '</strong><small>' + esc(thread.itemName) + '</small></button>').join('');
  if (!threads) return '<div class="section-head"><h2>Сообщения</h2></div><p class="empty">Начни чат с продавцом на рынке или выставь товар, чтобы тебе написали покупатели.</p>';
  if (!current) return '<div class="section-head"><h2>Сообщения</h2></div><div class="threads">' + threads + '</div>';
  const messages = current.messages.map(message => '<div class="message' + (message.mine ? ' mine' : '') +
    '"><small>' + (message.mine ? 'Ты' : esc(current.name)) + '</small><p>' + esc(message.text) + '</p></div>').join('');
  const offer = current.offer === null ? '' : '<p class="accent">Предложение: ' + money(current.offer) + '</p>';
  const actions = current.closed ? '<p class="muted">Переписка завершена.</p>' :
    '<div class="actions">' + button(current.type === 'seller' ? 'Есть скидка?' : 'Предложить цену объявления', 'discount', current.id) +
    button(current.type === 'seller' ? 'Какая комплектация?' : 'Когда заберёшь?', 'details', current.id) +
    (current.offer !== null ? button(current.type === 'seller' ? 'Купить за ' + money(current.offer) : 'Продать за ' + money(current.offer),
      'accept', current.id, { primary: true }) : '') +
    (current.type === 'buyer' ? button('Отказаться', 'decline', current.id) : '') + '</div>' +
    '<form class="chat-form" id="chat-form"><label>Твоё сообщение<input name="message" maxlength="240" required placeholder="Например: Могу за 12 000 ₽"></label>' +
    '<button class="primary">Отправить</button></form>';
  return '<div class="section-head"><h2>Сообщения</h2></div><div class="chat-layout"><aside class="threads" aria-label="Переписки">' +
    threads + '</aside><article class="panel"><h3>' + esc(current.name) + '</h3><p class="muted">' +
    esc(current.itemName) + (current.type === 'seller' ? ' · продавец' : ' · покупатель') +
    '</p><div class="messages" id="messages">' + messages + '</div>' + offer + actions + '</article></div>';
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

function render(message = '') {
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
  const unread = state.threads.filter(thread => thread.unread).length;
  document.querySelectorAll('[data-tab]').forEach(control => {
    control.setAttribute('aria-pressed', control.dataset.tab === activeTab);
    if (control.dataset.tab === 'chat') control.textContent = 'Сообщения' + (unread ? ' (' + unread + ')' : '');
  });
  const views = { market: marketView, stock: stockView, chat: chatView, home: homeView,
    history: () => '<div class="section-head"><h2>Журнал</h2><span>Продаж: ' + state.sales + ' · Прибыль: ' + money(state.profit) +
      '</span></div><div class="panel">' + (state.history.length ? '<ol>' +
      state.history.map(entry => '<li>' + esc(entry) + '</li>').join('') + '</ol>' : 'Здесь появятся сделки и события.') + '</div>' };
  el('view').innerHTML = views[activeTab]();
  const messages = el('messages');
  if (messages) messages.scrollTop = messages.scrollHeight;
  save();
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
    icon: item.icon, value: item.value, condition: item.condition, checked: item.checked, cost: thread.offer + (item.checked ? 400 : 0), ask: null, demand: rand(.94, 1.06) });
  state.market = state.market.filter(entry => entry !== item);
  log('Куплено: ' + item.name + ' за ' + money(thread.offer) + '.');
  closeChats('seller', item.id, 'Договорились, техника у тебя.');
  return 'Покупка оформлена. Техника на складе.';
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

function incoming(item) {
  const conversations = state.threads.filter(thread => thread.type === 'buyer' && thread.itemId === item.id);
  for (const thread of conversations) {
    if (!thread.closed && state.day - (thread.createdDay ?? state.day - 3) >= 3) {
      addMessage(thread, 'Я уже нашёл другой вариант. Удачи с продажей!');
      thread.offer = null;
      thread.closed = true;
    }
  }

  const active = conversations.filter(thread => !thread.closed);
  const recent = new Set(conversations.slice(0, 8).map(thread => thread.name));
  const names = buyers.filter(name => !recent.has(name) && !active.some(thread => thread.name === name));
  const overpriced = item.ask > valuation(item) * 1.45;
  const count = Math.min(names.length, 6 - active.length, overpriced ? 1 : Math.floor(rand(2, 5)));
  for (let index = 0; index < count; index += 1) {
    const [name] = names.splice(Math.floor(Math.random() * names.length), 1);
    const style = pick(buyerStyles);
    const limit = round(valuation(item) * rand(...style.ceiling));
    const offer = Math.min(item.ask, round(Math.min(limit, item.ask * rand(...style.opening))));
    const thread = { id: 'buyer-' + state.nextItem++, type: 'buyer', itemId: item.id, itemName: item.name,
      createdDay: state.day, name, limit, offer, messages: [], closed: false, unread: true };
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

function buyerReply(thread, item, amount, discount, message) {
  if (amount !== null || discount) {
    const proposal = amount ?? item.ask;
    if (proposal <= thread.limit) {
      thread.offer = proposal;
      return 'Подходит! Подтверди продажу за ' + money(proposal) + '.';
    }
    thread.offer = Math.min(thread.limit, round((thread.offer + thread.limit) / 2));
    return 'Мне дороговато. Могу предложить ' + money(thread.offer) + '.';
  }
  if (/комплект|состояни|ремонт|работа|дефект|коробк|заряд/iu.test(message)) {
    return 'Понял. Если всё как в объявлении, моё предложение ' + money(thread.offer) + '.';
  }
  if (/когда|встреч|заберёшь/iu.test(message)) return pick(['Могу забрать вечером.', 'Подъеду завтра утром.', 'Свободен сегодня после обеда.']);
  if (/соглас|продам|договор|подходит/iu.test(message)) return 'Отлично, жду подтверждения продажи.';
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
      item.buyerDue = state.day + (item.ask > valuation(item) * 1.45 ? 2 : 1);
    }
  }
  notices.push(count ? 'Новые переписки с покупателями: ' + count + '.' : 'На рынке новая подборка.');
  return notices.join(' ');
}

function handleAction(action, id) {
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
  if (form.id === 'chat-form') {
    const thread = state.threads.find(entry => entry.id === activeThread);
    const message = form.elements.message.value.trim();
    if (message) render(send(thread, message));
    el('chat-form')?.elements.message.focus();
  } else if (form.classList.contains('listing-form')) {
    const item = state.stock.find(entry => entry.id === form.dataset.item);
    if (!item || !form.reportValidity()) return;
    const first = item.ask === null;
    item.ask = form.elements.price.valueAsNumber;
    if (first) item.buyerDue = state.day + 1;
    log('Объявление: ' + item.name + ' за ' + money(item.ask) + '.');
    render(first ? 'Объявление опубликовано. Отклики могут прийти со следующего дня.' : 'Цена обновлена.');
  }
});

el('view').addEventListener('change', event => {
  if (event.target.id !== 'category') return;
  category = event.target.value;
  render();
  el('category').focus();
});

document.querySelector('.tabs').addEventListener('click', event => {
  const control = event.target.closest('[data-tab]');
  if (!control) return;
  activeTab = control.dataset.tab;
  if (activeTab === 'chat') {
    const current = state.threads.find(thread => thread.unread) ??
      state.threads.find(thread => thread.id === activeThread) ?? state.threads[0];
    if (current) openThread(current);
  }
  render();
});

el('next').addEventListener('click', () => render(advance()));
el('restart').addEventListener('click', () => {
  if (!confirm('Начать заново? Текущий прогресс будет сброшен.')) return;
  state = fresh();
  activeTab = 'market';
  activeThread = '';
  category = '';
  render('Ты снова начинаешь у бабушки.');
});

render();
