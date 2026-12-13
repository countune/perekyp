'use strict';

const assert = require('node:assert/strict');
const { chromium, devices, webkit } = require('playwright');

async function run() {
  const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
  const browser = await engine.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    const context = await browser.newContext(devices['iPhone 13']);
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const base = new URL(process.env.GAME_URL || 'http://localhost:3198/');
    await page.goto(new URL('mobile/', base).href);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    assert.match(await page.locator('#stats').innerText(), /День 1/);

    const manifest = await page.evaluate(async () => (await fetch('manifest.webmanifest')).json());
    assert.equal(manifest.display, 'standalone');
    for (const icon of manifest.icons) {
      assert.ok((await page.request.get(new URL(icon.src, page.url()).href)).ok());
    }

    await context.setOffline(true);
    await page.reload();
    await page.locator('#next').tap();
    assert.match(await page.locator('#stats').innerText(), /День 2/);
    await page.locator('[data-tab=market]').tap();
    assert.ok(await page.locator('.market .tile').count() > 0);
    await page.reload();
    assert.match(await page.locator('#stats').innerText(), /День 2/);
    assert.deepEqual(errors, []);
    console.log('Mobile install metadata, offline play and saved progress verified.');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
