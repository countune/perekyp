'use strict';

const assert = require('node:assert/strict');
const { chromium, devices, webkit } = require('playwright');

const desktopKey = 'perekyp-career-v1';
const mobileKey = 'perekyp-mobile-career-v1';

async function run() {
  const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
  const browser = await engine.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    const context = await browser.newContext(devices['iPhone 13']);
    const desktop = await context.newPage();
    const mobile = await context.newPage();
    const base = new URL(process.env.GAME_URL || 'http://localhost:3000/');
    const errors = [];
    for (const page of [desktop, mobile]) {
      page.setDefaultTimeout(6000);
      page.on('pageerror', error => errors.push(error.message));
    }
    const read = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
    const tap = (page, selector) => page.locator(selector).first().tap();
    const tab = name => tap(mobile, `[data-tab="${name}"]`);

    await desktop.goto(base.href);
    await tap(desktop, '#next');
    const desktopCareer = await read(desktop, desktopKey);
    await mobile.goto(new URL('mobile/', base).href);
    assert.equal((await read(mobile, mobileKey)).day, 1);
    assert.equal(desktopCareer.day, 2);
    assert.equal((await read(mobile, mobileKey)).motion, false);
    await tap(mobile, '#next');
    await tap(mobile, '#next');
    assert.equal((await read(mobile, mobileKey)).day, 3);
    await mobile.reload();
    assert.equal((await read(mobile, mobileKey)).day, 3);
    assert.deepEqual(await read(desktop, desktopKey), desktopCareer);
    assert.equal(await desktop.locator('#stats span').first().textContent(), 'День 2');

    await tab('market');
    await mobile.selectOption('#sort', 'cheap');
    await tap(mobile, '[data-action=seller]');
    await tap(mobile, '[data-action=accept]');
    await tap(mobile, '.listing-form .primary');
    const price = mobile.locator('.listing-form input');
    await price.fill('12345');
    await mobile.evaluate(() => {
      window.priceBeforeReply = document.activeElement;
      state.stock[0].nextBuyerAt = Date.now();
      tick();
    });
    assert.equal(await price.inputValue(), '12345');
    assert.ok(await mobile.evaluate(() => document.activeElement === window.priceBeforeReply));
    await price.blur();
    await mobile.locator('[data-action=item-chat]').waitFor();
    await tap(mobile, '[data-action=item-chat]');
    await mobile.locator('#chat-form input').fill('Когда заберёшь?');
    await tap(mobile, '#chat-form button');
    await tap(mobile, '[data-action=accept]');
    assert.equal((await read(mobile, mobileKey)).sales, 1);
    assert.deepEqual(await read(desktop, desktopKey), desktopCareer);

    for (const [width, height] of [[320, 568], [390, 844], [430, 932], [844, 390]]) {
      await mobile.setViewportSize({ width, height });
      for (const section of ['desk', 'market', 'stock', 'chat', 'home', 'collection', 'history']) {
        await tab(section);
        assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          `Horizontal overflow in ${section} at ${width} × ${height}`);
      }
      const nav = await mobile.locator('.tabs').boundingBox();
      assert.ok(nav.y + nav.height <= height + 1);
    }
    assert.deepEqual(errors, []);
    console.log('Mobile and desktop save isolation, touch play, keyboard focus and phone layouts passed.');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
