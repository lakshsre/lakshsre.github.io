const { open, assert, run } = require('./harness');

run('copy: about, nav, no metrics, credits', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    const about = await page.$eval('#about', (s) => s.textContent);
    assert(about.includes('International Certificate in Product Management') && about.includes('Institute of Product Leadership'), 'About mentions the ICPM');
    const nav = await page.$$eval('header nav a', (as) => as.map((a) => a.textContent.trim()));
    assert(JSON.stringify(nav) === '["Journey","About","Projects","Tools","Contact"]', 'nav order: ' + JSON.stringify(nav));
    const text = await page.evaluate(() => {
      const c = document.body.cloneNode(true);
      c.querySelectorAll('.tool, .chess, script, style, svg').forEach((e) => e.remove());
      return c.textContent;
    });
    assert(!/[$%]/.test(text), 'no $ or % in visible copy');
    assert(!text.includes('4,500'), 'no 4,500');
    const foot = await page.$eval('.contact .fine', (p) => p.textContent);
    for (const k of ['Natural Earth', 'Lucide', 'Devicon', 'GSAP']) assert(foot.includes(k), 'footer credits ' + k);
  } finally { await browser.close(); }
});
