// Version 11: Kolam colours and fonts.
const fs = require('fs'), path = require('path');
const { open, assert, scrollToEl, run, ROOT } = require('./harness');

const TOKENS = { '--night': '#18234d', '--night-2': '#24336b', '--maize': '#f5b400', '--paper': '#f6f5f0', '--ink': '#161b2e', '--muted': '#5a6072', '--link': '#2a3a80', '--on-night': '#eceef6', '--on-night-muted': '#aab3d1', '--rule': '#dddbd2' };
const OLD = ['#0e2238', '#ffcb05', '#f5f6f3', '#1a3554', '#24466b', '#142033', '#566273', '#164a80', 'rgba(14, 34, 56', 'rgba(14,34,56', 'rgba(255, 203, 5', 'rgba(255,203,5'];

// Contrast of every visible text element against its nearest opaque background
const contrastScan = () => {
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(parseFloat); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage !== 'none' && !/gradient/.test(cs.backgroundImage)) return null; const c = parse(cs.backgroundColor); if (c && c.a > 0.9) return c; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const bad = [];
  document.querySelectorAll('body *').forEach((el) => {
    if (el.closest('svg, script, style, .sr-only, [aria-hidden="true"], .tools-dock, .chessboard')) return;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own) return;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (!r.width || !r.height || cs.visibility === 'hidden' || r.bottom < 0 || r.top > innerHeight) return;
    let op = 1; for (let e = el; e; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
    if (op < 0.95) return; // dimmed on purpose (inactive timeline entries) or mid-reveal
    const fg = parse(cs.color), bg = bgOf(el);
    if (!fg || !bg) return;
    const a = lum(fg), b = lum(bg), cr = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const size = parseFloat(cs.fontSize), large = size >= 24 || (size >= 18.6 && +cs.fontWeight >= 700);
    if (cr < (large ? 3 : 4.5)) bad.push(`${el.tagName.toLowerCase()}.${el.className} "${el.textContent.trim().slice(0, 30)}" ${cr.toFixed(2)}`);
  });
  return bad;
};

run('palette: Kolam tokens, no old navy or maize left', async () => {
  const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8').toLowerCase();
  const root = css.slice(css.indexOf(':root'), css.indexOf('}', css.indexOf(':root')));
  for (const [k, v] of Object.entries(TOKENS)) assert(new RegExp(k + ':\\s*' + v + ';').test(root), `token ${k} is ${v}`);
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').toLowerCase();
  // Tool logos keep their brands; the game thumbnails show the games' own colours
  const outside = html.replace(/<!-- tools:start -->[\s\S]*?<!-- tools:end -->/, '').replace(/<div class="cab-art"[\s\S]*?<\/div>/g, '');
  const files = { 'styles.css': css, 'index.html (outside tools)': outside };
  for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter((x) => x.endsWith('.js'))) files['js/' + f] = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').toLowerCase();
  for (const [f, t] of Object.entries(files)) for (const o of OLD) assert(!decodeURIComponent(t.replace(/%(?![0-9a-f]{2})/g, '%25')).includes(o), `${f} still has ${o}`);
  // The social preview image shows the new indigo, not the old navy
  const og = require('child_process').execFileSync('python3', ['-c', 'from PIL import Image; print(*Image.open("' + path.join(ROOT, 'og.png') + '").convert("RGB").getpixel((5, 5)))']).toString().trim();
  assert(og === '24 35 77', 'og.png background is indigo: ' + og);
  const { page, browser } = await open({ width: 1440, height: 900 });
  const bg = await page.$eval('.night', (e) => getComputedStyle(e).backgroundColor);
  assert(bg === 'rgb(24, 35, 77)', 'night band is indigo: ' + bg);
  await browser.close();
});

for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  run(`palette: text contrast at ${vp.width}`, async () => {
    const { page, browser } = await open(vp);
    await page.waitForTimeout(2500);
    const bad = [];
    for (const sel of ['.hero', '#journey .step[data-step="5"]', '#proj-learn', '#card-games', '#tools', '#life', '#contact']) {
      await scrollToEl(page, sel, 0.3); await page.waitForTimeout(1400);
      for (const b of await page.evaluate(contrastScan)) if (!bad.includes(b)) bad.push(b);
    }
    assert(bad.length === 0, 'low contrast:\n' + bad.join('\n'));
    await browser.close();
  });
}

run('type: Bricolage headings, Familjen text, no code font for labels', async () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert(!/JetBrains/.test(html), 'JetBrains Mono no longer loaded');
  assert(/family=Bricolage\+Grotesque/.test(html), 'Bricolage Grotesque loaded');
  const { page, browser } = await open({ width: 1440, height: 900 });
  const ff = (sel) => page.$eval(sel, (e) => getComputedStyle(e).fontFamily);
  for (const sel of ['.hero-name', '#projects h2', '.step[data-step="5"] h3', '.proj h3', '#life h2', '.contact h2']) assert(/^"?Bricolage Grotesque/.test(await ff(sel)), sel + ' heading font: ' + (await ff(sel)));
  assert(/^"?Familjen Grotesk/.test(await ff('body')), 'body font');
  assert((await page.$eval('.hero-name', (e) => getComputedStyle(e).fontWeight)) === '800', 'hero name in the 800 weight');
  for (const sel of ['.col-h', '.demo-label', '.seeking-label', '.timeline-stop', '.scene-chips span']) {
    const f = await ff(sel);
    assert(!/mono/i.test(f), sel + ' is not monospace: ' + f);
  }
  if (await page.$('.code')) assert(/mono/i.test(await ff('.code')), '.code keeps a monospace face');
  const loaded = await page.evaluate(async () => (await document.fonts.load('800 40px "Bricolage Grotesque"')).length > 0);
  assert(loaded, 'Bricolage 800 is available to the page');
  await browser.close();
});

run('hero and timeline: one-colour name, kolam behind the portrait, ring dots', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  const cols = await page.$$eval('.hero-name .line', (ls) => ls.map((l) => getComputedStyle(l).color));
  assert(cols.length === 2 && cols[0] === cols[1], 'name in one colour: ' + cols);
  const k = await page.evaluate(() => {
    const svg = document.querySelector('.portrait .hero-kolam'), img = document.querySelector('.portrait img');
    if (!svg) return null;
    const a = svg.getBoundingClientRect(), b = img.getBoundingClientRect();
    return { hidden: svg.getAttribute('aria-hidden'), covers: a.left <= b.left && a.right >= b.right && a.top <= b.top && a.bottom >= b.bottom, behind: +getComputedStyle(svg).zIndex < +getComputedStyle(img).zIndex, line: !!svg.querySelector('path') };
  });
  assert(k && k.hidden === 'true' && k.covers && k.behind && k.line, 'kolam sits behind the portrait: ' + JSON.stringify(k));
  const dot = await page.$eval('.step[data-step="3"] .tl-dot', (d) => { const b = getComputedStyle(d, '::before'), a = getComputedStyle(d, '::after'); return { ring: b.borderTopWidth, ringBg: b.backgroundColor, ringW: parseFloat(b.width), centre: a.backgroundColor, centreW: parseFloat(a.width) }; });
  assert(parseFloat(dot.ring) >= 2 && /rgba\(0, 0, 0, 0\)|transparent/.test(dot.ringBg) && dot.centre === 'rgb(245, 180, 0)' && dot.centreW < dot.ringW - 6, 'timeline dot is a dot inside a ring: ' + JSON.stringify(dot));
  await browser.close();
});
