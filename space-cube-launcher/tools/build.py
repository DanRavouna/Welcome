#!/usr/bin/env python3
"""Builds Space Cube's home screen from its sources. One command, no arguments:

    python3 space-cube-launcher/tools/build.py

  src/page.html      the page: markup and styles, with a marker where each part below goes
  src/catalogue.js   the catalogue: every place, the saved state, the rules, the time model, the pictures
  src/game/NN-*.js   the home screen itself (the sky, the planet you're at, flights, warps, your apps), one file per
                     section, joined in number order inside one function
  src/map.js         the star map
  src/saturn.css     the Saturn skin (loads after the page styles; its hull art is app/src/main/assets/shell.jpg)
  tools/catalog.json the data, made here from nasa-snapshot.json + catalog-hand.json (build_catalog.py)

Writes app/src/main/assets/index.html: the page bundled in the app and served on GitHub Pages
(fonts and three.js are local files next to it). With --preview FILE it also writes a stand-alone
copy that loads the font and three.js from the web (for trying it in a browser or a Claude preview).
Every script is syntax-checked with node when node is installed; the build stops if one fails.
"""
import pathlib, runpy, shutil, subprocess, sys, tempfile
T = pathlib.Path(__file__).resolve().parent; ROOT = T.parent; SRC = ROOT / 'src'
FONT_LINK = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Orbitron:wght@700&display=swap">\n'
THREE_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'
LOCAL_FONTS = ("  @font-face{font-family:'Orbitron';font-weight:600;font-display:block;src:url(fonts/orbitron-latin-600-normal.woff2) format('woff2')}\n"
               "  @font-face{font-family:'Orbitron';font-weight:700;font-display:block;src:url(fonts/orbitron-latin-700-normal.woff2) format('woff2')}\n\n")

def game_script():
    """The home screen: every file in src/game/, in the order of their numbers, inside one function (one shared scope).
    The order matters: a file may use what an earlier one declared (see docs/architecture.md)."""
    files = sorted((SRC / 'game').glob('[0-9][0-9]-*.js'))
    assert files, 'no src/game/NN-*.js files'
    nums = [f.name[:2] for f in files]; assert len(set(nums)) == len(nums), 'two game files share a number: ' + ' '.join(nums)
    return '\n(function () {\n' + ''.join(f.read_text() for f in files) + '})();\n'

def syntax_check(name, text):                          # node --check on the script as it goes into the page
    if not shutil.which('node'): return
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False) as f: f.write(text)
    try:
        r = subprocess.run(['node', '--check', f.name], capture_output=True, text=True)
        if r.returncode: sys.exit(name + ' does not parse:\n' + r.stderr.replace(f.name, name))
    finally: pathlib.Path(f.name).unlink()

def assemble():
    runpy.run_path(str(T / 'build_catalog.py'), run_name='__main__')          # tools/catalog.json
    data = (T / 'catalog.json').read_text(); assert '</' not in data
    page = (SRC / 'page.html').read_text()
    parts = {'catalog.json': data}
    parts['saturn.css'] = (SRC / 'saturn.css').read_text(); assert '</' not in parts['saturn.css']
    parts['catalogue.js'] = (SRC / 'catalogue.js').read_text()
    parts['game.js'] = game_script()
    parts['map.js'] = (SRC / 'map.js').read_text()
    for name in ('catalogue.js', 'game.js', 'map.js'):
        syntax_check(name, parts[name])
    for name, text in parts.items():
        mark = '{{' + name + '}}'; assert page.count(mark) == 1, mark
        page = page.replace(mark, text)
    return page

def bundled(page):                                     # the copy in the app: local font files, local three.js
    assert page.count(FONT_LINK) == 1 and page.count(THREE_CDN) == 1 and page.count('<style>\n') >= 1
    page = page.replace(FONT_LINK, '', 1).replace('<style>\n', '<style>\n' + LOCAL_FONTS, 1)
    return page.replace(THREE_CDN, 'three.min.js')

if __name__ == '__main__':
    page = assemble()
    out = ROOT / 'app/src/main/assets/index.html'; out.write_text(bundled(page)); print('built', out.relative_to(ROOT.parent))
    if '--preview' in sys.argv:
        p = pathlib.Path(sys.argv[sys.argv.index('--preview') + 1]); p.write_text(page); print('preview', p)
