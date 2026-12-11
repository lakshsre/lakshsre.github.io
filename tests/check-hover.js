const { open, assert, scrollToEl, run } = require('./harness');

const ty = (page, sel) => page.$eval(sel, (e) => new DOMMatrix(getComputedStyle(e).transform === 'none' ? '' : getComputedStyle(e).transform).m42);
const docH = (page) => page.evaluate(() => document.documentElement.scrollHeight);

run('hover: buttons, links, logos, route, chess', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await page.waitForTimeout(1500);
    const h0 = await docH(page);
    await page.hover('.hero .btn-maize'); await page.waitForTimeout(400);
    assert(await ty(page, '.hero .btn-maize') < -0.5, 'button lifts on hover');
    await page.hover('header nav a[href="#about"]'); await page.waitForTimeout(400);
    const u = await page.$eval('header nav a[href="#about"]', (a) => { const cs = getComputedStyle(a, '::after'); if (cs.content === 'none' || cs.content === 'normal') return 0; const t = cs.transform; return t === 'none' ? 1 : new DOMMatrix(t).a; });
    assert(u > 0.95, 'nav underline grows on hover (scaleX ' + u + ')');
    const cta = await page.$eval('header .nav-cta', (a) => getComputedStyle(a).backgroundSize);
    await page.hover('header .nav-cta'); await page.waitForTimeout(450);
    assert((await page.$eval('header .nav-cta', (a) => getComputedStyle(a).backgroundSize)) !== cta, 'Contact pill fills on hover');
    await scrollToEl(page, '#tools .stack', 0.2); await page.waitForTimeout(600);
    await page.hover('#tools .layer[data-layer="front"] .tool:nth-child(1)'); await page.waitForTimeout(120);
    assert(await page.$eval('#tools .layer[data-layer="front"] .tool:nth-child(1) .tool-mark', (m) => m.getAnimations().length > 0), 'tool logo hops on hover');
    await scrollToEl(page, '.route', 0.3); await page.waitForTimeout(1500);
    const n0 = await page.$eval('.route-stop:nth-child(4) .route-node', (n) => getComputedStyle(n).transform);
    await page.hover('.route-stop:nth-child(4) > button'); await page.waitForTimeout(400);
    assert((await page.$eval('.route-stop:nth-child(4) .route-node', (n) => getComputedStyle(n).transform)) !== n0, 'route node reacts on hover');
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
    await page.hover('#tools .layer[data-layer="front"] .tool:nth-child(1)'); await page.waitForTimeout(150);
    assert(await page.$eval('#tools .layer[data-layer="front"] .tool:nth-child(1) .tool-mark', (m) => m.getAnimations().length === 0), 'no logo hop under reduced motion');
  } finally { await browser.close(); }
});
