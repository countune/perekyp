'use strict';

// Run in a new browser profile. These checks never touch the player's saved career.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(5000);
    const action = (name, id) => page.locator(`[data-action="${name}"]` + (id ? `[data-id="${id}"]` : '')).first().click();
    const tab = name => page.click(`[data-tab="${name}"]`);
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('perekyp-career-v1')));
    await page.goto(process.env.GAME_URL || 'http://localhost:3000/');
    assert.equal((await saved()).cash, 28000);

    // Check an older save with known inventory, equipment prices and no new fields.
    await page.evaluate(() => {
      const fixture = JSON.parse(localStorage.getItem('perekyp-career-v1'));
      delete fixture.collection;
      delete fixture.upgrades;
      fixture.day = 9;
      Object.assign(fixture.market[0], { price: 7000, condition: 0, value: 10000 });
      Object.assign(fixture.market[1], { price: 2000, condition: 1 });
      localStorage.setItem('perekyp-career-v1', JSON.stringify(fixture));
    });
    await page.reload();
    assert.equal((await saved()).day, 9);
    await tab('home');
    await action('upgrade', 'tester');
    await action('upgrade', 'shelf');
    await action('upgrade', 'lamp');
    await action('move', 'room');
    await action('weather', 'snow');
    await page.reload();
    assert.equal((await saved()).home, 'room');
    assert.equal(await page.locator('.snow b').count(), 27);
    assert.equal(await page.evaluate(() => capacity()), 11);

    await tab('market');
    await action('check', 'm-1-0');
    assert.equal(await page.locator('.report dl>div').count(), 13);
    await page.click('#modal [data-action=seller]');
    await action('accept');
    await action('photos');
    assert.equal((await saved()).stock[0].cost, 7100);
    await tab('market');
    await action('seller', 'm-1-1');
    await action('accept');
    const stock = (await saved()).stock;
    const phone = stock[1];
    await action('plan', phone.id);
    await page.click('#modal [data-factor="1.17"]');
    assert.equal(await page.evaluate(() => document.activeElement.form.dataset.item), phone.id);
    await page.click(`[data-item="${phone.id}"] .primary`);
    const listing = (await saved()).stock[1];
    assert.ok(listing.nextBuyerAt - listing.listedAt >= 15000);
    assert.ok(listing.nextBuyerAt - listing.listedAt <= 25000);
    assert.ok(!(await saved()).threads.some(t => t.type === 'buyer'));
    const price = page.locator(`[data-item="${phone.id}"] input`);
    await price.fill('12345');
    await page.evaluate(() => {
      state.stock[1].nextBuyerAt = Date.now();
      tick();
    });
    assert.equal(await price.inputValue(), '12345');
    await page.click('#next');
    await action('item-chat', phone.id);
    assert.ok(await page.evaluate(() => offers(state.stock[1].id).length >= 3 &&
      activeThread === offers(state.stock[1].id)[0].id));
    const input = page.locator('#chat-form input');
    await input.fill('Привет!');
    await page.evaluate(() => {
      state.stock[1].nextBuyerAt = Date.now();
      tick();
    });
    assert.equal(await input.inputValue(), 'Привет!');
    for (let i = 0; i < 3; i++) {
      await input.fill('Могу за 99 000 ₽');
      await input.press('Enter');
    }
    const buyer = await page.evaluate(() => state.threads.find(t => t.id === activeThread));
    assert.equal(buyer.priceRaises, 2);
    await action('accept');
    const sale = await saved();
    assert.equal(sale.profit, buyer.offer - phone.cost);
    assert.equal(sale.sales, 1);
    assert.ok(sale.collection[phone.name.split(' · ')[0]]);
    await tab('desk');
    await action('work');
    await page.keyboard.press('Escape');
    assert.equal((await saved()).workDay, 0);
    await action('work');
    for (let i = 0; i < 3; i++) {
      await page.waitForSelector('.shift-stop:not([aria-disabled])');
      await page.click('.shift-stop');
    }
    await page.waitForSelector('#shift', { state: 'hidden' });
    assert.equal((await saved()).workDay, sale.day);
    assert.ok(await page.isDisabled('[data-action=work]'));

    const tiers = await page.evaluate(() => Array.from({length: 12}, (_, i) =>
      Market.generate(i + 1)).flat().map(i => i.rarity));
    for (const tier of ['legendary', 'exotic', 'secret']) assert.ok(tiers.includes(tier));

    await tab('market');
    await page.evaluate(() => {
      Math.random = () => 0;
      state.batch = 13;
      state.market = Market.generate(13);
      render();
    });
    const beforeSearch = await saved();
    await page.selectOption('#category', 'Аудио');
    await action('find-secret');
    const afterSearch = await saved();
    assert.equal(afterSearch.batch, 24);
    assert.equal(afterSearch.day, beforeSearch.day);
    assert.equal(afterSearch.cash, beforeSearch.cash);
    assert.deepEqual(afterSearch.market.slice(0, beforeSearch.market.length), beforeSearch.market);
    assert.equal(await page.inputValue('#category'), '');
    assert.equal(await page.inputValue('#rarity'), 'secret');
    assert.equal(await page.locator('.market .tile[data-rarity="secret"]').count(), 1);
    await action('reset-filter');

    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      for (const section of ['desk','market','chat','stock','collection','home','history']) {
        await tab(section);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          `Overflow in ${section} at ${width}px`);
      }
    }
    assert.deepEqual(errors, []);
    console.log('Career, sales, upgrades, shift, rarity and layout checks passed.');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
