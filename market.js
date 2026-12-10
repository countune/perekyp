'use strict';

window.Market = (() => {
  const groups = [
    {
      category: 'Смартфоны',
      icon: '📱',
      models: [
        ['iPhone 11', 19000, ['64 ГБ · чёрный', '128 ГБ · белый', '128 ГБ · зелёный']],
        ['Samsung Galaxy A54', 17000, ['128 ГБ · графит', '256 ГБ · белый']],
        ['Google Pixel 7a', 22500, ['128 ГБ · уголь', '128 ГБ · голубой']],
        ['Redmi Note 12', 11500, ['128 ГБ · серый', '256 ГБ · зелёный']],
        ['Nothing Phone (1)', 21000, ['128 ГБ · чёрный', '256 ГБ · белый']],
        ['Samsung Galaxy S21', 21000, ['128 ГБ · фиолетовый', '256 ГБ · серый']]
      ]
    },
    {
      category: 'Компьютеры',
      icon: '💻',
      models: [
        ['ThinkPad T480', 26000, ['i5 · 8/256 ГБ', 'i5 · 16/512 ГБ']],
        ['Dell Latitude 5420', 31500, ['i5 · 8/256 ГБ', 'i5 · 16/512 ГБ']],
        ['MacBook Air M1', 53500, ['8/256 ГБ · серый', '8/512 ГБ · серебро']],
        ['GeForce GTX 1660 Super', 13500, ['MSI Ventus', 'Palit GamingPro']],
        ['Монитор LG UltraGear', 15500, ['24″ · 144 Гц', '27″ · 144 Гц']],
        ['Мини-ПК Intel NUC', 17000, ['i3 · 8/256 ГБ', 'i5 · 8/512 ГБ']]
      ]
    },
    {
      category: 'Игры',
      icon: '🎮',
      models: [
        ['Xbox Series S', 25500, ['512 ГБ', '512 ГБ · 2 геймпада']],
        ['Nintendo Switch Lite', 13800, ['жёлтая', 'бирюзовая', 'коралловая']],
        ['PlayStation 4 Slim', 18200, ['500 ГБ', '1 ТБ · 2 геймпада']],
        ['DualSense', 6200, ['белый', 'чёрный', 'фиолетовый']],
        ['Руль Logitech G29', 20900, ['с педалями', 'с педалями и КПП']],
        ['Steam Deck LCD', 44000, ['64 ГБ', '256 ГБ', '512 ГБ']]
      ]
    },
    {
      category: 'Аудио',
      icon: '🎧',
      models: [
        ['Sony WH-CH720N', 8100, ['чёрные', 'бежевые', 'синие']],
        ['JBL Flip 5', 6300, ['синяя', 'красная', 'серая']],
        ['AirPods Pro', 11200, ['1-е поколение', '1-е поколение · с чехлом']],
        ['Яндекс Станция Мини', 5900, ['чёрная', 'белая', 'синяя']],
        ['Микрофон Fifine K669B', 3200, ['со стойкой', 'с пантографом']],
        ['Edifier R1280DB', 9400, ['чёрные', 'дерево']]
      ]
    },
    {
      category: 'Планшеты и часы',
      icon: '⌚',
      models: [
        ['iPad 9', 21200, ['64 ГБ · Wi-Fi', '256 ГБ · Wi-Fi']],
        ['Samsung Galaxy Tab S6 Lite', 16500, ['64 ГБ · серый', '128 ГБ · голубой']],
        ['Apple Watch SE', 13700, ['40 мм · GPS', '44 мм · GPS']],
        ['Huawei Watch GT 3', 8100, ['42 мм', '46 мм']],
        ['Xiaomi Smart Band 8', 2900, ['чёрный', 'белый', 'с запасным ремешком']],
        ['Kindle Paperwhite', 9700, ['8 ГБ', '16 ГБ']]
      ]
    },
    {
      category: 'Фото и видео',
      icon: '📷',
      models: [
        ['Canon EOS 600D', 19600, ['18–55 мм', 'с двумя аккумуляторами']],
        ['GoPro Hero 8', 15800, ['с креплениями', 'с запасной батареей']],
        ['Instax Mini 11', 6200, ['сиреневый', 'голубой', 'белый']],
        ['Sony Alpha A6000', 37200, ['16–50 мм', 'боди · 2 аккумулятора']],
        ['DJI Osmo Mobile 4', 5700, ['с треногой', 'с чехлом']],
        ['Веб-камера Logitech C920', 4700, ['чёрная', 'с держателем']]
      ]
    },
    {
      category: 'Техника для дома',
      icon: '🔌',
      models: [
        ['Робот-пылесос Roborock E5', 14500, ['белый', 'чёрный']],
        ['Кофемашина De’Longhi Dedica', 15400, ['стальная', 'чёрная', 'красная']],
        ['Аэрогриль Xiaomi Smart Air Fryer', 7800, ['3,5 л', '4 л']],
        ['Роутер Keenetic Extra', 4400, ['KN-1713', 'KN-1711']],
        ['Принтер HP LaserJet P1102', 6800, ['с картриджем', 'с запасным картриджем']],
        ['Вертикальный пылесос Dreame V10', 10400, ['с насадками', 'со стойкой']]
      ]
    },
    {
      category: 'Аксессуары',
      icon: '⌨️',
      models: [
        ['Мышь Logitech G305', 3000, ['чёрная', 'белая', 'сиреневая']],
        ['Клавиатура Redragon K552', 3400, ['красные свитчи', 'синие свитчи']],
        ['SSD Samsung 870 EVO', 5200, ['500 ГБ', '1 ТБ']],
        ['Пауэрбанк Baseus', 2500, ['10 000 мА·ч', '20 000 мА·ч']],
        ['Док-станция Ugreen', 3800, ['6 портов', '9 портов']],
        ['Зарядка Anker Nano', 2200, ['30 Вт · белая', '45 Вт · чёрная']]
      ]
    }
  ];
  const sellers = ['Алина', 'Артём', 'Валерия', 'Глеб', 'Данил', 'Егор', 'Женя', 'Илья', 'Карина', 'Кирилл', 'Лена', 'Максим', 'Марат', 'Ника', 'Олег', 'Рита', 'Саша', 'Тимур', 'Яна'];
  const reasons = [
    'Обновил технику, эта теперь лежит без дела.',
    'Освобождаю место дома. Самовывоз вечером.',
    'Давно не пользуюсь, решил продать.',
    'Можно посмотреть при встрече.',
    'Переезжаю, на этой неделе удобно встретиться.',
    'Отдам из рук в руки, время обсудим в чате.'
  ];
  const clues = [
    ['При последнем использовании всё работало.', 'На вид аккуратная.', 'Проверял недавно, всё включается.'],
    ['Есть следы использования.', 'Корпус не идеальный, пользовались дома.', 'На фото есть мелкие царапины.'],
    ['Давно не проверял.', 'Нужно разобраться, что с ней.', 'Иногда ведёт себя странно.']
  ];
  const nearby = ['У метро', 'В центре', 'На юге города', 'За кольцевой', 'У вокзала', 'В спальном районе'];
  const conditionValue = [1, .84, .57];
  const pick = array => array[Math.floor(Math.random() * array.length)];
  const range = (min, max) => min + Math.random() * (max - min);
  const round = number => Math.round(number / 100) * 100;

  function generate(day) {
    const sellerPool = [...sellers];
    return groups.map((group, index) => {
      // Draw from alternating halves so a model cannot return on the next day.
      const offset = (day + index) % 2 * (group.models.length / 2);
      const modelIndex = offset + Math.floor(Math.random() * (group.models.length / 2));
      const [model, baseValue, variants] = group.models[modelIndex];
      const variant = pick(variants);
      const quality = Math.random();
      const condition = quality < .48 ? 0 : quality < .79 ? 1 : 2;
      const value = round(baseValue * range(.92, 1.12));
      const price = round(value * conditionValue[condition] * range(.72, 1.08));
      const floor = Math.min(price - 100, round(price * range(.82, .97)));
      const [seller] = sellerPool.splice(Math.floor(Math.random() * sellerPool.length), 1);
      return {
        id: 'm-' + day + '-' + index,
        name: model + ' · ' + variant,
        category: group.category,
        icon: group.icon,
        value,
        condition,
        price,
        floor,
        seller,
        description: pick(reasons) + ' ' + pick(clues[condition]) + ' ' + pick(nearby) + '.'
      };
    });
  }

  return { categories: groups.map(group => group.category), generate };
})();
