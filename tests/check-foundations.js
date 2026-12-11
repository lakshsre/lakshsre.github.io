const { open, assert, scrollToEl, run } = require('./harness');

run('foundations', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  try {
    const api = await page.evaluate(() => ({
      site: !!(window.Site && typeof window.Site.whenVisible === 'function'),
      reduced: window.Site && typeof window.Site.reduced === 'boolean',
      d3: typeof (window.d3 && window.d3.geoOrthographic) === 'function',
      gsap: typeof window.gsap === 'object',
    }));
    assert(api.site, 'Site.whenVisible is a function');
    assert(api.reduced, 'Site.reduced is a boolean');
    assert(api.d3, 'd3.geoOrthographic is loaded');
    assert(api.gsap, 'gsap is loaded');
    await scrollToEl(page, '.step[data-step="1"]', 0.3);
    await page.waitForTimeout(2500);
    assert(await page.$('.pin.is-on'), 'journey still lights a pin after scrolling to step 1');
    assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  } finally { await browser.close(); }
});
