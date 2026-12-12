// Accessibility helpers (version 13): the "Accessibility" guide in the header and the site-wide motion switch.
const { open, assert, scrollToEl, run } = require('./harness');
const mac = async (p) => p.addInitScript(() => { Object.defineProperty(navigator, 'platform', { get: () => 'MacIntel' }); Object.defineProperty(navigator, 'userAgentData', { get: () => undefined }); });
const win = async (p) => p.addInitScript(() => { Object.defineProperty(navigator, 'platform', { get: () => 'Win32' }); Object.defineProperty(navigator, 'userAgentData', { get: () => undefined }); });

run('access: the header button opens a guide; Escape closes it and focus comes back', async () => {
  const { page, errors } = await open({ width: 1440, height: 900 }, { beforeGoto: mac });
  const btn = '.top .help-open';
  assert(await page.$eval(btn, (b) => /Accessibility/.test(b.textContent + b.getAttribute('aria-label')) && b.getAttribute('aria-haspopup') === 'dialog'), 'button');
  await page.focus(btn); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  assert(await page.$eval('#help', (d) => d.open), 'dialog open');
  assert(await page.evaluate(() => document.getElementById('help').contains(document.activeElement)), 'focus inside');
  assert(await page.$eval('#help', (d) => d.querySelector('h2').textContent.trim() === 'How to use this page' && d.getAttribute('aria-labelledby') === d.querySelector('h2').id), 'labelled by its heading');
  for (let i = 0; i < 40; i++) await page.keyboard.press('Tab');
  assert(await page.evaluate(() => document.getElementById('help').contains(document.activeElement)), 'Tab stays inside');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  assert(await page.$eval('#help', (d) => !d.open), 'closed');
  assert(await page.evaluate(() => document.activeElement.classList.contains('help-open')), 'focus returns to the button');
  assert(errors.length === 0, errors.join('\n'));
});

run('access: the guide opens on the visitor\'s own system, Mac or Windows', async () => {
  const m = await open({ width: 1440, height: 900 }, { beforeGoto: mac });
  await m.page.click('.top .help-open'); await m.page.waitForTimeout(200);
  assert(await m.page.$eval('#help [role="tab"][aria-selected="true"]', (t) => t.textContent.trim()) === 'Mac', 'Mac first');
  const mt = await m.page.$eval('#help-panel-mac', (p) => p.textContent);
  for (const k of ['Press Tab to highlight each item', 'Option', 'VoiceOver', 'Command', 'Reduce motion']) assert(mt.includes(k), 'Mac tips: ' + k);
  await m.page.keyboard.press('Escape');
  const w = await open({ width: 1440, height: 900 }, { beforeGoto: win });
  await w.page.click('.top .help-open'); await w.page.waitForTimeout(200);
  assert(await w.page.$eval('#help [role="tab"][aria-selected="true"]', (t) => t.textContent.trim()) === 'Windows', 'Windows first');
  const wt = await w.page.$eval('#help-panel-win', (p) => p.textContent);
  for (const k of ['Narrator', 'NVDA', 'Control', 'Animation effects']) assert(wt.includes(k), 'Windows tips: ' + k);
  await w.page.focus('#help [role="tab"][aria-selected="true"]'); await w.page.keyboard.press('ArrowLeft'); await w.page.waitForTimeout(100);
  assert(await w.page.$eval('#help [role="tab"][aria-selected="true"]', (t) => t.textContent.trim()) === 'Mac', 'arrow keys switch tabs');
});

run('access: jump links close the guide and land on the section', async () => {
  const { page } = await open({ width: 1440, height: 900 });
  await page.click('.top .help-open'); await page.waitForTimeout(200);
  const links = await page.$$eval('#help .help-jump a', (as) => as.map((a) => a.getAttribute('href')));
  assert(JSON.stringify(links) === JSON.stringify(['#journey', '#projects', '#tools', '#life', '#contact']), 'links: ' + links);
  await page.click('#help .help-jump a[href="#life"]'); await page.waitForTimeout(1500);
  assert(await page.$eval('#help', (d) => !d.open), 'closed');
  const top = await page.$eval('#life', (s) => s.getBoundingClientRect().top);
  assert(Math.abs(top) < 60, 'at Beyond work: ' + top);
  assert(await page.evaluate(() => document.activeElement.id === 'life'), 'focus on the section');
});

run('access: "Pause all animations" stops every loop and is remembered', async () => {
  const { page } = await open({ width: 1440, height: 900 }, { hash: '#learnsphere', settle: 900 });
  await scrollToEl(page, '#projects .pstage', 0.05); await page.waitForTimeout(800);
  assert(await page.$eval('.demo[data-demo="learn"]', (d) => d.dataset.playing === 'true'), 'demo plays at first');
  await page.click('.top .help-open'); await page.waitForTimeout(200);
  const sw = '#help .motion-switch';
  assert(await page.$eval(sw, (s) => s.getAttribute('role') === 'switch' && s.getAttribute('aria-checked') === 'false'), 'switch off');
  await page.click(sw); await page.waitForTimeout(200);
  assert(await page.$eval(sw, (s) => s.getAttribute('aria-checked') === 'true'), 'switch on');
  await page.keyboard.press('Escape');
  assert(await page.evaluate(() => document.documentElement.classList.contains('motion-off')), 'page marked');
  assert(await page.$$eval('.demo[data-playing="true"]', (d) => d.length) === 0, 'demos stopped');
  await scrollToEl(page, '#life .scene-travel', 0.2); await page.mouse.move(5, 5); await page.waitForTimeout(7000);
  assert(await page.$eval('#life .tv-count', (e) => e.textContent.trim()) === '1 of 6', 'slideshow still');
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations === Infinity).length);
  assert(running === 0, 'looping animations running: ' + running);
  await page.reload(); await page.waitForTimeout(800);
  assert(await page.evaluate(() => document.documentElement.classList.contains('motion-off')), 'remembered after reload');
  await page.click('.top .help-open'); await page.click(sw); await page.keyboard.press('Escape');
  assert(await page.evaluate(() => !document.documentElement.classList.contains('motion-off')), 'can be turned back on');
});

run('access: the guide fits a phone and the button stays in the header', async () => {
  const { page } = await open({ width: 360, height: 740 });
  assert(await page.$eval('.top .help-open', (b) => { const r = b.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 && r.right <= innerWidth; }), 'button 44px and on screen');
  await page.click('.top .help-open'); await page.waitForTimeout(200);
  assert(await page.$eval('#help', (d) => { const r = d.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && d.scrollWidth <= d.clientWidth + 1; }), 'dialog within the screen');
});

// Review of version 13
const motionOff = async (p) => p.addInitScript(() => { try { localStorage.setItem('motion-off', '1'); } catch (e) {} });

run('review13: with animations paused, a picked project and expanded tools are fully visible', async () => {
  const { page } = await open({ width: 1440, height: 900 }, { beforeGoto: motionOff });
  await page.click('#projects .ppick button[aria-controls="proj-learn"]'); await page.waitForTimeout(500);
  assert(await page.$eval('#proj-learn', (a) => getComputedStyle(a).opacity === '1'), 'LearnSphere visible: ' + (await page.$eval('#proj-learn', (a) => getComputedStyle(a).opacity)));
  const t = await page.$('#tools .layer-toggle');
  if (t) { await t.click(); await page.waitForTimeout(500);
    const ops = await page.$$eval('#tools .tool.is-extra', (ts) => ts.filter((e) => e.offsetParent).map((e) => getComputedStyle(e).opacity));
    assert(ops.every((o) => o === '1'), 'extra tools visible: ' + ops); }
});

run('review13: the setting applies before any script runs', async () => {
  const head = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8').split('</head>')[0];
  assert(/<script>[^<]*localStorage\.getItem\('motion-off'\)[^<]*motion-off[^<]*<\/script>/.test(head), 'inline head script applies the saved setting');
  const { page } = await open({ width: 1440, height: 900 }, { beforeGoto: motionOff, settle: 0 });
  assert(await page.evaluate(() => document.documentElement.classList.contains('motion-off')), 'marked');
});

run('review13: the header does not overlap at 320 to 420px', async () => {
  for (const w of [320, 340, 360, 390, 420]) {
    const { page, browser } = await open({ width: w, height: 700 });
    const r = await page.evaluate(() => { const m = document.querySelector('.top .mark').getBoundingClientRect(), n = document.querySelector('.top nav .nav-cta').getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(document.querySelector('.top .mark')); const t = range.getBoundingClientRect(); return { textRight: t.right, navLeft: n.left, markRight: m.right }; });
    assert(r.textRight <= r.navLeft - 4, w + ': name runs under Contact ' + JSON.stringify(r));
    await browser.close();
  }
});

run('review13: picker card names fit their cards at 881 to 1100px', async () => {
  for (const w of [881, 960, 1040, 1100]) {
    const { page, browser } = await open({ width: w, height: 800 });
    const spill = await page.$$eval('#projects .ppick button', (bs) => bs.filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent.trim()));
    assert(spill.length === 0, w + ': ' + spill);
    await browser.close();
  }
});

run('review13: slideshow Play works under reduced motion, and the button tells the truth', async () => {
  const r = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  await scrollToEl(r.page, '#life .scene-travel', 0.2); await r.page.mouse.move(5, 5);
  assert(await r.page.$eval('#life .tv-play', (b) => b.textContent.trim()) === 'Play', 'offers Play');
  await r.page.click('#life .tv-play'); await r.page.mouse.move(5, 5); await r.page.waitForTimeout(7000);
  assert(await r.page.$eval('#life .tv-count', (e) => e.textContent.trim()) === '2 of 6', 'Play moves the slides on');
  const m = await open({ width: 1440, height: 900 });
  await scrollToEl(m.page, '#life .scene-travel', 0.2);
  await m.page.click('.top .help-open'); await m.page.click('#help .motion-switch'); await m.page.keyboard.press('Escape');
  assert(await m.page.$eval('#life .tv-play', (b) => b.textContent.trim()) === 'Play', 'switch turns the button to Play');
});

run('review13: demo button names read well', async () => {
  const { page } = await open({ width: 1440, height: 900 });
  const names = await page.$$eval('.demo-pause', (bs) => bs.map((b) => b.getAttribute('aria-label')));
  assert(names.every((n) => !/the The|the This|the Coffee/.test(n)), 'names: ' + names.join(' | '));
  assert(await page.$eval('.demo[data-demo="site"]', (d) => /four lines of code/.test(d.getAttribute('aria-label'))), 'site demo description counts four lines');
});

run('review13: a paused demo stays paused when animations are switched off and on', async () => {
  const { page } = await open({ width: 1440, height: 900 }, { hash: '#learnsphere', settle: 900 });
  await scrollToEl(page, '#projects .pstage', 0.05); await page.waitForTimeout(600);
  await page.click('#proj-learn .demo-pause'); await page.waitForTimeout(100);
  await page.click('.top .help-open'); await page.click('#help .motion-switch'); await page.click('#help .motion-switch'); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  assert(await page.$eval('.demo[data-demo="learn"]', (d) => d.dataset.playing === 'false'), 'still paused');
});

run('review13: the page behind the guide does not scroll', async () => {
  const { page } = await open({ width: 1440, height: 900 });
  await page.click('.top .help-open'); await page.waitForTimeout(200);
  assert(await page.evaluate(() => getComputedStyle(document.documentElement).overflow === 'hidden' || getComputedStyle(document.body).overflow === 'hidden'), 'page locked');
});
