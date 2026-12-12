// Projects: built myself, more product work, and the demo layout. The stage itself is checked in check-projects.js.
const fs = require('fs'), path = require('path');
const { open, assert, scrollToEl, run, ROOT } = require('./harness');

const FEATURED = ['LearnSphere', 'The Second Plate', 'MoveMate', 'WanderWise'];
const playing = (page) => page.$$eval('#projects .demo[data-playing="true"]', (els) => els.map((e) => e.dataset.demo));

run('projects: built myself and more product work', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  const cards = await page.$$eval('#projects .built > .card > h4', (h) => h.map((e) => e.textContent.trim()));
  assert(JSON.stringify(cards) === JSON.stringify(['Coffee-chat tracker', 'This website', 'Games']), 'built cards: ' + cards);
  assert((await page.$$('#card-games .cab-play')).length === 3, 'three Play links on the Games card');
  const more = await page.$$eval('.more-work li', (ls) => ls.map((l) => ({ img: (l.querySelector('img') || {}).getAttribute && l.querySelector('img').getAttribute('src'), pdf: l.querySelector('a').getAttribute('href') })));
  assert(more.length === 6, 'six more decks: ' + more.length);
  more.forEach((m) => { assert(m.img && fs.existsSync(path.join(ROOT, m.img)) && fs.statSync(path.join(ROOT, m.img)).size < 60000, 'cover ' + m.img); assert(fs.existsSync(path.join(ROOT, m.pdf)), 'pdf ' + m.pdf); });
  await scrollToEl(page, '.more-work', 0.3); await page.waitForTimeout(300);
  const x0 = await page.$eval('.more-work ul', (u) => u.scrollLeft);
  await page.click('.more-work .mw-next'); await page.waitForTimeout(700);
  const x1 = await page.$eval('.more-work ul', (u) => u.scrollLeft);
  assert(x1 > x0, 'Next scrolls the row');
  await page.click('.more-work .mw-prev'); await page.waitForTimeout(700);
  assert(await page.$eval('.more-work ul', (u) => u.scrollLeft) < x1, 'Previous scrolls back');
  await page.focus('.more-work ul'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(700);
  assert(await page.$eval('.more-work ul', (u) => u.scrollLeft) > 0, 'ArrowRight scrolls when focused');
  await browser.close();
});

run('projects: more product work titles line up across cards', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  await scrollToEl(page, '.more-work', 0.1); await page.waitForTimeout(400);
  const tops = await page.$$eval('.more-work .mw-title', (ts) => ts.map((t) => Math.round(t.getBoundingClientRect().top)));
  assert(new Set(tops).size === 1, 'title tops: ' + JSON.stringify(tops));
  await browser.close();
});

run('projects: side-by-side demo columns start at the same line', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  for (const [d, slug] of [['plate', 'second-plate'], ['move', 'movemate'], ['wander', 'wanderwise']]) {
    await page.evaluate((s) => window.Site.projects.select(s), slug); await page.waitForTimeout(100);
    const tops = await page.$$eval(`.demo-${d} .col-h`, (hs) => hs.map((h) => Math.round(h.getBoundingClientRect().top)));
    assert(tops.length === 2 && Math.abs(tops[0] - tops[1]) <= 3, d + ' column headings: ' + JSON.stringify(tops));
  }
  await browser.close();
});
