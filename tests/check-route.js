const { open, assert, scrollToEl, run } = require('./harness');

const expanded = (page) => page.$$eval('.route-stop > button', (bs) => bs.map((b) => b.getAttribute('aria-expanded')));
const detailShown = (page, i) => page.$$eval('.route-stop', (ss, i) => {
  const b = ss[i].querySelector('button'); const d = document.getElementById(b.getAttribute('aria-controls'));
  return !!d && !d.hidden && d.offsetHeight > 0;
}, i);
// Fraction of the route line that is drawn, along whichever axis the route runs.
const drawn = (page) => page.$eval('.route-line', (l) => {
  const f = l.querySelector('.route-line-fill').getBoundingClientRect(), r = l.getBoundingClientRect();
  return r.width >= r.height ? f.width / r.width : f.height / r.height;
});

run('route: accordion and keyboard', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  try {
    const stops = await page.$$('.route-stop');
    assert(stops.length === 4, '4 stops (got ' + stops.length + ')');
    assert(JSON.stringify(await expanded(page)) === '["true","false","false","false"]', 'stop 1 open by default');
    assert(await detailShown(page, 0), 'stop 1 detail visible');
    await scrollToEl(page, '.route', 0.3); await page.waitForTimeout(300);
    await page.click('.route-stop:nth-child(4) > button');
    await page.waitForTimeout(200);
    assert(JSON.stringify(await expanded(page)) === '["false","false","true","false"]', 'click stop 3 opens it alone: ' + JSON.stringify(await expanded(page)));
    assert(await detailShown(page, 2) && !(await detailShown(page, 0)), 'stop 3 detail shown, stop 1 hidden');
    await page.focus('.route-stop:nth-child(3) > button'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
    assert(JSON.stringify(await expanded(page)) === '["false","true","false","false"]', 'Enter on stop 2 opens it alone');
    assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  } finally { await browser.close(); }
});

run('route: line draws once in view', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    assert(await drawn(page) < 0.05, 'line not drawn before it is in view');
    await scrollToEl(page, '.route', 0.3); await page.waitForTimeout(3200);
    const d = await drawn(page);
    assert(d > 0.99, 'line fully drawn in view (got ' + d.toFixed(2) + ')');
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(500);
    assert(await drawn(page) > 0.99, 'line stays drawn after scrolling away (not scrubbed)');
  } finally { await browser.close(); }
});

run('route: phone stacks stops', async () => {
  const { page, browser } = await open({ width: 390, height: 844 });
  try {
    const r = await page.$$eval('.route-stop', (ss) => ss.slice(0, 2).map((s) => s.getBoundingClientRect()));
    assert(r[1].top >= r[0].bottom - 1, 'stop 2 sits below stop 1');
    await scrollToEl(page, '.route', 0.3); await page.waitForTimeout(3200);
    assert(await drawn(page) > 0.99, 'vertical line draws on phones');
    assert(await page.evaluate(() => document.documentElement.scrollWidth) <= 390, 'no sideways scroll');
  } finally { await browser.close(); }
});
