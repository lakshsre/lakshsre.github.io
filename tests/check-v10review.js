// Final-review findings for version 10: resize keeps the entry, phone clicks show the title,
// demos play in phone landscape, keyboard focus follows a jump, hidden pins are not focusable.
const { open, assert, run } = require('./harness');

const state = (page) => page.evaluate(() => ({ focus: window.Site.journey.focus, stop: +document.querySelector('.journey-map').dataset.stop, want: window.Site.journey.stopOf(window.Site.journey.focus), y: Math.round(scrollY) }));

(async () => {
  for (const [from, to, go] of [[[390, 844], [844, 390], 5], [[1440, 900], [800, 900], 5], [[820, 1180], [1180, 820], 7], [[1024, 768], [768, 1024], 2], [[390, 844], [430, 932], 7]]) {
    await run(`resize ${from.join('x')} → ${to.join('x')} keeps entry ${go} in focus`, async () => {
      const { page, browser } = await open({ width: from[0], height: from[1] });
      await page.$eval('#journey', (e) => e.scrollIntoView()); await page.waitForTimeout(600);
      await page.click(`.timeline-stop[data-go="${go}"]`); await page.waitForTimeout(1900);
      await page.setViewportSize({ width: to[0], height: to[1] }); await page.waitForTimeout(1600);
      const s = await state(page);
      assert(s.focus === go, 'focused entry after resize: ' + JSON.stringify(s));
      assert(s.stop === s.want, 'map shows the focused entry\'s city: ' + JSON.stringify(s));
      await browser.close();
    });
  }

  for (const vp of [[390, 844], [360, 640]]) {
    await run(`click at ${vp.join('x')}: the entry's title shows below the map`, async () => {
      const { page, browser } = await open({ width: vp[0], height: vp[1] });
      await page.$eval('#journey', (e) => e.scrollIntoView()); await page.waitForTimeout(600);
      for (const go of [2, 4, 5, 7]) {
        await page.evaluate((g) => window.Site.journey.goTo(g, { instant: true }), go); await page.waitForTimeout(700);
        const r = await page.evaluate((g) => { const h = document.querySelector(`.step[data-step="${g}"] h3`).getBoundingClientRect(), m = document.querySelector('.journey-map').getBoundingClientRect(); return { top: Math.round(h.top), bottom: Math.round(h.bottom), mapBottom: Math.round(m.bottom), vh: innerHeight, focus: window.Site.journey.focus }; }, go);
        assert(r.top >= r.mapBottom && r.bottom <= r.vh && r.focus === go, `entry ${go}: ` + JSON.stringify(r));
        const m = await state(page);
        assert(m.stop === m.want, `entry ${go}: map shows its city: ` + JSON.stringify(m));
      }
      await browser.close();
    });
  }

  await run('demos play in phone landscape', async () => {
    const { page, browser } = await open({ width: 844, height: 390 });
    for (const [d, slug] of [['learn', 'learnsphere'], ['plate', 'second-plate'], ['move', 'movemate'], ['wander', 'wanderwise']]) {
      await page.evaluate((s) => window.Site.projects.select(s), slug);
      await page.$eval(`#proj-${d} .proj-media`, (e) => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(800);
      const p = await page.$$eval('#projects .demo[data-playing="true"]', (els) => els.map((e) => e.dataset.demo));
      assert(p.length === 1 && p[0] === d, d + ' plays: ' + JSON.stringify(p));
    }
    await browser.close();
  });

  await run('keyboard: hidden pins are not focusable, focus follows a jump', async () => {
    const { page, browser } = await open({ width: 1440, height: 900 });
    await page.$eval('#journey', (e) => e.scrollIntoView()); await page.waitForTimeout(600);
    const tabbable = await page.$$eval('.pin-go', (bs) => bs.filter((b) => b.tabIndex >= 0 && getComputedStyle(b.closest('.pin')).opacity < 0.5).length);
    assert(tabbable === 0, 'hidden pins reachable by Tab: ' + tabbable);
    await page.focus('.timeline-stop[data-go="5"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(1900);
    const y0 = await page.evaluate(() => scrollY);
    await page.keyboard.press('Tab'); await page.waitForTimeout(900);
    const after = await page.evaluate(() => ({ y: scrollY, focus: window.Site.journey.focus, el: document.activeElement.closest('.step') ? +document.activeElement.closest('.step').dataset.step : document.activeElement.className }));
    assert(after.y >= y0 - 100 && after.el >= 5, 'Tab after the jump moves on from Mastercard, not back to the start: ' + JSON.stringify({ y0, ...after }));
    await browser.close();
  });
})();
