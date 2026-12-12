// Experience timeline on the map (version 10): entries, order, look, readability on phones.
const { open, assert, scrollToEl, run } = require('./harness');

const ENTRIES = [
  { stop: 0, kind: 'intro', title: 'Experience' },
  { stop: 1, kind: 'home', title: 'Thiruvananthapuram and Chennai', meta: 'Born in Kerala, grew up in Chennai', points: 1 },
  { stop: 2, kind: 'edu', title: 'National Institute of Technology, Tiruchirappalli', meta: 'B.Tech, Electrical and Electronics Engineering, 2018–2022', points: 2 },
  { stop: 3, kind: 'work', title: 'Chennai Port Authority, Government of India', meta: 'Field Research Engineer Intern, 2020', points: 1 },
  { stop: 3, kind: 'work', title: 'Carizen Software', meta: 'Product Developer Intern, reporting to the CEO, 2021', points: 2 },
  { stop: 4, kind: 'work', title: 'Mastercard, Pune', meta: 'Software Development Engineer I and II, Location Data & Services, 2022–2026', points: 5 },
  { stop: 4, kind: 'edu', title: 'Institute of Product Leadership', meta: 'International Certificate in Product Management, October 2025', points: 1 },
  { stop: 5, kind: 'edu', title: 'Michigan Ross School of Business', meta: 'MBA, Strategy emphasis, 2026–2028', points: 4 },
];
const ICON = { home: 'i-house', edu: 'i-book', work: 'i-briefcase' };

run('stories: eight entries in order, with icon, dot, title, gold line and bullets', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  try {
    const got = await page.$$eval('#journey .step', (ss) => ss.map((s) => ({
      step: +s.dataset.step, stop: +s.dataset.stop, kind: s.dataset.kind,
      title: (s.querySelector('h2, h3') || {}).textContent.trim(),
      meta: (s.querySelector('.tl-meta') || { textContent: '' }).textContent.trim(),
      points: s.querySelectorAll('.tl-points li').length,
      icon: (s.querySelector('.tl-icon use') || { getAttribute: () => null }).getAttribute('href'),
      dot: !!s.querySelector('button.tl-dot'),
      landmark: !!s.querySelector('.landmark'),
    })));
    assert(got.length === ENTRIES.length, 'entries: ' + got.length);
    ENTRIES.forEach((e, i) => {
      const g = got[i];
      assert(g.step === i && g.stop === e.stop && g.kind === e.kind, `entry ${i}: step/stop/kind ${g.step}/${g.stop}/${g.kind}`);
      assert(g.title === e.title, `entry ${i} title "${g.title}"`);
      if (e.meta) assert(g.meta === e.meta, `entry ${i} gold line "${g.meta}"`);
      if (e.points) assert(g.points === e.points, `entry ${i}: ${g.points} bullets`);
      if (i > 0) assert(g.icon === '#' + ICON[e.kind] && g.dot, `entry ${i}: icon ${g.icon}, dot ${g.dot}`);
      assert(!g.landmark, `entry ${i}: landmark drawing removed`);
    });
    const metaColor = await page.$eval('#journey .tl-meta', (m) => getComputedStyle(m).color);
    assert(metaColor === 'rgb(245, 180, 0)', 'gold line is marigold: ' + metaColor);
    const cred = await page.$eval('.step[data-step="6"] a.tl-cred', (a) => a.getAttribute('href'));
    assert(/credential\.productleadership\.com\/credential\/d50c5308/.test(cred), 'the certificate button links to the credential');
    const ross = await page.$eval('.step[data-step="7"]', (e) => e.textContent);
    assert(!/case competition|AI learning/i.test(ross), 'Ross does not claim the product competition');
    assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  } finally { await browser.close(); }
});

run('stories: every entry readable without JavaScript', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 }, { javaScriptEnabled: false });
  try {
    const hidden = await page.$$eval('#journey .step', (ss) => ss.filter((s) => !s.offsetHeight || getComputedStyle(s).opacity === '0').length);
    assert(hidden === 0, hidden + ' entries hidden without JavaScript');
  } finally { await browser.close(); }
});

run('stories: on a phone the active entry reads below the pinned map', async () => {
  const { page, browser } = await open({ width: 390, height: 844 });
  try {
    await scrollToEl(page, '.step[data-step="4"]', 0.5); await page.waitForTimeout(500);
    for (let i = 0; i < 400; i++) {
      if (await page.$eval('.step[data-step="5"]', (el) => el.classList.contains('is-active'))) break;
      await page.mouse.wheel(0, 40); await page.waitForTimeout(25);
    }
    await page.waitForTimeout(400);
    const p = await page.evaluate(() => {
      const s = document.querySelector('.step[data-step="5"]'), map = document.querySelector('.journey-map').getBoundingClientRect();
      return { active: s.classList.contains('is-active'), mapBottom: map.bottom, h3: s.querySelector('h3').getBoundingClientRect().top, vh: innerHeight };
    });
    assert(p.active, 'Mastercard entry becomes active while scrolling');
    assert(p.h3 >= p.mapBottom - 1 && p.h3 < p.vh, `heading visible below the map (${Math.round(p.h3)} vs map ${Math.round(p.mapBottom)})`);
    await page.evaluate(() => document.querySelector('.step[data-step="5"] .tl-points li:last-child').scrollIntoView({ block: 'end' }));
    await page.waitForTimeout(600);
    const q = await page.evaluate(() => {
      const s = document.querySelector('.step[data-step="5"]'), map = document.querySelector('.journey-map').getBoundingClientRect(), r = s.querySelector('.tl-points li:last-child').getBoundingClientRect();
      return { active: s.classList.contains('is-active'), top: r.top, mapBottom: map.bottom };
    });
    assert(q.active && q.top >= q.mapBottom - 1, `last Mastercard bullet readable while the entry is active (${Math.round(q.top)} vs map ${Math.round(q.mapBottom)}, active ${q.active})`);
  } finally { await browser.close(); }
});
