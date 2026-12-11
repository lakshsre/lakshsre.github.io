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

const INITIALS_ONLY = ['Oracle Database', 'Splunk', 'Groovy', 'Notepad++', 'A/B testing', 'REST', 'Toad', 'Trillium', 'IIS', 'NVDA', 'SharePoint', 'Simulink', 'FigJam', 'Chef Habitat'];

// Each logo is an inline <svg><use href="#tl-..."> pointing at a symbol in the page's logo sprite.
const logoInfo = (page) => page.$$eval('#tools .tool-mark .logo', (ls) => ls.map((l) => {
  const u = l.querySelector('use'), id = u && u.getAttribute('href').slice(1), sym = id && document.getElementById(id);
  const b = l.getBoundingClientRect();
  return { id, ok: !!sym && sym.tagName.toLowerCase() === 'symbol' && sym.children.length > 0, w: b.width, filter: getComputedStyle(l).filter };
}));

run('stack: colour logos are inline and render', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  const ext = []; page.on('request', (r) => { if (/cdn\.jsdelivr\.net|images\/tools\//.test(r.url())) ext.push(r.url()); });
  try {
    await page.evaluate(() => document.querySelectorAll('#tools .layer-toggle').forEach((b) => b.click()));
    await scrollToEl(page, '#tools', 0); await page.waitForTimeout(400);
    const ls = await logoInfo(page);
    assert(ls.length === 60, '60 logos (got ' + ls.length + ')');
    const bad = ls.filter((l) => !l.ok).map((l) => l.id);
    assert(bad.length === 0, 'logos pointing at no symbol: ' + bad.join(', '));
    assert(ls.every((l) => Math.round(l.w) === 22), 'logos are 22px');
    assert(ls.every((l) => l.filter === 'none'), 'logos are in colour (no filter)');
    assert(ext.length === 0, 'no logo requests: ' + ext.join(', '));
    const ids = await page.$$eval('.logo-sprite [id]', (es) => es.map((e) => e.id));
    assert(ids.length === new Set(ids).size, 'sprite ids are unique (gradients cannot clash)');
    const tiles = await page.$$eval('#tools .tool', (ts) => ts.filter((t) => !t.querySelector('.logo')).map((t) => t.querySelector('.tool-name').textContent.trim()));
    assert(JSON.stringify(tiles.sort()) === JSON.stringify([...INITIALS_ONLY].sort()), 'initials-only tools: ' + JSON.stringify(tiles));
  } finally { await browser.close(); }
});

run('stack: AI panel logos stand out on navy (Review Focus 4)', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await scrollToEl(page, '.ai-rail', 0.2); await page.waitForTimeout(600);
    const res = await page.evaluate(async () => {
      const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      const navy = 0.2126 * lin(14) + 0.7152 * lin(34) + 0.0722 * lin(56);
      return Promise.all([...document.querySelectorAll('.ai-rail .tool-mark .logo use')].map(async (u) => {
        const sym = document.getElementById(u.getAttribute('href').slice(1));
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + sym.getAttribute('viewBox') + '">' + sym.innerHTML + '</svg>';
        const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await i.decode();
        const c = document.createElement('canvas'); c.width = c.height = 44; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 44, 44);
        const d = x.getImageData(0, 0, 44, 44).data; let n = 0, L = 0;
        for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 200) { n++; L += 0.2126 * lin(d[k]) + 0.7152 * lin(d[k + 1]) + 0.0722 * lin(d[k + 2]); }
        const lum = L / Math.max(n, 1);
        return { id: sym.id, ratio: (Math.max(lum, navy) + 0.05) / (Math.min(lum, navy) + 0.05) };
      }));
    });
    assert(res.length >= 5, 'AI panel has logos (' + res.length + ')');
    const weak = res.filter((r) => r.ratio < 3).map((r) => r.id + ' ' + r.ratio.toFixed(2));
    assert(weak.length === 0, 'logos too dark on navy: ' + weak.join(', '));
  } finally { await browser.close(); }
});

run('stack: render script refuses a missing logo (Review Focus 3)', async () => {
  const { spawnSync } = require('child_process'); const fs = require('fs'); const os = require('os'); const path = require('path');
  const root = path.resolve(__dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'site-'));
  for (const f of ['index.html', 'js/data/tools.js', 'tools/render-tools.py', 'tools/logos.json']) { fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true }); fs.copyFileSync(path.join(root, f), path.join(tmp, f)); }
  const data = path.join(tmp, 'js/data/tools.js');
  fs.writeFileSync(data, fs.readFileSync(data, 'utf8').replace('"icon": "jira"', '"icon": "no-such-logo"'));
  const r = spawnSync('python3', [path.join(tmp, 'tools/render-tools.py')], { encoding: 'utf8' });
  assert(r.status !== 0 && /no-such-logo/.test(r.stdout + r.stderr), 'script exits non-zero naming the missing logo (status ' + r.status + ')');
  assert(!fs.readFileSync(path.join(tmp, 'index.html'), 'utf8').includes('no-such-logo'), 'index.html left unchanged');
});

run('stack: readable without JavaScript', async () => {
  const { page, browser } = await open({ width: 390, height: 844 }, { javaScriptEnabled: false });
  try {
    const names = await visibleNames(page);
    const missing = NAMES.filter((n) => !names.includes(n));
    assert(missing.length === 0, 'no-JS missing: ' + missing.join(', '));
    const logos = await page.$$eval('#tools .tool-mark .logo', (is) => is.filter((i) => i.getBoundingClientRect().width > 0).length);
    assert(logos > 30, 'no-JS: logos visible (got ' + logos + ')');
  } finally { await browser.close(); }
});

run('stack: every logo draws on screen', async () => {
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    await page.evaluate(() => { document.querySelectorAll('#tools .layer-toggle').forEach((b) => b.click()); document.querySelectorAll('.reveal').forEach((e) => { e.style.opacity = 1; e.style.transform = 'none'; }); });
    const marks = await page.$$('#tools .tool-mark.has-logo');
    const blank = [];
    for (const m of marks) {
      await m.scrollIntoViewIfNeeded();
      const buf = await m.screenshot();
      // Count pixels that differ from the corner pixel (the background behind the logo).
      const n = await page.evaluate(async (b64) => {
        const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode();
        const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0);
        const d = x.getImageData(0, 0, i.width, i.height).data, bg = [d[0], d[1], d[2]]; let k = 0;
        for (let p = 0; p < d.length; p += 4) if (Math.abs(d[p] - bg[0]) + Math.abs(d[p + 1] - bg[1]) + Math.abs(d[p + 2] - bg[2]) > 60) k++;
        return k / (d.length / 4);
      }, buf.toString('base64'));
      if (n < 0.05) blank.push(await m.evaluate((e) => e.closest('.tool').querySelector('.tool-name').textContent.trim()));
    }
    assert(marks.length === 60, '60 logo marks (' + marks.length + ')');
    assert(blank.length === 0, 'logos that draw nothing: ' + blank.join(', '));
  } finally { await browser.close(); }
});

run('stack: logos are icon marks, legible on the white card (final review)', async () => {
  const { execSync } = require('child_process'), path = require('path');
  // Logos whose Iconify versions carry a text wordmark must come from Simple Icons' icon-only marks.
  const src = JSON.parse(execSync(`python3 -c "import importlib.util,json,sys;s=importlib.util.spec_from_file_location('b','${path.resolve(__dirname, '../tools/build-logos.py')}');m=importlib.util.module_from_spec(s);s.loader.exec_module(m);print(json.dumps({k:v[0] for k,v in m.LOGOS.items()}))"`).toString());
  for (const k of ['ansible', 'arduino', 'jenkins', 'chef']) assert(src[k] === 'S', k + ' uses an icon-only mark (source ' + src[k] + ')');
  const { page, browser } = await open({ width: 1440, height: 900 });
  try {
    const res = await page.evaluate(async () => {
      const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return Promise.all([...document.querySelectorAll('.stack .tool-mark .logo use, .also .tool-mark .logo use')].map(async (u) => {
        const sym = document.getElementById(u.getAttribute('href').slice(1));
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + sym.getAttribute('viewBox') + '">' + sym.innerHTML + '</svg>';
        const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await i.decode();
        const c = document.createElement('canvas'); c.width = c.height = 44; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 44, 44);
        const d = x.getImageData(0, 0, 44, 44).data, cs = [];
        for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 200) { const L = 0.2126 * lin(d[k]) + 0.7152 * lin(d[k + 1]) + 0.0722 * lin(d[k + 2]); cs.push(1.05 / (L + 0.05)); }
        cs.sort((a, b) => a - b);
        return { id: sym.id, p90: cs.length ? cs[Math.floor(cs.length * 0.9)] : 0 };
      }));
    });
    const faint = res.filter((r) => r.p90 < 1.3).map((r) => r.id + ' ' + r.p90.toFixed(2));
    assert(faint.length === 0, 'logos too faint on white: ' + faint.join(', '));
  } finally { await browser.close(); }
});
