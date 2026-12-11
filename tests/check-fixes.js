const { open, assert, scrollToEl, run } = require('./harness');

run('fixes: chess note is announced, Rockfort steps reach the summit, bolder phone strokes', async () => {
  let { page, browser } = await open({ width: 1440, height: 900 });
  try {
    const before = await page.$eval('.chess-note', (n) => ({ live: n.getAttribute('aria-live'), text: n.textContent.trim() }));
    assert(before.live === 'polite' && before.text === '', 'note is a polite live region and empty before solving: ' + JSON.stringify(before));
    await scrollToEl(page, '.chess', 0.15);
    await page.click('.sq[data-sq="c3"]'); await page.click('.sq[data-sq="d5"]'); await page.waitForTimeout(300);
    assert((await page.$eval('.chess-note', (n) => n.textContent)).includes("Légal's mate"), 'note text appears after solving');
    await page.click('.chess-reset');
    assert(await page.$eval('.chess-note', (n) => n.textContent.trim() === '' && n.getBoundingClientRect().width <= 1), 'Reset empties the note and it collapses');
    const stairs = await page.$$eval('.step[data-step="3"] .landmark .lm-accent', (ps) => ps.map((p) => { const l = p.getTotalLength(), e = p.getPointAtLength(l), s = p.getPointAtLength(0); return { sx: s.x, sy: s.y, ex: e.x, ey: e.y, d: p.getAttribute('d') }; }));
    const st = stairs.find((p) => /h[\d.]+ v-/.test(p.d));
    assert(st && Math.abs(st.ex - 100) <= 4 && Math.abs(st.ey - 42) <= 4, 'Rockfort staircase reaches the summit: ' + JSON.stringify(st));
  } finally { await browser.close(); }
  ({ page, browser } = await open({ width: 390, height: 844 }));
  try {
    const sw = await page.$eval('.step[data-step="2"] .landmark .lm', (p) => parseFloat(getComputedStyle(p).strokeWidth));
    assert(sw >= 1.9, 'phone landmark stroke width ' + sw);
  } finally { await browser.close(); }
});
