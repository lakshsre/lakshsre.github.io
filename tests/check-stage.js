// Projects as rows (version 10): four featured projects with their demos, three things built, more product work.
const fs = require('fs'), path = require('path');
const { open, assert, scrollToEl, run, ROOT } = require('./harness');

const FEATURED = ['LearnSphere', 'The Second Plate', 'MoveMate', 'WanderWise'];
const playing = (page) => page.$$eval('#projects .demo[data-playing="true"]', (els) => els.map((e) => e.dataset.demo));

run('projects: four rows with why, facts and deck, sides alternating', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  const rows = await page.$$eval('#projects .proj', (rs) => rs.map((r) => ({
    name: r.querySelector('h3').textContent.trim(), why: (r.querySelector('.why') || {}).textContent || '',
    facts: [...r.querySelectorAll('.facts dt')].map((d) => d.textContent.trim()),
    deck: (r.querySelector('a.deck') || { getAttribute: () => null }).getAttribute('href'),
    target: (r.querySelector('a.deck') || { getAttribute: () => null }).getAttribute('target'),
    mediaLeft: r.querySelector('.proj-media').getBoundingClientRect().left < r.querySelector('.proj-text').getBoundingClientRect().left,
  })));
  assert(JSON.stringify(rows.map((r) => r.name)) === JSON.stringify(FEATURED), 'rows: ' + rows.map((r) => r.name));
  rows.forEach((r, i) => {
    assert(r.why.length > 20, r.name + ' why');
    assert(JSON.stringify(r.facts) === JSON.stringify(['Problem', 'What I did', 'Result']), r.name + ' facts');
    assert(r.deck && fs.existsSync(path.join(ROOT, r.deck)) && r.target === '_blank', r.name + ' deck ' + r.deck);
    assert(r.mediaLeft === (i % 2 === 0), `${r.name}: preview on the ${r.mediaLeft ? 'left' : 'right'}`);
  });
  const text = await page.$eval('#projects', (s) => s.innerText);
  assert(!/ICPM|course|Certificate/i.test(text), 'no course mention in Projects');
  assert(/Won 1st place among 20 teams in a product competition\./.test(text), 'LearnSphere result');
  assert(/two aspiring product managers/.test(text), 'WanderWise credit');
  assert(!(await page.$('#projects [role="tablist"]')), 'no tabs');
  assert(errors.length === 0, errors.join('\n'));
  await browser.close();
});

run('projects: a row plays its demo only while on screen, one at a time', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  await page.evaluate(() => document.querySelector('.proj[data-demo="plate"]').scrollIntoView({ block: 'center' })); await page.waitForTimeout(700);
  let p = await playing(page);
  assert(p.length === 1 && p[0] === 'plate', 'Second Plate plays: ' + JSON.stringify(p));
  await page.evaluate(() => document.querySelector('.proj[data-demo="wander"]').scrollIntoView({ block: 'center' })); await page.waitForTimeout(700);
  p = await playing(page);
  assert(p.length === 1 && p[0] === 'wander', 'WanderWise plays: ' + JSON.stringify(p));
  await page.evaluate(() => document.getElementById('contact').scrollIntoView()); await page.waitForTimeout(700);
  assert((await playing(page)).length === 0, 'nothing plays off screen');
  await browser.close();
});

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

run('projects: phone layout, preview first, nothing sideways', async () => {
  const { page, browser } = await open({ width: 390, height: 844 });
  const r = await page.$$eval('#projects .proj', (rs) => rs.map((row) => row.querySelector('.proj-media').getBoundingClientRect().top < row.querySelector('.proj-text').getBoundingClientRect().top));
  assert(r.every(Boolean), 'preview above the text on phones');
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
  await browser.close();
});

run('projects: reduced motion shows finished frames, nothing plays', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  await page.evaluate(() => document.querySelector('.proj[data-demo="move"]').scrollIntoView({ block: 'center' })); await page.waitForTimeout(600);
  assert((await playing(page)).length === 0, 'nothing plays under reduced motion');
  assert(await page.$eval('.proj[data-demo="move"] .move-streak', (e) => getComputedStyle(e).opacity === '1'), 'final frame shown');
  await browser.close();
});

run('projects: the row most on screen plays, even when the next row peeks in', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  await scrollToEl(page, '#proj-plate', 0.1); await page.waitForTimeout(2500);
  const p = await playing(page);
  assert(p.length === 1 && p[0] === 'plate', 'fully visible Second Plate plays: ' + JSON.stringify(p));
  const op = await page.$eval('#proj-plate .plate-card', (c) => +getComputedStyle(c).opacity);
  assert(op > 0.9, 'listing card shows: opacity ' + op);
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
  for (const d of ['plate', 'move', 'wander']) {
    const tops = await page.$$eval(`.demo-${d} .col-h`, (hs) => hs.map((h) => Math.round(h.getBoundingClientRect().top)));
    assert(tops.length === 2 && Math.abs(tops[0] - tops[1]) <= 3, d + ' column headings: ' + JSON.stringify(tops));
  }
  await browser.close();
});
