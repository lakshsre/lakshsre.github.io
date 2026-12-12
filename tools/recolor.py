"""Move the site's palette from Michigan navy and maize to Kolam indigo and marigold.

Explicit tokens first; other colours follow two rules: navy-family hues shift to indigo
(hue +16 degrees), maize-family hues shift to marigold (hue -3.5 degrees, lightness -3%).
Tool logos (between tools:start and tools:end in index.html) keep their brand colours.

Usage: python3 tools/recolor.py styles.css index.html js/globe.js js/stage.js

Run once only. It was applied in version 11; running it again shifts the blues a second time.
"""
import os
if __name__ == "__main__" and not os.environ.get("RECOLOR_AGAIN"):
    raise SystemExit("Already applied in version 11. Set RECOLOR_AGAIN=1 only if you really mean to shift the colours again.")
import colorsys, re, sys

EXPLICIT = {
    '0e2238': '18234d', '1a3554': '24336b', 'ffcb05': 'f5b400', 'ffd83d': 'ffc933',
    'f5f6f3': 'f6f5f0', '142033': '161b2e', '566273': '5a6072', '164a80': '2a3a80',
    'e7edf3': 'eceef6', 'a9b8c7': 'aab3d1', 'd9dee2': 'dddbd2', 'e8ecf0': 'ebe9e1',
}


def shift(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    deg = h * 360
    if 195 <= deg <= 225 and s >= 0.12:
        deg += 16
    elif 38 <= deg <= 56 and s >= 0.6:
        deg -= 3.5
        l = max(0, l - 0.03)
    else:
        return None
    r2, g2, b2 = colorsys.hls_to_rgb((deg % 360) / 360, l, s)
    return round(r2 * 255), round(g2 * 255), round(b2 * 255)


def hex_sub(m):
    raw = m.group(1)
    full = ''.join(c * 2 for c in raw) if len(raw) == 3 else raw
    key = full.lower()
    if key in EXPLICIT:
        new = EXPLICIT[key]
    else:
        out = shift(int(key[0:2], 16), int(key[2:4], 16), int(key[4:6], 16))
        if not out:
            return m.group(0)
        new = '%02x%02x%02x' % out
    return '#' + (new.upper() if raw.isupper() else new)


def rgba_sub(m):
    fn, r, g, b, rest = m.group(1), int(m.group(2)), int(m.group(3)), int(m.group(4)), m.group(5)
    key = '%02x%02x%02x' % (r, g, b)
    if key in EXPLICIT:
        n = EXPLICIT[key]
        out = (int(n[0:2], 16), int(n[2:4], 16), int(n[4:6], 16))
    else:
        out = shift(r, g, b)
        if not out:
            return m.group(0)
    sep = ', ' if ', ' in m.group(0) else ','
    return '%s(%s%s%s%s%s%s' % (fn, out[0], sep, out[1], sep, out[2], rest)


def recolor(text):
    text = re.sub(r'#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-fA-F])', hex_sub, text)
    return re.sub(r'(rgba?)\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(\s*[,)])', rgba_sub, text)


def recolor_file(path):
    text = open(path, encoding='utf-8').read()
    if path.endswith('index.html'):
        a, b = text.index('<!-- tools:start -->'), text.index('<!-- tools:end -->')
        text = recolor(text[:a]) + text[a:b] + recolor(text[b:])
    else:
        text = recolor(text)
    open(path, 'w', encoding='utf-8').write(text)


if __name__ == '__main__':
    for p in sys.argv[1:]:
        recolor_file(p)
