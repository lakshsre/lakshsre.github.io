const { open, assert, run } = require('./harness');

run('copy: about, nav, no metrics, credits', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    const about = await page.$eval('#about', (s) => s.textContent);
    const tags = await page.$$eval('.hero .role-tag', (ts) => ts.map((t) => t.textContent.trim()));
    assert(JSON.stringify(tags) === '["Product management","Marketing management","Technical strategy"]', 'hero tags the three roles: ' + JSON.stringify(tags));
    assert(!/product management|marketing management|technical strategy/i.test(about), 'About does not repeat the roles from the hero');
    for (const x of ['NIT Trichy', 'Mastercard', 'Institute of Product Leadership']) assert(!about.includes(x), 'About does not repeat the journey: ' + x);
    const title = await page.title();
    const mark = await page.$eval('header .mark', (a) => a.textContent.trim() + '|' + a.getAttribute('aria-label'));
    const foot0 = await page.$eval('.contact .fine', (p) => p.textContent);
    assert(title.includes('Lakshmikanth Sreepathy') && mark.startsWith('Lakshmikanth Sreepathy') && mark.includes('|Lakshmikanth Sreepathy') && foot0.includes('Lakshmikanth Sreepathy'), 'full name in title, header and footer');
    assert(!/Laksh Sreepathy/.test(await page.content()), 'no "Laksh Sreepathy" left in the page');
    const nav = await page.$$eval('header nav a', (as) => as.map((a) => a.textContent.trim()));
    assert(JSON.stringify(nav) === '["About","Work","Projects","Journey","Tools","Contact"]', 'nav order: ' + JSON.stringify(nav));
    const text = await page.evaluate(() => {
      const c = document.body.cloneNode(true);
      c.querySelectorAll('.tool, .chess, script, style, svg').forEach((e) => e.remove());
      return c.textContent;
    });
    assert(!/[$%]/.test(text), 'no $ or % in visible copy');
    assert(!text.includes('4,500'), 'no 4,500');
    const foot = await page.$eval('.contact .fine', (p) => p.textContent);
    for (const k of ['Natural Earth', 'Lucide', 'Iconify', 'Simple Icons', 'GSAP']) assert(foot.includes(k), 'footer credits ' + k);
  } finally { await browser.close(); }
});

run('copy: link preview and logo credits', async () => {
  const fs = require('fs'), path = require('path'), crypto = require('crypto');
  const root = path.resolve(__dirname, '..');
  const png = fs.readFileSync(path.join(root, 'og.png'));
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
  assert(w === 1200 && h === 630, 'og.png is 1200x630 (' + w + 'x' + h + ')');
  const md5 = crypto.createHash('md5').update(png).digest('hex');
  assert(!['adc5eea2f7f45b2673b3c60383f1cf31', '8707ead6021283d2e2fe0fb7f073cee6'].includes(md5), 'og.png has been regenerated');
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  for (const k of ['Iconify', 'Simple Icons', 'VS Code icons', 'Lakshmikanth']) assert(readme.includes(k), 'README mentions ' + k);
  assert(!/Laksh\b/.test(readme + fs.readFileSync(path.join(root, 'DESIGN.md'), 'utf8')), 'docs use the full name');
});
