// Shared helpers for the site checks. Run checks with: node tests/check-<name>.js
// Uses the Playwright Chromium pre-installed in the build workspace.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PAGE = 'file://' + path.join(ROOT, 'index.html');
const DEVICON = process.env.DEVICON || '/tmp/claude-0/s/969887327380/scratchpad/devicon/package/icons';
const FONTS = process.env.FONTSOURCE || '/tmp/claude-0/s/969887327380/scratchpad/mapgen/node_modules/@fontsource';

function fontCss() {
  const faces = [
    ['Familjen Grotesk', 400, 'familjen-grotesk/files/familjen-grotesk-latin-400-normal.woff2'],
    ['Familjen Grotesk', 500, 'familjen-grotesk/files/familjen-grotesk-latin-500-normal.woff2'],
    ['Familjen Grotesk', 700, 'familjen-grotesk/files/familjen-grotesk-latin-700-normal.woff2'],
    ['Bricolage Grotesque', 700, 'bricolage-grotesque/files/bricolage-grotesque-latin-700-normal.woff2'],
    ['Bricolage Grotesque', 800, 'bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2'],
  ];
  return faces.map(([f, w, p]) => {
    const file = path.join(FONTS, p);
    if (!fs.existsSync(file)) return '';
    return `@font-face{font-family:"${f}";font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(file).toString('base64')}) format("woff2");}`;
  }).join('');
}

const { AsyncLocalStorage } = require('async_hooks');
const opened = new AsyncLocalStorage(); // browsers opened inside a run(), closed by it even when a check fails

async function open(viewport = { width: 1440, height: 900 }, opts = {}) {
  const browser = await chromium.launch();
  const mine = opened.getStore(); if (mine) mine.add(browser);
  const context = await browser.newContext({
    viewport,
    reducedMotion: opts.reducedMotion || 'no-preference',
    javaScriptEnabled: opts.javaScriptEnabled !== false,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/fonts\.g|ERR_FAILED|net::/.test(m.text())) errors.push('console: ' + m.text());
  });
  const css = fontCss();
  await page.route('**/fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: css }));
  if (opts.blockCdn) await page.route('**/cdn.jsdelivr.net/**', (r) => r.abort());
  else await page.route('**/cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/icons/**', (r) => {
    // The build workspace cannot reach jsDelivr; serve the same Devicon release from its npm package.
    const file = path.join(DEVICON, r.request().url().split('/icons/')[1]);
    if (fs.existsSync(file)) r.fulfill({ status: 200, contentType: 'image/svg+xml', body: fs.readFileSync(file) });
    else r.fulfill({ status: 404, body: '' });
  });
  if (opts.beforeGoto) await opts.beforeGoto(page);
  await page.goto(PAGE + (opts.hash || ''));
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.waitForTimeout(opts.settle || 400);
  return { page, browser, errors };
}

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERTION FAILED: ' + msg);
}

// Scroll so the element's top sits at the given fraction of the viewport height.
async function scrollToEl(page, selector, frac = 0.5) {
  await page.evaluate(([s, f]) => {
    const el = document.querySelector(s);
    const r = el.getBoundingClientRect();
    window.scrollTo(0, window.scrollY + r.top - innerHeight * f);
  }, [selector, frac]);
}

// Run a list of named async checks; print OK or the first failure, exit non-zero on failure.
async function run(name, fn) {
  const mine = new Set();
  try {
    await opened.run(mine, fn);
    console.log(name + ': OK');
  } catch (e) {
    console.log(name + ': FAIL\n' + (e && e.stack || e));
    process.exitCode = 1;
  } finally {
    for (const b of mine) await b.close().catch(() => {});
  }
}

module.exports = { open, assert, scrollToEl, run, ROOT, PAGE };
