const { open, assert, scrollToEl, run } = require('./harness');

const status = (page) => page.$eval('.chess-status', (s) => s.textContent.trim());
const sq = (page, s) => page.click(`.sq[data-sq="${s}"]`);
const answer = (page) => page.evaluate(() => window.CHESS.answer);
const label = (page, s) => page.$eval(`.sq[data-sq="${s}"]`, (b) => b.getAttribute('aria-label'));

run('chess: solve by clicking, wrong move, show me', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  try {
    await scrollToEl(page, '.chess', 0.2);
    assert(await page.$$eval('.chess [role="grid"] .sq', (s) => s.length) === 64, '64 squares');
    assert(await status(page) === 'Your move: mate in one.', 'initial status');
    const a = await answer(page), from = a.slice(0, 2), to = a.slice(2, 4);
    assert(/white knight/.test(await label(page, from)), 'answer starts from a white piece: ' + await label(page, from));
    await sq(page, from); await sq(page, 'e6'); await page.waitForTimeout(500);
    assert(await status(page) === 'Not quite. Try again.', 'wrong move status');
    assert(/white knight/.test(await label(page, from)) && /empty/.test(await label(page, 'e6')), 'board reset after wrong move');
    await sq(page, from); await sq(page, to); await page.waitForTimeout(300);
    assert(await status(page) === 'Checkmate.', 'solved status');
    assert(await page.$eval('.sq[data-sq="h8"]', (b) => b.classList.contains('is-mate')), 'king square marked');
    await sq(page, 'g1'); await sq(page, 'g2'); await page.waitForTimeout(200);
    assert(await status(page) === 'Checkmate.', 'clicks after solving change nothing');
    await page.click('.chess-reset'); await page.waitForTimeout(200);
    assert(await status(page) === 'Your move: mate in one.', 'reset restores the puzzle');
    await page.click('.chess-show'); await page.waitForTimeout(1500);
    assert(await status(page) === 'Checkmate.', 'Show me plays the answer');
    assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  } finally { await browser.close(); }
});

run('chess: selection edge cases (Review Focus 5)', async () => {
  const { page, browser } = await open({ width: 390, height: 844 });
  try {
    await scrollToEl(page, '.chess', 0.1);
    const sel = () => page.$$eval('.sq.is-selected', (s) => s.map((b) => b.dataset.sq));
    await sq(page, 'g5'); assert(JSON.stringify(await sel()) === '["g5"]', 'white piece selects');
    await sq(page, 'g5'); assert((await sel()).length === 0, 'same piece twice clears selection');
    await sq(page, 'd4'); assert((await sel()).length === 0, 'empty square first does nothing');
    await sq(page, 'g8'); assert((await sel()).length === 0, 'black piece first does nothing');
    assert(await status(page) === 'Your move: mate in one.', 'status unchanged');
    const w = await page.$eval('.sq[data-sq="a1"]', (b) => b.getBoundingClientRect().width);
    assert(w >= 42, 'squares big enough to tap (' + w.toFixed(1) + 'px)');
    assert(await page.evaluate(() => document.documentElement.scrollWidth) <= 390, 'no sideways scroll');
  } finally { await browser.close(); }
});

run('chess: keyboard solve', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await scrollToEl(page, '.chess', 0.2);
    const a = await answer(page);
    const go = async (target) => {
      const cur = await page.evaluate(() => document.activeElement.dataset.sq);
      const dx = target.charCodeAt(0) - cur.charCodeAt(0), dy = +target[1] - +cur[1];
      for (let i = 0; i < Math.abs(dx); i++) await page.keyboard.press(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
      for (let i = 0; i < Math.abs(dy); i++) await page.keyboard.press(dy > 0 ? 'ArrowUp' : 'ArrowDown');
      await page.keyboard.press('Enter');
    };
    await page.focus('.sq[tabindex="0"]');
    await go(a.slice(0, 2)); await go(a.slice(2, 4)); await page.waitForTimeout(300);
    assert(await status(page) === 'Checkmate.', 'solved with keyboard');
  } finally { await browser.close(); }
});

run('scenes: paused off screen', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    const caps = await page.$$eval('.scene', (s) => s.map((e) => e.dataset.scene + ':' + e.textContent.replace(/\s+/g, ' ')));
    assert(caps.length === 3, '3 scenes');
    for (const t of ['Hampta Pass, 14,000 ft', 'Certified in Mauritius', 'Playing since childhood'])
      assert(caps.some((c) => c.includes(t)), 'caption ' + t);
    assert(await page.$eval('.chess', (c) => c.textContent.includes('National-level chess player.')), 'chess caption');
    const states = () => page.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.scene')).map((a) => a.playState));
    let s = await states();
    assert(s.length > 0 && s.every((x) => x === 'paused'), 'scene animations paused off screen: ' + JSON.stringify(s));
    await scrollToEl(page, '.scene', 0.3); await page.waitForTimeout(1800);
    s = await states();
    assert(s.some((x) => x === 'running'), 'scene animations run on screen');
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(1800);
    s = await states();
    assert(s.every((x) => x === 'paused'), 'paused again after scrolling away');
  } finally { await browser.close(); }
});

run('chess: Reset cancels a pending Show me (final review)', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await scrollToEl(page, '.chess', 0.2);
    await page.click('.chess-show'); await page.waitForTimeout(200);
    await page.click('.chess-reset'); await page.waitForTimeout(900);
    assert(await status(page) === 'Your move: mate in one.', 'status after Reset: ' + await status(page));
    assert(/white knight/.test(await label(page, 'g5')), 'knight back on g5');
  } finally { await browser.close(); }
});
