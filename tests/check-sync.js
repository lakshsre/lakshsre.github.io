const { open, assert, run } = require('./harness');

// Scroll so a journey step's text sits in the middle of the reading area:
// the middle of the screen on desktop, the middle of the space below the map on phones.
async function centreStep(page, n) {
  await page.evaluate((n) => {
    const el = document.querySelector(`.step[data-step="${n}"]`);
    const map = document.querySelector('.journey-map');
    const narrow = matchMedia('(max-width: 880px)').matches;
    const mid = narrow ? (map.offsetHeight + innerHeight) / 2 : innerHeight / 2;
    const r = el.getBoundingClientRect();
    window.scrollTo(0, scrollY + r.top + r.height / 2 - mid);
  }, n);
}
const where = (page, n) => page.evaluate((n) => {
  const m = document.querySelector('.journey-map');
  const pin = m.querySelector(`.pin[data-stop="${n}"]`).getBoundingClientRect();
  const tr = m.querySelector('.traveler').getBoundingClientRect();
  const dx = (tr.left + tr.width / 2) - (pin.left + pin.width / 2), dy = (tr.top + tr.height / 2) - (pin.top + pin.height / 2);
  return { stop: +m.dataset.stop, dist: Math.hypot(dx, dy), active: document.querySelector('.step.is-active')?.dataset.step,
    dot: parseFloat(getComputedStyle(m.querySelector('.traveler')).opacity), pinOn: m.querySelector(`.pin[data-stop="${n}"]`).classList.contains('is-active') };
}, n);

for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 390, height: 844 }]) {
  run(`map shows the city whose text is centred (${vp.width}x${vp.height})`, async () => {
    const { page, browser, errors } = await open(vp);
    try {
      for (const n of [1, 2, 3, 4, 5, 6]) {
        const st = await page.$eval(`.step[data-step="${n}"]`, (e) => +e.dataset.stop);
        await centreStep(page, n); await page.waitForTimeout(1600);
        const w = await where(page, st);
        assert(w.stop === st, `step ${n} centred: map is on stop ${w.stop}, expected ${st}`);
        assert(w.dist < 6, `step ${n} centred: traveler is ${w.dist.toFixed(1)}px from the pin`);
        assert(w.active === String(n), `step ${n} centred: active text is step ${w.active}`);
        assert(w.dot === 0 && w.pinOn, `step ${n} centred: moving dot hidden (${w.dot}) so the city's icon shows (pin active ${w.pinOn})`);
      }
      // Between two cities the dot is visible while it travels
      await page.evaluate(() => { const l = window.Site.journey.legs[2], s = document.getElementById('journey');
        scrollTo(0, s.getBoundingClientRect().top + scrollY + (s.offsetHeight - innerHeight) * (l[0] + l[1]) / 2); });
      await page.waitForTimeout(1600);
      const mid = await page.$eval('.traveler', (t) => parseFloat(getComputedStyle(t).opacity));
      assert(mid === 1, `dot visible while travelling (${mid})`);
      await centreStep(page, 7); await page.waitForTimeout(1600);
      const w = await page.$eval('.journey-map', (m) => +m.dataset.stop);
      assert(w === 5, `Ann Arbor centred: map is on stop ${w}`);
      assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
    } finally { await browser.close(); }
  });
}

run('winning knight glides to d5, then the king is marked', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  try {
    await page.$eval('.chess', (el) => el.scrollIntoView({ block: 'center' }));
    await page.click('.sq[data-sq="c3"]'); await page.click('.sq[data-sq="d5"]');
    const flying = await page.$eval('.sq[data-sq="d5"] .pc', (p) => p.getAnimations().length);
    assert(flying > 0, 'knight is animating on its way to d5');
    await page.waitForTimeout(900);
    const done = await page.evaluate(() => ({
      anims: document.querySelector('.sq[data-sq="d5"] .pc').getAnimations().length,
      mate: document.querySelector('.sq[data-sq="e7"]').classList.contains('is-mate'),
    }));
    assert(done.anims === 0 && done.mate, 'knight landed and the king is marked');
    assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  } finally { await browser.close(); }
});

run('winning knight jumps straight there under reduced motion', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  try {
    await page.click('.sq[data-sq="c3"]'); await page.click('.sq[data-sq="d5"]');
    const s = await page.evaluate(() => ({
      anims: document.querySelector('.sq[data-sq="d5"] .pc').getAnimations().length,
      mate: document.querySelector('.sq[data-sq="e7"]').classList.contains('is-mate'),
    }));
    assert(s.anims === 0 && s.mate, 'no animation, king marked at once');
  } finally { await browser.close(); }
});
