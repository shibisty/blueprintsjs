// Headless Chrome check of the UMD build through examples/index.html: npm run e2e
// (after `npm run build`; Chrome path: CHROME=…, default /usr/bin/google-chrome)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';

const root = normalize(join(import.meta.dirname, '..'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.cjs': 'text/javascript' };
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  try {
    const file = normalize(join(root, path === '/' ? '/examples/index.html' : path));
    if (!file.startsWith(root)) throw new Error('outside');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(0);

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const results = [];
const check = (name, ok, extra = '') => {
  results.push(ok);
  console.log(`${ok ? '✓' : '✗'} ${name}${extra ? ` — ${extra}` : ''}`);
};
const shots = process.env.SHOTS || '';
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);

  check('UMD global', await page.evaluate(() => typeof window.Blueprints?.GraphEditor === 'function' && window.Blueprints.VERSION));
  check('generated code shown', (await page.locator('#code').textContent()).includes('__bp_delegate'));

  // run → popup works; stop → listeners gone
  await page.click('#run');
  await page.click('.js-popup-open');
  check('popup opens', await page.locator('#popup').evaluate((e) => e.classList.contains('is-open')));
  await page.click('.js-popup-close');
  check('popup closes', !(await page.locator('#popup').evaluate((e) => e.classList.contains('is-open'))));
  await page.click('#run');
  await page.click('.js-popup-open');
  check('stopped: no reaction', !(await page.locator('#popup').evaluate((e) => e.classList.contains('is-open'))));

  // full-window editor in Russian
  await page.selectOption('#lang', 'ru');
  await page.click('#edit');
  await page.waitForSelector('.bpe');
  const box = await page.locator('.bpe').boundingBox();
  check('editor covers the window', box.width === 1280 && box.height === 800);
  check('nodes rendered', (await page.locator('.bpe-node').count()) === 4);
  check('Russian UI', (await page.locator('.bpe-top').textContent()).includes('Готово'));
  if (shots) await page.screenshot({ path: join(shots, 'editor.png') });

  // edit: rename, close; the change reaches the page
  await page.fill('.bpe-name', 'Popup 2');
  await page.locator('.bpe-name').press('Enter');
  await page.keyboard.press('Escape');
  await page.click('.bpe-tbtn.is-primary');
  check('editor closed', (await page.locator('.bpe').count()) === 0);
  check('change saved', await page.evaluate(() => JSON.parse(localStorage.getItem('blueprintsjs-demo')).name === 'Popup 2'));

  // editor inside a panel (embedded: true)
  await page.click('#edit-panel');
  await page.waitForSelector('#panel > .bpe');
  const p = await page.locator('#panel').boundingBox();
  const e = await page.locator('#panel > .bpe').boundingBox();
  check('editor fits the panel', Math.abs(e.x - p.x) < 2 && Math.abs(e.width - p.width) < 3 && Math.abs(e.height - p.height) < 3, `${e.width}×${e.height} in ${p.width}×${p.height}`);
  await page.waitForTimeout(100);
  check('panel: nodes rendered', (await page.locator('#panel .bpe-node').count()) === 4);
  await page.locator('#panel .bpe-canvas').click({ position: { x: 20, y: 20 } });
  await page.keyboard.press('f');
  await page.waitForTimeout(50);
  const inside = await page.evaluate(() => {
    const c = document.querySelector('#panel .bpe-canvas').getBoundingClientRect();
    return [...document.querySelectorAll('#panel .bpe-node')].every((n) => {
      const r = n.getBoundingClientRect();
      return r.left >= c.left && r.right <= c.right && r.top >= c.top && r.bottom <= c.bottom;
    });
  });
  check('panel: F fits every block into the canvas', inside);
  if (shots) await page.screenshot({ path: join(shots, 'panel.png') });

  await page.click('#panel .bpe-tbtn.is-primary');
  check('no page errors', errors.length === 0, errors.join('; '));
} finally {
  await browser.close();
  server.close();
}
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} passed`);
process.exit(ok === results.length ? 0 : 1);
