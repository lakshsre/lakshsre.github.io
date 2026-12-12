// Final-review findings for version 11: focus rings on dark panels, dimmed timeline contrast,
// game thumbnails in the games' own colours, stage.js colours.
const fs = require('fs'), path = require('path');
const { open, assert, scrollToEl, run, ROOT } = require('./harness');

const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

(async () => {
  await run('focus rings stand out on dark panels (3:1)', async () => {
    const { page, browser } = await open({ width: 1440, height: 900 });
    const out = [];
    for (const sel of ['#proj-pace [role="tab"][aria-selected="true"]', '#proj-pace .proto-open', '#tools .layer-toggle', '#card-games .cab-play', '#card-games a[href*="github.com"]']) {
      await scrollToEl(page, sel, 0.4); await page.waitForTimeout(500);
      await page.focus(sel); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
      const r = await page.evaluate((sel) => {
        const el = document.activeElement; if (!el || !el.matches(sel)) return { sel, focused: false };
        const p = (c) => (c.match(/[\d.]+/g) || []).slice(0, 4).map(Number);
        const shown = getComputedStyle(el).outlineStyle !== 'none' ? el : (el.closest('.cab') || el); // the Play button rings its whole cabinet
        const ring = p(getComputedStyle(shown).outlineColor);
        let bg = null; for (let e = shown.parentElement; e; e = e.parentElement) { const c = p(getComputedStyle(e).backgroundColor); if (c.length && (c.length < 4 || c[3] > 0.9)) { bg = c; break; } }
        return { sel, ring, bg, style: getComputedStyle(shown).outlineStyle };
      }, sel);
      out.push(r);
    }
    for (const r of out) assert(r.focused !== false && r.style !== 'none' && cr(r.ring, r.bg) >= 3, 'focus ring contrast: ' + JSON.stringify(r) + ' ' + (r.ring && r.bg ? cr(r.ring, r.bg).toFixed(2) : ''));
    await browser.close();
  });

  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await run(`dimmed timeline entries still pass AA at ${vp.width}`, async () => {
      const { page, browser } = await open(vp);
      await page.$eval('#journey', (e) => e.scrollIntoView()); await page.waitForTimeout(500);
      await page.evaluate(() => window.Site.journey.goTo(5, { instant: true })); await page.waitForTimeout(1200);
      const items = await page.$$eval('#journey .step:not(.is-active) :is(p, li, h3)', (els) => els.filter((e) => e.textContent.trim() && e.getBoundingClientRect().height).map((e) => {
        const p = (c) => (c.match(/[\d.]+/g) || []).slice(0, 4).map(Number);
        let op = 1; for (let x = e; x; x = x.parentElement) op *= parseFloat(getComputedStyle(x).opacity);
        let bg = null; for (let x = e; x; x = x.parentElement) { const c = p(getComputedStyle(x).backgroundColor); if (c.length && (c.length < 4 || c[3] > 0.9)) { bg = c; break; } }
        const cs = getComputedStyle(e), size = parseFloat(cs.fontSize);
        return { t: e.textContent.trim().slice(0, 24), fg: p(cs.color), bg, op, large: size >= 24 || (size >= 18.6 && +cs.fontWeight >= 700) };
      }));
      const bad = items.filter((i) => { const fg = i.fg.map((v, k) => k < 3 ? v * i.op + i.bg[k] * (1 - i.op) : v); return cr(fg, i.bg) < (i.large ? 3 : 4.5); });
      assert(items.length > 10 && bad.length === 0, `${bad.length} dimmed items below AA, e.g. ` + JSON.stringify(bad.slice(0, 3)));
      await browser.close();
    });
  }

  await run('game thumbnails keep the games\' own colours', async () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const art = (cls) => html.split(`class="cab ${cls}"`)[1].split('</svg>')[0];
    assert(/#0b1b2e/i.test(art('cab-mines')) && /#24496f/i.test(art('cab-mines')), 'Minesweeper thumbnail in its game colours');
    assert(/#5ab8ff/i.test(art('cab-shooter')), 'Space shooter thumbnail in its game colours');
    assert(/#1d2735/i.test(art('cab-snake')), 'Snake thumbnail in its game colours');
  });

  await run('demo colours in stage.js match the stylesheet', async () => {
    const js = fs.readFileSync(path.join(ROOT, 'js/stage.js'), 'utf8'), css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
    // Every colour the demos animate is a palette token, apart from the wrong-answer reds.
    const tokens = new Set((css.split(':root')[1] || '').split('}')[0].match(/#[0-9a-fA-F]{6}/g).map((c) => c.toLowerCase()));
    const used = [...new Set((js.match(/#[0-9A-Fa-f]{6}/g) || []).map((c) => c.toLowerCase()))];
    const off = used.filter((c) => !tokens.has(c) && !['#7a2e3b', '#d9707f'].includes(c));
    assert(used.length > 3 && off.length === 0, 'colours outside the palette: ' + off);
  });
})();
