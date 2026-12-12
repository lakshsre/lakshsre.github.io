// Projects as one stage (version 12): one project shown at a time, cards swap it in place,
// media tabs (Prototype, Slides, Demo), a link per project, phones, no JavaScript.
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { open, assert, scrollToEl, run, ROOT } = require('./harness');

const ORDER = ['PaceMate', 'LearnSphere', 'The Second Plate', 'MoveMate', 'WanderWise', 'Coffee-chat tracker', 'This website'];
const SLUGS = ['pacemate', 'learnsphere', 'second-plate', 'movemate', 'wanderwise', 'coffee-chat-tracker', 'this-website'];
const shown = (page) => page.$$eval('#projects .pstage .proj', (as) => as.filter((a) => a.offsetParent !== null).map((a) => a.querySelector('h3').textContent.trim()));
const tabs = (page) => page.$$eval('#projects .pstage .proj:not([hidden]) [role="tab"]', (ts) => ts.map((t) => t.textContent.trim() + (t.getAttribute('aria-selected') === 'true' ? '*' : '')));
const playing = (page) => page.$$eval('#projects .demo[data-playing="true"]', (els) => els.map((e) => e.dataset.demo));

run('projects: PaceMate is on the stage first, seven cards in two groups', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  assert(JSON.stringify(await shown(page)) === '["PaceMate"]', 'only PaceMate shown: ' + (await shown(page)));
  const cards = await page.$$eval('#projects .ppick button', (bs) => bs.map((b) => ({ name: b.querySelector('.ppick-name').textContent.trim(), pressed: b.getAttribute('aria-pressed') })));
  assert(JSON.stringify(cards.map((c) => c.name)) === JSON.stringify(ORDER), 'cards: ' + cards.map((c) => c.name));
  assert(cards.map((c) => c.pressed).join() === 'true,false,false,false,false,false,false', 'PaceMate pressed');
  const groups = await page.$$eval('#projects .ppick [role="group"]', (gs) => gs.map((g) => (g.getAttribute('aria-label') || document.getElementById(g.getAttribute('aria-labelledby')).textContent) + ':' + g.querySelectorAll('button').length));
  assert(JSON.stringify(groups) === '["Product work:5","Built myself:2"]', 'groups: ' + groups);
  const stage = await page.$eval('#projects .pstage', (s) => s.getBoundingClientRect().bottom);
  const pick = await page.$eval('#projects .ppick', (s) => s.getBoundingClientRect().top);
  assert(pick > stage, 'cards sit below the stage on desktop');
  assert(JSON.stringify(await tabs(page)) === '["Prototype*","Slides"]', 'PaceMate tabs: ' + (await tabs(page)));
  const pm = await page.$eval('#proj-pace', (a) => a.innerText);
  assert(/Team project/.test(pm), 'team chip');
  assert(!/Elisabeth|Tanawin|Julian|Devansh|to fill in|\[/.test(pm), 'no teammate names or placeholders');
  assert(errors.length === 0, errors.join('\n'));
});

run('projects: clicking a card swaps the stage in place and sets the link', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  const url0 = page.url().split('#')[0];
  await scrollToEl(page, '#projects .ppick', 0.6); await page.waitForTimeout(400);
  await page.click('#projects .ppick button[aria-controls="proj-learn"]'); await page.waitForTimeout(700);
  assert(JSON.stringify(await shown(page)) === '["LearnSphere"]', 'LearnSphere shown: ' + (await shown(page)));
  assert(page.url() === url0 + '#learnsphere', 'hash: ' + page.url());
  assert(page.url().split('#')[0] === url0, 'same page');
  assert(await page.$eval('#projects .ppick button[aria-controls="proj-learn"]', (b) => b.getAttribute('aria-pressed')) === 'true', 'pressed moves');
  assert(JSON.stringify(await tabs(page)) === '["Demo*","Slides"]', 'LearnSphere tabs: ' + (await tabs(page)));
  const top = await page.$eval('#projects .pstage', (s) => s.getBoundingClientRect().top);
  assert(top >= -1 && top < 450, 'stage brought into view, top ' + top);
  assert(errors.length === 0, errors.join('\n'));
});

run('projects: each link opens its project', async () => {
  for (let i = 0; i < SLUGS.length; i++) {
    const { page, browser } = await open({ width: 1440, height: 900 }, { hash: '#' + SLUGS[i], settle: 900 });
    assert(JSON.stringify(await shown(page)) === JSON.stringify([ORDER[i]]), SLUGS[i] + ' -> ' + (await shown(page)));
    const top = await page.$eval('#projects .pstage', (s) => s.getBoundingClientRect().top);
    assert(top > -8 && top < 300, SLUGS[i] + ': stage in view, top ' + top);
    await browser.close();
  }
});

run('projects: slides step through, skip the cover, keys work, PDF linked', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  await scrollToEl(page, '#projects .pstage', 0.1); await page.waitForTimeout(500);
  await page.click('#proj-pace [role="tab"]:nth-child(2)'); await page.waitForTimeout(300);
  const v = '#proj-pace .slides';
  assert(await page.$eval(v + ' img', (i) => i.getAttribute('src')) === 'images/slides/pacemate/02.webp', 'starts after the cover');
  assert(/Slide 1 of 12/.test(await page.$eval(v + ' .slide-count', (e) => e.textContent)), 'count');
  assert(await page.$eval(v + ' .slide-prev', (b) => b.disabled), 'Previous off at the start');
  await page.click(v + ' .slide-next'); await page.waitForTimeout(200);
  assert(await page.$eval(v + ' img', (i) => i.getAttribute('src')) === 'images/slides/pacemate/03.webp', 'next slide');
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200);
  assert(/Slide 3 of 12/.test(await page.$eval(v + ' .slide-count', (e) => e.textContent)), 'arrow key moves on: ' + (await page.$eval(v + ' .slide-count', (e) => e.textContent)));
  assert(await page.$eval(v + ' img', (i) => i.complete && i.naturalWidth === 1280), 'slide image loads');
  assert(await page.$eval('#proj-pace a.deck', (a) => a.getAttribute('href')) === 'decks/pacemate.pdf', 'deck link');
  assert(errors.length === 0, errors.join('\n'));
});

run('projects: every slide image exists, covers left out', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  const vs = await page.$$eval('#projects .slides', (s) => s.map((e) => ({ base: e.dataset.base, from: +e.dataset.from, count: +e.dataset.count })));
  assert(vs.length === 5, 'five slide viewers: ' + vs.length);
  vs.forEach((s) => {
    assert(s.from === 2, s.base + ' starts at slide 2');
    for (let n = s.from; n < s.from + s.count; n++) {
      const f = path.join(ROOT, s.base, String(n).padStart(2, '0') + '.webp');
      assert(fs.existsSync(f), 'missing ' + f);
    }
    assert(!fs.existsSync(path.join(ROOT, s.base, '01.webp')), 'no cover image in ' + s.base);
    const pdf = s.base.replace('images/slides/', 'decks/').replace(/\/$/, '') + '.pdf';
    assert(+execFileSync('pdfinfo', [path.join(ROOT, pdf)]).toString().match(/Pages:\s+(\d+)/)[1] === s.count + 1, pdf + ' page count');
  });
  await browser.close();
});

run('projects: the PaceMate deck names only Laksh', async () => {
  const text = execFileSync('pdftotext', [path.join(ROOT, 'decks/pacemate.pdf'), '-']).toString();
  assert(/Lakshmikanth Sreepathy/.test(text), 'his name stays');
  assert(!/Elisabeth|Jahnke|Tanawin|Julian|Lorenz|Devansh|Srivastava/.test(text), 'teammates removed');
});

run('projects: the working prototype loads on desktop', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  await scrollToEl(page, '#projects .pstage', 0.1); await page.waitForTimeout(800);
  const src = await page.$eval('#proj-pace .proto iframe', (f) => f.getAttribute('src'));
  assert(src === 'pacemate/app.html', 'iframe src ' + src);
  const box = await page.$eval('#proj-pace .proto-live', (e) => ({ w: e.clientWidth, h: e.clientHeight }));
  assert(box.w > 240 && box.w < 340 && Math.abs(box.h / box.w - 844 / 390) < 0.05, 'phone-shaped window ' + JSON.stringify(box));
  assert(await page.$eval('#proj-pace .proto-open', (a) => a.getAttribute('href') === 'pacemate/' && a.target === '_blank'), 'open full prototype link');
  assert(fs.existsSync(path.join(ROOT, 'pacemate/index.html')) && fs.existsSync(path.join(ROOT, 'pacemate/app.html')), 'prototype files');
  assert(errors.length === 0, errors.join('\n'));
});

run('projects: tabs follow the ARIA pattern', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  await page.focus('#proj-pace [role="tab"][aria-selected="true"]');
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150);
  assert(JSON.stringify(await tabs(page)) === '["Prototype","Slides*"]', 'ArrowRight selects Slides: ' + (await tabs(page)));
  assert(await page.evaluate(() => document.activeElement.textContent.trim()) === 'Slides', 'focus moves');
  assert(await page.$eval('#proj-pace .media-panel[data-kind="slides"]', (p) => !p.hidden) && await page.$eval('#proj-pace .media-panel[data-kind="proto"]', (p) => p.hidden), 'panels swap');
  const ok = await page.$$eval('#projects [role="tab"]', (ts) => ts.every((t) => { const p = document.getElementById(t.getAttribute('aria-controls')); return p && p.getAttribute('role') === 'tabpanel' && p.getAttribute('aria-labelledby') === t.id; }));
  assert(ok, 'every tab controls a labelled panel');
});

run('projects: only the shown project plays its demo, and only on the Demo tab', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  await scrollToEl(page, '#projects .pstage', 0.1); await page.waitForTimeout(600);
  assert((await playing(page)).length === 0, 'PaceMate has no demo');
  await page.click('#projects .ppick button[aria-controls="proj-plate"]'); await page.waitForTimeout(800);
  assert(JSON.stringify(await playing(page)) === '["plate"]', 'Second Plate plays: ' + (await playing(page)));
  await page.click('#proj-plate [role="tab"]:nth-child(2)'); await page.waitForTimeout(300);
  assert((await playing(page)).length === 0, 'stops on Slides');
  await page.click('#proj-plate [role="tab"]:nth-child(1)'); await page.waitForTimeout(300);
  assert(JSON.stringify(await playing(page)) === '["plate"]', 'plays again on Demo');
  await page.evaluate(() => document.getElementById('contact').scrollIntoView()); await page.waitForTimeout(700);
  assert((await playing(page)).length === 0, 'nothing plays off screen');
});

run('projects: phones get cards above the stage, a still with an open button, no sideways scroll', async () => {
  const { page, browser, errors } = await open({ width: 390, height: 844 });
  const pick = await page.$eval('#projects .ppick', (s) => s.getBoundingClientRect().top);
  const stage = await page.$eval('#projects .pstage', (s) => s.getBoundingClientRect().top);
  assert(pick < stage, 'cards above the stage on phones');
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
  await scrollToEl(page, '#projects .pstage', 0.1); await page.waitForTimeout(800);
  assert(!(await page.$('#proj-pace .proto iframe')), 'no live prototype on phones');
  assert(await page.$eval('#proj-pace .proto-still', (i) => i.offsetWidth > 180 && i.complete && i.naturalWidth > 0), 'still shown');
  assert(await page.$eval('#proj-pace .proto-open', (a) => a.offsetHeight >= 44), 'open button is a 44px target');
  const sizes = await page.$$eval('#projects .ppick button, #projects [role="tab"], #projects .slide-prev, #projects .slide-next', (bs) => bs.filter((b) => b.offsetParent).map((b) => Math.min(b.offsetWidth, b.offsetHeight)));
  assert(sizes.every((s) => s >= 44), '44px targets: ' + sizes);
  await page.evaluate(() => window.scrollTo(0, document.querySelector('#projects .ppick').getBoundingClientRect().top + scrollY + 900));
  await page.$eval('#projects .ppick button[aria-controls="proj-move"]', (b) => b.click()); await page.waitForTimeout(900);
  assert(JSON.stringify(await shown(page)) === '["MoveMate"]', 'MoveMate shown');
  const t = await page.$eval('#projects .ppick', (s) => s.getBoundingClientRect().top);
  assert(t >= -1 && t < 200, 'tap brings the cards and stage back into view, top ' + t);
  assert(errors.length === 0, errors.join('\n'));
});

run('projects: without JavaScript every project is listed', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 }, { javaScriptEnabled: false });
  const n = await page.$$eval('#projects .pstage .proj', (as) => as.filter((a) => a.offsetParent !== null).length);
  assert(n === 7, 'seven projects visible: ' + n);
  assert(await page.$eval('#projects .ppick', (p) => getComputedStyle(p).display === 'none'), 'cards hidden');
});

run('projects: reduced motion shows finished frames, nothing plays', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce', hash: '#movemate', settle: 900 });
  assert((await playing(page)).length === 0, 'nothing plays under reduced motion');
  assert(await page.$eval('#proj-move .dm-week .dm-pill', (e) => getComputedStyle(e).opacity === '1' && /Week 5/.test(e.textContent)), 'final frame shown');
});

run('projects: more product work comes straight after the stage; no separate Built myself list', async () => {
  const { page } = await open({ width: 1440, height: 900 });
  assert(!(await page.$('#projects .built')), 'no Built myself list');
  const next = await page.$eval('#projects .projects', (p) => { let n = p.nextElementSibling; return n && n.className; });
  assert(/more-work/.test(next), 'more product work follows: ' + next);
  assert((await page.$$('.more-work li')).length === 6, 'six more decks');
  assert(!(await page.$('#projects .cab')), 'games are no longer in Projects');
});

run('projects: the tracker and the website use the same format', async () => {
  const { page } = await open({ width: 1440, height: 900 }, { hash: '#this-website', settle: 900 });
  for (const id of ['proj-chats', 'proj-site']) {
    const r = await page.$eval('#' + id, (a) => ({ label: !!a.querySelector('.proj-label'), why: (a.querySelector('.why') || {}).textContent || '', facts: [...a.querySelectorAll('.facts dt')].map((d) => d.textContent), tabs: [...a.querySelectorAll('[role="tab"]')].map((t) => t.textContent), tags: a.querySelectorAll('.tags span').length }));
    assert(r.label && r.why.length > 20 && r.facts.join() === 'Problem,What I did,Result' && r.tabs.join() === 'Demo' && r.tags >= 2, id + ' ' + JSON.stringify(r));
  }
  assert(await page.$eval('#proj-site a.deck', (a) => a.getAttribute('href') === 'https://github.com/lakshsre/lakshsre.github.io' && /code/i.test(a.textContent)), 'website links to its code');
});

run('projects: after a swap changes the height, the cards and later sections still appear', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  await scrollToEl(page, '#projects .pstage', 0.02); await page.waitForTimeout(1200);
  await page.click('#projects .ppick button[aria-controls="proj-plate"]'); await page.waitForTimeout(1200);
  await scrollToEl(page, '#projects .pstage', 0.02); await page.waitForTimeout(1500);
  assert(await page.$eval('#projects .ppick', (p) => getComputedStyle(p).opacity === '1'), 'cards visible: ' + (await page.$eval('#projects .ppick', (p) => getComputedStyle(p).opacity)));
  await scrollToEl(page, '#projects .more-work', 0.4); await page.waitForTimeout(1500);
  assert(await page.$eval('#projects .more-work', (p) => getComputedStyle(p).opacity === '1'), 'more product work visible');
});

run('projects: slides and the prototype are not fetched until shown', async () => {
  const got = [];
  const { page, browser } = await open({ width: 1440, height: 900 }, { beforeGoto: async (p) => p.on('request', (r) => got.push(r.url())) });
  await page.waitForTimeout(600);
  assert(!got.some((u) => /images\/slides\/|pacemate\/app\.html/.test(u)), 'fetched on load: ' + got.filter((u) => /slides|app\.html/.test(u)).join(', '));
  await scrollToEl(page, '#projects .pstage', 0.05);
  for (let i = 0; i < 20 && !got.some((u) => /pacemate\/app\.html/.test(u)); i++) await page.waitForTimeout(200);
  assert(got.some((u) => /pacemate\/app\.html/.test(u)), 'prototype fetched once shown');
  assert(!got.some((u) => /images\/slides\/(learnsphere|the-second-plate|movemate|wanderwise)\//.test(u)), 'other decks untouched');
});

run('review: switching tabs on a phone does not make the page jump', async () => {
  const { page } = await open({ width: 390, height: 844 });
  for (const [art, a, b] of [['#proj-pace', 2, 1], ['#proj-pace', 2, 1]]) {
    await scrollToEl(page, art + ' .media-tabs', 0.08); await page.waitForTimeout(500);
    const t0 = await page.$eval(art + ' .media-tabs', (e) => e.getBoundingClientRect().top);
    await page.click(`${art} [role="tab"]:nth-child(${a})`); await page.waitForTimeout(400);
    await page.click(`${art} [role="tab"]:nth-child(${b})`); await page.waitForTimeout(400);
    const t1 = await page.$eval(art + ' .media-tabs', (e) => e.getBoundingClientRect().top);
    assert(Math.abs(t1 - t0) < 4, `tabs moved from ${t0} to ${t1}`);
  }
  await page.goto(page.url().split('#')[0] + '#learnsphere'); await page.waitForTimeout(900);
  await scrollToEl(page, '#proj-learn .media-tabs', 0.1); await page.waitForTimeout(500);
  const t0 = await page.$eval('#proj-learn .media-tabs', (e) => e.getBoundingClientRect().top);
  await page.click('#proj-learn [role="tab"]:nth-child(2)'); await page.waitForTimeout(400);
  const t1 = await page.$eval('#proj-learn .media-tabs', (e) => e.getBoundingClientRect().top);
  assert(Math.abs(t1 - t0) < 4, `LearnSphere tabs moved from ${t0} to ${t1}`);
});

// The live site serves the page and the prototype from one origin; local files are each their own
// origin, so this check uses a small local web server.
function serve() {
  const http = require('http');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.pdf': 'application/pdf' };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0].split('#')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv)));
}
const hiddenReachable = (f) => f.evaluate(() => [...document.querySelectorAll('button, a[href], input, [tabindex]')].filter((e) => !e.closest('[inert]') && e.getBoundingClientRect().left < 740).length);

run('review: keyboard focus never lands on the hidden part of the prototype', async () => {
  const srv = await serve(); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  try {
    const { page } = await open({ width: 1440, height: 900 });
    await page.goto(base + 'index.html'); await page.waitForTimeout(800);
    await scrollToEl(page, '#projects .pstage', 0.05); await page.waitForTimeout(3500);
    const f = page.frames().find((x) => /pacemate\/app\.html/.test(x.url()));
    assert(f, 'prototype frame');
    const n = await hiddenReachable(f);
    assert(n === 0, 'focusable controls outside the phone: ' + n);
    assert(await f.evaluate(() => { const s = document.querySelector('input[type="range"]'); return !!s && !s.closest('[inert]'); }), 'the phone itself stays usable');
    assert(await f.evaluate(() => !!document.getElementById('pace-focus')), 'the prototype gets a visible focus ring');
    const { page: p2 } = await open({ width: 390, height: 844 });
    await p2.goto(base + 'pacemate/'); await p2.waitForTimeout(3500);
    const f2 = p2.frames().find((x) => /app\.html/.test(x.url()));
    assert(await hiddenReachable(f2) === 0, 'phone-only prototype page: hidden controls reachable');
    await p2.setViewportSize({ width: 1440, height: 900 }); await p2.waitForTimeout(600);
    const r3 = await f2.evaluate(() => [...document.querySelectorAll('button')].filter((e) => !e.closest('[inert]') && e.getBoundingClientRect().left < 740).length);
    assert(r3 > 5, 'whole board usable again when wide: ' + r3);
  } finally { srv.close(); }
});

run('review: choosing a project by keyboard moves focus to its name', async () => {
  const { page } = await open({ width: 1280, height: 600 });
  await page.focus('#projects .ppick button[aria-controls="proj-wander"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(900);
  const a = await page.evaluate(() => ({ tag: document.activeElement.tagName, text: document.activeElement.textContent.trim(), top: document.activeElement.getBoundingClientRect().top }));
  assert(a.tag === 'H3' && a.text === 'WanderWise' && a.top >= 0 && a.top < 600, 'focus: ' + JSON.stringify(a));
});

run('review: the try-it hint only shows where the prototype is live', async () => {
  const { page } = await open({ width: 390, height: 844 });
  assert(await page.$eval('#proj-pace .proto-hint', (e) => getComputedStyle(e).display === 'none'), 'hidden on phones');
  const { page: p2 } = await open({ width: 1440, height: 900 }, { javaScriptEnabled: false });
  assert(await p2.$eval('#proj-pace .proto-hint', (e) => getComputedStyle(e).display === 'none'), 'hidden without JavaScript');
});

run('review: a broken link hash does not stop the stage', async () => {
  const { page, errors } = await open({ width: 1440, height: 900 }, { hash: '#%E0%A4%A', settle: 800 });
  assert(JSON.stringify(await shown(page)) === '["PaceMate"]', 'PaceMate shown: ' + (await shown(page)));
  assert(errors.length === 0, errors.join('\n'));
});

run('review: a project link on a phone shows the cards too', async () => {
  const { page } = await open({ width: 390, height: 844 }, { hash: '#wanderwise', settle: 1200 });
  const t = await page.$eval('#projects .ppick', (e) => e.getBoundingClientRect().top);
  assert(t > -8 && t < 200, 'cards in view, top ' + t);
});

run('review: PaceMate copy reads as US English', async () => {
  const { page } = await open({ width: 1440, height: 900 });
  const t = await page.$eval('#proj-pace', (a) => a.innerText);
  assert(!/stops them running|four in five|With my team, tested|city with no running crew|Plus plan/.test(t), 'old phrasing still there');
});
