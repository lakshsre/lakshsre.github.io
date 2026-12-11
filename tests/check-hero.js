const { open, assert, run } = require('./harness');

const geo = (page) => page.evaluate(() => {
  const h = document.querySelector('h1.hero-name'), l = h.querySelectorAll('.line');
  const img = document.querySelector('.hero .portrait img');
  const r = (e) => { const b = e.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, h: b.height }; };
  return {
    lines: [...l].map((s) => s.textContent.trim()),
    first: r(l[0]), lh: parseFloat(getComputedStyle(l[0]).lineHeight) || parseFloat(getComputedStyle(h).fontSize),
    name: r(h), img: img && r(img), sw: document.documentElement.scrollWidth, iw: innerWidth,
    nat: img && img.naturalWidth, alt: img && img.alt, wh: img && [img.getAttribute('width'), img.getAttribute('height')],
  };
});

run('hero: full name fits on one line at every width', async () => {
  for (const w of [320, 375, 600, 768, 900, 1024, 1440]) {
    const { page, browser } = await open({ width: w, height: 900 });
    try {
      await page.waitForTimeout(1200);
      const g = await geo(page);
      assert(JSON.stringify(g.lines) === '["Lakshmikanth","Sreepathy"]', `${w}: name lines ${JSON.stringify(g.lines)}`);
      assert(g.first.h < g.lh * 1.3, `${w}: "Lakshmikanth" wraps (height ${g.first.h}, line ${g.lh})`);
      assert(g.sw <= g.iw, `${w}: sideways scroll ${g.sw} > ${g.iw}`);
      const hdr = await page.evaluate(() => { const a = document.querySelector('header .mark').getBoundingClientRect(), b = document.querySelector('header .nav-cta').getBoundingClientRect(); return [a.top + a.height / 2, b.top + b.height / 2]; });
      assert(Math.abs(hdr[0] - hdr[1]) < 6, `${w}: header name and Contact on one row (${hdr.map(Math.round)})`);
    } finally { await browser.close(); }
  }
});

run('hero: portrait placement and attributes', async () => {
  for (const w of [1440, 375]) {
    const { page, browser } = await open({ width: w, height: 900 });
    try {
      await page.waitForTimeout(1500);
      const g = await geo(page);
      assert(g.img, `${w}: portrait present`);
      assert(g.nat === 720, `${w}: portrait is 720px (${g.nat})`);
      assert(g.alt === 'Lakshmikanth Sreepathy', `${w}: alt text`);
      assert(g.wh[0] && g.wh[1], `${w}: width/height attributes`);
      if (w === 1440) assert(g.img.left > g.name.right, 'desktop: portrait right of the name');
      else assert(g.img.bottom <= g.name.top + 1, 'phone: portrait above the name');
    } finally { await browser.close(); }
  }
});

run('hero: no jump while the portrait loads (Review Focus 2)', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 }, {
    beforeGoto: async (p) => p.route('**/images/portrait.webp', async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); r.continue(); }),
  });
  try {
    await page.waitForTimeout(300);
    const before = (await geo(page)).name.top;
    await page.waitForTimeout(2500);
    const g = await geo(page);
    assert(g.nat === 720, 'portrait eventually loads');
    assert(Math.abs(g.name.top - before) < 1, `name moved from ${before} to ${g.name.top}`);
  } finally { await browser.close(); }
});

run('hero: portrait without JS and with reduced motion', async () => {
  let { page, browser } = await open({ width: 375, height: 800 }, { javaScriptEnabled: false });
  try { assert(await page.$eval('.hero .portrait img', (i) => i.offsetHeight > 0), 'no-JS portrait visible'); } finally { await browser.close(); }
  ({ page, browser } = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' }));
  try {
    await page.waitForTimeout(300);
    assert(await page.$eval('.hero .portrait', (f) => getComputedStyle(f).opacity === '1'), 'reduced motion: portrait fully shown');
  } finally { await browser.close(); }
});

run('hero: name never touches the portrait, real or fallback font (final review)', async () => {
  for (const fallback of [false, true]) for (const w of [881, 900, 960, 1024, 1180, 1280]) {
    const { page, browser } = await open({ width: w, height: 900 }, {
      beforeGoto: fallback ? async (p) => { await p.unroute('**/fonts.googleapis.com/**'); await p.route('**/fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' })); } : undefined,
    });
    try {
      await page.waitForTimeout(1500);
      const gap = await page.evaluate(() => {
        const r = document.createRange(); r.selectNodeContents(document.querySelector('.hero-name .line'));
        const text = r.getBoundingClientRect(), img = document.querySelector('.hero .portrait img').getBoundingClientRect();
        return img.top < text.bottom && img.bottom > text.top ? img.left - 6 - text.right : 999; // 6px = the maize ring outside the image
      });
      assert(gap >= 16, `${w}${fallback ? ' (fallback font)' : ''}: name to ring gap ${gap.toFixed(1)}px`);
    } finally { await browser.close(); }
  }
});
