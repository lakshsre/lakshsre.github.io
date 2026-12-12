const { open, assert, scrollToEl, run } = require('./harness');

run('beyond: chess plus three richer panels: outdoors, badminton, collections', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  try {
    const scenes = await page.$$eval('#life .scene', (ss) => ss.map((s) => ({ id: s.dataset.scene, title: s.querySelector('.scene-title').textContent.trim(), text: s.querySelector('figcaption').textContent.replace(/\s+/g, ' ') })));
    assert(JSON.stringify(scenes.map((s) => s.id)) === '["outdoors","badminton","collect"]', 'panels: ' + JSON.stringify(scenes.map((s) => s.id)));
    const [out, bad, col] = scenes;
    for (const k of ['Hampta Pass', '14,000 ft', 'Himalayas', 'Mauritius', 'kickboxing in Thailand', 'ski']) assert(out.text.includes(k), 'outdoors mentions ' + k);
    for (const k of ['2007', 'stress buster']) assert(bad.text.includes(k), 'badminton mentions ' + k);
    for (const k of ['1,800+', 'Pokémon', 'watch']) assert(col.text.includes(k), 'collections mentions ' + k);
    const chips = await page.$$eval('#life .scene .scene-chips', (cs) => cs.map((c) => c.children.length));
    assert(chips.length === 3 && chips.every((n) => n >= 1), 'each panel has fact chips: ' + chips);
    const head = await page.$eval('#life .section-head p', (p) => p.textContent);
    assert(/collection/i.test(head), 'section intro mentions the collections: ' + head);
    assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  } finally { await browser.close(); }
});

run('beyond: the outdoors panel shows the climb above the water and the dive below', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await scrollToEl(page, '#life .scene[data-scene="outdoors"]', 0.3); await page.waitForTimeout(1200);
    const r = await page.evaluate(() => {
      const s = document.querySelector('.scene[data-scene="outdoors"]');
      const hiker = s.querySelector('.sc-hiker').getBoundingClientRect(), diver = s.querySelector('.sc-diver-body').getBoundingClientRect(), water = s.querySelector('.sc-waterline').getBoundingClientRect();
      return { hikerAbove: hiker.bottom <= water.top + 2, diverBelow: diver.top >= water.bottom - 2, playing: s.classList.contains('is-playing'),
        running: [...s.querySelectorAll('.sc-hiker, .sc-swimmer')].every((g) => g.getAnimations().some((a) => a.playState === 'running')) };
    });
    assert(r.hikerAbove && r.diverBelow, 'hiker above the waterline, diver below: ' + JSON.stringify(r));
    assert(r.playing && r.running, 'both animate while on screen');
  } finally { await browser.close(); }
});

run('beyond: the collections panel fans cards and ticks a watch', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await scrollToEl(page, '#life .scene[data-scene="collect"]', 0.3); await page.waitForTimeout(1200);
    const r = await page.evaluate(() => {
      const s = document.querySelector('.scene[data-scene="collect"]');
      return { cards: s.querySelectorAll('.sc-card').length, watch: !!s.querySelector('.sc-watch-case'),
        tick: s.querySelector('.sc-second').getAnimations().some((a) => a.playState === 'running'),
        fan: [...s.querySelectorAll('.sc-card')].some((c) => c.getAnimations().length > 0) };
    });
    assert(r.cards === 3 && r.watch, 'three cards and a watch');
    assert(r.tick && r.fan, 'the second hand ticks and the cards move');
  } finally { await browser.close(); }
});

run('beyond: still under reduced motion, readable on a phone', async () => {
  const a = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  try {
    await scrollToEl(a.page, '#life .scenes', 0.2); await a.page.waitForTimeout(600);
    const moving = await a.page.$$eval('#life .scene svg *', (els) => els.filter((e) => e.getAnimations().some((x) => x.playState === 'running')).length);
    assert(moving === 0, 'nothing moves under reduced motion (' + moving + ')');
  } finally { await a.browser.close(); }
  const b = await open({ width: 390, height: 844 });
  try {
    await scrollToEl(b.page, '#life', 0.05); await b.page.waitForTimeout(800);
    const r = await b.page.evaluate(() => ({ doc: document.documentElement.scrollWidth, vw: innerWidth,
      sizes: [...document.querySelectorAll('#life .scene-text')].map((t) => parseFloat(getComputedStyle(t).fontSize)) }));
    assert(r.doc <= r.vw, 'no sideways scroll');
    assert(r.sizes.length === 3 && r.sizes.every((s) => s >= 14), 'panel text at least 14px: ' + r.sizes);
  } finally { await b.browser.close(); }
});

run('how I work is gone', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    assert(!(await page.$('#how')), 'no How I work section');
    assert(!(await page.$('script[src*="route.js"]')), 'its script is not loaded');
  } finally { await browser.close(); }
});

for (const w of [1000, 1280, 1440, 1800]) {
  run(`beyond: chess and the three panels line up top and bottom at ${w}`, async () => {
    const { page, browser } = await open({ width: w, height: 900 });
    await scrollToEl(page, '.scene[data-scene="collect"]', 0.6); await page.waitForTimeout(1800); // every panel revealed
    const r = await page.evaluate(() => {
      const b = (s) => document.querySelector(s).getBoundingClientRect();
      const scenes = [...document.querySelectorAll('.scene')].map((e) => e.getBoundingClientRect());
      return { chessTop: b('.chess').top, chessBottom: b('.chess').bottom, firstTop: scenes[0].top, lastBottom: scenes[scenes.length - 1].bottom };
    });
    assert(Math.abs(r.chessTop - r.firstTop) <= 1 && Math.abs(r.chessBottom - r.lastBottom) <= 1, 'edges line up: ' + JSON.stringify(r));
    await browser.close();
  });
}
