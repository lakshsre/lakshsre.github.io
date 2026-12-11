const { open, assert, scrollToEl, run } = require('./harness');

const LAYERS = ['Product', 'Front end', 'Back end', 'Data', 'Ship and run'];
const NAMES = [
  'Jira', 'Confluence', 'Figma', 'FigJam', 'Notion', 'Google Analytics', 'A/B testing', 'Excel', 'PowerPoint', 'Google Workspace', 'Microsoft Teams', 'SharePoint', 'Slack',
  'Angular', 'AngularJS', 'React', 'TypeScript', 'JavaScript', 'HTML', 'CSS', 'Bootstrap', 'jQuery',
  'C#', '.NET Framework', 'ASP.NET Web API', 'Node.js', 'npm', 'C++', 'Python', 'PowerShell', 'REST', 'JSON', 'Postman',
  'Oracle Database', 'Toad', 'SQL', 'PL/SQL', 'PostgreSQL', 'MongoDB', 'Firebase', 'Apache NiFi', 'Google Maps API', 'Trillium', 'GeoJSON',
  'Git', 'GitHub', 'Bitbucket', 'Jenkins', 'Groovy', 'Chef Infra', 'Chef Habitat', 'Ruby', 'Ansible', 'YAML', 'IIS', 'Windows Server', 'Unix / Linux shell', 'Splunk', 'SonarQube', 'Checkmarx', 'NVDA',
  'ChatGPT / OpenAI API', 'Claude Code', 'GitHub Copilot', 'Gemini', 'Perplexity',
  'Arduino', 'Raspberry Pi', 'MATLAB', 'Simulink', 'VS Code', 'Visual Studio', 'IntelliJ', 'Notepad++',
];
const visibleNames = (page) => page.$$eval('#tools .tool-name', (els) => els.filter((e) => e.offsetParent).map((e) => e.textContent.trim()));

run('stack: layers, names, expand', async () => {
  const { page, browser, errors } = await open({ width: 1440, height: 900 });
  try {
    const layers = await page.$$eval('#tools .stack > .layer', (ls) => ls.map((l) => l.querySelector('.layer-name').textContent.trim()));
    assert(JSON.stringify(layers) === JSON.stringify(LAYERS), 'layer order: ' + JSON.stringify(layers));
    const all = await page.$$eval('#tools .tool-name', (els) => els.map((e) => e.textContent.trim()));
    const missing = NAMES.filter((n) => !all.includes(n));
    assert(missing.length === 0, 'missing names: ' + missing.join(', '));
    assert(await page.$('a[href="#tools"]'), 'nav links to Tools');
    const sel = '#tools .layer[data-layer="data"]';
    const shownBefore = await page.$$eval(sel + ' .tool', (ts) => ts.filter((t) => t.offsetParent).length);
    assert(shownBefore === 8, 'collapsed Data layer shows 8 (got ' + shownBefore + ')');
    await scrollToEl(page, sel, 0.4);
    await page.click(sel + ' .layer-toggle'); await page.waitForTimeout(300);
    assert(await page.$eval(sel + ' .layer-toggle', (b) => b.getAttribute('aria-expanded')) === 'true', 'toggle expanded');
    const shown = await page.$$eval(sel + ' .tool', (ts) => ts.filter((t) => t.offsetParent).length);
    assert(shown === 11, 'all 11 Data tools shown (got ' + shown + ')');
    const firstCore = await page.$$eval('#tools .layer', (ls) => ls.every((l) => {
      const ts = [...l.querySelectorAll('.tool')]; const k = ts.filter((t) => t.classList.contains('is-core')).length;
      return ts.slice(0, k).every((t) => t.classList.contains('is-core'));
    }));
    assert(firstCore, 'core tools come first in their layer');
    assert(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  } finally { await browser.close(); }
});

run('stack: logos gray until hover', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await scrollToEl(page, '#tools .stack', 0.2); await page.waitForTimeout(1500);
    const img = await page.$('#tools .layer[data-layer="front"] .tool img');
    assert(img, 'logos render as images');
    assert(/grayscale/.test(await img.evaluate((i) => getComputedStyle(i).filter)), 'logo grayscale by default');
    await img.hover();
    const color = await img.evaluate((i) => new Promise((res) => {
      const t0 = performance.now();
      (function poll() {
        const f = getComputedStyle(i).filter;
        if (!/grayscale\((1|0\.[1-9])/.test(f) || performance.now() - t0 > 2500) res(f); else requestAnimationFrame(poll);
      })();
    }));
    assert(!/grayscale\((1|0\.[1-9])/.test(color), 'logo in color on hover (filter ' + color + ')');
  } finally { await browser.close(); }
});

run('stack: CDN blocked still reads (Review Focus 4)', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 }, { blockCdn: true });
  try {
    await scrollToEl(page, '#tools .stack', 0.2); await page.waitForTimeout(1500);
    const broken = await page.$$eval('#tools img', (is) => is.filter((i) => i.offsetParent && i.naturalWidth === 0).length);
    assert(broken === 0, 'no broken logo images visible (got ' + broken + ')');
    const ok = await page.$$eval('#tools .tool', (ts) => ts.filter((t) => t.offsetParent).every((t) => t.querySelector('.tool-name').offsetParent && t.querySelector('.tool-name').textContent.trim()));
    assert(ok, 'every visible tool keeps a visible name');
  } finally { await browser.close(); }
});

run('stack: readable without JavaScript', async () => {
  const { page, browser } = await open({ width: 390, height: 844 }, { javaScriptEnabled: false });
  try {
    const names = await visibleNames(page);
    const missing = NAMES.filter((n) => !names.includes(n));
    assert(missing.length === 0, 'no-JS missing: ' + missing.join(', '));
  } finally { await browser.close(); }
});
