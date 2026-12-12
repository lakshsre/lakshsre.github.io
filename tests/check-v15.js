// Version 15: section intros that use the row, an eye on More product work cards, game art that moves
// like the project demos, and The Herbalist's Errand in place of Minesweeper.
const { open, assert, scrollToEl, run } = require('./harness');

const box = (page, s) => page.$eval(s, (e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width }; });

run('v15: section intros sit beside the heading on wide screens and use the row', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    for (const id of ['projects', 'tools', 'life']) {
      const head = await box(page, `#${id} .section-head`), h = await box(page, `#${id} .section-head h2`), p = await box(page, `#${id} .section-head p`);
      assert(p.l > h.r, `${id}: intro to the right of the heading (${p.l} vs ${h.r})`);
      assert(p.r >= head.r - 4, `${id}: intro reaches the right edge (${p.r} vs ${head.r})`);
      const fs = await page.$eval(`#${id} .section-head p`, (e) => parseFloat(getComputedStyle(e).fontSize));
      assert(fs >= 16, `${id}: intro at least 16px (${fs})`);
    }
    const lines = await page.$eval('#life .section-head p', (e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)));
    assert(lines <= 2, 'Beyond work intro in two lines or fewer: ' + lines);
  } finally { await browser.close(); }
});

run('v15: section intros stack under the heading on phones', async () => {
  const { page, browser } = await open({ width: 390, height: 844 });
  try {
    for (const id of ['projects', 'tools', 'life']) {
      const h = await box(page, `#${id} .section-head h2`), p = await box(page, `#${id} .section-head p`);
      assert(p.t >= h.b - 1, `${id}: intro below the heading`);
      assert(p.r <= 390 - 15, `${id}: intro inside the gutter (${p.r})`);
    }
  } finally { await browser.close(); }
});

run('v15: More product work cards show an eye and "View deck" on hover and keyboard focus', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await scrollToEl(page, '.more-work', 0.3); await page.waitForTimeout(900);
    const card = '.more-work li:first-child a';
    assert(await page.$eval(card, (a) => !!a.querySelector('.mw-eye use[href="#i-eye"]') && !!document.getElementById('i-eye')), 'eye icon in the card');
    const eyeOp = () => page.$eval(card + ' .mw-eye', (e) => +getComputedStyle(e).opacity);
    assert(await eyeOp() < 0.1, 'eye hidden at rest');
    await page.hover(card); await page.waitForTimeout(500);
    assert(await eyeOp() > 0.9, 'eye shows on hover');
    assert(await page.$eval(card + ' .mw-eye', (e) => e.textContent.trim()) === 'View deck', 'says View deck');
    const ty = await page.$eval(card, (a) => new DOMMatrix(getComputedStyle(a).transform).m42);
    assert(ty < -1, 'card lifts on hover: ' + ty);
    await page.mouse.move(5, 5); await page.waitForTimeout(500);
    await page.focus('.more-work ul'); await page.keyboard.press('Tab'); await page.waitForTimeout(500);
    assert(await page.evaluate(() => document.activeElement.matches('.more-work li a')), 'Tab reaches a card');
    assert(await page.evaluate(() => +getComputedStyle(document.activeElement.querySelector('.mw-eye')).opacity) > 0.9, 'eye shows on keyboard focus');
    assert(await page.$eval(card + ' .mw-eye', (e) => e.getAttribute('aria-hidden') === 'true'), 'eye label hidden from screen readers');
    const name = await page.$eval(card + ' .mw-title', (e) => e.textContent);
    assert(/\(PDF, opens in a new tab\)/.test(name), 'card says it opens a PDF in a new tab: ' + name);
  } finally { await browser.close(); }
});

run('v15: under reduced motion the eye appears without movement', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  try {
    await scrollToEl(page, '.more-work', 0.3); await page.waitForTimeout(400);
    await page.hover('.more-work li:first-child a'); await page.waitForTimeout(300);
    const t = await page.$eval('.more-work li:first-child a', (a) => getComputedStyle(a).transform);
    assert(t === 'none' || new DOMMatrix(t).m42 === 0, 'no lift: ' + t);
    assert(await page.$eval('.more-work li:first-child .mw-eye', (e) => +getComputedStyle(e).opacity) > 0.9, 'eye still shows');
  } finally { await browser.close(); }
});

const still = (page) => page.evaluate(() => Object.fromEntries(Object.entries(window.Site.games || {}).map(([k, g]) => [k, +g.time().toFixed(2)])));

run("v15: The Herbalist's Errand replaces Minesweeper, marked as in progress", async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    const cabs = await page.$$eval('#card-games .cab', (cs) => cs.map((c) => c.querySelector('.cab-name').textContent.trim()));
    assert(JSON.stringify(cabs) === JSON.stringify(["The Herbalist's Errand", 'Space shooter', 'Snake']), 'games: ' + cabs);
    assert(await page.$eval('#card-games .cab:first-child .cab-play', (a) => a.getAttribute('href')) === 'herbalist/', 'Play opens the Unity build in this site');
    assert(await page.$eval('#card-games .cab:first-child .cab-tag', (t) => t.textContent.trim()) === 'In progress', 'marked in progress');
    assert(!(await page.$eval('#card-games', (c) => /minesweeper/i.test(c.innerHTML))), 'no Minesweeper left in the panel');
    assert(/Unity/.test(await page.textContent('#card-games .card-why')), 'the panel says it is a Unity game');
  } finally { await browser.close(); }
});

run('v15: game art is scripted like the project demos: plays on screen, pauses off screen, no CSS loops', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  try {
    const css = await page.evaluate(() => document.getAnimations().filter((a) => a.animationName && a.effect.target.closest && a.effect.target.closest('#card-games')).length);
    assert(css === 0, 'no CSS keyframe loops in the games panel: ' + css);
    const t0 = await still(page);
    assert(['herb', 'shooter', 'snake'].every((k) => k in t0), 'three scripted games: ' + JSON.stringify(t0));
    await page.waitForTimeout(700);
    assert(JSON.stringify(await still(page)) === JSON.stringify(t0), 'still while off screen');
    await scrollToEl(page, '#card-games', 0.3); await page.waitForTimeout(1500);
    const t1 = await still(page);
    assert(Object.keys(t1).every((k) => t1[k] > t0[k]), 'all play on screen: ' + JSON.stringify(t1));
    await scrollToEl(page, '.hero', 0); await page.waitForTimeout(600);
    const t2 = await still(page); await page.waitForTimeout(600);
    assert(JSON.stringify(await still(page)) === JSON.stringify(t2), 'pause again when scrolled away');
    assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  } finally { await browser.close(); }
});

run('v15: with reduced motion or motion off, each game shows its finished frame, still', async () => {
  for (const opts of [{ reducedMotion: 'reduce' }, { beforeGoto: (p) => p.addInitScript(() => localStorage.setItem('motion-off', '1')) }]) {
    const { page, browser } = await open({ width: 1440, height: 900 }, opts);
    try {
      await scrollToEl(page, '#card-games', 0.3); await page.waitForTimeout(800);
      const a = await still(page); await page.waitForTimeout(700);
      assert(JSON.stringify(await still(page)) === JSON.stringify(a), 'no movement: ' + JSON.stringify(a));
      assert(await page.$eval('#card-games .cab-count', (t) => t.textContent.trim()) === '3/3', 'Herbalist shows the herbs gathered');
      assert(await page.$eval('#card-games .cab-score', (t) => t.textContent.trim()) !== '0', 'shooter shows a score');
      assert(await page.$$eval('#card-games .cab-snake-cell', (c) => c.filter((r) => getComputedStyle(r).display !== 'none').length) > 6, 'snake has grown');
    } finally { await browser.close(); }
  }
});

// The Unity build needs a web server (it fetches its .wasm), so this check serves the site over http.
run("v15: The Herbalist's Errand loads in the site's game window, and Tab leaves it", async () => {
  const fs = require('fs'), path = require('path');
  if (!fs.existsSync(path.join(__dirname, '..', 'herbalist', 'index.html'))) throw new Error('herbalist build missing');
  const { spawn } = require('child_process'), { chromium } = require('playwright');
  const port = 8700 + Math.floor(Math.random() * 200);
  const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    await new Promise((r) => setTimeout(r, 800));
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route(/fonts\.g|googletagmanager|cdn\.jsdelivr/, (r) => r.fulfill({ status: 200, body: '' }));
    await page.goto(`http://127.0.0.1:${port}/index.html`);
    await page.evaluate(() => document.querySelector('#card-games').scrollIntoView());
    await page.click('.cab-play[href="herbalist/"]');
    const d = await page.evaluate(() => ({ open: document.querySelector('.arcade-dialog').open, src: document.querySelector('.arcade-dialog iframe').getAttribute('src'), title: document.querySelector('.arcade-title').textContent }));
    assert(d.open && d.src === 'herbalist/index.html?embed=1' && d.title === "The Herbalist's Errand", 'dialog opens the game: ' + JSON.stringify(d));
    const frame = page.frameLocator('.arcade-dialog iframe');
    await frame.locator('#cover.is-done').waitFor({ state: 'attached', timeout: 120000 });
    const size = await frame.locator('#unity-canvas').evaluate((c) => [c.width, c.height]);
    assert(size[0] > 300 && size[1] > 200, 'the game draws at the frame size: ' + size);
    assert(await frame.locator('#unity-canvas').evaluate((c) => document.activeElement === c), 'the game has focus once loaded');
    await page.keyboard.press('Tab'); await page.waitForTimeout(200);
    assert(await page.evaluate(() => document.activeElement !== document.querySelector('.arcade-dialog iframe')), 'Tab moves focus out of the game');
    await page.click('.arcade-close');
    assert(errors.length === 0, 'no page errors: ' + errors.join(' | '));
  } finally { await browser.close(); srv.kill(); }
});
