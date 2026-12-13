'use strict';

const icon = name => `<i class="ti ti-${name}" aria-hidden="true"></i>`;
const tag = (item) => `<span class="rarity" data-rarity="${itemRarity(item).id}">${itemRarity(item).label}</span>`;
const titleOf = item => esc(item.name.split(' · ')[0]);
const variantOf = item => esc(item.name.split(' · ').slice(1).join(' · ') || item.category);

function button(label, action, id = '', classes = '', disabled = false) {
  return `<button type="button" class="${classes}" data-action="${action}" data-id="${esc(id)}" ${disabled ? 'disabled' : ''}>${label}</button>`;
}

function sprite(index, extra = false) {
  const size = extra ? 4 : 5;
  const step = 100 / (size - 1);
  return `<span aria-hidden="true" class="sprite${extra ? ' extra' : ''}" style="background-position:${index % size * step}% ${Math.floor(index / size) * step}%"></span>`;
}

const art = [
  [/thinkpad|latitude|macbook/i, 1], [/dualsense/i, 2], [/WH-CH/i, 3], [/canon|instax|alpha/i, 4],
  [/xbox/i, 5], [/switch|steam deck/i, 6], [/монитор/i, 7], [/geforce|gtx/i, 8], [/клавиатура/i, 9],
  [/watch|band/i, 10], [/ipad|galaxy tab|kindle/i, 11], [/jbl|edifier/i, 12], [/airpods/i, 13],
  [/мышь/i, 14], [/nuc/i, 15], [/робот/i, 16], [/кофемашина/i, 17], [/роутер/i, 18],
  [/dji/i, 19], [/принтер/i, 20], [/ssd/i, 21], [/пауэрбанк/i, 22], [/зарядка/i, 23], [/микрофон/i, 24],
  [/руль/i, 0, true], [/аэрогриль/i, 1, true], [/вертикальный/i, 2, true], [/веб-камера/i, 3, true],
  [/док-станция/i, 4, true], [/gopro/i, 5, true], [/playstation/i, 6, true], [/станция мини/i, 7, true]
];
function product(item) {
  const [, index, extra] = art.find(([pattern]) => pattern.test(item.name)) ?? [null, 0];
  return sprite(index, extra);
}

function rows(entries) {
  return `<dl>${entries.map(([key, value]) => `<div><dt>${esc(key)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
}

function result(price, item) {
  const diff = price - item.cost;
  return `<span class="${diff >= 0 ? 'mint' : 'red'}">${diff >= 0 ? '+' : '−'}${money(Math.abs(diff))}</span>`;
}

function windowWeather() {
  if (state.weather === 'clear') return '';
  const count = state.weather === 'rain' ? 42 : 27;
  const particles = Array.from({ length: count }, (_, i) =>
    `<b style="left:${i * 47 % 107}%;animation-delay:-${i * .71}s;--speed:${.72 + (i % 5) * .17}"></b>`).join('');
  return `<div class="weather ${state.weather}" aria-hidden="true">${particles}</div>`;
}

function scene(withButton = true) {
  const has = key => state.upgrades.includes(key);
  const motes = Array.from({ length: 22 }, (_, i) =>
    `<b style="left:${(i * 43 + 22) % 98}%;top:${(i * 31 + 18) % 88 + 10}%;animation-delay:-${i * 1.7}s"></b>`).join('');
  return `<section class="scene ${state.home} ${state.lighting}" aria-label="${homes[state.home].name}">
    <div class="panorama">
      <div class="interior"></div>${windowWeather()}<div class="light"></div><div class="dust">${motes}</div>
      ${has('neon') && state.neon ? '<span aria-hidden="true" class="neon"></span>' : ''}
      ${has('shelf') ? '<span class="shelf"><b></b><b></b></span>' : ''}
      ${has('tester') ? '<span class="tester"></span>' : ''}
      ${has('lamp') ? '<span class="lamp"></span>' : ''}
      ${state.home === 'studio' ? '' : button('<span>Погладить кота</span>', 'pet', '', 'hot cat')}
      ${button('<span>На рынок</span>', 'navigate', 'market', 'hot monitor')}
      ${button('<span>На склад</span>', 'navigate', 'stock', 'hot boxes')}
    </div>
    <div class="scene-title"><small>${icon('map-pin')} Твоё жильё</small><h2>${homes[state.home].name}</h2></div>
    ${withButton ? button(icon('armchair') + 'Обустроить', 'navigate', 'home', 'frost') : ''}
  </section>`;
}

function marketTile(item, full = false) {
  return `<article class="tile" data-rarity="${itemRarity(item).id}">
    <button class="tile-open" data-action="inspect" data-id="${esc(item.id)}">
      <span class="art">${tag(item)}${product(item)}${item.checked ? icon('circle-check') : ''}</span>
      <span class="tile-line"><strong>${titleOf(item)}</strong><small>${variantOf(item)}</small>
        <span class="price">${money(item.price)}${icon('arrow-up-right')}</span>
      </span>
    </button>
    ${full ? `<div class="tile-details">
      <small>${esc(item.seller)} · ${item.checked ? conditions[item.condition].label : 'С рук'}</small>
      <p>${esc(item.description)}</p><small>Исправная · ${money(item.value)}</small>
      <div class="actions">${button(icon('message-circle') + 'Написать', 'seller', item.id, 'accent')}${checkButton(item)}</div>
      </div>` : ''}
  </article>`;
}

function taskList(all = false) {
  const sorted = tasks().sort((a, b) => Number(state.claimed.includes(a.id)) - Number(state.claimed.includes(b.id)) || Number(b.done) - Number(a.done));
  return `<div class="panel tasks">${sorted.slice(0, all ? sorted.length : 3).map(task => {
    const taken = state.claimed.includes(task.id);
    const ready = task.done && !taken;
    return `<div class="task ${ready ? 'ready' : ''}">
      ${icon(task.done ? 'circle-check' : 'circle-dashed')}
      <div><strong>${task.title}</strong><small>${task.text}</small></div>
      ${ready ? button('Забрать<br>+' + money(task.reward), 'claim', task.id, 'primary') :
        `<span class="reward">${taken ? 'Готово' : '+' + money(task.reward)}</span>`}
    </div>`;
  }).join('')}</div>`;
}

function deskView() {
  const recent = [...state.market].reverse();
  const top = [];
  for (const cat of [trend().category, 'Игры', 'Аудио', 'Компьютеры', 'Смартфоны']) {
    const next = recent.find(item => item.category === cat && !top.includes(item) && item.price <= state.cash);
    if (next && top.length < 3) top.push(next);
  }
  top.push(...recent.filter(item => !top.includes(item)).slice(0, 3 - top.length));
  const done = state.orderDay === state.day;
  const match = state.stock.find(item => orderPrice(item));
  const working = state.workDay === state.day;
  return `${scene()}
    ${state.stock.length ? `<div class="active-sales">
      ${state.stock.slice(0, 3).map(item => `<div class="mini">${product(item)}<div><strong>${titleOf(item)}</strong>
        <small data-sale-status="${esc(item.id)}">${saleStatus(item)}</small></div>
        ${offers(item.id).length ? button('Отклики', 'item-chat', item.id, 'accent') :
          button(item.ask ? 'На склад' : 'Выставить', 'navigate', 'stock', 'accent')}</div>`).join('')}
    </div>` : ''}
    <div class="dashboard">
      <section>
        <div class="heading"><h3>${icon('bolt-filled')}Свежие объявления</h3>${button('Весь рынок' + icon('arrow-right'), 'navigate', 'market', 'link')}</div>
        <div class="fresh">${top.map(item => marketTile(item)).join('') || button('Обновить рынок', 'more')}</div>
      </section>
      <section>
        <div class="heading"><h3>${icon('list-check')}Задания</h3>${button('Все' + icon('arrow-right'), 'navigate', 'history', 'link')}</div>
        ${taskList()}
      </section>
      <section class="panel feature order">
        ${sprite(10, true)}<div><small>Заказ дня · ${trend().category}</small>
          <h3>${done ? 'Заказ выполнен' : 'Бонус к выкупу +28%'}</h3>
          <p>${done ? 'Новый заказ появится завтра.' : 'Нужна исправная техника. Передай её со склада.'}</p>
        </div>${done ? icon('circle-check') : button(match ? 'На склад' : 'Найти товар', match ? 'navigate' : 'trend', 'stock', 'accent')}
      </section>
      <section class="panel feature shift">
        ${sprite(11, true)}<div><small>Подработка</small><h3>Поймай сигнал</h3><p>${working ? 'Следующая смена завтра' : '1 000–1 600 ₽ за смену'}</p></div>
        ${button(working ? icon('check') : icon('player-play') + 'Играть', 'work', '', 'accent', working)}
      </section>
    </div>`;
}

function marketView() {
  const options = (pairs, selected) => pairs.map(([value, name]) =>
    `<option value="${esc(value)}" ${value === selected ? 'selected' : ''}>${esc(name)}</option>`).join('');
  const filtered = state.market.filter(item => (!category || item.category === category) &&
    (!rarityFilter || itemRarity(item).id === rarityFilter) &&
    (item.name + ' ' + item.category).toLocaleLowerCase('ru').includes(search.toLocaleLowerCase('ru')));
  if (sort === 'cheap') filtered.sort((a, b) => a.price - b.price);
  if (sort === 'value') filtered.sort((a, b) => a.price / a.value - b.price / b.value);
  if (sort === 'new') filtered.reverse();
  return `<div class="heading"><h2>Рынок техники</h2>${button(icon('refresh') + 'Ещё объявления', 'more', '', 'accent')}</div>
    <p class="trend">${icon('trending-up')}${trend().text}</p>
    <form id="search-form">
      <div class="search"><input aria-label="Поиск техники" type="search" name="search" placeholder="${phoneEdition ? 'Поиск' : 'Модель или категория'}" value="${esc(search)}">
      <button aria-label="Найти">${icon('search')}</button></div>
      <select id="category" aria-label="Категория"><option value="">Все категории</option>${options(Market.categories.map(c => [c,c]), category)}</select>
      <select id="rarity" aria-label="Редкость"><option value="">Все редкости</option>${options(Market.rarities.map(r => [r.id, r.label]), rarityFilter)}</select>
      <select id="sort" aria-label="Сортировка">${options([['new', 'Сначала новые'], ['cheap', 'Сначала дешевле'], ['value', 'По цене к оценке']], sort)}</select>
    </form>
    <div class="heading market-results"><small>Показано ${filtered.length} из ${state.market.length}</small>
      <div class="actions">
        ${rarityFilter !== 'secret' || category || search || !filtered.length ?
          button(icon('sparkles') + 'Найти секретные', 'find-secret', '', 'accent') : ''}
        ${category || rarityFilter || search ? button(icon('x') + 'Сбросить фильтры', 'reset-filter', '', 'link') : ''}
      </div>
    </div>
    ${filtered.length ? `<div class="grid market">${filtered.map(item => marketTile(item, true)).join('')}</div>` :
      '<p class="empty">В этой подборке совпадений нет. Загрузи ещё объявления или сбрось фильтры.</p>'}
    <div class="more">${button(icon('plus') + 'Загрузить ещё объявления', 'more', '', 'primary')}</div>`;
}

function checkButton(item, own = false) {
  if (item.checked) return button(icon('clipboard-check') + 'Отчёт', 'report', item.id);
  return button(icon('zoom-scan') + money(checkFee()), own ? 'stock-check' : 'check', item.id, 'check', state.cash < checkFee());
}

function detail(item, own, scanned) {
  const cost = repairCost(item);
  return `<div class="detail">
    <div class="art ${scanned ? 'scan' : ''}">${product(item)}${tag(item)}</div>
    <h3 id="dialog-title">${esc(item.name)}</h3>
    ${own ? '' : `<p>${esc(item.seller)} · ${esc(item.description)}</p>`}
    ${rows([own ? ['Вложено', money(item.cost)] : ['Цена продавца', money(item.price)], ['Исправная на рынке', money(item.value)],
      ...(item.checked ? [['Состояние', conditions[item.condition].label], ['Ремонт', cost ? money(cost) : 'Не нужен'],
        ['Выкуп сейчас', own ? money(valuation(item)) : '≈ ' + money(valuation(item))]] : [])])}
    <div class="actions">
      ${own ? button('На склад', 'navigate', 'stock', 'accent') : button(icon('message-circle') + 'Написать продавцу', 'seller', item.id, 'primary')}
      ${item.checked ? '' : button('Диагностика · ' + money(checkFee()), own ? 'stock-check' : 'check', item.id, '', state.cash < checkFee())}
    </div>
    ${item.checked ? `<div class="report ${scanned ? 'reveal' : ''}"><h3>Отчёт диагностики</h3>
      ${rows(Market.diagnose(item))}<strong>Итог · ${conditions[item.condition].label}</strong></div>` : ''}
  </div>`;
}

function salesPlan(item, modal = false) {
  const fees = [
    ['Диагностика', item.checkCost],
    ['Ремонт', item.repairCost],
    ['Фотографии', item.photoCost]
  ].filter(([, price]) => price);
  const original = item.cost - fees.reduce((sum, [, price]) => sum + price, 0);
  const strategies = [[1.03, 'Быстрее', 'Частые просмотры'], [1.17, 'По рынку', 'Обычный спрос'], [1.35, 'Дороже', 'Отклики реже']];
  return `<aside class="plan panel">
    <h3 ${modal ? 'id="dialog-title"' : ''}>${icon('report-money')}План продажи</h3>
    <p>Выбери цену для объявления. Справа показан результат сделки, если покупатель согласится.</p>
    ${strategies.map(([factor, label, tip]) => {
      const price = round(valuation(item) * factor);
      return `<button type="button" data-action="preset" data-id="${esc(item.id)}" data-factor="${factor}">
        <span>${label}<small>${tip}</small></span><strong>${money(price)}</strong>${result(price, item)}
      </button>`;
    }).join('')}
    <h4>Расходы на товар</h4>
    ${rows([[item.paid == null ? 'Ранее вложено' : 'Покупка', money(original)], ...fees.map(([label, price]) => [label, money(price)]), ['Всего', money(item.cost)]])}
    <p class="trend">${icon('trending-up')}${trend().text}</p>
  </aside>`;
}

function stockView() {
  const cards = state.stock.map(item => {
    const repair = repairCost(item);
    const listed = item.ask !== null;
    const suggested = round(valuation(item) * 1.17);
    const order = orderPrice(item);
    const best = offers(item.id)[0];
    const draft = drafts.get(item.id) ?? item.ask ?? suggested;
    return `<article class="panel stock-card">
      <div class="mini">${product(item)}<div>${tag(item)}<h3>${titleOf(item)}</h3><small>${variantOf(item)}</small></div></div>
      <p class="status" data-sale-status="${esc(item.id)}">${saleStatus(item)}</p>
      ${best ? button(icon('messages') + 'Сравнить отклики · ' + result(best.offer, item), 'item-chat', item.id, 'accent') : ''}
      ${rows([['Состояние', conditions[item.condition].label], ['Вложено', money(item.cost)], ['Ориентир продажи', money(suggested)]])}
      <div class="actions">${checkButton(item, true)}
        ${repair ? button('Ремонт · ' + money(repair), 'repair', item.id, '', state.cash < repair) : ''}
        ${button(icon('camera') + (item.promoted ? 'Фото готовы' : 'Фото · ' + (photoFee() ? money(photoFee()) : 'бесплатно')), 'photos', item.id, '', item.promoted || state.cash < photoFee())}
      </div>
      ${state.stock.length > 1 ? button(icon('report-money') + 'План продажи', 'plan', item.id, 'accent') : ''}
      <form class="listing-form" data-item="${esc(item.id)}">
        <label>Цена продажи, ₽<input name="price" type="number" min="100" max="9999999" step="1" required value="${esc(draft)}"></label>
        <div class="price-hint">${priceHint(item, draft)}</div>
        <div class="actions"><button class="primary">${listed ? 'Обновить цену' : 'Выставить на продажу'}</button>
        ${listed ? button('Снять', 'unlist', item.id) : ''}</div>
      </form>
      ${order ? button('Заказ дня · ' + money(order) + ' ' + result(order, item), 'order', item.id, 'accent') : ''}
      ${button('Быстрый выкуп · ' + money(valuation(item)) + ' ' + result(valuation(item), item), 'liquidate', item.id, 'buyout')}
    </article>`;
  }).join('');
  return `<div class="heading"><h2>Склад · ${state.stock.length} / ${capacity()}</h2>${button(icon('plus') + 'Купить', 'navigate', 'market', 'accent')}</div>
    ${cards ? `<p>Покупатели пишут через 15–25 секунд после публикации или на следующий день.</p><div class="grid stock">${cards}${state.stock.length === 1 ? salesPlan(state.stock[0]) : ''}</div>` :
      empty(10, 'Здесь будет твоя техника', 'Купи что-нибудь на рынке, проверь состояние и назначь цену.')}`;
}

function priceHint(item, price) {
  if (!(price >= 100 && price <= 9999999)) return 'Введи цену от 100 до 9 999 999 ₽';
  return `При продаже за эту цену ${result(price, item)}${price > valuation(item) * 1.45 ? '<br>Высокая цена замедляет отклики' : ''}`;
}

function empty(index, heading, hint) {
  return `<div class="panel empty">${sprite(index, true)}<h3>${heading}</h3><p>${hint}</p>${button('На рынок' + icon('arrow-right'), 'navigate', 'market', 'primary')}</div>`;
}

function chatView() {
  const thread = state.threads.find(t => t.id === activeThread) ?? state.threads[0];
  if (!thread) return '<h2>Сообщения</h2>' + empty(9, 'Новых сообщений пока нет', 'Напиши продавцу или опубликуй объявление на складе.');
  const seller = thread.type === 'seller';
  const item = (seller ? state.market : state.stock).find(i => i.id === thread.itemId);
  const closed = thread.closed || !item;
  const peers = seller || closed ? [] : offers(item.id);
  const list = [...peers, ...state.threads.filter(t => !peers.includes(t)).sort((a,b) => Number(a.closed) - Number(b.closed))];
  const contacts = list.map(t => button(
    `<span class="initial">${esc(t.name[0])}</span><span class="contact"><strong>${esc(t.name)}${t.unread && !t.closed ? '<b></b>' : ''}</strong>
      <small>${esc(t.itemName.split(' · ')[0])}</small></span><small>${t.closed ? 'Закрыто' : money(t.offer)}</small>`,
    'thread', t.id, (t.id === thread.id ? 'current' : '') + (t.closed ? ' closed' : ''))).join('');
  const remaining = thread.agreedPrice ? 0 : Math.max(0, maxBuyerRaises - buyerRaises(thread));
  return `<div class="heading"><h2>Сообщения</h2>${button('На склад' + icon('arrow-right'), 'navigate', 'stock', 'link')}</div>
    <div class="chat-layout">
      <div class="panel threads" aria-label="Переписки">${contacts}</div>
      <article class="panel conversation">
        <div class="mini">${item ? product(item) : ''}<div><h3>${esc(thread.name)} · ${seller ? 'продавец' : 'покупатель'}</h3><small>${esc(thread.itemName)}</small></div></div>
        ${peers.length > 1 ? `<div class="compare"><small>Отклики по цене</small><div class="actions">${peers.map(t => button(esc(t.name) + ' · ' + money(t.offer), 'thread', t.id, t === thread ? 'accent' : '')).join('')}</div></div>` : ''}
        <div class="messages" id="messages">${thread.messages.map(m => `<div class="bubble ${m.mine ? 'mine' : ''}">${esc(m.text)}</div>`).join('')}</div>
        ${closed ? '<p>Переписка завершена.</p>' : `
          <div class="deal">
            ${seller ? `<div><small>Исправная · ${money(item.value)}</small><strong>${item.checked ? conditions[item.condition].label : 'Без проверки'}</strong></div>${checkButton(item)}` :
              `<div><small>Вложено · ${money(item.cost)}</small><strong>Итог ${result(thread.offer, item)}</strong></div><small>${remaining ? 'Осталось повышений · ' + remaining : 'Цена окончательная'}</small>`}
            ${button((seller ? 'Купить за ' : 'Продать за ') + money(thread.offer), 'accept', thread.id, 'primary')}
          </div>
          <div class="actions quick">
            ${seller || remaining ? button(seller ? 'Есть скидка?' : 'Предложить ' + money(item.ask), 'discount', thread.id) : ''}
            ${button(seller ? 'Какая комплектация?' : 'Когда заберёшь?', 'details', thread.id)}
            ${seller ? '' : button('Отказаться', 'decline', thread.id)}
          </div>
          <form id="chat-form" data-thread="${esc(thread.id)}">
            <input name="message" aria-label="Сообщение" maxlength="240" required placeholder="Напиши сообщение или свою цену…" value="${esc(drafts.get(thread.id) ?? '')}">
            <button class="accent" aria-label="Отправить">${icon('send')}</button>
          </form>`}
      </article>
    </div>`;
}

function homeView() {
  return `${scene(false)}
    <div class="heading"><h3>${icon('palette')}Освещение</h3></div>
    <div class="actions lights">${Object.entries(lighting).map(([id, name]) =>
      button(`<b class="${id}"></b>${name}${state.lighting === id ? icon('check') : ''}`, 'lighting', id, state.lighting === id ? 'accent' : '')).join('')}</div>
    <div class="heading"><h3>${icon('sun')}За окном</h3></div>
    <div class="actions weather-options">${[['clear', 'Ясно'], ['rain', 'Дождь'], ['snow', 'Снег']].map(([id, title]) =>
      button(title + (state.weather === id ? icon('check') : ''), 'weather', id, state.weather === id ? 'accent' : '')).join('')}</div>
    <div class="heading"><h3>${icon('tool')}Обустройство</h3><small>Всё переедет с тобой</small></div>
    <div class="grid upgrades">${Object.entries(upgrades).map(([id, up]) => {
      const owned = state.upgrades.includes(id);
      return `<article class="panel"><h4>${icon(up.icon)}${up.name}</h4><p>${up.text}</p>
        ${owned && id === 'neon' ? button(state.neon ? 'Выключить' : 'Включить', 'neon') :
          button(owned ? icon('check') + 'Куплено' : 'Купить · ' + money(up.price), 'upgrade', id, owned ? '' : 'accent', owned || state.cash < up.price)}
        </article>`;
    }).join('')}</div>
    <div class="heading"><h3>${icon('key')}Переезд</h3></div>
    <div class="grid houses">${Object.entries(homes).map(([id, home]) => {
      const here = id === state.home;
      const full = state.stock.length > capacity(id);
      return `<article class="panel"><div class="thumbnail ${id}"><div class="interior"></div></div><h3>${home.name}</h3>
        <p>${capacity(id)} мест · ${home.rent ? money(home.rent) + ' за 7 дней' : 'Бесплатно'}</p>
        ${button(here ? 'Ты здесь' + (state.rentDue ? ' · Оплата в день ' + state.rentDue : '') :
          full ? 'Освободи места на складе' : home.rent ? 'Снять за ' + money(home.rent) : 'К бабушке',
          'move', id, here ? '' : 'primary', here || full || state.cash < home.rent)}
      </article>`;
    }).join('')}</div>
    <p>Аренда списывается раз в 7 дней. Если денег не хватит, ты вернёшься к бабушке со всей техникой.</p>`;
}

function collectionView() {
  const count = Object.keys(state.collection).length;
  return `<div class="heading"><h2>Коллекция</h2><strong>${count} / ${Market.catalogue.length}</strong></div>
    <p>Покупай новые модели, чтобы открыть их в коллекции. Цветные метки показывают все найденные редкости.</p>
    <div class="tags">${Market.rarities.map(r => tag({ rarity: r.id })).join('')}</div>
    ${Market.categories.map(cat => `<div class="heading"><h3>${cat}</h3>${button('Искать' + icon('arrow-right'), 'find-category', cat, 'link')}</div>
      <div class="catalogue">${Market.catalogue.filter(model => model.category === cat).map(model => {
        const types = state.collection[model.name];
        return `<div class="panel ${types ? '' : 'missing'}">${product(model)}<strong>${esc(model.name)}</strong>
          <div class="tags">${types ? types.map(id => tag({ rarity: id })).join('') : '<small>Не найдено</small>'}</div></div>`;
      }).join('')}</div>`).join('')}`;
}

function historyView() {
  return `<h2>Журнал</h2>
    <section class="summary panel">${sprite(8, true)}<div><small>Капитал</small><h3>${money(capital())}</h3></div>
      <div><small>Прибыль со сделок</small><h3>${money(state.profit)}</h3></div><div><small>Продано</small><h3>${state.sales}</h3></div></section>
    <div class="heading"><h3>${icon('target')}Первый капитал</h3><small>${state.reached ? 'Собран!' : money(capital()) + ' / ' + money(target)}</small></div>
    <progress max="${target}" value="${Math.max(0,capital())}" aria-label="Прогресс"></progress>
    <p>Накопи ${money(target)} деньгами и техникой по цене выкупа. Играть можно и после достижения цели.</p>
    <div class="heading"><h3>${icon('list-check')}Все задания</h3></div>${taskList(true)}
    <div class="heading"><h3>${icon('history')}Последние события</h3></div>
    <div class="panel journal">${state.history.length ? state.history.map(entry => `<div>${esc(entry)}</div>`).join('') : 'Здесь появятся твои сделки.'}</div>`;
}

const tabs = { desk: deskView, market: marketView, stock: stockView, chat: chatView, home: homeView, history: historyView, collection: collectionView };
const drafts = new Map();
let displayedTab;
let noticeTimer;
let audioContext;
function chime(notes) {
  if (!state.sound || !window.AudioContext) return;
  audioContext ??= new AudioContext();
  if (audioContext.state === 'suspended') audioContext.resume();
  notes.forEach((hz, index) => {
    const tone = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const start = audioContext.currentTime + index * .085;
    tone.type = 'triangle';
    tone.frequency.value = hz;
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(.075, start + .01);
    gain.gain.exponentialRampToValueAtTime(.0001, start + .22);
    tone.connect(gain).connect(audioContext.destination);
    tone.start(start);
    tone.stop(start + .23);
  });
}

function celebrate() {
  chime([523, 659, 784, 1047]);
  if (!state.motion || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const sparkles = document.createElement('div');
  sparkles.className = 'confetti';
  sparkles.innerHTML = Array.from({length: 42}, (_, i) =>
    `<b style="left:${Math.random() * 100}%;animation-delay:${Math.random() * .48}s;--color:${['#fdb173','#b698fe','#6debc4','#f886ac'][i%4]}"></b>`).join('');
  document.body.append(sparkles);
  setTimeout(() => sparkles.remove(), 2200);
}

function toast(message) {
  const box = el('notice');
  clearTimeout(noticeTimer);
  box.hidden = !message;
  box.textContent = message;
  if (message) noticeTimer = setTimeout(() => box.hidden = true, 4500);
}

function hud() {
  const total = capital();
  const level = Math.floor(state.sales / 5) + 1;
  const rank = ['Новичок','Торговец','Знаток','Эксперт','Магнат'][Math.min(4,level-1)];
  el('player').innerHTML = button(`${sprite(state.avatar, true)}<span><strong>${rank}</strong><small>Уровень ${level}</small><progress max="5" value="${state.sales % 5}" aria-label="Продажи до следующего уровня"></progress></span>`, 'settings', '', 'profile');
  el('stats').innerHTML = `<span>${icon('sun')}День ${state.day}</span><span class="mint">${icon('wallet')}${money(state.cash)}</span>
    <span>${icon('box')}${state.stock.length} / ${capacity()}</span>`;
  el('goal').textContent = state.reached ? 'Цель достигнута!' : format.format(total) + ' / ' + money(target);
  el('progress').value = state.reached ? target : Math.max(0, total);
  el('unread').textContent = state.threads.filter(t => t.unread && !t.closed).length || '';
  el('qty').textContent = state.stock.length || '';
  el('sound').innerHTML = icon(state.sound ? 'volume' : 'volume-off');
  el('sound').title = state.sound ? 'Отключить звук' : 'Включить звук';
  el('sound').setAttribute('aria-label', el('sound').title);
  document.body.classList.toggle('still', !state.motion);
  for (const control of document.querySelectorAll('[data-tab]')) {
    control.setAttribute('aria-pressed', control.dataset.tab === activeTab);
  }
}

function render(message = '', persist = true) {
  if (!state.reached && capital() >= target) {
    state.reached = true;
    log('Собран первый капитал — ' + money(capital()) + '.');
    message = [message, 'Первый капитал собран! Можно продолжать торговлю.'].filter(Boolean).join(' ');
    celebrate();
  }
  const changed = displayedTab !== activeTab;
  const focused = document.activeElement;
  const input = focused?.name;
  const cursor = focused?.selectionStart;
  const oldList = document.querySelector('.threads');
  const offsets = [oldList?.scrollLeft || 0, oldList?.scrollTop || 0];
  hud();
  el('view').innerHTML = tabs[activeTab]();
  if (changed) {
    toast('');
    window.scrollTo(0, 0);
    const nav = document.querySelector('[aria-pressed="true"][data-tab]');
    if (nav && innerWidth > 620 && innerWidth <= 860) nav.parentNode.scrollLeft = nav.offsetLeft - 16;
    el('view').classList.remove('enter');
    void el('view').offsetWidth;
    el('view').classList.add('enter');
  } else if (input) {
    const replacement = [...document.getElementsByName(input)].find(n => n.form?.dataset.item === focused.form?.dataset.item);
    replacement?.focus({ preventScroll: true });
    if (cursor != null) replacement?.setSelectionRange(cursor, cursor);
  }
  const messages = el('messages');
  if (messages) {
    messages.scrollTop = messages.scrollHeight;
    const list = document.querySelector('.threads');
    list.scrollTo(...offsets);
    const current = list.querySelector('.current');
    if (current && changed) {
      list.scrollTop = current.offsetTop - list.offsetTop;
      list.scrollLeft = current.offsetLeft - list.offsetLeft;
    }
  }
  displayedTab = activeTab;
  if (message) toast(message);
  if (persist) save();
}

function showModal(content) {
  const dialog = el('modal');
  dialog.innerHTML = button(icon('x') + '<span class="sr">Закрыть</span>', 'close', '', 'close square') + content;
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function settingsView() {
  showModal(`<h2 id="dialog-title">Настройки</h2><h4>Твой персонаж</h4>
    <div class="avatars">${[12,13,14,15].map(i => button(sprite(i,true) + `<span class="sr">Аватар ${i-11}</span>`, 'avatar', i, state.avatar === i ? 'selected' : '')).join('')}</div>
    <p>Пять продаж повышают твой уровень. До следующего осталось ${5 - state.sales % 5}.</p>
    <div class="actions">${button(icon('volume') + (state.sound ? 'Звук включён' : 'Звук выключен'), 'audio')}
      ${button(icon('sparkles') + (state.motion ? 'Анимации включены' : 'Анимации выключены'), 'motion')}</div>
    <h4>Как играть</h4>
    <p>На рынке открой товар, проверь его и напиши продавцу. В чате можно предложить свою цену. После покупки укажи цену на складе и опубликуй объявление.</p>
    <p>Сравнивай предложения покупателей. Повысить цену в каждой переписке можно дважды. При смене дня рынок обновится, а старые объявления продавцов исчезнут.</p>
    <p>Прогресс хранится в этом браузере.</p>
    <button id="restart" class="danger">${icon('restore')}Начать заново</button>`);
}
