const { open, assert, scrollToEl, run } = require('./harness');

const anims = (page, sel) => page.evaluate((sel) => document.getAnimations()
  .filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest(sel))
  .map((a) => ({ name: a.animationName, state: a.playState, cls: a.effect.target.getAttribute('class') })), sel);

run('scenes: rackets, diver and hiker', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    assert(await page.$$eval('[data-scene="badminton"] .sc-racket', (r) => r.length) === 2, 'two rackets');
    assert(await page.$('[data-scene="outdoors"] .sc-diver-body'), 'a scuba diver');
    assert(await page.$('[data-scene="outdoors"] .sc-hiker'), 'a hiker');
    let a = await anims(page, '.scene');
    assert(a.length && a.every((x) => x.state === 'paused'), 'paused off screen');
    await scrollToEl(page, '[data-scene="badminton"]', 0.3); await page.waitForTimeout(1800);
    a = await anims(page, '[data-scene="badminton"]');
    assert(a.filter((x) => /sc-racket/.test(x.cls) && x.state === 'running').length === 2, 'both rackets swing: ' + JSON.stringify(a));
    assert(a.some((x) => x.name === 'sc-flip' && x.state === 'running'), 'shuttle flips to fly cork-first');
    await scrollToEl(page, '[data-scene="outdoors"]', 0.3); await page.waitForTimeout(1500);
    const t = await anims(page, '[data-scene="outdoors"]');
    assert(t.some((x) => x.name === 'sc-hike' && x.state === 'running'), 'hiker walks the trail');
    await scrollToEl(page, '[data-scene="outdoors"]', 0.3); await page.waitForTimeout(1500);
    const s = await anims(page, '[data-scene="outdoors"]');
    assert(s.some((x) => x.name === 'sc-swim' && x.state === 'running'), 'diver swims');
  } finally { await browser.close(); }
});

run('scenes: reduced motion shows the hiker at the summit, nothing moving', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  try {
    await scrollToEl(page, '[data-scene="outdoors"]', 0.3); await page.waitForTimeout(800);
    const r = await page.$eval('[data-scene="outdoors"] .sc-hiker', (h) => { const b = h.getBBox(), m = h.getCTM(); return { x: m.e + b.x + b.width / 2 }; });
    assert(r.x > 105, 'hiker near the summit (x ' + r.x.toFixed(1) + ')');
    const running = await anims(page, '.scene');
    assert(running.every((x) => x.state !== 'running'), 'nothing runs');
  } finally { await browser.close(); }
});
