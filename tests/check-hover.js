const { open, assert, scrollToEl, run } = require('./harness');

const ty = (page, sel) => page.$eval(sel, (e) => new DOMMatrix(getComputedStyle(e).transform === 'none' ? '' : getComputedStyle(e).transform).m42);
const docH = (page) => page.evaluate(() => document.documentElement.scrollHeight);

run('hover: buttons, links, logos, chess', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await page.waitForTimeout(1500);
    const h0 = await docH(page);
    await page.hover('.hero .btn-maize'); await page.waitForTimeout(400);
    assert(await ty(page, '.hero .btn-maize') < -0.5, 'button lifts on hover');
    await page.hover('header nav a[href="#journey"]'); await page.waitForTimeout(400);
    const u = await page.$eval('header nav a[href="#journey"]', (a) => { const cs = getComputedStyle(a, '::after'); if (cs.content === 'none' || cs.content === 'normal') return 0; const t = cs.transform; return t === 'none' ? 1 : new DOMMatrix(t).a; });
    assert(u > 0.95, 'nav underline grows on hover (scaleX ' + u + ')');
    const cta = await page.$eval('header .nav-cta', (a) => getComputedStyle(a).backgroundColor);
    await page.hover('header .nav-cta'); await page.waitForTimeout(450);
    assert((await page.$eval('header .nav-cta', (a) => getComputedStyle(a).backgroundColor)) !== cta, 'Contact button darkens on hover');
    await scrollToEl(page, '#tools .stack', 0.2); await page.waitForTimeout(600);
    await page.waitForTimeout(900);
    await page.hover('#tools .layer[data-layer="front"] .tool:nth-child(1) .tool-mark'); await page.waitForTimeout(300);
    assert(await page.$eval('#tools .layer[data-layer="front"] .tool:nth-child(1) .tool-mark', (m) => getComputedStyle(m).transform !== 'none'), 'tool tile grows under the pointer');
    await scrollToEl(page, '.chess', 0.15); await page.waitForTimeout(500);
    await page.hover('.sq[data-sq="e5"]'); await page.waitForTimeout(300);
    assert(await ty(page, '.sq[data-sq="e5"] .pc') < -0.5, 'white piece lifts on hover');
    assert(await docH(page) === h0, 'hover never changes page height');
  } finally { await browser.close(); }
});

run('hover: the same states on keyboard focus', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await page.waitForTimeout(1500);
    await page.focus('header nav a[href="#contact"]'); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
    await page.focus('.hero .btn-maize'); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab'); await page.waitForTimeout(400);
    assert(await ty(page, '.hero .btn-maize') < -0.5, 'button lifts on keyboard focus');
  } finally { await browser.close(); }
});

run('hover: reduced motion moves nothing', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  try {
    await page.hover('.hero .btn-maize'); await page.waitForTimeout(300);
    assert(await ty(page, '.hero .btn-maize') === 0, 'no lift under reduced motion');
    await scrollToEl(page, '#tools .stack', 0.2);
    await page.hover('#tools .layer[data-layer="front"] .tool:nth-child(1) .tool-mark'); await page.waitForTimeout(300);
    assert(await page.$eval('#tools .layer[data-layer="front"] .tool:nth-child(1) .tool-mark', (m) => getComputedStyle(m).transform === 'none'), 'no tile growth under reduced motion');
  } finally { await browser.close(); }
});
