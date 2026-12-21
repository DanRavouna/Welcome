// Can a block of lines inside a function of src/game/ move out into a function of its own, unchanged?
//   NODE_PATH=/tmp/acorn/node_modules node space-cube-launcher/tools/splitcheck.js <file in src/game> <first line> <last line>
//   (the same parser as check_names.js; GAME_DIR=<folder> checks another copy of src/game, e.g. an older commit's)
// Reports, for the block:
//   needs       the enclosing function's own variables and parameters it reads (they become the new function's parameters)
//   CHANGES     the enclosing function's variables it assigns (a plain move would lose the change: not safe as is)
//   LATER       names the block declares that the enclosing function uses after the block (not safe as is)
//   ESCAPES     return / break / continue that would leave the block (not safe as is); also `this` and `arguments`
//   REASSIGNED  a needed variable the function changes somewhere (passed as a parameter it would be frozen: check by hand)
//   TEMPLATE    lines inside a template string: a move must not re-indent them (their spaces are part of the text)
// Used for screen 100's splits. The other half of the proof is tools/buildprobe.py (what gets built is identical).
const fs = require('fs'), path = require('path'), acorn = require('acorn'), eslintScope = require('eslint-scope');
const [file, a, b] = process.argv.slice(2);
const dir = process.env.GAME_DIR || path.join(__dirname, '..', 'src', 'game');
const files = fs.readdirSync(dir).filter(f => /^\d+-.*\.js$/.test(f)).sort();
const starts = {}; let src = '\n(function () {\n';
for (const f of files) { starts[f] = src.length; src += fs.readFileSync(path.join(dir, f), 'utf8'); }
src += '})();\n';
const text = fs.readFileSync(path.join(dir, file), 'utf8');
const lineStart = n => starts[file] + text.split('\n').slice(0, n - 1).join('\n').length + (n > 1 ? 1 : 0);
const A = lineStart(+a), B = lineStart(+b + 1) - 1;           // [A, B): the block's characters in the joined source
const inBlock = r => r[0] >= A && r[1] <= B;
const ast = acorn.parse(src, { ecmaVersion: 2022, ranges: true });
const sm = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: 'script' });
// the innermost function scope that contains the whole block
let F = null;
(function find(s) { for (const c of s.childScopes) if (c.block.range[0] <= A && c.block.range[1] >= B) { if (c.type === 'function') F = c; find(c); } })(sm.globalScope);
if (!F) { console.log('no function contains those lines'); process.exit(1); }
const name = F.block.id ? F.block.id.name : '(a function)';
const insideF = s => { while (s) { if (s === F) return true; s = s.upper; } return false; };
const needs = new Set(), changes = new Set(), later = new Set(), reassigned = new Set();
const all = []; (function collect(s) { all.push(s); s.childScopes.forEach(collect); })(F);
for (const s of all) for (const v of s.variables) {
  const def = v.defs[0];
  if (!def || v.name === 'arguments') continue;
  const declaredInBlock = inBlock(def.name.range);
  for (const r of v.references) {
    const used = inBlock(r.identifier.range);
    if (used && !declaredInBlock && insideF(v.scope)) {
      needs.add(v.name);
      // passed by value, it would miss a change made while the block runs (by a closure it calls): flag any later write
      if (v.references.some(w => w.isWrite() && !w.init) || def.type === 'Parameter' && v.references.some(w => w.isWrite())) reassigned.add(v.name);
      if (r.isWrite() && !r.init) changes.add(v.name);
    }
    if (!used && declaredInBlock && insideF(v.scope) && r.identifier.range[0] >= B) later.add(v.name);
  }
}
// control flow that leaves the block
const escapes = [];
(function walk(node, fnDepth, loops, labels) {
  if (!node || typeof node.type !== 'string') return;
  const isFn = /Function/.test(node.type), here = node.range && inBlock(node.range);
  if (here && fnDepth === 0) {
    if (node.type === 'ReturnStatement') escapes.push('return');
    if ((node.type === 'BreakStatement' || node.type === 'ContinueStatement')) {
      if (node.label ? !labels.includes(node.label.name) : loops === 0) escapes.push(node.type === 'BreakStatement' ? 'break' : 'continue');
    }
    if (node.type === 'ThisExpression') escapes.push('this');
    if (node.type === 'Identifier' && node.name === 'arguments') escapes.push('arguments');
  }
  const loop = /^(For|ForIn|ForOf|While|DoWhile)Statement$|^SwitchStatement$/.test(node.type) && here;
  const label = node.type === 'LabeledStatement' && here ? [node.label.name] : [];
  for (const k of Object.keys(node)) {
    if (k === 'range') continue;
    const c = node[k];
    const next = [fnDepth + (isFn && here ? 1 : 0), loops + (loop ? 1 : 0), labels.concat(label)];
    if (Array.isArray(c)) c.forEach(x => walk(x, ...next)); else if (c && typeof c === 'object') walk(c, ...next);
  }
})(F.block.body, 0, 0, []);
console.log(`${file} lines ${a}-${b}, inside ${name}:`);
console.log('  needs:   ' + ([...needs].join(', ') || 'nothing from the function'));
console.log('  CHANGES: ' + ([...changes].join(', ') || 'none'));
console.log('  LATER:   ' + ([...later].join(', ') || 'none'));
console.log('  ESCAPES: ' + ([...new Set(escapes)].join(', ') || 'none'));
console.log('  REASSIGNED in the function (a parameter would freeze it): ' + ([...reassigned].join(', ') || 'none'));
const tpl = new Set();
(function walkT(node) {
  if (!node || typeof node.type !== 'string') return;
  if (node.type === 'TemplateElement')
    for (let n = +a; n <= +b; n++) { const at = lineStart(n); if (at > node.range[0] && at <= node.range[1]) tpl.add(n); }
  for (const k of Object.keys(node)) {
    if (k === 'range') continue;
    const c = node[k];
    if (Array.isArray(c)) c.forEach(walkT); else if (c && typeof c === 'object') walkT(c);
  }
})(F.block.body);
console.log('  TEMPLATE lines (keep their indentation): ' + ([...tpl].join(', ') || 'none'));
console.log(changes.size || later.size || escapes.length || reassigned.size ? '  -> not a plain move' : '  -> can move as is');
