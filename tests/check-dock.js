const { open, assert, scrollToEl, run } = require('./harness');

const scaleOf = (page, sel) => page.$eval(sel, (m) => { const t = getComputedStyle(m).transform; if (!t || t === 'none') return 1; const v = t.match(/matrix\(([^)]+)\)/)[1].split(',').map(Number); return Math.hypot(v[0], v[1]); });

run('dock: a navy panel of app-style tiles, most-used tools ringed', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  try {
    await scrollToEl(page, '#tools', 0.05); await page.waitForTimeout(1500);
    const p = await page.evaluate(() => {
      const body = getComputedStyle(document.querySelector('#tools .tools-body')).backgroundColor;
      const marks = [...document.querySelectorAll('#tools .stack .tool-mark')].filter((m) => m.offsetParent).map((m) => { const b = m.getBoundingClientRect(); return { w: b.width, h: b.height, bg: getComputedStyle(m).backgroundColor }; });
      const core = [...document.querySelectorAll('#tools .stack .tool.is-core .tool-mark')].map((m) => getComputedStyle(m).boxShadow);
      const plain = getComputedStyle(document.querySelector('#tools .stack .tool:not(.is-core) .tool-mark')).boxShadow;
      return { body, marks, core, plain, intro: document.querySelector('#tools .section-head p').textContent };
    });
    assert(p.body === 'rgb(14, 34, 56)', 'panel is navy: ' + p.body);
    assert(p.marks.every((m) => m.w >= 48 && Math.abs(m.w - m.h) < 1), 'square tiles at least 48px: ' + JSON.stringify(p.marks[0]));
    assert(p.marks.every((m) => m.bg === 'rgb(245, 246, 243)'), 'light tiles behind the colour logos');
    assert(p.core.length >= 8 && p.core.every((s) => s.includes('rgb(255, 203, 5)')), 'core tools have a maize ring');
    assert(!p.plain.includes('rgb(255, 203, 5)'), 'other tools are not ringed');
    assert(/ring/i.test(p.intro), 'the intro explains the ring: ' + p.intro);
    const rows = await page.$$eval('#tools .stack .layer, #tools .ai-rail, #tools .also', (ls) => ls.map((l) => getComputedStyle(l).opacity));
    assert(rows.every((o) => o === '1'), 'every row has revealed: ' + rows.join(','));
    assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  } finally { await browser.close(); }
});

run('dock: tiles magnify under the pointer like a dock, and settle when it leaves', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await scrollToEl(page, '#tools .stack', 0.15); await page.waitForTimeout(1500);
    await page.click('.tools-all'); await scrollToEl(page, '#tools .stack', 0.15); await page.waitForTimeout(600);
    const row = '#tools .layer[data-layer="front"]';
    await page.hover(row + ' .tool:nth-child(3) .tool-mark'); await page.waitForTimeout(400);
    const hit = await scaleOf(page, row + ' .tool:nth-child(3) .tool-mark');
    const next = await scaleOf(page, row + ' .tool:nth-child(4) .tool-mark');
    const far = await scaleOf(page, row + ' .tool:nth-child(8) .tool-mark');
    assert(hit > 1.2, 'tile under the pointer grows: ' + hit);
    assert(next > 1.02 && next < hit, 'its neighbour grows a little: ' + next);
    assert(far < 1.01, 'far tiles stay put: ' + far);
    await page.mouse.move(5, 5); await page.waitForTimeout(400);
    assert(await scaleOf(page, row + ' .tool:nth-child(3) .tool-mark') < 1.01, 'settles when the pointer leaves');
  } finally { await browser.close(); }
});

run('dock: no magnifying under reduced motion', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  try {
    await scrollToEl(page, '#tools .stack', 0.15); await page.waitForTimeout(400);
    await page.click('.tools-all'); await scrollToEl(page, '#tools .stack', 0.15); await page.waitForTimeout(300);
    const row = '#tools .layer[data-layer="front"]';
    await page.hover(row + ' .tool:nth-child(3) .tool-mark'); await page.waitForTimeout(300);
    assert(await scaleOf(page, row + ' .tool:nth-child(3) .tool-mark') < 1.01, 'still under reduced motion');
    const rows = await page.$$eval('#tools .stack .layer', (ls) => ls.map((l) => getComputedStyle(l).opacity));
    assert(rows.every((o) => o === '1'), 'rows shown at once');
  } finally { await browser.close(); }
});

run('dock: phone layout', async () => {
  const { page, browser } = await open({ width: 390, height: 844 });
  try {
    await scrollToEl(page, '#tools', 0.05); await page.waitForTimeout(1500);
    await page.click('.tools-all'); await page.waitForTimeout(800);
    const r = await page.evaluate(() => {
      const ul = document.querySelector('#tools .layer[data-layer="product"] .layer-tools');
      const tops = [...ul.querySelectorAll('.tool')].filter((t) => t.offsetParent).map((t) => Math.round(t.getBoundingClientRect().top));
      const mark = document.querySelector('#tools .tool-mark').getBoundingClientRect();
      return { doc: document.documentElement.scrollWidth, vw: innerWidth, perRow: tops.filter((t) => t === tops[0]).length, mark: mark.width };
    });
    assert(r.doc <= r.vw, 'no sideways scroll');
    assert(r.perRow >= 4, 'at least four tiles per row on a phone: ' + r.perRow);
    assert(r.mark >= 44, 'tiles big enough to read: ' + r.mark);
  } finally { await browser.close(); }
});
