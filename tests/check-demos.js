// Project demos (version 13): three beats named in a step bar, a tap ripple, a pause button, finished frames under reduced motion.
const { open, assert, scrollToEl, run } = require('./harness');
const DEMOS = [['learn', 'learnsphere'], ['plate', 'second-plate'], ['move', 'movemate'], ['wander', 'wanderwise'], ['chats', 'coffee-chat-tracker'], ['site', 'this-website']];

run('demos: each has three or four named steps that fill as it plays', async () => {
  const { page, errors } = await open({ width: 1440, height: 900 });
  for (const [d, slug] of DEMOS) {
    await page.evaluate((s) => window.Site.projects.select(s), slug);
    await scrollToEl(page, '#projects .pstage', 0.05); await page.waitForTimeout(300);
    const steps = await page.$$eval(`.demo[data-demo="${d}"] ~ .demo-steps li`, (ls) => ls.map((l) => l.textContent.trim()));
    const want = ['learn', 'plate', 'move', 'wander'].includes(d) ? 4 : 3;
    assert(steps.length === want && steps.every((s) => s.length > 2), d + ' steps: ' + steps);
    const seen = new Set();
    for (let i = 0; i < 34; i++) { seen.add(await page.$eval(`.demo[data-demo="${d}"] ~ .demo-steps`, (s) => s.querySelectorAll('li.is-on').length)); await page.waitForTimeout(300); }
    assert([...Array(want).keys()].every((k) => seen.has(k + 1)), d + ' steps reached: ' + [...seen]);
    assert(await page.$eval(`.demo[data-demo="${d}"] .tap`, () => true).catch(() => false), d + ' has a tap ripple');
  }
  assert(errors.length === 0, errors.join('\n'));
});

run('demos: Pause stops the demo, Play resumes it', async () => {
  const { page } = await open({ width: 1440, height: 900 }, { hash: '#learnsphere', settle: 900 });
  await scrollToEl(page, '#projects .pstage', 0.05); await page.waitForTimeout(800);
  const btn = '#proj-learn .demo-pause';
  assert(await page.$eval(btn, (b) => /^Pause/.test(b.textContent.trim()) && /Pause/.test(b.getAttribute('aria-label'))), 'starts as Pause');
  await page.click(btn); await page.waitForTimeout(200);
  assert(await page.$eval('.demo[data-demo="learn"]', (d) => d.dataset.playing === 'false'), 'paused');
  const t0 = await page.evaluate(() => window.Site.demos.learn.time()); await page.waitForTimeout(800);
  assert(await page.evaluate(() => window.Site.demos.learn.time()) === t0, 'frozen while paused');
  assert(await page.$eval(btn, (b) => /^Play/.test(b.textContent.trim()) && /Play/.test(b.getAttribute('aria-label'))), 'shows Play');
  await page.click(btn); await page.waitForTimeout(300);
  assert(await page.$eval('.demo[data-demo="learn"]', (d) => d.dataset.playing === 'true'), 'plays again');
});

run('demos: reduced motion shows each finished frame with all steps done', async () => {
  const { page } = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  for (const [d, slug] of DEMOS) {
    await page.evaluate((s) => window.Site.projects.select(s), slug);
    await scrollToEl(page, '#projects .pstage', 0.05); await page.waitForTimeout(300);
    assert(await page.$eval(`.demo[data-demo="${d}"]`, (e) => e.dataset.playing === 'false'), d + ' not playing');
    assert(await page.$eval(`.demo[data-demo="${d}"] ~ .demo-steps`, (s) => s.querySelectorAll('li.is-on').length === s.querySelectorAll('li').length), d + ' all steps done');
  }
});

run('demos: readable on a phone, nothing spills out of the screen', async () => {
  const { page } = await open({ width: 390, height: 844 });
  for (const [d, slug] of DEMOS) {
    await page.evaluate((s) => window.Site.projects.select(s), slug);
    await page.evaluate(() => window.Site.demos && Object.values(window.Site.demos).forEach((x) => x.reset()));
    await page.waitForTimeout(200);
    const r = await page.$eval(`.demo[data-demo="${d}"]`, (demo) => {
      const box = demo.closest('.screen').getBoundingClientRect();
      const out = [...demo.querySelectorAll('*')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.05 && (b.left < box.left - 1 || b.right > box.right + 1 || b.bottom > box.bottom + 1 || b.top < box.top - 1); }).map((e) => e.className.baseVal !== undefined ? e.tagName : e.className);
      const small = [...demo.querySelectorAll('*')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 9).length;
      return { out: out.slice(0, 5), small };
    });
    assert(r.out.length === 0, d + ' spills: ' + r.out);
    assert(r.small === 0, d + ' text under 9px: ' + r.small);
  }
});

run('demos: the details come from the decks', async () => {
  const { page } = await open({ width: 1440, height: 900 });
  const txt = (d) => page.$eval(`.demo[data-demo="${d}"]`, (e) => e.textContent.replace(/\s+/g, ' '));
  const learn = await txt('learn'), plate = await txt('plate'), move = await txt('move'), wander = await txt('wander');
  for (const k of ['AI tutor', 'Saved offline', 'leaderboard', 'teacher']) assert(learn.includes(k), 'LearnSphere: ' + k);
  for (const k of ['Sealed containers', 'Food bank', 'Composter', 'Receipt sent']) assert(plate.includes(k), 'The Second Plate: ' + k);
  for (const k of ['Watch synced', 'Voice coach', 'recovery']) assert(move.toLowerCase().includes(k.toLowerCase()), 'MoveMate: ' + k);
  for (const k of ['Meghalaya, 5 days, solo', 'Verified', 'local guide', 'Eco-stay', 'Shared taxi']) assert(wander.includes(k), 'WanderWise: ' + k);
});
