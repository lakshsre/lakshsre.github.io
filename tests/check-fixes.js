const { open, assert, scrollToEl, run } = require('./harness');

run('fixes: chess note is announced', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    const before = await page.$eval('.chess-note', (n) => ({ live: n.getAttribute('aria-live'), text: n.textContent.trim() }));
    assert(before.live === 'polite' && before.text === '', 'note is a polite live region and empty before solving: ' + JSON.stringify(before));
    await scrollToEl(page, '.chess', 0.15);
    await page.click('.sq[data-sq="c3"]'); await page.click('.sq[data-sq="d5"]'); await page.waitForTimeout(300);
    assert((await page.$eval('.chess-note', (n) => n.textContent)).includes("Légal's mate"), 'note text appears after solving');
    await page.click('.chess-reset');
    assert(await page.$eval('.chess-note', (n) => n.textContent.trim() === '' && n.getBoundingClientRect().width <= 1), 'Reset empties the note and it collapses');
  } finally { await browser.close(); }
});
