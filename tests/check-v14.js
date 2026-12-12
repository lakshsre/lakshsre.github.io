// Version 14: dotted field behind the photo, a clearer header, the certificate button,
// a new Beyond work line, game art that moves like the rest of the page, and one set of equal project cards.
const { open, assert, scrollToEl, run } = require('./harness');
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

run('v14: the dotted field behind the photo is visible again', async () => {
  const { page } = await open({ width: 1440, height: 900 });
  const r = await page.evaluate(() => { const bi = getComputedStyle(document.querySelector('.hero'), '::before').backgroundImage; const bg = getComputedStyle(document.querySelector('.night')).backgroundColor; return { bi, bg }; });
  const dot = (r.bi.match(/rgba?\(([^)]+)\)/) || [])[1].split(',').slice(0, 3).map(Number);
  const bg = r.bg.match(/\d+/g).slice(0, 3).map(Number);
  const ratio = (Math.max(lum(dot), lum(bg)) + 0.05) / (Math.min(lum(dot), lum(bg)) + 0.05);
  assert(ratio >= 1.4, 'dots barely show: ' + ratio.toFixed(2));
});

run('v14: the header separates navigation from the accessibility button', async () => {
  const { page } = await open({ width: 1440, height: 900 });
  const r = await page.evaluate(() => {
    const nav = document.querySelector('.top nav').getBoundingClientRect(), help = document.querySelector('.top .help-open'), h = help.getBoundingClientRect();
    const cta = getComputedStyle(document.querySelector('.top nav .nav-cta'));
    const span = help.querySelector('span'); const sr = span.getBoundingClientRect();
    return { gap: h.left - nav.right, w: h.width, h: h.height, cta: cta.backgroundColor, textShown: sr.width > 2, divider: getComputedStyle(help, '::before').content };
  });
  assert(r.gap >= 16 && r.gap <= 60, 'accessibility sits right after the links: ' + r.gap);
  assert(r.w === 44 && r.h === 44 && !r.textShown, 'round icon button: ' + JSON.stringify(r));
  assert(/245, 180, 0/.test(r.cta), 'Contact is the gold call to action: ' + r.cta);
  assert(await page.$eval('.top .help-open', (b) => /Accessibility/.test(b.getAttribute('aria-label'))), 'named');
});

run('v14: the certificate has a clear View certificate button', async () => {
  const { page } = await open({ width: 1440, height: 900 });
  const r = await page.evaluate(() => {
    const step = [...document.querySelectorAll('#journey .step')].find((s) => /Institute of Product Leadership/.test(s.textContent));
    const a = step.querySelector('a.tl-cred'), b = a.getBoundingClientRect();
    return { titleLink: !!step.querySelector('h3 a'), href: a.getAttribute('href'), text: a.textContent.replace(/\s+/g, ' ').trim(), h: b.height, icon: !!a.querySelector('svg'), newTab: a.target === '_blank' };
  });
  assert(!r.titleLink, 'title is not a hidden link');
  assert(/credential\.productleadership\.com/.test(r.href) && r.newTab, 'links to the credential');
  assert(/View certificate/.test(r.text) && /new tab/.test(r.text) && r.icon && r.h >= 44, JSON.stringify(r));
});

run('v14: a sharper Beyond work line', async () => {
  const { page } = await open({ width: 1440, height: 900 });
  const t = await page.$eval('#life .section-head p', (p) => p.textContent.trim());
  assert(t !== 'Chess, travel, a badminton court, two collections and the games I build for fun. Start with the puzzle.' && /mate in one/.test(t), t);
});

run('v14: game art moves while on screen, like the other panels, and stops when asked', async () => {
  const run1 = async (opts) => { const o = await open({ width: 1440, height: 900 }, opts || {}); return o.page; };
  const states = (p) => p.evaluate(() => document.getAnimations().filter((a) => a.animationName && a.effect.target.closest && a.effect.target.closest('#card-games .cab-art')).map((a) => a.playState));
  let page = await run1();
  assert((await states(page)).every((s) => s !== 'running'), 'still off screen');
  await scrollToEl(page, '#card-games', 0.3); await page.mouse.move(5, 5); await page.waitForTimeout(1200);
  const on = await states(page);
  assert(on.length >= 4 && on.every((s) => s === 'running'), 'all running on screen, no hover needed: ' + on);
  page = await run1({ reducedMotion: 'reduce' });
  await scrollToEl(page, '#card-games', 0.3); await page.waitForTimeout(800);
  assert((await states(page)).every((s) => s !== 'running'), 'still under reduced motion');
});

run('v14: one set of seven project cards, all the same size, no group headings', async () => {
  for (const w of [1440, 1100, 960]) {
    const { page, browser } = await open({ width: w, height: 900 });
    const r = await page.evaluate(() => ({ heads: document.querySelectorAll('#projects .ppick-h, #projects .ppick [role="group"] > p').length, sizes: [...document.querySelectorAll('#projects .ppick button')].map((b) => Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height)), group: document.querySelector('#projects .ppick').getAttribute('aria-label') }));
    assert(r.heads === 0, w + ': headings left');
    assert(r.sizes.length === 7 && new Set(r.sizes).size === 1, w + ': sizes ' + r.sizes);
    assert(r.group === 'Choose a project', 'the cards are one labelled group');
    await browser.close();
  }
});
