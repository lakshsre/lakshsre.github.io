"""Writes the tools from js/data/tools.js (names and logo images) into index.html, between the
<!-- tools:start --> and <!-- tools:end --> markers, so they read without JavaScript.
Run from the site folder: python3 tools/render-tools.py"""
import html, json, re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = (ROOT / 'js/data/tools.js').read_text()
data = json.loads(src[src.index('{'):src.rindex('}') + 1])

# Refuse to write the page if any logo file is missing, so the site never shows a broken image.
missing = sorted({t['icon'] for L in data['layers'] for t in L['tools'] if t.get('icon')} | {t['icon'] for t in data['ai'] + data['also'] if t.get('icon')})
LOGOS = json.loads((ROOT / 'tools' / 'logos.json').read_text())
missing = [m for m in missing if m not in LOGOS]
if missing:
    raise SystemExit('missing logos in tools/logos.json: ' + ', '.join(missing))

def symbol(stem, svg):
    """One <symbol> for the sprite. Ids inside each logo get a prefix so gradients never clash."""
    pre = 'tl-' + stem + '-'
    vb = re.search(r'viewBox="([^"]+)"', svg).group(1)
    body = re.sub(r'^<svg[^>]*>|</svg>\s*$', '', svg.strip())
    fill = re.search(r'^<svg[^>]*\sfill="([^"]+)"', svg)
    body = re.sub(r'id="([^"]+)"', lambda m: f'id="{pre}{m.group(1)}"', body)
    body = re.sub(r'url\(#([^)]+)\)', lambda m: f'url(#{pre}{m.group(1)})', body)
    body = re.sub(r'href="#([^"]+)"', lambda m: f'href="#{pre}{m.group(1)}"', body)
    g = f'<g fill="{fill.group(1)}">{body}</g>' if fill else body
    return f'<symbol id="tl-{stem}" viewBox="{vb}">{g}</symbol>'

def initials(t):
    if t.get('abbr'): return t['abbr']
    words = re.split(r'[\s/]+', t['name'].strip())
    return (words[0][0] + words[1][0]).upper() if len(words) > 1 else t['name'][:2]

def tool(t, extra=False):
    cls = 'tool' + (' is-core' if t.get('core') else '') + (' is-extra' if extra else '')
    if t.get('icon'):
        mark = (f'<span class="tool-mark has-logo" aria-hidden="true"><svg class="logo" width="22" height="22" focusable="false">'
                f'<use href="#tl-{t["icon"]}"/></svg></span>')
    else:
        mark = f'<span class="tool-mark" aria-hidden="true"><span class="tool-initials">{html.escape(initials(t))}</span></span>'
    return f'<li class="{cls}">{mark}<span class="tool-name">{html.escape(t["name"])}</span></li>'

used = sorted({t['icon'] for L in data['layers'] for t in L['tools'] if t.get('icon')} | {t['icon'] for t in data['ai'] + data['also'] if t.get('icon')})
sprite = '<svg class="logo-sprite" width="0" height="0" aria-hidden="true">' + ''.join(symbol(u, LOGOS[u]) for u in used) + '</svg>'
out = [sprite, '      <div class="stack">']
for L in data['layers']:
    lid = L['id']
    hidden = sum(1 for t in L['tools'] if not t.get('core'))
    items = '\n          '.join(tool(t, not t.get('core')) for t in L['tools'])
    if hidden:
        items += f'\n          <li class="tool-more" aria-hidden="true">+{hidden}</li>'
    out.append(f'''      <div class="layer" data-layer="{lid}">
        <h3 class="layer-name">{html.escape(L["name"])}</h3>
        <ul class="layer-tools" id="tools-{lid}">
          {items}
        </ul>
      </div>''')
out.append('      </div>')
ai = '\n          '.join(tool(t) for t in data['ai'])
out.append(f'''      <aside class="ai-rail" aria-labelledby="ai-title">
        <h3 id="ai-title">Working with AI</h3>
        <ul class="layer-tools">
          {ai}
        </ul>
      </aside>''')
also = '\n          '.join(tool(t) for t in data['also'])
out.append(f'''      <div class="also">
        <h3>Also</h3>
        <ul class="layer-tools">
          {also}
        </ul>
      </div>''')
total = sum(len(L['tools']) for L in data['layers']) + len(data['ai']) + len(data['also'])
out.append(f'      <button class="tools-all" type="button" aria-expanded="false" aria-controls="tools-body">Show all {total} tools</button>')
block = '\n'.join(out)

page = (ROOT / 'index.html').read_text()
start, end = '<!-- tools:start -->', '<!-- tools:end -->'
a, b = page.index(start) + len(start), page.index(end)
page = page[:a] + '\n      ' + block + '\n      ' + page[b:]
(ROOT / 'index.html').write_text(page)
print('rendered', sum(len(L['tools']) for L in data['layers']) + len(data['ai']) + len(data['also']), 'tools')
