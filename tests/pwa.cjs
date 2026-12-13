'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { resolve } = require('node:path');
const { chromium, devices, webkit } = require('playwright');

async function run() {
  const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
  const browser = await engine.launch({ executablePath: process.env.CHROMIUM || undefined });
  const server = spawn('python', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1',
    '--directory', resolve(__dirname, '../dist-mobile')], { stdio: ['ignore', 'pipe', 'inherit'] });
  try {
    const [ready] = await once(server.stdout, 'data');
    const port = ready.toString().match(/port (\d+)/)?.[1];
    assert.ok(port, 'Test server must announce its port');
    const mobileURL = new URL('http://127.0.0.1:' + port + '/mobile/');
    const context = await browser.newContext(devices['iPhone 13']);
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(mobileURL.href);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    assert.match(await page.locator('#stats').innerText(), /День 1/);

    const manifest = await page.evaluate(async () => (await fetch('manifest.webmanifest')).json());
    assert.equal(manifest.display, 'standalone');
    for (const icon of manifest.icons) {
      assert.ok((await page.request.get(new URL(icon.src, page.url()).href)).ok());
    }

    const serverClosed = once(server, 'exit');
    server.kill();
    await serverClosed;
    await page.goto(mobileURL.href);
    await page.locator('#next').tap();
    assert.match(await page.locator('#stats').innerText(), /День 2/);
    await page.locator('[data-tab=market]').tap();
    assert.ok(await page.locator('.market .tile').count() > 0);
    await page.goto(mobileURL.href);
    assert.match(await page.locator('#stats').innerText(), /День 2/);
    assert.deepEqual(errors, []);
    console.log('Mobile install metadata, offline play and saved progress verified.');
  } finally {
    server.kill();
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
