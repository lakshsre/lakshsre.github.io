const { open, assert, scrollToEl, run } = require('./harness');

const START = 'Your move: mate in one.', WRONG = "That's not mate. Try again.", NUDGE = 'Pick a white piece to move.';
const WIN = 'Checkmate! Okay, we need to play a game sometime.';
const status = (page) => page.$eval('.chess-status', (s) => s.textContent.trim());
const note = (page) => page.$eval('.chess-note', (n) => (n.offsetParent && !n.hidden ? n.textContent.trim() : ''));
const sq = (page, s) => page.click(`.sq[data-sq="${s}"]`);
const label = (page, s) => page.$eval(`.sq[data-sq="${s}"]`, (b) => b.getAttribute('aria-label'));

run('chess: Légal position, wrong move, nudge, win', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  try {
    await scrollToEl(page, '.chess', 0.15);
    assert(await page.evaluate(() => window.CHESS.answer) === 'c3d5', 'answer is Nd5');
    assert(await page.$$eval('.chessboard .sq.pc-w, .chessboard .sq.pc-b', (s) => s.length) === 29, '29 pieces on the board');
    assert(await status(page) === START, 'initial status');
    assert(await note(page) === '', 'no note before solving');
    await sq(page, 'd8'); assert(await status(page) === NUDGE, 'black piece first nudges');
    await sq(page, 'd4'); assert(await status(page) === NUDGE, 'empty square first nudges');
    await sq(page, 'e5'); await sq(page, 'g6'); await page.waitForTimeout(500);
    assert(await status(page) === WRONG, 'decoy check Nxg6 is wrong');
    assert(/white knight/.test(await label(page, 'e5')) && /black pawn/.test(await label(page, 'g6')), 'board reset after the wrong move');
    await sq(page, 'c3'); await sq(page, 'd5'); await page.waitForTimeout(900);
    assert(await status(page) === WIN, 'win message: ' + await status(page));
    assert((await note(page)).includes("Légal's mate"), 'note about Légal’s mate shows');
    assert(await page.$eval('.sq[data-sq="e7"]', (b) => b.classList.contains('is-mate')), 'black king square marked');
    await sq(page, 'a2'); await sq(page, 'a3'); await page.waitForTimeout(200);
    assert(await status(page) === WIN, 'clicks after solving change nothing');
    await page.click('.chess-reset'); await page.waitForTimeout(200);
    assert(await status(page) === START && await note(page) === '', 'Reset restores the puzzle and hides the note');
    await page.click('.chess-show'); await page.waitForTimeout(1500);
    assert(await status(page) === WIN, 'Show me plays the answer');
    assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  } finally { await browser.close(); }
});

run('chess: repeated wrong moves are announced each time', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await scrollToEl(page, '.chess', 0.15);
    await page.evaluate(() => { window.__n = 0; new MutationObserver(() => { if (document.querySelector('.chess-status').textContent.trim()) window.__n++; }).observe(document.querySelector('.chess-status'), { childList: true, characterData: true, subtree: true }); });
    for (let i = 0; i < 2; i++) { await sq(page, 'e5'); await sq(page, 'c6'); await page.waitForTimeout(600); }
    assert(await page.evaluate(() => window.__n) >= 2, 'live region updated twice (' + await page.evaluate(() => window.__n) + ')');
    assert(await status(page) === WRONG, 'still says try again');
  } finally { await browser.close(); }
});

run('chess: selection edge cases and readability (Review Focus 5)', async () => {
  const { page, browser } = await open({ width: 390, height: 844 });
  try {
    await scrollToEl(page, '.chess', 0.1);
    const sel = () => page.$$eval('.sq.is-selected', (s) => s.map((b) => b.dataset.sq));
    await sq(page, 'e5'); assert(JSON.stringify(await sel()) === '["e5"]', 'white piece selects');
    await sq(page, 'e5'); assert((await sel()).length === 0, 'same piece twice clears selection');
    await sq(page, 'f7'); await sq(page, 'c3'); assert(JSON.stringify(await sel()) === '["c3"]', 'clicking another white piece switches selection');
    const w = await page.$eval('.sq[data-sq="a1"]', (b) => b.getBoundingClientRect().width);
    assert(w >= 42, 'squares big enough to tap (' + w.toFixed(1) + 'px)');
    assert(await page.evaluate(() => document.documentElement.scrollWidth) <= 390, 'no sideways scroll');
    const sh = await page.evaluate(() => [getComputedStyle(document.querySelector('.sq[data-sq="d1"]')).textShadow, getComputedStyle(document.querySelector('.sq[data-sq="e1"]')).textShadow]);
    assert(sh[0] && sh[0] !== 'none' && sh[0] !== sh[1], 'black pieces carry their own light outline');
    assert(/rgb\((1[5-9]\d|2\d\d)/.test(sh[0]), 'black piece outline is light: ' + sh[0]);
  } finally { await browser.close(); }
});

run('chess: keyboard solve', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await scrollToEl(page, '.chess', 0.2);
    const a = await page.evaluate(() => window.CHESS.answer);
    const go = async (target) => {
      const cur = await page.evaluate(() => document.activeElement.dataset.sq);
      const dx = target.charCodeAt(0) - cur.charCodeAt(0), dy = +target[1] - +cur[1];
      for (let i = 0; i < Math.abs(dx); i++) await page.keyboard.press(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
      for (let i = 0; i < Math.abs(dy); i++) await page.keyboard.press(dy > 0 ? 'ArrowUp' : 'ArrowDown');
      await page.keyboard.press('Enter');
    };
    await page.focus('.sq[tabindex="0"]');
    await go(a.slice(0, 2)); await go(a.slice(2, 4)); await page.waitForTimeout(300);
    assert(await status(page) === WIN, 'solved with keyboard');
  } finally { await browser.close(); }
});

run('chess: Reset cancels a pending Show me', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await scrollToEl(page, '.chess', 0.2);
    await page.click('.chess-show'); await page.waitForTimeout(200);
    await page.click('.chess-reset'); await page.waitForTimeout(900);
    assert(await status(page) === START, 'status after Reset: ' + await status(page));
    assert(/white knight/.test(await label(page, 'c3')), 'knight back on c3');
  } finally { await browser.close(); }
});

run('scenes: paused off screen', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    const caps = await page.$$eval('.scene', (s) => s.map((e) => e.dataset.scene + ':' + e.textContent.replace(/\s+/g, ' ')));
    assert(caps.length === 3, '3 scenes');
    for (const t of ['Hampta Pass', 'scuba certification in Mauritius', 'Playing since 2007', '1,800 Pokémon cards'])
      assert(caps.some((c) => c.includes(t)), 'caption ' + t);
    assert(await page.$eval('.chess', (c) => /Two-time national chess medalist, at the Under-14 and Under-16 championships/.test(c.textContent) && /for fun/.test(c.textContent)), 'chess caption');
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

