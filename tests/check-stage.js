const { open, assert, scrollToEl, run } = require('./harness');

const playing = (page) => page.$$eval('.demo[data-playing="true"]', (els) => els.map((e) => e.dataset.demo));

run('stage: tabs, keyboard and labels', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  try {
    await scrollToEl(page, '.stage', 0.15); await page.waitForTimeout(800);
    const tabs = await page.$$('.stage [role="tab"]');
    assert(tabs.length === 7, `7 tabs (got ${tabs.length})`);
    assert(await tabs[0].getAttribute('aria-selected') === 'true', 'first tab selected by default');
    await tabs[0].focus(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300);
    assert(await tabs[1].getAttribute('aria-selected') === 'true', 'ArrowRight selects tab 2');
    const panel2 = await tabs[1].getAttribute('aria-controls');
    assert(await page.$eval('#' + panel2, (p) => !p.hidden && p.offsetHeight > 0), 'panel 2 visible');
    assert(await page.evaluate(() => document.activeElement.getAttribute('role') === 'tab' && document.activeElement.getAttribute('aria-selected') === 'true'), 'focus moved to tab 2');
    const labels = await page.$$eval('.stage [role="tabpanel"]', (ps) => ps.map((p) => p.id + ':' + p.textContent.includes('Illustrative demo, sample data')));
    assert(JSON.stringify(labels) === '["panel-learn:true","panel-plate:true","panel-move:true","panel-wander:true","panel-chats:true","panel-site:true","panel-games:false"]', 'illustrative demos carry the sample-data label; the real games do not: ' + JSON.stringify(labels));
    assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  } finally { await browser.close(); }
});

run('stage: rapid switching leaves one demo playing (Review Focus 3)', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await scrollToEl(page, '.stage', 0.15); await page.waitForTimeout(800);
    const tabs = await page.$$('.stage [role="tab"]');
    for (const i of [0, 1, 2, 3, 0]) { await tabs[i].click(); await page.waitForTimeout(90); }
    await page.waitForTimeout(400);
    let p = await playing(page);
    assert(p.length === 1 && p[0] === 'learn', `exactly the LearnSphere demo plays (got ${JSON.stringify(p)})`);
    const snap = () => page.$$eval('.stage [role="tabpanel"][hidden] .demo', (ds) => ds.map((d) => d.innerHTML));
    const before = await snap(); await page.waitForTimeout(3000); const after = await snap();
    assert(JSON.stringify(before) === JSON.stringify(after), 'hidden demos do not change while another plays');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(800);
    p = await playing(page);
    assert(p.length === 0, `no demo plays off screen (got ${JSON.stringify(p)})`);
  } finally { await browser.close(); }
});

run('stage: phone layout', async () => {
  const { page, browser } = await open({ width: 390, height: 844 });
  try {
    await scrollToEl(page, '.stage', 0.1); await page.waitForTimeout(600);
    const m = await page.evaluate(() => {
      const t = document.querySelector('.stage [role="tablist"]');
      return { tabs: t.scrollWidth > t.clientWidth, doc: document.documentElement.scrollWidth };
    });
    assert(m.tabs, 'tab row scrolls sideways inside itself on phones');
    assert(m.doc <= 390, `page does not scroll sideways (scrollWidth ${m.doc})`);
  } finally { await browser.close(); }
});

run('stage: height-only resize does not restart the demo (final review)', async () => {
  const { page, browser } = await open({ width: 390, height: 844 });
  try {
    await scrollToEl(page, '.stage', 0.1); await page.waitForTimeout(2600);
    const x = () => page.$eval('.kcard-move', (c) => c.getBoundingClientRect().left);
    const before = await x();
    await page.setViewportSize({ width: 390, height: 784 }); await page.waitForTimeout(500);
    const after = await x();
    assert(after >= before - 2, `card kept its place (from ${before.toFixed(0)} to ${after.toFixed(0)})`);
  } finally { await browser.close(); }
});
