// Automated WCAG 2.2 A and AA scan (axe-core) in every state the page can be in.
const fs = require('fs'), path = require('path');
const { open, assert, scrollToEl, run } = require('./harness');
const AXE = process.env.AXE || '/tmp/claude-0/s/969887327380/scratchpad/axe/node_modules/axe-core/axe.min.js';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function scan(page, label, out) {
  if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({ path: AXE });
  await page.waitForTimeout(150);
  const r = await page.evaluate(async (tags) => {
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: tags.concat(['best-practice']) }, iframes: false, resultTypes: ['violations'] });
    return res.violations.map((v) => ({ id: v.id, tags: v.tags, impact: v.impact, nodes: v.nodes.slice(0, 4).map((n) => n.target.join(' ') + ' :: ' + (n.failureSummary || '').split('\n').slice(1, 2).join(' ')) }));
  }, TAGS);
  r.forEach((v) => out.push(Object.assign({ state: label }, v)));
}
function report(out) {
  const wcag = out.filter((v) => v.tags.some((t) => TAGS.includes(t)));
  const best = out.filter((v) => !v.tags.some((t) => TAGS.includes(t)));
  assert(best.length === 0, 'best-practice issues: ' + [...new Set(best.map((v) => v.id + '@' + v.state + ' ' + v.nodes[0]))].join(', '));
  assert(wcag.length === 0, 'WCAG violations:\n' + wcag.map((v) => `${v.state} ${v.id} (${v.impact}): ${v.nodes.join(' | ')}`).join('\n'));
}

run('axe: desktop, every project and tab', async () => {
  const out = [];
  const { page } = await open({ width: 1440, height: 900 });
  await scan(page, 'load', out);
  const slugs = ['pacemate', 'learnsphere', 'second-plate', 'movemate', 'wanderwise', 'coffee-chat-tracker', 'this-website'];
  for (const s of slugs) {
    await page.evaluate((s) => window.Site.projects.select(s), s);
    await scrollToEl(page, '#projects .pstage', 0.05); await page.waitForTimeout(600);
    const tabs = await page.$$eval('#projects .proj:not([hidden]) [role="tab"]', (t) => t.length);
    for (let i = 1; i <= tabs; i++) {
      await page.click(`#projects .proj:not([hidden]) [role="tab"]:nth-child(${i})`); await page.waitForTimeout(400);
      await scan(page, s + '#tab' + i, out);
    }
  }
  report(out);
});

run('axe: desktop, slideshow, guide and game window', async () => {
  const out = [];
  const { page } = await open({ width: 1440, height: 900 });
  await page.route('https://lakshsre.github.io/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html lang="en"><title>Game</title><p>game</p></html>' }));
  await scrollToEl(page, '#life .scene-travel', 0.2); await page.waitForTimeout(800);
  for (let k = 0; k < 6; k++) { await scan(page, 'slide' + (k + 1), out); await page.click('#life .tv-next'); await page.waitForTimeout(600); }
  await page.click('.top .help-open'); await page.waitForTimeout(300);
  await scan(page, 'guide-mac', out);
  await page.click('#help-tab-win'); await page.waitForTimeout(150);
  await scan(page, 'guide-win', out);
  await page.click('#help .motion-switch'); await page.waitForTimeout(150);
  await scan(page, 'guide-motion-off', out);
  await page.keyboard.press('Escape');
  await scrollToEl(page, '#card-games', 0.2); await page.waitForTimeout(500);
  await page.click('#card-games .cab-play'); await page.waitForTimeout(600);
  await scan(page, 'game-window', out);
  report(out);
});

run('axe: phone and reduced motion', async () => {
  const out = [];
  const p = await open({ width: 390, height: 844 });
  await scan(p.page, 'phone-load', out);
  await p.page.evaluate(() => window.Site.projects.select('pacemate'));
  await scan(p.page, 'phone-pacemate', out);
  await p.page.click('.top .help-open'); await p.page.waitForTimeout(300);
  await scan(p.page, 'phone-guide', out);
  const r = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  await scan(r.page, 'reduced', out);
  const n = await open({ width: 1440, height: 900 }, { javaScriptEnabled: false });
  await n.page.addScriptTag({ path: AXE }).catch(() => {});
  report(out);
});
