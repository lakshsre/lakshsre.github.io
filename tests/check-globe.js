const { open, assert, run } = require('./harness');

// Scroll so journey progress = keys[4] + f * (keys[5] - keys[4]) (f in 0..1 along the flight leg), or an absolute p.
async function scrollLeg(page, f) {
  await page.evaluate((f) => {
    const k = window.Site.journey.keys;
    const p = k[4] + f * (k[5] - k[4]);
    const s = document.getElementById('journey');
    window.scrollTo(0, s.getBoundingClientRect().top + scrollY + (s.offsetHeight - innerHeight) * p);
  }, f);
  await page.waitForTimeout(1800);
}
const globeState = (page) => page.evaluate(() => {
  const c = document.querySelector('canvas.globe');
  return {
    canvas: c ? parseFloat(getComputedStyle(c).opacity) : -1,
    flat: parseFloat(getComputedStyle(document.querySelector('.jmap')).opacity),
    rotLon: c ? parseInt(c.dataset.rotLon, 10) : NaN,
    ready: c ? c.hasAttribute('data-ready') : false,
  };
});

for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  run(`globe ${vp.width}`, async () => {
    const { page, browser, errors } = await open(vp);
    try {
      if (vp.width === 1440) {
        const g0 = await globeState(page);
        assert(!g0.ready, 'globe is not initialized before the journey is on screen');
      }
      await scrollLeg(page, 0.08);
      let g = await globeState(page);
      assert(g.rotLon >= 60 && g.rotLon <= 95, `globe faces India early in the flight (lon ${g.rotLon})`);
      await scrollLeg(page, 0.5);
      g = await globeState(page);
      assert(g.canvas > 0.5, `globe visible mid-flight (opacity ${g.canvas})`);
      assert(g.flat < 0.5, `flat map faded mid-flight (opacity ${g.flat})`);
      await scrollLeg(page, 1.6); // past the last stop: end of the section
      g = await globeState(page);
      assert(g.rotLon >= -100 && g.rotLon <= -70, `globe faces Michigan at the end (lon ${g.rotLon})`);
      await scrollLeg(page, -0.3); // back before the flight
      g = await globeState(page);
      assert(g.canvas < 0.1, `globe hidden before the flight (opacity ${g.canvas})`);
      assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
    } finally { await browser.close(); }
  });
}
