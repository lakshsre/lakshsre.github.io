// Beyond work (version 13): chess, a travel slideshow, badminton, collections, and the games he builds.
const { open, assert, scrollToEl, run } = require('./harness');
const count = (page) => page.$eval('#life .tv-count', (e) => e.textContent.trim());
const shownSlide = (page) => page.$$eval('#life .tv-slide', (ss) => ss.filter((s) => getComputedStyle(s).visibility !== 'hidden' && !s.hasAttribute('inert')).map((s) => s.querySelector('.tv-title').textContent.trim()));

run('beyond: chess, travel, badminton, collections and games, with sharper lines', async () => {
  const { page, errors } = await open({ width: 1440, height: 900 });
  const titles = await page.$$eval('#life h3', (hs) => hs.map((h) => h.textContent.trim()));
  assert(JSON.stringify(titles) === JSON.stringify(['Chess', 'Travel and adrenaline', 'Badminton', 'Collections', 'Building apps and games']), 'panels: ' + titles);
  const text = await page.$eval('#life', (s) => s.textContent.replace(/\s+/g, ' '));
  for (const k of ['Hampta Pass', '14,000 ft', 'Mauritius', 'Kickboxing', 'Thailand', 'Disneyland', 'Skiing', '2007', 'game nights', '1,800', 'Pokémon', 'watch', 'Google Forms', 'Under-14', 'Under-16'])
    assert(text.includes(k), 'mentions ' + k);
  assert(!(await page.$('#life .scene[data-scene="outdoors"]')), 'Outdoors renamed');
  assert(errors.length === 0, errors.join('\n'));
});

run('beyond: the travel slideshow moves on by itself, and Pause, Next and Previous work', async () => {
  const { page } = await open({ width: 1440, height: 900 });
  await scrollToEl(page, '#life .scene-travel', 0.2); await page.waitForTimeout(500);
  assert((await page.$$('#life .tv-slide')).length === 6, 'six slides');
  assert(await count(page) === '1 of 6', 'starts at 1: ' + (await count(page)));
  assert(JSON.stringify(await shownSlide(page)) === '["Hampta Pass"]', 'one slide shown: ' + (await shownSlide(page)));
  await page.mouse.move(5, 5); await page.waitForTimeout(6800);
  assert(await count(page) === '2 of 6', 'moved on by itself: ' + (await count(page)));
  await page.click('#life .tv-play'); await page.waitForTimeout(200);
  assert(/Play/.test(await page.$eval('#life .tv-play', (b) => b.getAttribute('aria-label'))), 'shows Play');
  await page.mouse.move(5, 5); await page.waitForTimeout(6800);
  assert(await count(page) === '2 of 6', 'stays while paused');
  await page.click('#life .tv-next'); await page.waitForTimeout(500);
  assert(await count(page) === '3 of 6', 'Next');
  await page.click('#life .tv-prev'); await page.click('#life .tv-prev'); await page.click('#life .tv-prev'); await page.waitForTimeout(500);
  assert(await count(page) === '6 of 6', 'Previous wraps round');
  assert(await page.$eval('#life .tv-slides', (e) => e.getAttribute('aria-live') === 'polite'), 'announces slides while paused');
  const hidden = await page.$$eval('#life .tv-slide', (ss) => ss.filter((s) => s.hasAttribute('inert')).length);
  assert(hidden === 5, 'other slides are inert: ' + hidden);
});

run('beyond: the slideshow waits while the pointer or keyboard focus is on it', async () => {
  const { page } = await open({ width: 1440, height: 900 });
  await scrollToEl(page, '#life .scene-travel', 0.2); await page.waitForTimeout(300);
  await page.hover('#life .tv-slides'); await page.waitForTimeout(7000);
  assert(await count(page) === '1 of 6', 'waits on hover');
  await page.mouse.move(5, 5); await page.focus('#life .tv-next'); await page.waitForTimeout(7000);
  assert(await count(page) === '1 of 6', 'waits while focused');
});

run('beyond: reduced motion keeps slides still until asked', async () => {
  const { page } = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  await scrollToEl(page, '#life .scene-travel', 0.2); await page.mouse.move(5, 5); await page.waitForTimeout(7000);
  assert(await count(page) === '1 of 6', 'no auto-advance');
  await page.click('#life .tv-next'); await page.waitForTimeout(200);
  assert(await count(page) === '2 of 6', 'Next still works');
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#life') && a.playState === 'running').length);
  assert(running === 0, 'nothing animates: ' + running);
});

run('beyond: animations run only on screen', async () => {
  const { page } = await open({ width: 1440, height: 900 });
  const states = () => page.evaluate(() => document.getAnimations().filter((a) => a.animationName && a.effect && a.effect.getComputedTiming().iterations === Infinity && a.effect.target && a.effect.target.closest && a.effect.target.closest('.scene')).map((a) => a.playState));
  let s = await states();
  assert(s.every((x) => x !== 'running'), 'paused off screen: ' + JSON.stringify(s.slice(0, 5)));
  await scrollToEl(page, '#life .scene-travel', 0.3); await page.waitForTimeout(1500);
  assert((await states()).some((x) => x === 'running'), 'run on screen');
});

run('beyond: the collection shows original card art, not copied images', async () => {
  const { page } = await open({ width: 1440, height: 900 });
  const r = await page.$eval('#life .scene-collect', (s) => ({ imgs: s.querySelectorAll('img').length, cards: s.querySelectorAll('.cc-card').length, back: !!s.querySelector('.cc-back') }));
  assert(r.imgs === 0 && r.cards >= 3 && r.back, JSON.stringify(r));
});

for (const w of [1100, 1280, 1440]) {
  run(`beyond: chess and the panels beside it end on one line at ${w}`, async () => {
    const { page } = await open({ width: w, height: 900 });
    await scrollToEl(page, '#life .chess', 0.1); await page.waitForTimeout(1800);
    const r = await page.evaluate(() => { const c = document.querySelector('#life .chess').getBoundingClientRect(); const p = document.querySelector('#life .scenes').getBoundingClientRect(); return [Math.round(c.top), Math.round(p.top), Math.round(c.bottom), Math.round(p.bottom)]; });
    assert(Math.abs(r[0] - r[1]) <= 1 && Math.abs(r[2] - r[3]) <= 1, 'edges: ' + r);
  });
}

run('beyond: phone layout fits, nothing sideways', async () => {
  const { page } = await open({ width: 390, height: 844 });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
  const over = await page.$$eval('#life *', (els) => els.filter((e) => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).visibility !== 'hidden' && !e.closest('svg') && (r.right > innerWidth + 1 || r.left < -1) && !e.closest('.arcade, .ppick'); }).length);
  assert(over === 0, 'elements outside the screen: ' + over);
});
