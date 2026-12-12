const { open, assert, scrollToEl, run } = require('./harness');

const GTM = /googletagmanager\.com|google-analytics\.com/;

run('analytics: the live Measurement ID is set, and a local copy sends nothing', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 }, {
    beforeGoto: async (p) => { p.__ga = []; p.on('request', (r) => { if (GTM.test(r.url())) p.__ga.push(r.url()); }); },
  });
  try {
    await page.waitForTimeout(800);
    assert(await page.$eval('meta[name="ga-id"]', (m) => m.content === 'G-HQFF3CF6RK'), 'ga-id meta holds the Measurement ID');
    assert(page.__ga.length === 0, 'no Google requests from a file:// copy: ' + page.__ga.join(', '));
    assert(await page.evaluate(() => typeof window.gtag === 'undefined'), 'gtag not defined on a local copy');
    assert(await page.evaluate(() => !!(window.Site && window.Site.analytics && window.Site.analytics.init)), 'analytics hook available');
    assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  } finally { await browser.close(); }
});

run('analytics: a GTM Google tag loads gtm.js and still records the custom events', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 }, {
    beforeGoto: async (p) => { p.__ga = []; await p.route(GTM, (r) => { p.__ga.push(r.request().url()); r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }); }); },
  });
  try {
    assert(await page.evaluate(() => window.Site.analytics.init('GTM-TEST123')) === true, 'init accepts a GTM ID');
    await page.waitForTimeout(300);
    assert(page.__ga.some((u) => /googletagmanager\.com\/gtm\.js\?id=GTM-TEST123/.test(u)), 'gtm.js requested: ' + page.__ga.join(', '));
    const dl = await page.evaluate(() => (window.dataLayer || []).map((a) => a[0]));
    assert(dl.includes('js'), 'gtag js command pushed');
    assert(!dl.includes('config'), 'no config command: the container holds the GA4 settings');
    await page.evaluate(() => document.querySelector('#contact a[href^="mailto:"]').addEventListener('click', (e) => e.preventDefault()));
    await scrollToEl(page, '#contact', 0.3); await page.click('#contact a[href^="mailto:"]');
    const ev = await page.evaluate(() => (window.dataLayer || []).filter((a) => a[0] === 'event').map((a) => a[1]));
    assert(ev.includes('contact_click'), 'custom event recorded: ' + JSON.stringify(ev));
    assert(await page.evaluate(() => window.Site.analytics.init('GTM-OTHER') === false), 'second init ignored');
    assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  } finally { await browser.close(); }
});

run('analytics: IDs that are not Google tags are refused', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    const r = await page.evaluate(() => ['', 'UA-123', 'gtm-abc', 'GTM-<x>', 'G-'].map((id) => window.Site.analytics.init(id)));
    assert(r.every((x) => x === false), 'all refused: ' + r);
    assert(await page.evaluate(() => typeof window.gtag === 'undefined'), 'gtag still undefined');
  } finally { await browser.close(); }
});

run('analytics: with an ID, visits and clicks become events (network blocked)', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 }, {
    beforeGoto: async (p) => p.route(GTM, (r) => r.abort()),
  });
  try {
    await page.evaluate(() => window.Site.analytics.init('G-TEST123'));
    const events = () => page.evaluate(() => (window.dataLayer || []).filter((a) => a[0] === 'event').map((a) => a[1]));
    await page.waitForTimeout(100);
    await page.$eval('#journey', (e) => e.scrollIntoView()); await page.waitForTimeout(500); await page.click('.timeline-stop[data-go="5"]'); await page.waitForTimeout(1500);
    await scrollToEl(page, '#projects .ppick', 0.5); await page.waitForTimeout(400);
    await page.click('#projects .ppick button[aria-controls="proj-plate"]'); await page.waitForTimeout(900);
    await page.evaluate(() => document.querySelectorAll('a.deck, a[download]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault())));
    await page.click('#proj-plate a.deck');
    await scrollToEl(page, '.hero', 0); await page.click('.hero a[download]');
    await scrollToEl(page, '#tools .layer[data-layer="data"]', 0.3);
    await page.click('#tools .layer[data-layer="data"] .layer-toggle');
    await scrollToEl(page, '#card-games', 0.2); await page.waitForTimeout(300);
    await page.route('https://lakshsre.github.io/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>game</p>' }));
    await page.click('.cab-play[href="https://lakshsre.github.io/snake/"]'); await page.waitForTimeout(300); await page.click('.arcade-close');
    await scrollToEl(page, '.chess', 0.15);
    await page.click('.sq[data-sq="c3"]'); await page.click('.sq[data-sq="d5"]');
    await page.evaluate(() => document.querySelector('#contact a[href^="mailto:"]').addEventListener('click', (e) => e.preventDefault()));
    await page.click('#contact a[href^="mailto:"]');
    await page.waitForTimeout(300);
    const ev = await events();
    for (const name of ['section_view', 'journey_jump', 'project_view', 'deck_open', 'resume_download', 'tools_expand', 'game_play', 'chess_solved', 'contact_click'])
      assert(ev.includes(name), `event ${name} sent (got ${JSON.stringify(ev)})`);
    const config = await page.evaluate(() => (window.dataLayer || []).find((a) => a[0] === 'config'));
    assert(config && config[1] === 'G-TEST123', 'configured with the given ID');
    assert(errors.length === 0, 'no console errors with analytics blocked: ' + errors.join(' | '));
  } finally { await browser.close(); }
});
