const { open, assert, scrollToEl, run } = require('./harness');

// Scroll so that the journey section's scroll progress is p (0..1).
async function scrollJourney(page, p) {
  await page.evaluate((p) => {
    const s = document.getElementById('journey');
    const top = s.getBoundingClientRect().top + scrollY;
    const range = s.offsetHeight - innerHeight;
    window.scrollTo(0, top + range * p);
  }, p);
}
const state = (page) => page.evaluate(() => {
  const m = document.querySelector('.journey-map');
  const t = document.querySelector('.timeline'), f = document.querySelector('.timeline-fill');
  const segsOn = [...document.querySelectorAll('.seg')].filter((s) => parseFloat(getComputedStyle(s).opacity) > 0.5).length;
  const tr = document.querySelector('.traveler'); const tb = tr && tr.getBoundingClientRect(); const mb = m.getBoundingClientRect();
  return {
    progress: parseFloat(m.dataset.progress), stop: parseInt(m.dataset.stop, 10),
    fill: t && f ? f.getBoundingClientRect().width / t.getBoundingClientRect().width : -1,
    segsOn, travelerIn: !!tb && tb.left >= mb.left - 2 && tb.right <= mb.right + 2 && tb.top >= mb.top - 2 && tb.bottom <= mb.bottom + 2,
  };
});

for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  run(`journey ${vp.width}`, async () => {
    const { page, browser, errors } = await open(vp);
    try {
      await scrollJourney(page, 0.5); await page.waitForTimeout(1500);
      let s = await state(page);
      assert(s.progress >= 0.4 && s.progress <= 0.6, `progress at midpoint is ${s.progress}`);
      // The bar's stop buttons are evenly spaced; the fill sits between the reached stop's button and the next one
      const k = s.stop, lo = k ? (k - 0.5) / 5 : 0, hi = k < 5 ? (k + 0.5) / 5 : 1;
      assert(s.fill >= lo - 0.01 && s.fill <= hi + 0.01, `timeline fill at midpoint is ${s.fill.toFixed(3)} (stop ${k}: ${lo}..${hi})`);
      await scrollJourney(page, 1); await page.waitForTimeout(1500);
      s = await state(page);
      assert(s.stop === 5, `stop at end is ${s.stop}`);
      const segsAtEnd = s.segsOn;
      await scrollToEl(page, '.step[data-step="1"]', 0.45); await page.waitForTimeout(1500);
      s = await state(page);
      assert(s.stop <= 1, `stop after rewinding to step 1 is ${s.stop}`);
      assert(s.segsOn < segsAtEnd, `segments drawn shrink on rewind (${s.segsOn} vs ${segsAtEnd})`);
      assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
    } finally { await browser.close(); }
  });
}

run('journey: jump to Contact, then back to the midpoint (Review Focus 1)', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  try {
    await page.click('nav a[href="#contact"]'); await page.waitForTimeout(1500);
    await scrollJourney(page, 0.5); await page.waitForTimeout(1500);
    const s = await state(page);
    assert(s.progress >= 0.4 && s.progress <= 0.6, `progress after jump back is ${s.progress}`);
    assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  } finally { await browser.close(); }
});

run('journey: resize mid-journey keeps the traveler on the map (Review Focus 2)', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await scrollJourney(page, 0.3); await page.waitForTimeout(1500);
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(400);
    await scrollJourney(page, 0.3); await page.waitForTimeout(1500);
    const s = await state(page);
    assert(s.travelerIn, 'traveler is inside the map panel after resize');
  } finally { await browser.close(); }
});

run('journey: reduced motion applies state immediately', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  try {
    await scrollJourney(page, 0.5);
    await page.waitForTimeout(150);
    const a = await state(page);
    await page.waitForTimeout(800);
    const b = await state(page);
    assert(Math.abs(a.progress - b.progress) < 0.01, `progress settled immediately (${a.progress} then ${b.progress})`);
  } finally { await browser.close(); }
});

// Progress the map should show for the current scroll position.
const expected = (page) => page.evaluate(() => {
  const sec = document.getElementById('journey'), top = sec.getBoundingClientRect().top + window.scrollY;
  return Math.min(1, Math.max(0, (window.scrollY - top) / (sec.offsetHeight - window.innerHeight)));
});
const shown = (page) => page.$eval('.journey-map', (m) => +m.dataset.progress);

run('journey: map matches scroll after resize and refresh (final review)', async () => {
  for (const [a, b] of [[{ width: 1440, height: 900 }, { width: 1280, height: 800 }], [{ width: 390, height: 844 }, { width: 844, height: 390 }]]) {
    const { page, browser } = await open(a);
    try {
      await scrollJourney(page, 0.4); await page.waitForTimeout(1500);
      await page.setViewportSize(b); await page.waitForTimeout(1500);
      let e = await expected(page), g = await shown(page);
      assert(Math.abs(e - g) < 0.03, `${a.width}->${b.width}: map shows ${g.toFixed(3)}, scroll says ${e.toFixed(3)}`);
      await page.evaluate(() => window.ScrollTrigger && window.ScrollTrigger.refresh()); await page.waitForTimeout(1500);
      e = await expected(page); g = await shown(page);
      assert(Math.abs(e - g) < 0.03, `after refresh: map shows ${g.toFixed(3)}, scroll says ${e.toFixed(3)}`);
    } finally { await browser.close(); }
  }
});
