'use strict';

const target = 60000;
const maxBuyerRaises = 2;
const phoneEdition = document.body.classList.contains('phone-edition');
const key = phoneEdition ? 'perekyp-mobile-career-v1' : 'perekyp-career-v1';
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
const upgrades = {
  shelf: { name: 'Полка для техники', price: 1800, icon: 'box', text: 'Два дополнительных места в любом жилье.' },
  tester: { name: 'Мультиметр', price: 2400, icon: 'bolt', text: 'Каждая диагностика стоит 100 ₽ вместо 400 ₽.' },
  lamp: { name: 'Свет для съёмки', price: 1600, icon: 'camera', text: 'Хорошие фото для объявлений бесплатно.' },
  neon: { name: 'Неоновое сердце', price: 600, icon: 'heart', text: 'Светящаяся вывеска на стене. Можно выключить.' }
};
const lighting = { sunset: 'Закат', violet: 'Сирень', ice: 'Лёд', rose: 'Малина' };
let state = normalize(load());

function capacity(id = state.home) {
  return homes[id].capacity + (state.upgrades.includes('shelf') ? 2 : 0);
}

function checkFee() {
  return state.upgrades.includes('tester') ? 100 : 400;
}

function photoFee() {
  return state.upgrades.includes('lamp') ? 0 : 200;
}

function collect(saved, item) {
  const name = item.name.split(' · ')[0];
  const type = itemRarity(item).id;
  if (!Market.catalogue.some(model => model.name === name)) return;
  const found = saved.collection[name] ??= [];
  if (!found.includes(type)) found.push(type);
}

function offers(id) {
  return state.threads.filter(t => t.type === 'buyer' && t.itemId === id && !t.closed)
    .sort((a, b) => b.offer - a.offer);
}

// A collector requests one working device in today's high-demand category.
function orderPrice(item) {
  if (state.orderDay === state.day || item.category !== trend().category || item.condition !== 0) return 0;
  return round(valuation(item) * 1.28);
}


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
    if (phoneEdition) return fresh();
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
  saved.collection ??= {};
  saved.upgrades ??= [];
  saved.lighting ??= 'sunset';
  saved.weather ??= 'clear';
  saved.orderDay ??= 0;
  saved.neon ??= true;
  saved.sound ??= false;
  saved.avatar ??= 12;
  saved.motion ??= !phoneEdition;
  saved.purchases ??= saved.stock.length + saved.sales;
  saved.workDay ??= 0;
  for (const item of saved.stock) {
    collect(saved, item);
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

function itemRarity(item) {
  return Market.rarities.find(rarity => rarity.id === item.rarity) ?? Market.rarities[0];
}

function navigate(tab) {
  activeTab = tab;
  if (tab === 'chat') {
    notification.hidden = true;
    const first = state.threads.find(entry => entry.unread && !entry.closed);
    const thread = (first?.type === 'buyer' ? offers(first.itemId).find(t => t.unread) : first) ??
      state.threads.find(entry => entry.id === activeThread) ?? state.threads[0];
    if (thread) openThread(thread);
  }
}

function saleStatus(item) {
  if (item.ask === null) return 'Ожидает публикации';
  const replies = state.threads.filter(thread => thread.type === 'buyer' && thread.itemId === item.id && !thread.closed).length;
  if (replies) return 'Откликов · ' + replies + '   /   Лучшее · ' + money(offers(item.id)[0].offer);
  const seconds = Math.max(0, Math.ceil((item.nextBuyerAt - Date.now()) / 1000));
  return 'В продаже · просмотр через ' + seconds + ' с';
}

function tasks() {
  return [
    { id: 'first-sale', title: 'Первая сделка', text: 'Продай свой первый товар', done: state.sales >= 1, reward: 500 },
    { id: 'upgrade', title: 'Уютный уголок', text: 'Купи улучшение для дома', done: state.upgrades.length > 0, reward: 300 },
    { id: 'collector', title: 'Коллекционер', text: 'Собери 5 моделей · ' + Math.min(Object.keys(state.collection).length, 5) + '/5', done: Object.keys(state.collection).length >= 5, reward: 1200 },
    { id: 'five-sales', title: 'Дело пошло', text: 'Заверши 5 продаж · ' + Math.min(state.sales, 5) + '/5', done: state.sales >= 5, reward: 1500 },
    { id: 'moving', title: 'Новоселье', text: 'Сними своё первое жильё', done: state.everRented || state.home !== 'grandma', reward: 1000 }
  ];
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

function repairCost(item) {
  return item.condition ? round(item.value * conditions[item.condition].repair) : 0;
}

function openThread(thread) {
  activeTab = 'chat';
  notification.hidden = true;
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
  if (state.stock.length >= capacity()) return 'На складе нет места. Освободи полку или сними жильё побольше.';
  state.cash -= thread.offer;
  collect(state, item);
  state.stock.unshift({ id: 'item-' + state.nextItem++, name: item.name, category: item.category,
    icon: item.icon, rarity: itemRarity(item).id, value: item.value, condition: item.condition, checked: item.checked,
    paid: thread.offer, checkCost: (item.checked ? item.checkCost ?? 400 : 0),
    cost: thread.offer + (item.checked ? item.checkCost ?? 400 : 0), ask: null, demand: rand(.94, 1.06) });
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
  celebrate();
  return 'Продано за ' + money(price) + ' · ' + (price < item.cost ? 'Убыток ' : 'Прибыль ') + money(Math.abs(price - item.cost));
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
  if (!home || id === state.home || state.cash < home.rent || state.stock.length > capacity(id)) return '';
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
  const ratio = item.ask / valuation(item);
  const seconds = ratio > 1.45 ? rand(45, 65) : ratio > 1.28 ? rand(28, 43) :
    ratio <= 1.06 ? rand(12, 21) : rand(18, 32);
  return Math.round(seconds * 1000 * (item.promoted ? .75 : 1));
}

function handleAction(action, id) {
  if (action === 'navigate') { navigate(id); return ''; }
  if (action === 'item-chat') {
    const thread = offers(id)[0];
    if (thread) { openThread(thread); return ''; }
    return 'Пока нет активных предложений. Статус ожидания виден на складе.';
  }
  if (action === 'claim') {
    const task = tasks().find(entry => entry.id === id);
    if (!task?.done || state.claimed.includes(id)) return '';
    state.claimed.push(id);
    state.cash += task.reward;
    celebrate();
    log('Награда «' + task.title + '»: ' + money(task.reward) + '.');
    return 'Награда получена: ' + money(task.reward) + '.';
  }
  if (action === 'upgrade') {
    const upgrade = upgrades[id];
    if (!upgrade || state.upgrades.includes(id) || state.cash < upgrade.price) return '';
    state.upgrades.push(id);
    state.cash -= upgrade.price;
    log(upgrade.name + ' · ' + money(upgrade.price));
    return upgrade.name + ' — установлено!';
  }
  if (action === 'lighting' && Object.hasOwn(lighting, id)) state.lighting = id;
  if (action === 'weather' && ['clear', 'rain', 'snow'].includes(id)) state.weather = id;
  if (action === 'neon') state.neon = !state.neon;
  if (action === 'trend') {
    category = trend().category;
    rarityFilter = search = '';
    navigate('market');
    return '';
  }
  const thread = state.threads.find(entry => entry.id === id);
  if (action === 'more') {
    state.batch += 1;
    state.market.push(...Market.generate(state.batch));
    return 'Добавлены новые объявления. Предыдущие остались в ленте.';
  }
  if (action === 'find-secret') {
    category = search = '';
    rarityFilter = 'secret';
    const lastBatch = Market.nextSecretBatch(state.batch);
    while (!state.market.some(item => item.rarity === 'secret') && state.batch < lastBatch) {
      state.batch += 1;
      state.market.push(...Market.generate(state.batch));
    }
    return 'Показаны секретные объявления со всех категорий.';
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
    if (action === 'check' && !offer.checked && state.cash >= checkFee()) {
      offer.checked = true;
      offer.checkCost = checkFee();
      state.cash -= offer.checkCost;
      log('Диагностика ' + offer.name + ' · ' + money(offer.checkCost));
    }
    return '';
  }
  const item = state.stock.find(entry => entry.id === id);
  if (!item) return '';
  if (action === 'order' && orderPrice(item)) {
    const price = orderPrice(item);
    state.orderDay = state.day;
    log('Выполнен заказ дня · ' + trend().category);
    return sell(item, price);
  }
  if (action === 'stock-check' && !item.checked && state.cash >= checkFee()) {
    item.checked = true;
    item.checkCost = checkFee();
    state.cash -= checkFee();
    item.cost += checkFee();
    log('Диагностика ' + item.name + ' · ' + money(checkFee()));
    return '';
  }
  if (action === 'photos' && !item.promoted && state.cash >= photoFee()) {
    item.promoted = true;
    item.photoCost = photoFee();
    state.cash -= photoFee();
    item.cost += photoFee();
    if (item.ask !== null) item.nextBuyerAt = Math.min(item.nextBuyerAt, Date.now() + buyerDelay(item));
    log('Подготовлены фотографии для ' + item.name + ' · ' + money(photoFee()));
    return 'Фото готовы. Покупатели будут писать чаще.';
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
      item.repairCost = cost;
      item.condition = 0;
      log('Отремонтировано: ' + item.name + ' за ' + money(cost) + '.');
      return 'Ремонт завершён.';
    }
  }
  return '';
}

const notification = el('notification');
let notificationTimeout;
const modal = el('modal');

function sideJob() {
  if (state.workDay === state.day) return;
  const day = state.day;
  const career = state;
  Shift.start(el('shift'), reward => {
    if (state !== career || state.day !== day || state.workDay === day) return;
    state.workDay = day;
    state.cash += reward;
    log('Подработка у соседа · +' + money(reward));
    render('Смена завершена! +' + money(reward));
    celebrate();
  });
}

function interact(control) {
  const { action, id } = control.dataset;
  if (action === 'close') return modal.close();
  if (action === 'settings') return settingsView();
  if (['avatar','motion','audio'].includes(action)) {
    if (action === 'avatar') state.avatar = Number(id);
    if (action === 'motion') state.motion = !state.motion;
    if (action === 'audio') state.sound = !state.sound;
    chime([523, 784]);
    hud();
    save();
    return settingsView();
  }
  if (action === 'work') return sideJob();
  if (action === 'plan') {
    const item = state.stock.find(entry => entry.id === id);
    if (item) showModal(salesPlan(item, true));
    return;
  }
  if (action === 'preset') {
    const item = state.stock.find(entry => entry.id === id);
    if (!item) return;
    if (modal.open) modal.close();
    const form = [...document.querySelectorAll('.listing-form')].find(node => node.dataset.item === id);
    if (!form) return;
    const input = form.elements.price;
    input.value = round(valuation(item) * Number(control.dataset.factor));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
    return;
  }
  if (action === 'pet') {
    const heart = document.createElement('b');
    heart.innerHTML = icon('heart-filled') + ' Мур!';
    control.append(heart);
    setTimeout(() => heart.remove(), 1300);
    chime([600, 800, 700]);
    return;
  }
  if (['inspect','report','check','stock-check'].includes(action)) {
    const item = [...state.market, ...state.stock].find(entry => entry.id === id);
    if (!item) return;
    const scanned = action === 'check' || action === 'stock-check';
    if (scanned) {
      handleAction(action, id);
      render();
      chime([420, 560, 800]);
    }
    showModal(detail(item, state.stock.includes(item), scanned));
    return;
  }
  if (modal.open) modal.close();
  if (action === 'find-category' || action === 'reset-filter') {
    search = rarityFilter = '';
    category = action === 'find-category' ? id : '';
    navigate('market');
  }
  if (action === 'unlist') drafts.delete(id);
  if (action === 'decline') drafts.delete(id);
  const oldSales = state.sales;
  const purchases = state.purchases;
  const message = handleAction(action, id);
  if (purchases !== state.purchases) chime([440, 660]);
  if (action === 'upgrade' || action === 'move') chime([330, 440, 660]);
  if (oldSales !== state.sales || purchases !== state.purchases) {
    for (const t of state.threads) if (t.closed) drafts.delete(t.id);
    for (const key of drafts.keys()) if (key.startsWith('item-') && !state.stock.some(i => i.id === key)) drafts.delete(key);
    notification.hidden = true;
  }
  render(message);
  if (action === 'weather' || action === 'lighting') document.querySelector('.scene')?.scrollIntoView({block: 'nearest'});
  if ((action === 'more' && sort === 'new') || action === 'move' || action === 'upgrade' ||
      action === 'order' || purchases !== state.purchases) window.scrollTo(0, 0);
}

document.addEventListener('click', event => {
  const control = event.target.closest('button');
  if (!control || control.disabled) return;
  if (control.dataset.action) return interact(control);
  if (control.dataset.tab) {
    navigate(control.dataset.tab);
    render();
  } else if (control.id === 'next') {
    chime([440, 554, 660]);
    notification.hidden = true;
    render(advance());
    window.scrollTo(0, 0);
    el('view').classList.remove('dawn');
    void el('view').offsetWidth;
    el('view').classList.add('dawn');
  } else if (control.id === 'sound') {
    state.sound = !state.sound;
    chime([523, 784]);
    hud();
    save();
  } else if (control.id === 'restart') {
    if (!confirm('Начать заново? Текущий прогресс будет сброшен.')) return;
    modal.close();
    notification.hidden = true;
    state = normalize(fresh());
    activeTab = 'desk';
    drafts.clear();
    activeThread = category = search = rarityFilter = '';
    sort = 'new';
    render('Ты снова начинаешь у бабушки.');
  }
});

el('view').addEventListener('input', ({target}) => {
  const form = target.form;
  if (target.name === 'price') {
    const item = state.stock.find(i => i.id === form.dataset.item);
    if (!item) return;
    drafts.set(item.id, target.value);
    form.querySelector('.price-hint').innerHTML = priceHint(item, target.valueAsNumber);
  } else if (target.name === 'message') drafts.set(form.dataset.thread, target.value);
});

el('view').addEventListener('submit', event => {
  const form = event.target;
  event.preventDefault();
  if (form.id === 'search-form') {
    search = form.elements.search.value.trim();
    render();
  } else if (form.id === 'chat-form') {
    const thread = state.threads.find(entry => entry.id === form.dataset.thread);
    const message = form.elements.message.value.trim();
    drafts.delete(form.dataset.thread);
    if (message) render(send(thread, message));
    el('chat-form')?.elements.message.focus({preventScroll: true});
  } else if (form.classList.contains('listing-form')) {
    const item = state.stock.find(entry => entry.id === form.dataset.item);
    if (!item || !form.reportValidity()) return;
    const first = item.ask === null;
    item.ask = form.elements.price.valueAsNumber;
    drafts.delete(item.id);
    if (!first) item.nextBuyerAt = Math.min(item.nextBuyerAt, Date.now() + buyerDelay(item));
    if (first) {
      item.buyerDue = state.day + 1;
      item.listedAt = Date.now();
      item.nextBuyerAt = Date.now() + Math.round(rand(15000, 25000));
    }
    log('Объявление · ' + item.name + ' за ' + money(item.ask));
    chime([523, 784]);
    render(first ? 'Объявление опубликовано. Первый отклик через 15–25 секунд.' : 'Цена обновлена.');
  }
});

el('view').addEventListener('change', ({target}) => {
  if (target.id === 'category') category = target.value;
  else if (target.id === 'rarity') rarityFilter = target.value;
  else if (target.id === 'sort') sort = target.value;
  else return;
  search = el('search-form').elements.search.value.trim();
  render();
  el(target.id).focus();
});

notification.addEventListener('click', event => {
  notification.hidden = true;
  if (event.target.closest('[data-dismiss]')) return;
  navigate('chat');
  render();
});

let refreshAfterEditing = false;

function isEditing() {
  return document.activeElement?.matches('input:not([type="checkbox"]):not([type="button"])');
}

if (phoneEdition) {
  el('view').addEventListener('focusout', () => {
    setTimeout(() => {
      if (!refreshAfterEditing || isEditing()) return;
      refreshAfterEditing = false;
      render('', false);
    }, 0);
  });

  const viewport = window.visualViewport;
  viewport?.addEventListener('resize', () => {
    const keyboardOpen = Math.abs(viewport.scale - 1) < .02 && window.innerHeight - viewport.height > 120;
    document.body.classList.toggle('keyboard-open', keyboardOpen);
  });
}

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
  const refreshView = ['chat', 'stock', 'desk'].includes(activeTab);
  if (refreshView && !(phoneEdition && isEditing())) {
    render();
  } else {
    refreshAfterEditing = phoneEdition && refreshView;
    hud();
    save();
  }
  if (!count) return;
  chime([880, 660]);
  notification.innerHTML = `<button>${icon('messages')}Новое предложение · открыть</button><button data-dismiss aria-label="Закрыть уведомление">${icon('x')}</button>`;
  notification.hidden = false;
  clearTimeout(notificationTimeout);
  notificationTimeout = setTimeout(() => { notification.hidden = true; }, 12000);
}

window.addEventListener('storage', event => {
  if (event.key !== key || !event.newValue) return;
  state = normalize(load());
  if (modal.open) modal.close();
  if (el('shift').open) el('shift').close();
  render('', false);
});
setInterval(tick, 1000);
render();
