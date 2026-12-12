const { open, assert, scrollToEl, run } = require('./harness');

const PLACES = ['Thiruvananthapuram, Kerala', 'Chennai, Tamil Nadu', 'Tiruchirappalli, Tamil Nadu', 'Pune, Maharashtra', 'Ann Arbor, Michigan'];
const offsets = (page, n) => page.$$eval(`.step[data-step="${n}"] .landmark [pathLength="1"]`, (ps) => ps.map((p) => parseFloat(getComputedStyle(p).strokeDashoffset)));
const activate = async (page, n) => {
  await scrollToEl(page, `.step[data-step="${n}"]`, 0.25);
  await page.waitForFunction((n) => document.querySelector(`.step[data-step="${n}"]`).classList.contains('is-active'), n, { timeout: 4000 });
};
// Scroll down in small steps, as a reader would, until stop n turns active.
const scrollUntilActive = async (page, n) => {
  for (let i = 0; i < 400; i++) {
    if (await page.$eval(`.step[data-step="${n}"]`, (el) => el.classList.contains('is-active'))) return true;
    await page.mouse.wheel(0, 40); await page.waitForTimeout(25);
  }
  return false;
};
const drawnBy = async (page, n, ms) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if ((await offsets(page, n)).every((o) => Math.abs(o) < 0.001)) return true; await page.waitForTimeout(100); }
  return false;
};

run('stories: content per stop', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  try {
    for (let n = 1; n <= 5; n++) {
      const s = await page.$eval(`.step[data-step="${n}"]`, (el) => ({
        svg: !!el.querySelector('svg.landmark[aria-hidden="true"]'), strokes: el.querySelectorAll('.landmark [pathLength="1"]').length,
        place: el.querySelector('.step-place').textContent.trim(), hl: el.querySelectorAll('.step-points li').length,
      }));
      assert(s.svg && s.strokes >= 4, `stop ${n}: landmark drawing (${s.strokes} strokes)`);
      assert(s.place.startsWith(PLACES[n - 1]), `stop ${n}: place "${s.place}"`);
      assert(s.hl === [1, 3, 2, 1, 3][n - 1], `stop ${n}: ${s.hl} bullets`);
    }
    const text = await page.$eval('.journey-steps', (o) => o.textContent);
    for (const k of ['Chennai Port Authority', 'Carizen', 'Festember', 'Mastercard', 'Michigan Ross']) assert(text.includes(k), 'mentions ' + k);
    assert(!/[$%]/.test(text), 'no $ or % in the journey');
    for (const l of ['English', 'Hindi', 'Tamil', 'Malayalam', 'Tulu']) assert(await page.$eval('.step[data-step="1"]', (e, l) => e.textContent.includes(l), l), 'stop 1 lists ' + l);
    assert(await page.$eval('.step[data-step="4"]', (e) => e.textContent.includes('International Certificate in Product Management')), 'ICPM at the Pune stop');
    assert(await page.$eval('.step[data-step="5"]', (e) => !/case competition|AI learning/i.test(e.textContent)), 'Ann Arbor does not claim the ICPM case competition');
    assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  } finally { await browser.close(); }
});

run('stories: drawing strokes in when a stop becomes active', async () => {
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const { page, browser } = await open(vp);
    try {
      await activate(page, 3);
      assert(await drawnBy(page, 3, 2500), `${vp.width}: stop 3 landmark drawn`);
      const pos = await page.evaluate(() => {
        const s = document.querySelector('.step[data-step="3"]'), map = document.querySelector('.journey-map').getBoundingClientRect();
        const h = s.querySelector('h3').getBoundingClientRect(), hl = s.querySelector('.step-points li:last-child').getBoundingClientRect();
        return { mapBottom: map.bottom, h3: h.top, hlBottom: hl.bottom, vh: innerHeight, narrow: innerWidth <= 880 };
      });
      if (pos.narrow) {
        // Phone: start above stop 3 and scroll down like a reader; at the moment it activates its heading
        // must be visible below the sticky map, and the highlight must come into view without leaving it.
        await activate(page, 2); await page.waitForTimeout(300);
        assert(await scrollUntilActive(page, 3), 'phone: stop 3 activates while scrolling');
        await page.waitForTimeout(400);
        const p2 = await page.evaluate(() => {
          const s = document.querySelector('.step[data-step="3"]'), map = document.querySelector('.journey-map').getBoundingClientRect();
          return { mapBottom: map.bottom, h3: s.querySelector('h3').getBoundingClientRect().top, vh: innerHeight };
        });
        assert(p2.h3 >= p2.mapBottom - 1 && p2.h3 < p2.vh, `phone: heading visible below the map when active (${Math.round(p2.h3)} vs map ${Math.round(p2.mapBottom)})`);
        await page.evaluate(() => document.querySelector('.step[data-step="3"] .step-points li:last-child').scrollIntoView({ block: 'end' }));
        await page.waitForTimeout(600);
        const p3 = await page.evaluate(() => {
          const s = document.querySelector('.step[data-step="3"]'), map = document.querySelector('.journey-map').getBoundingClientRect(), r = s.querySelector('.step-points li:last-child').getBoundingClientRect();
          return { mapBottom: map.bottom, top: r.top, bottom: r.bottom, vh: innerHeight, active: s.classList.contains('is-active') };
        });
        assert(p3.active && p3.top >= p3.mapBottom - 1 && p3.bottom <= p3.vh + 1, `phone: highlight readable while stop 3 is active (${Math.round(p3.top)} vs map ${Math.round(p3.mapBottom)}, active ${p3.active})`);
      }
      // Scroll back up, then down again: the drawing must finish again (Review Focus 2).
      await activate(page, 1); await page.waitForTimeout(400);
      await activate(page, 3);
      assert(await drawnBy(page, 3, 2500), `${vp.width}: stop 3 drawn again after scrolling back`);
    } finally { await browser.close(); }
  }
});

run('stories: drawn without motion and without JavaScript', async () => {
  let { page, browser } = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  try {
    for (let n = 1; n <= 5; n++) assert((await offsets(page, n)).every((o) => Math.abs(o) < 0.001), `reduced motion: stop ${n} drawn`);
  } finally { await browser.close(); }
  ({ page, browser } = await open({ width: 390, height: 844 }, { javaScriptEnabled: false }));
  try {
    for (let n = 1; n <= 5; n++) {
      const vis = await page.$eval(`.step[data-step="${n}"] .landmark`, (s) => s.getBoundingClientRect().height > 40);
      assert(vis && (await offsets(page, n)).every((o) => Math.abs(o) < 0.001), `no-JS: stop ${n} drawing visible and drawn`);
    }
  } finally { await browser.close(); }
});

run('stories: review fixes — no cross in the Pune gate, Chennai order of events', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    // A horizontal bar crossing the gate's centre line inside the arch reads as a cross.
    const crosses = await page.$$eval('.step[data-step="4"] .landmark path', (ps) => {
      const hits = [];
      for (const p of ps) for (const m of p.getAttribute('d').matchAll(/M\s*([\d.]+)\s+([\d.]+)\s*H\s*([\d.]+)/g)) {
        const x1 = +m[1], y = +m[2], x2 = +m[3];
        if (Math.min(x1, x2) < 110 && Math.max(x1, x2) > 110 && y > 62 && y < 98) hits.push(m[0]);
      }
      return hits;
    });
    assert(crosses.length === 0, 'Pune gate has a bar across the door: ' + crosses.join(', '));
    const chennai = await page.$eval('.step[data-step="2"] h3 + p', (p) => p.textContent);
    assert(!/school here, then/.test(chennai) && /Later|during college/.test(chennai), 'Chennai copy puts the internships after school: ' + chennai);
  } finally { await browser.close(); }
});

run('stories: every stop readable on phones while active (portrait and landscape)', async () => {
  for (const vp of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
    const { page, browser } = await open(vp);
    try {
      for (const n of [2, 3, 4, 5]) {
        await activate(page, n - 1); await page.waitForTimeout(300);
        assert(await scrollUntilActive(page, n), `${vp.width}x${vp.height}: stop ${n} activates`);
        await page.waitForTimeout(300);
        const a = await page.evaluate((n) => {
          const s = document.querySelector(`.step[data-step="${n}"]`), map = document.querySelector('.journey-map').getBoundingClientRect();
          return { h3: s.querySelector('h3').getBoundingClientRect().top, mapBottom: map.bottom, vh: innerHeight };
        }, n);
        assert(a.h3 >= a.mapBottom - 1 && a.h3 < a.vh, `${vp.width}x${vp.height} stop ${n}: heading visible when active (${Math.round(a.h3)} vs map ${Math.round(a.mapBottom)}, vh ${a.vh})`);
        await page.evaluate((n) => document.querySelector(`.step[data-step="${n}"] .step-points li:last-child`).scrollIntoView({ block: 'end' }), n);
        await page.waitForTimeout(500);
        const b = await page.evaluate((n) => {
          const s = document.querySelector(`.step[data-step="${n}"]`), map = document.querySelector('.journey-map').getBoundingClientRect(), r = s.querySelector('.step-points li:last-child').getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, mapBottom: map.bottom, vh: innerHeight, active: s.classList.contains('is-active') };
        }, n);
        assert(b.active && b.top >= b.mapBottom - 1 && b.bottom <= b.vh + 1, `${vp.width}x${vp.height} stop ${n}: last bullet readable while active (${Math.round(b.top)}-${Math.round(b.bottom)}, map ${Math.round(b.mapBottom)}, active ${b.active})`);
      }
    } finally { await browser.close(); }
  }
});
