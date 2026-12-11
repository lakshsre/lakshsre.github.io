"""Writes the tool names from js/data/tools.js into index.html, between the
<!-- tools:start --> and <!-- tools:end --> markers, so they read without JavaScript.
Run from the site folder: python3 tools/render-tools.py"""
import html, json, re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOWN = 8  # tools visible in a collapsed layer
src = (ROOT / 'js/data/tools.js').read_text()
data = json.loads(src[src.index('{'):src.rindex('}') + 1])

def initials(t):
    if t.get('abbr'): return t['abbr']
    words = re.split(r'[\s/]+', t['name'].strip())
    return (words[0][0] + words[1][0]).upper() if len(words) > 1 else t['name'][:2]

def tool(t, extra=False):
    cls = 'tool' + (' is-core' if t.get('core') else '') + (' is-extra' if extra else '')
    icon = f' data-icon="{t["icon"]}"' if t.get('icon') else ''
    return (f'<li class="{cls}"><span class="tool-mark"{icon} aria-hidden="true">'
            f'<span class="tool-initials">{html.escape(initials(t))}</span></span>'
            f'<span class="tool-name">{html.escape(t["name"])}</span></li>')

out = ['<div class="stack">']
for L in data['layers']:
    n = len(L['tools']); lid = L['id']
    items = '\n          '.join(tool(t, i >= SHOWN) for i, t in enumerate(L['tools']))
    more = (f'\n        <button class="layer-toggle" type="button" aria-expanded="false" aria-controls="tools-{lid}">'
            f'<span class="lt-more">Show all {n}</span><span class="lt-less">Show fewer</span></button>') if n > SHOWN else ''
    out.append(f'''      <div class="layer" data-layer="{lid}">
        <h3 class="layer-name">{html.escape(L["name"])}</h3>
        <ul class="layer-tools" id="tools-{lid}">
          {items}
        </ul>{more}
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
block = '\n'.join(out)

page = (ROOT / 'index.html').read_text()
start, end = '<!-- tools:start -->', '<!-- tools:end -->'
a, b = page.index(start) + len(start), page.index(end)
page = page[:a] + '\n      ' + block + '\n      ' + page[b:]
(ROOT / 'index.html').write_text(page)
print('rendered', sum(len(L['tools']) for L in data['layers']) + len(data['ai']) + len(data['also']), 'tools')
