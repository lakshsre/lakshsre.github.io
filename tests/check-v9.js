// Version 9: work stories, ICPM projects with decks, résumé, collapsed tools, new section order.
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { open, assert, run, ROOT } = require('./harness');

const RESUME = 'resume/Lakshmikanth_Sreepathy_Resume.pdf';
const crypto = require('crypto');
// Teammates asked not to be named; their names are kept out of the repo, so the check compares word hashes.
const HIDDEN = ["3436a667fbb8f881", "bf9a8f24ea2e6b51", "70faf6f9bb907ff8", "ca9857f2337f0e57"];
const named = (text) => text.toLowerCase().split(/[^a-z]+/).some((w) => w && HIDDEN.includes(crypto.createHash('sha256').update(w).digest('hex').slice(0, 16)));
const TABS = ['LearnSphere', 'The Second Plate', 'MoveMate', 'WanderWise', 'Coffee-chat tracker', 'This website', 'Games'];

(async () => {
  await run('section order and menu', async () => {
    const { page, browser, errors } = await open();
    const ids = await page.$$eval('section[id], footer[id]', (s) => s.map((e) => e.id));
    assert(JSON.stringify(ids) === JSON.stringify(['journey', 'projects', 'tools', 'life', 'contact']), 'order: ' + ids);
    const nav = await page.$$eval('header nav a', (a) => a.map((e) => e.textContent.trim()));
    assert(JSON.stringify(nav) === JSON.stringify(['Experience', 'Projects', 'Tools', 'Contact']), 'menu: ' + nav);
    assert(await page.$eval('header nav a', (a) => a.getAttribute('href')) === '#journey', 'Experience links to the journey');
    assert(!(await page.$('#about')) && !(await page.$('#work')), 'About and Work removed');
    assert(/deciding what to build/.test(await page.$eval('.hero', (h) => h.textContent)), 'hero carries the About idea');
    assert(await page.$eval('.hero a.btn[href="#journey"]', (a) => a.textContent.trim()) === 'See my experience', 'See my experience button');
    assert(errors.length === 0, errors.join('\n'));
    await browser.close();
  });

  await run('hero: résumé download and GitHub, no highlighted figures', async () => {
    const { page, browser } = await open();
    const dl = await page.$eval('.hero a[download]', (a) => ({ href: a.getAttribute('href'), text: a.textContent.trim() }));
    assert(dl.href === RESUME && dl.text === 'Download résumé', JSON.stringify(dl));
    assert(fs.existsSync(path.join(ROOT, RESUME)), 'résumé file missing');
    const pages = execSync(`pdfinfo "${path.join(ROOT, RESUME)}"`).toString().match(/Pages:\s+(\d+)/)[1];
    assert(pages === '1', 'résumé pages: ' + pages);
    for (const where of ['.hero', '#contact']) {
      const gh = await page.$(`${where} a[href="https://github.com/lakshsre"]`);
      assert(gh, 'GitHub link in ' + where);
    }
    const heroText = await page.$eval('.hero', (h) => h.innerText);
    assert(!/\$\d/.test(heroText), 'hero shows a dollar figure');
    const body = await page.evaluate(() => document.body.innerText);
    assert(!/353-5756/.test(body), 'phone number on the page');
    await browser.close();
  });

  await run('certificate: verified credential linked from the Experience timeline', async () => {
    const { page, browser } = await open();
    const CRED = 'https://credential.productleadership.com/credential/d50c5308-0ee4-40b9-8f37-200506e523b2';
    const a = await page.$(`#journey a[href="${CRED}"]`);
    assert(a && await a.getAttribute('target') === '_blank', 'credential link in the journey');
    await browser.close();
  });

  await run('copy: chess medal, US spelling', async () => {
    const { page, browser } = await open();
    const t = await page.evaluate(() => document.body.innerText);
    assert(/Two-time national medalist, at the Under-14 and Under-16 championships/.test(t), 'chess line');
    assert(!/favourite|colour|centre\b/i.test(t), 'British spelling');
    await browser.close();
  });

  // Journey motion that people notice (Task 4)
  const atProgress = (page, p) => page.evaluate((p) => { const s = document.getElementById('journey');
    scrollTo(0, s.getBoundingClientRect().top + scrollY + (s.offsetHeight - innerHeight) * p); }, p);
  const camW = (page) => page.$eval('.jmap', (s) => parseFloat(s.getAttribute('viewBox').split(' ')[2]));
  await run('journey: Version 1 motion (wide city shots, no pull-out, thin route, no glow, no pulse), linked timeline', async () => {
    const { page, browser, errors } = await open({ width: 1440, height: 900 });
    const legs = await page.evaluate(() => window.Site.journey.legs);
    const keys = await page.evaluate(() => window.Site.journey.keys);
    await atProgress(page, keys[3]); await page.waitForTimeout(1500);
    const city = await camW(page);
    assert(Math.abs(city - 46) / 46 < 0.1, `city shot is about 46 map units wide, as Version 1 shows at 1440: ${city.toFixed(1)}`);
    await atProgress(page, (legs[2][0] + legs[2][1]) / 2); await page.waitForTimeout(1500);
    const flying = await camW(page);
    assert(flying <= city * 1.02 + 0.5, `no pull-out mid-leg: ${flying.toFixed(1)} vs city ${city.toFixed(1)}`);
    const stroke = await page.evaluate(() => { const svg = document.querySelector('.jmap'), seg = document.getElementById('seg2');
      return parseFloat(getComputedStyle(seg).strokeWidth) * svg.clientWidth / parseFloat(svg.getAttribute('viewBox').split(' ')[2]); });
    assert(stroke >= 2.5 && stroke <= 3.5, 'route is about 3px on screen: ' + stroke.toFixed(1));
    assert((await page.$$('.seg-glow')).length === 0, 'no glow copies under the route');
    // Timeline: fill grows with scroll and reaches the active dot; others dim
    const tl = async () => page.evaluate(() => {
      const f = document.querySelector('.tl-fill').getBoundingClientRect(), act = document.querySelector('.step.is-active');
      const dot = act && act.querySelector('.tl-dot') ? act.querySelector('.tl-dot').getBoundingClientRect() : null;
      const op = [...document.querySelectorAll('#journey .step')].map((s) => ({ on: s.classList.contains('is-active'), o: parseFloat(getComputedStyle(s).opacity) }));
      return { h: f.height, bottom: f.bottom, dot: dot ? dot.top + dot.height / 2 : null, op };
    });
    await page.evaluate(() => document.querySelector('.step[data-step="2"]').scrollIntoView({ block: 'center' })); await page.waitForTimeout(1500);
    const a = await tl();
    await page.evaluate(() => document.querySelector('.step[data-step="5"]').scrollIntoView({ block: 'center' })); await page.waitForTimeout(1500);
    const b = await tl();
    assert(b.h > a.h + 100, `fill grows with scroll (${a.h.toFixed(0)} to ${b.h.toFixed(0)})`);
    assert(b.dot !== null && b.bottom >= b.dot - 2, `fill reaches the active dot (${b.bottom.toFixed(0)} vs ${b.dot})`);
    assert(b.op.every((x) => x.on ? x.o === 1 : x.o <= 0.8), 'active entry full strength, others dimmed (but still readable, see check-v11review): ' + JSON.stringify(b.op));
    // No pulse when a city's pin lands (travelling forward, Trichy to Chennai)
    await page.evaluate(() => document.querySelector('.step[data-step="2"]').scrollIntoView({ block: 'center' })); await page.waitForTimeout(1500);
    await page.evaluate(() => document.querySelector('.step[data-step="3"]').scrollIntoView({ block: 'center' }));
    let pulsed = false;
    for (let i = 0; i < 25 && !pulsed; i++) { pulsed = (await page.$$('.tl-dot.is-pulse')).length > 0; await page.waitForTimeout(100); }
    assert(!pulsed, 'no dot pulse');
    assert(errors.length === 0, errors.join('\n'));
    await browser.close();
  });

  await run('journey: reduced motion has no camera flight and no pulse', async () => {
    const { page, browser } = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
    const legs = await page.evaluate(() => window.Site.journey.legs);
    const keys = await page.evaluate(() => window.Site.journey.keys);
    await atProgress(page, keys[3]); await page.waitForTimeout(500);
    const city = await camW(page);
    await atProgress(page, (legs[2][0] + legs[2][1]) / 2 + 0.001); await page.waitForTimeout(500);
    const mid = await camW(page);
    assert(Math.abs(mid - city) / city < 0.01, `no pull-out under reduced motion (${mid.toFixed(1)} vs ${city.toFixed(1)})`);
    await page.evaluate(() => document.querySelector('.step[data-step="5"]').scrollIntoView({ block: 'center' })); await page.waitForTimeout(800);
    assert((await page.$$('.tl-dot.is-pulse')).length === 0, 'no pulse under reduced motion');
    await browser.close();
  });

  // Click a stop to travel there (Task 5)
  const settle = async (page) => { await page.waitForTimeout(1900); return page.evaluate(() => ({ focus: window.Site.journey.focus, stop: +document.querySelector('.journey-map').dataset.stop })); };
  await run('click: bar, dots and pins take you to that part of the journey', async () => {
    const { page, browser, errors } = await open({ width: 1440, height: 900 });
    await page.$eval('#journey', (e) => e.scrollIntoView()); await page.waitForTimeout(800);
    const bar = await page.$$eval('.timeline .timeline-stop', (b) => b.map((x) => ({ tag: x.tagName, text: x.textContent.trim(), go: x.dataset.go })));
    assert(JSON.stringify(bar.map((b) => b.text)) === JSON.stringify(['Born', 'NIT Trichy', 'Chennai', 'Mastercard', 'Ross']) && bar.every((b) => b.tag === 'BUTTON'), 'bar buttons: ' + JSON.stringify(bar));
    await page.click('.timeline-stop[data-go="5"]'); let w = await settle(page);
    assert(w.focus === 5 && w.stop === 4, 'Mastercard: ' + JSON.stringify(w));
    assert(await page.$eval('.timeline-stop[data-go="5"]', (b) => b.getAttribute('aria-current')) === 'step', 'active stop marked for screen readers');
    await page.click('.step[data-step="2"] .tl-dot'); w = await settle(page);
    assert(w.focus === 2 && w.stop === 2, 'NIT dot: ' + JSON.stringify(w));
    await page.click('.pin[data-stop="1"] .pin-go'); w = await settle(page);
    assert(w.focus === 1 && w.stop === 1, 'Thiruvananthapuram pin: ' + JSON.stringify(w));
    // Review Focus 1: a second click during a glide wins
    await page.click('.timeline-stop[data-go="1"]'); await page.waitForTimeout(250); await page.click('.timeline-stop[data-go="3"]'); w = await settle(page);
    assert(w.focus === 3, 'second click wins: ' + JSON.stringify(w));
    // Review Focus 2: the wheel stops a glide
    await page.click('.timeline-stop[data-go="7"]'); await page.waitForTimeout(200);
    await page.mouse.move(300, 400); await page.mouse.wheel(0, 30);
    const y0 = await page.evaluate(() => scrollY); await page.waitForTimeout(400); const y1 = await page.evaluate(() => scrollY);
    assert(Math.abs(y1 - y0) < 60, `wheel stops the glide (moved ${y1 - y0}px after the wheel)`);
    // Keyboard: Tab to a stop, Enter travels
    await page.focus('.timeline-stop[data-go="2"]'); await page.keyboard.press('Enter'); w = await settle(page);
    assert(w.focus === 2, 'Enter on a stop travels: ' + JSON.stringify(w));
    assert(errors.length === 0, errors.join('\n'));
    await browser.close();
  });

  await run('click: phone bar buttons are 44px and apart; resize keeps the map on the entry', async () => {
    const { page, browser } = await open({ width: 390, height: 844 });
    await page.$eval('#journey', (e) => e.scrollIntoView()); await page.waitForTimeout(800);
    const boxes = await page.$$eval('.timeline .timeline-stop', (b) => b.map((x) => x.getBoundingClientRect()).map((r) => ({ l: r.left, r: r.right, h: r.height, vis: r.width > 0 })));
    assert(boxes.every((b) => b.vis && b.h >= 44), 'bar buttons visible and 44px tall: ' + JSON.stringify(boxes));
    for (let i = 1; i < boxes.length; i++) assert(boxes[i].l >= boxes[i - 1].r - 0.5, 'bar buttons overlap at ' + i);
    await page.click('.timeline-stop[data-go="5"]'); await page.waitForTimeout(1900);
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(1500);
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(1800);
    const w = await page.evaluate(() => ({ focus: window.Site.journey.focus, stop: +document.querySelector('.journey-map').dataset.stop, want: window.Site.journey.stopOf(window.Site.journey.focus) }));
    assert(w.stop === w.want, 'after rotating, the map shows the focused entry\'s city: ' + JSON.stringify(w));
    await browser.close();
  });

  await run('click: reduced motion lands at once', async () => {
    const { page, browser } = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
    await page.$eval('#journey', (e) => e.scrollIntoView()); await page.waitForTimeout(400);
    await page.click('.timeline-stop[data-go="7"]'); await page.waitForTimeout(150);
    const target = await page.evaluate(() => window.Site.journey.scrollFor(7));
    assert(Math.abs((await page.evaluate(() => scrollY)) - target) < 2, 'jumped straight to Ross');
    await browser.close();
  });

  for (const vp of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    await run(`no sideways scroll or clipped text at ${vp.width}`, async () => {
      const { page, browser, errors } = await open(vp);
      for (const id of ['journey', 'projects', 'tools', 'life', 'contact']) {
        await page.$eval('#' + id, (e) => e.scrollIntoView());
        await page.waitForTimeout(250);
      }
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert(over <= 0, 'page overflows by ' + over);
      const bad = await page.$$eval('#journey .step *, #projects *', (els) => els
        .filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible' && e.children.length === 0)
        .map((e) => e.className + ': ' + e.textContent.slice(0, 30)));
      assert(bad.length === 0, 'clipped: ' + bad.join(' | '));
      assert(errors.length === 0, errors.join('\n'));
      await browser.close();
    });
  }
})();
