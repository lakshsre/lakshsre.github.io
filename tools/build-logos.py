"""Collects the tool logos used in the Tools section into tools/logos.json (file stem -> SVG markup).
tools/render-tools.py turns them into one inline SVG sprite in index.html.
Sources (all free to use; the marks themselves belong to their owners):
  L = Iconify "logos" set (CC0)      npm: @iconify-json/logos
  V = VS Code icons file types (MIT) npm: @iconify-json/vscode-icons
  S = Simple Icons (CC0), single colour, drawn in the brand's own colour   npm: simple-icons
Usage: python3 tools/build-logos.py <folder holding the unpacked npm packages>
Each entry: file stem -> (source, icon name[, colour override]). A colour override draws the mark
in one colour, used for the light versions shown on the dark "Working with AI" panel."""
import glob, json, os, re, sys

LOGOS = {
    'jira': ('L', 'jira'), 'figma': ('L', 'figma'), 'confluence': ('L', 'confluence'), 'notion': ('L', 'notion-icon'),
    'google-analytics': ('L', 'google-analytics'), 'excel': ('V', 'file-type-excel'), 'powerpoint': ('V', 'file-type-powerpoint'),
    'google-workspace': ('L', 'google-icon'), 'microsoft-teams': ('L', 'microsoft-teams'), 'slack': ('L', 'slack-icon'),
    'angular': ('L', 'angular-icon'), 'typescript': ('L', 'typescript-icon'), 'react': ('L', 'react'), 'javascript': ('L', 'javascript'),
    'html': ('L', 'html-5'), 'css': ('L', 'css-3'), 'bootstrap': ('L', 'bootstrap'), 'jquery': ('S', 'jquery'),
    'csharp': ('L', 'c-sharp'), 'dotnet': ('L', 'dotnet'), 'python': ('L', 'python'), 'nodejs': ('L', 'nodejs-icon'), 'npm': ('L', 'npm-icon'),
    'cplusplus': ('L', 'c-plusplus'), 'powershell': ('V', 'file-type-powershell'), 'json': ('L', 'json'), 'postman': ('L', 'postman-icon'),
    'sql': ('V', 'file-type-sql'), 'plsql': ('V', 'file-type-plsql'), 'postgresql': ('L', 'postgresql'), 'mongodb': ('L', 'mongodb-icon'),
    'firebase': ('L', 'firebase-icon'), 'apache-nifi': ('S', 'apachenifi'), 'google-maps': ('L', 'google-maps'), 'geojson': ('V', 'file-type-geojson'),
    'git': ('L', 'git-icon'), 'github': ('L', 'github-icon'), 'bitbucket': ('L', 'bitbucket'), 'jenkins': ('S', 'jenkins'),
    'chef': ('S', 'chef'), 'ruby': ('L', 'ruby'), 'ansible': ('S', 'ansible'), 'yaml': ('L', 'yaml'),
    'windows': ('L', 'microsoft-windows-icon'), 'bash': ('L', 'bash-icon'), 'sonarqube': ('S', 'sonarqubeserver'), 'checkmarx': ('S', 'checkmarx'),
    'openai-light': ('L', 'openai-icon', '#F5F6F3'), 'claude': ('L', 'claude-icon'), 'copilot-light': ('S', 'githubcopilot', '#F5F6F3'),
    'gemini': ('L', 'google-gemini-icon'), 'perplexity': ('L', 'perplexity-icon'),
    'arduino': ('S', 'arduino'), 'raspberry-pi': ('L', 'raspberry-pi'), 'matlab': ('V', 'file-type-matlab'), 'vscode': ('V', 'file-type-vscode'),
    'visual-studio': ('L', 'visual-studio'), 'intellij': ('L', 'intellij-idea'),
}

def iconify(pkg, name):
    data = json.load(open(glob.glob(os.path.join(pkg, 'icons.json'))[0]))
    icons, aliases, n = data['icons'], data.get('aliases', {}), name
    while n not in icons: n = aliases[n]['parent']
    i = icons[n]
    w, h = i.get('width', data.get('width', 16)), i.get('height', data.get('height', 16))
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{i.get("left", 0)} {i.get("top", 0)} {w} {h}">{i["body"]}</svg>'

def simple(pkg, slug):
    meta = json.load(open(os.path.join(pkg, 'data', 'simple-icons.json')))
    meta = meta if isinstance(meta, list) else meta['icons']
    hexes = {(m.get('slug') or re.sub(r'[^a-z0-9]', '', m['title'].lower().replace('+', 'plus').replace('.', 'dot'))): m['hex'] for m in meta}
    svg = open(os.path.join(pkg, 'icons', slug + '.svg')).read()
    return svg.replace('<svg ', f'<svg fill="#{hexes[slug]}" ', 1)

def recolour(svg, colour):
    svg = re.sub(r'fill="(?!none)[^"]*"', f'fill="{colour}"', svg)
    return svg.replace('<svg ', f'<svg fill="{colour}" ', 1) if 'fill="' not in svg.split('>', 1)[0] else svg

def main(src):
    pk = {'L': glob.glob(os.path.join(src, 'iconify-json-logos-*/package'))[0],
          'V': glob.glob(os.path.join(src, 'iconify-json-vscode-icons-*/package'))[0],
          'S': glob.glob(os.path.join(src, 'simple-icons-*/package'))[0]}
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'logos.json')
    logos = {}
    for stem, spec in LOGOS.items():
        kind, name = spec[0], spec[1]
        svg = simple(pk['S'], name) if kind == 'S' else iconify(pk[kind], name)
        if len(spec) > 2: svg = recolour(svg, spec[2])
        logos[stem] = svg
    json.dump(logos, open(out, 'w'), indent=0, sort_keys=True)
    print('wrote', len(logos), 'logos to', os.path.normpath(out))

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '.')
