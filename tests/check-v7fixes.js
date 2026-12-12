const { open, assert, scrollToEl, run } = require('./harness');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');

run('v7 fixes: hover motion only on devices that hover', async () => {
  // Every rule whose selector has :hover and which moves something must sit inside @media (hover: hover).
  const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
  const bad = []; const stack = []; let i = 0, sel = '';
  while (i < css.length) {
    const ch = css[i];
    if (ch === '{') { stack.push(sel.trim()); sel = ''; }
    else if (ch === '}') { stack.pop(); sel = ''; }
    else if (ch === ';' && stack.length && !stack[stack.length - 1].startsWith('@')) { sel = ''; }
    else sel += ch;
    if (ch === '{') {
      const s = stack[stack.length - 1];
      if (!s.startsWith('@') && /:hover/.test(s)) {
        const end = css.indexOf('}', i), body = css.slice(i + 1, end);
        const inHover = stack.some((x) => /@media[^{]*\(hover:\s*hover\)/.test(x));
        if (/transform|animation|box-shadow/.test(body) && !inHover) bad.push(s);
      }
    }
    i++;
  }
  assert(bad.length === 0, 'moving :hover rules outside @media (hover: hover): ' + bad.join(' | '));
});

run('v7 fixes: journey visit is counted, chess note always present, copy consistent', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 }, { beforeGoto: async (p) => p.route(/googletagmanager\.com|google-analytics\.com/, (r) => r.abort()) });
  try {
    await page.evaluate(() => window.Site.analytics.init('G-TEST123'));
    await scrollToEl(page, '.step[data-step="3"]', 0.3); await page.waitForTimeout(800);
    const seen = await page.evaluate(() => (window.dataLayer || []).filter((a) => a[0] === 'event' && a[1] === 'section_view').map((a) => a[2].section));
    assert(seen.includes('journey'), 'journey section_view sent: ' + JSON.stringify(seen));
    const note = await page.$eval('.chess-note', (n) => ({ hidden: n.hidden, text: n.textContent.trim(), live: n.getAttribute('aria-live') }));
    assert(!note.hidden && note.text === '' && note.live === 'polite', 'chess note region always present and empty before solving: ' + JSON.stringify(note));
    const contact = await page.$eval('#contact', (c) => c.textContent);
    for (const r of ['product management', 'marketing management', 'technical strategy']) assert(contact.includes(r), 'contact names ' + r);
    assert(await page.$$eval('.hero-sub > p', (ps) => ps.length) === 2, 'hero intro is two paragraphs (no filler line)');
  } finally { await browser.close(); }
});

run('v7 fixes: diver faces where he swims, rackets stand on the floor', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await scrollToEl(page, '.scene-travel', 0.3); await page.click('.scene-travel .tv-next'); await page.waitForTimeout(800);
    const facing = await page.evaluate(async () => {
      const g = document.querySelector('.tv-slide.is-on .sc-swimmer'), a = g.getAnimations().find((x) => x.animationName === 'sc-swim');
      const out = [];
      for (const f of [0.25, 0.75]) {
        a.pause(); a.currentTime = a.effect.getComputedTiming().duration * f;
        await new Promise((r) => requestAnimationFrame(r));
        const head = g.querySelector('.sc-diver-body circle').getBoundingClientRect(), body = g.querySelector('.sc-diver-body ellipse').getBoundingClientRect();
        const x1 = g.getBoundingClientRect().x;
        a.currentTime = a.effect.getComputedTiming().duration * (f + 0.02); await new Promise((r) => requestAnimationFrame(r));
        const x2 = g.getBoundingClientRect().x;
        out.push({ moving: Math.sign(x2 - x1), facing: Math.sign((head.x + head.width / 2) - (body.x + body.width / 2)) });
      }
      return out;
    });
    assert(facing.every((f) => f.moving !== 0 && f.moving === f.facing), 'diver faces his direction of travel: ' + JSON.stringify(facing));
    const handles = await page.$$eval('[data-scene="badminton"] .sc-handle', (ps) => ps.map((p) => Math.max(...p.getAttribute('d').match(/[\d.]+/g).filter((_, i) => i % 2 === 1).map(Number))));
    assert(handles.every((y) => y <= 80), 'racket handles end at the floor line (y 80): ' + handles);
  } finally { await browser.close(); }
});
