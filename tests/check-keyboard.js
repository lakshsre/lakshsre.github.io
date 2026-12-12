// Beyond the automated scan: every Tab stop shows a strong focus ring, the page reflows at 320px,
// targets are at least 24px, and text-spacing overrides do not clip text.
const { open, assert, run } = require('./harness');

const RING = () => {
  const el = document.activeElement;
  if (el.tagName === 'IFRAME') return { frame: true, what: 'iframe' };
  if (el === document.body) return { what: 'body', style: 'body', width: 9, ratio: 9, inView: true };
  const p = (c) => (c.match(/[\d.]+/g) || []).slice(0, 4).map(Number);
  const lum = (c) => { const [r, g, b] = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const cs = getComputedStyle(el);
  // The Play buttons ring their whole cabinet; the chess squares draw an inset ring.
  const shown = cs.outlineStyle !== 'none' ? el : (el.closest('.cab') || el);
  const s = getComputedStyle(shown);
  const width = parseFloat(s.outlineWidth);
  const ring = p(s.outlineColor);
  let bg = null; for (let e = shown.parentElement; e; e = e.parentElement) { const c = p(getComputedStyle(e).backgroundColor); if (c.length && (c.length < 4 || c[3] > 0.9)) { bg = c; break; } }
  if (!bg) bg = [246, 245, 240];
  const r = el.getBoundingClientRect();
  return { what: (el.id ? '#' + el.id : '') + '.' + String(el.className.baseVal ?? el.className).split(' ')[0] + ' ' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24), style: s.outlineStyle, width, ratio: bg ? +cr(ring, bg).toFixed(2) : 0, inView: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth };
};

run('keyboard: every Tab stop is visible, ringed at 3:1 or better, and nothing traps focus', async () => {
  const { page } = await open({ width: 1440, height: 900 });
  const seen = [], bad = [];
  for (let i = 0; i < 260; i++) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(RING);
    if (seen.length && f.what === seen[0].what) break;
    if (f.frame) continue; // inside the prototype frame: its ring is checked in check-projects.js
    seen.push(f);
    if (f.style === 'none' || f.width < 2 || f.ratio < 3 || !f.inView) bad.push(f);
  }
  assert(seen.length > 60, 'Tab stops reached: ' + seen.length);
  assert(bad.length === 0, 'weak or hidden focus:\n' + bad.map((b) => JSON.stringify(b)).join('\n'));
  console.log('  tab stops: ' + seen.length);
});

for (const w of [320, 390]) {
  run(`keyboard: reflow at ${w}px, nothing scrolls sideways`, async () => {
    const { page } = await open({ width: w, height: 640 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sideways scroll at ' + w);
  });
}

run('keyboard: targets are at least 24 by 24 px (WCAG 2.5.8)', async () => {
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const { page } = await open(vp);
    const small = await page.$$eval('a[href], button, [role="tab"], [tabindex="0"]', (els) => els.filter((e) => {
      if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') return false;
      if (e.closest('dialog:not([open]), [hidden], [inert]')) return false;
      const r = e.getBoundingClientRect();
      if (!r.width) return false;
      // Links inside a sentence are exempt (WCAG 2.5.8, inline exception).
      if (e.tagName === 'A' && e.closest('p, li') && !e.closest('nav') && getComputedStyle(e).display === 'inline') return false;
      return r.width < 24 || r.height < 24;
    }).map((e) => e.tagName + '.' + e.className + ' ' + (e.textContent || '').trim().slice(0, 20)));
    assert(small.length === 0, vp.width + ': small targets: ' + small.join(' | '));
  }
});

run('keyboard: text-spacing overrides (WCAG 1.4.12) do not clip text', async () => {
  const { page } = await open({ width: 1280, height: 900 });
  await page.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }' });
  await page.waitForTimeout(400);
  const clipped = await page.$$eval('main p, main li, main h2, main h3, main dd, main dt, main figcaption span, main button, main a', (els) => els.filter((e) => {
    if (e.closest('.demo, svg, [hidden], [inert], .chessboard, .tv-slide:not(.is-on)')) return false;
    const cs = getComputedStyle(e);
    if (!e.offsetParent) return false;
    const clips = (n) => { for (let x = n; x && x !== document.body; x = x.parentElement) { const o = getComputedStyle(x); if (o.overflow !== 'visible' || o.overflowX !== 'visible') return x; } return null; };
    const c = clips(e); if (!c) return false;
    const r = e.getBoundingClientRect(), b = c.getBoundingClientRect();
    return (r.bottom > b.bottom + 2 || r.right > b.right + 2) && c.scrollWidth <= c.clientWidth && cs.textOverflow !== 'ellipsis';
  }).map((e) => e.tagName + '.' + e.className + ' ' + e.textContent.trim().slice(0, 30)));
  assert(clipped.length === 0, 'clipped: ' + clipped.slice(0, 10).join(' | '));
});
