const { open, assert, run } = require('./harness');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');

run('quality: no sideways scroll at four widths', async () => {
  for (const w of [375, 768, 1280, 1440]) {
    const { page, browser } = await open({ width: w, height: 900 });
    try {
      // Walk down the page so scroll-driven states (journey, reveals) are exercised too.
      const h = await page.evaluate(() => document.body.scrollHeight);
      for (let y = 0; y < h; y += 700) { await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y); await page.waitForTimeout(40); }
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
      assert(m.sw <= m.iw, `width ${w}: scrollWidth ${m.sw} > ${m.iw}`);
    } finally { await browser.close(); }
  }
});

run('quality: tap targets 44px in the new sections', async () => {
  for (const w of [375, 1440]) {
    const { page, browser } = await open({ width: w, height: 900 });
    try {
      const small = await page.evaluate(() => {
        const out = [];
        document.querySelectorAll('#projects, #tools, #life').forEach((sec) => {
          sec.querySelectorAll('button, a, [role="tab"]').forEach((el) => {
            if (!el.offsetParent) return;
            if (el.tagName === 'A' && getComputedStyle(el).display === 'inline') return; // inline text links exempt
            const r = el.getBoundingClientRect();
            if (r.width < 44 - 0.5 || r.height < 44 - 0.5) out.push((el.className || el.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
          });
        });
        return out;
      });
      // Chess squares are allowed down to 42px at 375 (ledgered ruling).
      const bad = small.filter((s) => !(w === 375 && /^sq /.test(s) && +s.split(' ').pop().split('x')[0] >= 42));
      assert(bad.length === 0, `width ${w}: small targets: ${[...new Set(bad)].slice(0, 8).join(', ')}`);
    } finally { await browser.close(); }
  }
});

run('quality: reduced motion leaves nothing running', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  try {
    const h = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < h; y += 800) { await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y); await page.waitForTimeout(60); }
    await page.waitForTimeout(1000);
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running')
      .map((a) => (a.effect && a.effect.target && (a.effect.target.getAttribute('class') || a.effect.target.tagName)) + ':' + (a.animationName || a.constructor.name)));
    const gsapActive = await page.evaluate(() => window.gsap ? window.gsap.globalTimeline.getChildren(true, true, false).filter((t) => t.isActive()).length : 0);
    assert(running.length === 0, 'running animations: ' + running.join(', '));
    assert(gsapActive === 0, 'active GSAP tweens: ' + gsapActive);
  } finally { await browser.close(); }
});

run('quality: every section reads without JavaScript', async () => {
  const { page, browser } = await open({ width: 390, height: 844 }, { javaScriptEnabled: false });
  try {
    const t = await page.evaluate(() => {
      const vis = (sel) => { const e = document.querySelector(sel); return e ? e.innerText : ''; };
      return { journey: vis('#journey'), about: vis('.hero'), projects: vis('#projects'), tools: vis('#tools'), life: vis('#life'), contact: vis('#contact') };
    });
    assert(t.journey.includes('Michigan Ross') || t.journey.includes('Ross'), 'journey text');
    assert(t.about.includes('engineer turned MBA candidate') && t.journey.includes('Institute of Product Leadership'), 'hero and journey text');
    for (const n of ['Coffee-chat tracker', 'LearnSphere', 'This website', 'PaceMate']) assert(t.projects.includes(n), 'project ' + n);
    assert(t.tools.includes('Oracle Database') && t.tools.includes('NVDA'), 'tools text');
    assert(t.life.includes('Hampta Pass') && t.life.includes('Under-16'), 'life text');
    assert(t.contact.length > 20, 'contact text');
  } finally { await browser.close(); }
});

run('quality: page weight under 1 MB (fonts excluded)', async () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  // Slide images and the PaceMate prototype load only when their tab is opened, so they are not part of the page load.
  const refs = [...html.matchAll(/(?<![\w-])(?:src|href)="([^"#:]+?)(?:\?[^"]*)?"/g)].map((m) => m[1]).filter((p) => !/\.pdf$/.test(p) && !p.startsWith('images/slides/') && fs.existsSync(path.join(ROOT, p)) && fs.statSync(path.join(ROOT, p)).isFile()); // PDFs are downloads, not part of the page load
  const files = ['index.html', ...new Set(refs)];
  const total = files.reduce((s, f) => s + fs.statSync(path.join(ROOT, f)).size, 0);
  assert(total < 1000000, 'local bytes ' + total + ' (' + files.join(', ') + ')');
  console.log('  page weight', total, 'bytes across', files.length, 'files');
});
