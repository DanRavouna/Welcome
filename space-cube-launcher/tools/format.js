// Formats Space Cube's scripts with Prettier (settings: space-cube-launcher/.prettierrc.json) and proves the syntax trees did not
// change (positions, raw text and comments aside): src/game/ is joined as the build joins it, with a marker comment at each file
// boundary, formatted as one script (the files alone can't all be parsed: one has the shared function's top-level `return`), then
// split back; src/map.js and src/catalogue.js are formatted as they are; src/styles.css too (see below). Nothing is written unless
// every syntax tree is identical.
// Needs Prettier and acorn, kept out of the repo:   npm --prefix /tmp/acorn install acorn@8.12.1 acorn-walk@8.3.4 prettier@3.3.3
//   check only:   NODE_PATH=/tmp/acorn/node_modules node space-cube-launcher/tools/format.js
//   write:        NODE_PATH=/tmp/acorn/node_modules node space-cube-launcher/tools/format.js --write
const fs = require('fs'), path = require('path'), acorn = require('acorn'), prettier = require('prettier');
const root = path.join(__dirname, '..'), write = process.argv.includes('--write');
const OPTIONS = JSON.parse(fs.readFileSync(path.join(root, '.prettierrc.json'), 'utf8'));

// the syntax tree without positions, raw text or comments: what the browser runs
function tree(code) {
  const ast = acorn.parse(code, { ecmaVersion: 2022, sourceType: 'script' });
  return JSON.stringify(ast, (k, v) => (k === 'start' || k === 'end' || k === 'loc' || k === 'range' || k === 'raw') ? undefined
    : (v instanceof RegExp ? String(v) : v));
}
const HEAD = '\n(function () {\n', TAIL = '})();\n', MARK = '// @@FILE ';

async function main() {
  const gameDir = path.join(root, 'src', 'game');
  const files = fs.readdirSync(gameDir).filter(f => /^\d+-.*\.js$/.test(f)).sort();
  const joined = HEAD + files.map(f => fs.readFileSync(path.join(gameDir, f), 'utf8')).join('') + TAIL;
  const marked = HEAD + files.map(f => '  ' + MARK + f + '\n' + fs.readFileSync(path.join(gameDir, f), 'utf8')).join('') + TAIL;
  const out = await prettier.format(marked, OPTIONS);
  // split back at the markers
  const lines = out.split('\n'), parts = {}; let cur = null, head = [];
  for (const l of lines) {
    const m = l.match(/^\s*\/\/ @@FILE (\S+)$/);
    if (m) { cur = m[1]; parts[cur] = []; continue; }
    (cur ? parts[cur] : head).push(l);
  }
  // the last part ends with the closing of the shared function: take it off again
  const last = parts[files[files.length - 1]];
  while (last.length && last[last.length - 1] === '') last.pop();
  if (last[last.length - 1] !== '})();') throw new Error('unexpected end: ' + last[last.length - 1]);
  last.pop();
  if (head.join('\n').trim() !== '(function () {') throw new Error('unexpected start: ' + head.join('|'));
  const rebuilt = {};
  for (const f of files) {
    const p = parts[f]; while (p.length && p[p.length - 1] === '') p.pop();    // a file ends with its last line and one newline
    while (p.length && p[0] === '') p.shift();
    rebuilt[f] = p.join('\n') + '\n';
  }
  const rejoined = HEAD + files.map(f => rebuilt[f]).join('') + TAIL;
  const same = tree(joined) === tree(rejoined);
  let before = 0, after = 0, longBefore = 0, longAfter = 0;
  for (const f of files) {
    const a = fs.readFileSync(path.join(gameDir, f), 'utf8').split('\n'), b = rebuilt[f].split('\n');
    before += a.length; after += b.length; longBefore += a.filter(l => l.length > 140).length; longAfter += b.filter(l => l.length > 140).length;
  }
  console.log(`src/game: syntax tree ${same ? 'IDENTICAL' : 'DIFFERENT'}; lines ${before} -> ${after}; lines over 140 characters ${longBefore} -> ${longAfter}`);
  if (!same) process.exit(1);
  const others = {};
  for (const f of ['map.js', 'catalogue.js']) {
    const src = fs.readFileSync(path.join(root, 'src', f), 'utf8'), fmt = await prettier.format(src, OPTIONS);
    const ok = tree(src) === tree(fmt);
    console.log(`src/${f}: syntax tree ${ok ? 'IDENTICAL' : 'DIFFERENT'}; lines ${src.split('\n').length} -> ${fmt.split('\n').length}`);
    if (!ok) process.exit(1);
    others[f] = fmt;
  }
  // the styles: Prettier's CSS printer (one declaration per line). A syntax tree can't prove these here: after writing, check the
  // page with tools/styledump.py (or compare the browser's parsed rules, as screen 98 did)
  const cssPath = path.join(root, 'src', 'styles.css'), css = fs.readFileSync(cssPath, 'utf8');
  const cssOut = await prettier.format(css, { ...OPTIONS, parser: 'css' });
  console.log(`src/styles.css: ${css === cssOut ? 'already formatted' : 'would change: prove it with tools/styledump.py after writing'}`);
  if (write) {
    if (css !== cssOut) fs.writeFileSync(cssPath, cssOut);
    for (const f of files) fs.writeFileSync(path.join(gameDir, f), rebuilt[f]);
    for (const f in others) fs.writeFileSync(path.join(root, 'src', f), others[f]);
    console.log('written');
  }
}
main().catch(e => { console.error(e); process.exit(1); });
