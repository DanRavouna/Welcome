// Checks the home screen's code (src/game/, joined as the build joins it) for two mistakes the build's syntax check cannot see:
//   names that are read but declared nowhere (a renamed or deleted helper: the page would throw when that line runs),
//   names that are declared but never read (dead code).
// Needs the acorn parser, kept out of the repo:   npm --prefix /tmp/acorn install acorn@8.12.1 acorn-walk@8.3.4
// then:                                          NODE_PATH=/tmp/acorn/node_modules node space-cube-launcher/tools/check_names.js
const fs = require('fs'), path = require('path'), acorn = require('acorn'), walk = require('acorn-walk');
const dir = path.join(__dirname, '..', 'src', 'game');
const files = fs.readdirSync(dir).filter(f => /^\d\d-.*\.js$/.test(f)).sort();
const starts = []; let src = '\n(function () {\n';
for (const f of files) { starts.push([src.length, f]); src += fs.readFileSync(path.join(dir, f), 'utf8'); }
src += '})();\n';
const ast = acorn.parse(src, { ecmaVersion: 2022 });
const where = pos => { let s = starts[0]; for (const x of starts) if (x[0] <= pos) s = x; return s[1] + ':' + (src.slice(s[0], pos).split('\n').length); };
const declared = new Map(), reads = new Map();
const addPattern = (p, pos) => {
  if (!p) return;
  if (p.type === 'Identifier') { if (!declared.has(p.name)) declared.set(p.name, pos ?? p.start); }
  else if (p.type === 'ObjectPattern') p.properties.forEach(q => addPattern(q.value || q.argument, pos));
  else if (p.type === 'ArrayPattern') p.elements.forEach(e => addPattern(e, pos));
  else if (p.type === 'AssignmentPattern') addPattern(p.left, pos);
  else if (p.type === 'RestElement') addPattern(p.argument, pos);
};
walk.full(ast, n => {
  if (n.type === 'VariableDeclarator') addPattern(n.id);
  if (/Function/.test(n.type)) {                // (a function expression's own name only labels it: not a declaration to use)
    if (n.id) addPattern(n.id, n.type === 'FunctionDeclaration' ? undefined : -1);
    n.params.forEach(p => addPattern(p, -1));
  }
  if (n.type === 'CatchClause' && n.param) addPattern(n.param, -1);
});
walk.fullAncestor(ast, (n, st, anc) => {       // (every node: the simple walkers report a name in an expression as "Expression")
  if (n.type !== 'Identifier') return;
  const p = anc[anc.length - 2];
  if (p && p.type === 'MemberExpression' && p.property === n && !p.computed) return;
  if (p && p.type === 'Property' && p.key === n && !p.computed && p.value !== n) return;
  reads.set(n.name, (reads.get(n.name) || 0) + 1);
});
// browser and page globals the code may read without declaring them
const GLOBALS = new Set(Object.getOwnPropertyNames(globalThis).concat(('window document navigator location localStorage sessionStorage performance ' +
  'requestAnimationFrame cancelAnimationFrame getComputedStyle matchMedia innerWidth innerHeight devicePixelRatio addEventListener ' +
  'removeEventListener THREE CAT Image DOMMatrix MutationObserver ResizeObserver CustomEvent Event KeyboardEvent HTMLElement visualViewport ' +
  'screen fetch XMLSerializer Blob URL FileReader DeviceOrientationEvent DeviceMotionEvent ImageData Path2D getSelection history ' +
  'SpaceMap SpaceJump SpaceMapClosed').split(' ')));
const undeclared = [...reads.keys()].filter(k => !declared.has(k) && !GLOBALS.has(k));
const unused = [...declared].filter(([k, pos]) => pos >= 0 && (reads.get(k) || 0) <= 1).map(([k, pos]) => where(pos) + ' ' + k);
console.log(undeclared.length ? 'READ BUT NOT DECLARED: ' + undeclared.join(', ') : 'ok: every name read is declared');
console.log(unused.length ? 'DECLARED BUT NEVER READ:\n  ' + unused.join('\n  ') : 'ok: every declared name is read');
process.exit(undeclared.length ? 1 : 0);
