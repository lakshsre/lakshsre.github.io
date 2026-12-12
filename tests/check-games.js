const { open, assert, scrollToEl, run } = require('./harness');

const GAMES = ['space-shooter', 'snake']; // hosted in their own repositories; The Herbalist's Errand lives in this site at herbalist/
// The Games card points at the live games; in tests those addresses are served from the local copies.
const path = require('path'), fs = require('fs');
async function local(page) {
  await page.route('https://lakshsre.github.io/**', (route) => {
    const u = new URL(route.request().url()), f = path.join(__dirname, '..', 'games', u.pathname.replace(/\/$/, '/index.html'));
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'missing' });
    const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(f)] || 'text/plain';
    route.fulfill({ status: 200, contentType: type, body: fs.readFileSync(f) });
  });
}
async function gamesTab(page) {
  await local(page);
  await scrollToEl(page, '#card-games', 0.2); await page.waitForTimeout(300);
}

run('games: the Games card offers three playable games with their code', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  try {
    assert((await page.textContent('#card-games h3')).trim() === 'Building apps and games', 'panel title');
    assert(await page.$eval('#card-games', (c) => !!c.closest('#life')), 'games live under Beyond work');
    await gamesTab(page);
    const cabs = await page.$$eval('#card-games .cab', (cs) => cs.map((c) => ({ name: c.querySelector('.cab-name').textContent.trim(), href: c.querySelector('.cab-play').getAttribute('href') })));
    assert(JSON.stringify(cabs.map((c) => c.href)) === JSON.stringify(['herbalist/'].concat(GAMES.map((g) => 'https://lakshsre.github.io/' + g + '/'))), 'Play links: ' + JSON.stringify(cabs));
    const repos = await page.$$eval('#card-games .repo-links a', (as) => as.map((a) => a.href));
    assert(GAMES.every((g) => repos.includes('https://github.com/lakshsre/' + g)), 'links to each repository: ' + repos.join(' '));
    assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  } finally { await browser.close(); }
});

run('games: Play opens the game in a dialog; Escape closes it and focus returns', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  try {
    await gamesTab(page);
    await page.click('.cab-play[href="https://lakshsre.github.io/snake/"]');
    await page.waitForTimeout(800);
    const d = await page.evaluate(() => { const dl = document.querySelector('.arcade-dialog'); const f = dl && dl.querySelector('iframe'); return { open: !!dl && dl.open, src: f && f.getAttribute('src'), title: dl && dl.querySelector('.arcade-title').textContent }; });
    assert(d.open && d.src === 'https://lakshsre.github.io/snake/index.html?embed=1' && /Snake/.test(d.title), 'dialog shows Snake: ' + JSON.stringify(d));
    const frame = page.frames().find((f) => f.url().includes('/snake/'));
    assert(frame && await frame.$('canvas.lcd'), 'the game loaded inside the dialog');
    assert(await page.evaluate(() => getComputedStyle(document.documentElement).overflow === 'hidden'), 'the page behind does not scroll');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    const after = await page.evaluate(() => ({ open: document.querySelector('.arcade-dialog').open, src: document.querySelector('.arcade-dialog iframe').getAttribute('src'), focus: document.activeElement.getAttribute('href') }));
    assert(!after.open && (after.src === null || after.src === 'about:blank'), 'closed and the game stopped: ' + JSON.stringify(after));
    assert(after.focus === 'https://lakshsre.github.io/snake/', 'focus back on the Play button: ' + after.focus);
    assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  } finally { await browser.close(); }
});

run('games: on a phone the dialog fills the screen', async () => {
  const { page, browser } = await open({ width: 390, height: 844 });
  try {
    await gamesTab(page);
    const w = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, vw: innerWidth }));
    assert(w.doc <= w.vw, 'no sideways scroll on the Games tab');
    await page.click('.cab-play[href="https://lakshsre.github.io/space-shooter/"]'); await page.waitForTimeout(600);
    const r = await page.$eval('.arcade-dialog', (dl) => { const b = dl.getBoundingClientRect(); return { w: b.width, h: b.height, vw: innerWidth, vh: innerHeight }; });
    assert(r.w >= r.vw - 1 && r.h >= r.vh - 1, 'dialog fills the phone screen: ' + JSON.stringify(r));
    await page.click('.arcade-close'); await page.waitForTimeout(200);
    assert(!(await page.$eval('.arcade-dialog', (dl) => dl.open)), 'Close button closes');
  } finally { await browser.close(); }
});

run('games: without JavaScript, Play is a plain link to the game', async () => {
  const { page, browser } = await open({ width: 1280, height: 800 }, { javaScriptEnabled: false });
  try {
    const hrefs = await page.$$eval('#card-games .cab-play', (as) => as.map((a) => a.getAttribute('href')));
    assert(hrefs.length === 3, 'three links without JavaScript');
  } finally { await browser.close(); }
});

run('games: every game is fully visible in its card on a phone', async () => {
  const { page, browser } = await open({ width: 390, height: 844 });
  try {
    await gamesTab(page);
    const r = await page.evaluate(() => {
      const scr = document.querySelector('#card-games').getBoundingClientRect();
      return [...document.querySelectorAll('#card-games .cab')].map((c) => { const b = c.getBoundingClientRect(); return b.top >= scr.top - 1 && b.bottom <= scr.bottom + 1; });
    });
    assert(r.every(Boolean), 'all three cabinets inside the card: ' + JSON.stringify(r));
  } finally { await browser.close(); }
});
