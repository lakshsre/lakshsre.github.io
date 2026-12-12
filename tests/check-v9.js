// Version 9: work stories, ICPM projects with decks, résumé, collapsed tools, new section order.
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { open, assert, run, ROOT } = require('./harness');

const RESUME = 'resume/Lakshmikanth_Sreepathy_Resume.pdf';
const crypto = require('crypto');
// Teammates asked not to be named; their names are kept out of the repo, so the check compares word hashes.
const HIDDEN = ["3436a667fbb8f881", "bf9a8f24ea2e6b51", "70faf6f9bb907ff8", "ca9857f2337f0e57"];
const named = (text) => text.toLowerCase().split(/[^a-z]+/).some((w) => w && HIDDEN.includes(crypto.createHash('sha256').update(w).digest('hex').slice(0, 16)));
const TABS = ['LearnSphere', 'The Second Plate', 'MoveMate', 'WanderWise', 'Coffee-chat tracker', 'This website', 'Games'];

(async () => {
  await run('section order and menu', async () => {
    const { page, browser, errors } = await open();
    const ids = await page.$$eval('section[id], footer[id]', (s) => s.map((e) => e.id));
    assert(JSON.stringify(ids) === JSON.stringify(['about', 'work', 'projects', 'journey', 'tools', 'life', 'contact']), 'order: ' + ids);
    const nav = await page.$$eval('header nav a', (a) => a.map((e) => e.textContent.trim()));
    assert(JSON.stringify(nav) === JSON.stringify(['About', 'Work', 'Projects', 'Journey', 'Tools', 'Contact']), 'menu: ' + nav);
    assert(errors.length === 0, errors.join('\n'));
    await browser.close();
  });

  await run('hero: résumé download and GitHub, no highlighted figures', async () => {
    const { page, browser } = await open();
    const dl = await page.$eval('.hero a[download]', (a) => ({ href: a.getAttribute('href'), text: a.textContent.trim() }));
    assert(dl.href === RESUME && dl.text === 'Download résumé', JSON.stringify(dl));
    assert(fs.existsSync(path.join(ROOT, RESUME)), 'résumé file missing');
    const pages = execSync(`pdfinfo "${path.join(ROOT, RESUME)}"`).toString().match(/Pages:\s+(\d+)/)[1];
    assert(pages === '1', 'résumé pages: ' + pages);
    for (const where of ['.hero', '#contact']) {
      const gh = await page.$(`${where} a[href="https://github.com/lakshsre"]`);
      assert(gh, 'GitHub link in ' + where);
    }
    const heroText = await page.$eval('.hero', (h) => h.innerText);
    assert(!/\$\d/.test(heroText), 'hero shows a dollar figure');
    const body = await page.evaluate(() => document.body.innerText);
    assert(!/353-5756/.test(body), 'phone number on the page');
    await browser.close();
  });

  await run('work: three story rows without figure labels', async () => {
    const { page, browser } = await open();
    const stories = await page.$$eval('#work .story', (s) => s.map((e) => ({
      kind: e.querySelector('.story-kind').textContent,
      title: e.querySelector('h3').textContent,
      terms: [...e.querySelectorAll('dt')].map((d) => d.textContent.trim()),
    })));
    assert(stories.length === 3, 'stories: ' + stories.length);
    stories.forEach((s) => {
      assert(!/\d/.test(s.kind + s.title), 'number in label: ' + s.kind + ' / ' + s.title);
      assert(JSON.stringify(s.terms) === JSON.stringify(['Problem', 'What I did', 'Result']), s.terms);
    });
    const CRED = 'https://credential.productleadership.com/credential/d50c5308-0ee4-40b9-8f37-200506e523b2';
    for (const where of ['#projects .section-head', '#journey']) {
      const a = await page.$(`${where} a[href="${CRED}"]`);
      assert(a, 'credential link in ' + where);
      assert(await a.getAttribute('target') === '_blank', 'credential opens in a new tab');
    }
    const jump = await page.$('#journey a[href="#work"]');
    assert(jump, 'journey Mastercard stop points to Work');
    await browser.close();
  });

  await run('projects: ICPM work first, each with why, facts and deck', async () => {
    const { page, browser, errors } = await open();
    const names = await page.$$eval('.stage-tab .tab-name', (t) => t.map((e) => e.textContent.trim()));
    assert(JSON.stringify(names) === JSON.stringify(TABS), 'tabs: ' + names);
    assert(await page.$eval('.stage-tab', (t) => t.getAttribute('aria-selected')) === 'true', 'LearnSphere selected first');
    const groups = await page.$$eval('.tab-group', (g) => g.map((e) => e.textContent.trim()));
    assert(groups.length === 2, 'group labels: ' + groups);
    const tabs = await page.$$('.stage-tab');
    for (let i = 0; i < tabs.length; i++) {
      await tabs[i].click();
      await page.waitForTimeout(150);
      const p = await page.$eval('.stage-panel:not([hidden])', (el) => ({
        why: (el.querySelector('.why') || {}).textContent || '',
        facts: [...el.querySelectorAll('.facts dt')].map((d) => d.textContent.trim()),
        deck: (el.querySelector('a.deck') || { getAttribute: () => null }).getAttribute('href'),
        target: (el.querySelector('a.deck') || { getAttribute: () => null }).getAttribute('target'),
        text: el.innerText,
        playing: (el.querySelector('.demo') || { dataset: {} }).dataset.playing,
      }));
      assert(p.why.length > 20, TABS[i] + ' has no why line');
      assert(JSON.stringify(p.facts) === JSON.stringify(['Problem', 'What I did', 'Result']), TABS[i] + ' facts: ' + p.facts);
      if (i < 4) {
        assert(p.deck && p.deck.startsWith('decks/') && fs.existsSync(path.join(ROOT, p.deck)), TABS[i] + ' deck: ' + p.deck);
        assert(p.target === '_blank', TABS[i] + ' deck opens in a new tab');
      }
      if (TABS[i] === 'WanderWise') {
        assert(/two aspiring product managers/.test(p.text), 'WanderWise credit');
        assert(!named(p.text), 'teammate names shown');
      }
    }
    const more = await page.$$eval('.course-more a', (a) => a.map((e) => e.getAttribute('href')));
    assert(more.length === 6, 'more from the course: ' + more.length);
    more.forEach((h) => assert(fs.existsSync(path.join(ROOT, h)), 'missing ' + h));
    assert(errors.length === 0, errors.join('\n'));
    await browser.close();
  });

  await run('new demos play when their tab is chosen', async () => {
    const { page, browser } = await open();
    await page.$eval('#projects', (e) => e.scrollIntoView());
    await page.waitForTimeout(400);
    for (const id of ['plate', 'move', 'wander']) {
      await page.click(`.stage-tab[data-demo="${id}"]`);
      await page.waitForTimeout(300);
      const st = await page.$eval(`.demo[data-demo="${id}"]`, (d) => d.dataset.playing);
      assert(st === 'true', id + ' demo not playing');
    }
    await browser.close();
  });

  await run('tools: core only, one button shows all', async () => {
    const { page, browser } = await open();
    const visible = () => page.$$eval('#tools .tool', (t) => t.filter((e) => e.offsetParent).length);
    const before = await visible();
    const btn = await page.$eval('.tools-all', (b) => b.textContent.trim());
    assert(btn === 'Show all 73 tools', 'button: ' + btn);
    assert(before < 25, 'collapsed shows ' + before);
    assert((await page.$$('.layer-toggle')).length === 0, 'old per-row toggles remain');
    await page.click('.tools-all');
    await page.waitForTimeout(200);
    assert(await visible() === 73, 'expanded shows ' + (await visible()));
    assert(await page.$eval('.tools-all', (b) => b.getAttribute('aria-expanded')) === 'true', 'aria-expanded');
    await page.click('.tools-all'); await page.waitForTimeout(300);
    await page.click('#tools .layer[data-layer="data"] .tool-more'); await page.waitForTimeout(300);
    assert(await visible() === 73, 'a +N tile also shows every tool');
    await browser.close();
    const nojs = await open({ width: 1440, height: 900 }, { javaScriptEnabled: false });
    const intro = await nojs.page.$eval('#tools .section-head p', (p) => p.innerText);
    assert(!/button/.test(intro), 'without JavaScript the intro does not mention the hidden button: ' + intro);
    await nojs.browser.close();
  });

  await run('copy: chess medal, US spelling', async () => {
    const { page, browser } = await open();
    const t = await page.evaluate(() => document.body.innerText);
    assert(/Two-time national chess medalist/.test(t), 'chess line');
    assert(!/favourite|colour|centre\b/i.test(t), 'British spelling');
    await browser.close();
  });

  for (const vp of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    await run(`no sideways scroll or clipped text at ${vp.width}`, async () => {
      const { page, browser, errors } = await open(vp);
      for (const id of ['about', 'work', 'projects', 'journey', 'tools', 'life', 'contact']) {
        await page.$eval('#' + id, (e) => e.scrollIntoView());
        await page.waitForTimeout(250);
      }
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert(over <= 0, 'page overflows by ' + over);
      const bad = await page.$$eval('#work *, .stage-info *, .course-more *', (els) => els
        .filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible' && e.children.length === 0)
        .map((e) => e.className + ': ' + e.textContent.slice(0, 30)));
      assert(bad.length === 0, 'clipped: ' + bad.join(' | '));
      assert(errors.length === 0, errors.join('\n'));
      await browser.close();
    });
  }
})();
