// Checks the home screen's code (src/game/, joined as the build joins it) for what the build's syntax check cannot see:
//   1. names read but declared nowhere (a renamed or deleted helper: the page would throw when that line runs);
//   2. names declared twice in one scope (for a function the later one silently wins), and names declared but never read
//      (dead code; a function's parameters and a catch's error are not counted);
//   3. what each file shares. Every file's header has one "Used by other files:" line: the names it declares that other files
//      use, in the order it declares them. The check fails when the line differs from the code; --write rewrites the lines.
//   4. who changes what. A variable (let, var) is changed only by its own section (a file and its parts: 190 to 194 are one
//      section, 260 and 261 another). A variable that another section changes too must be named, with the reason, on its file's
//      "Changed by other files:" line (written by hand: sharing changeable state is a decision, not a side effect).
// Needs acorn and eslint-scope, kept out of the repo:   npm --prefix /tmp/acorn install acorn@8.12.1 eslint-scope@8.0.2
// tests/run.sh installs them and runs this check first. By hand:
//   NODE_PATH=/tmp/acorn/node_modules node space-cube-launcher/tools/check_names.js            check
//   NODE_PATH=/tmp/acorn/node_modules node space-cube-launcher/tools/check_names.js --write    also rewrite the "Used by" lines
const fs = require('fs'), path = require('path'), acorn = require('acorn'), eslintScope = require('eslint-scope');
const dir = path.join(__dirname, '..', 'src', 'game');
const files = fs.readdirSync(dir).filter(f => /^\d+-.*\.js$/.test(f)).sort();
const text = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(dir, f), 'utf8')]));
const starts = []; let src = '\n(function () {\n';
for (const f of files) { starts.push([src.length, f]); src += text[f]; }
src += '})();\n';
const fileAt = pos => { let s = starts[0]; for (const x of starts) if (x[0] <= pos) s = x; return s; };
const where = pos => { const s = fileAt(pos); return s[1] + ':' + src.slice(s[0], pos).split('\n').length; };
const section = f => f.slice(0, 2);                       // 190-deep-sky.js and 193-arriving.js are both section "19"

const ast = acorn.parse(src, { ecmaVersion: 2022, ranges: true });
const scopes = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: 'script' });
const shared = scopes.globalScope.childScopes[0];          // the function the build wraps around every file: their top level
const problems = [];

// 1. read but declared nowhere: the browser and page globals the code may use without declaring them
const GLOBALS = new Set(Object.getOwnPropertyNames(globalThis).concat(('window document navigator location localStorage sessionStorage ' +
  'performance requestAnimationFrame cancelAnimationFrame getComputedStyle matchMedia innerWidth innerHeight devicePixelRatio ' +
  'addEventListener removeEventListener THREE CAT Image DOMMatrix MutationObserver ResizeObserver CustomEvent Event KeyboardEvent ' +
  'HTMLElement visualViewport screen fetch XMLSerializer Blob URL FileReader DeviceOrientationEvent DeviceMotionEvent ImageData ' +
  'Path2D getSelection history SpaceMap SpaceJump SpaceMapClosed').split(' ')));
const undeclared = scopes.globalScope.through.filter(r => !GLOBALS.has(r.identifier.name));
if (undeclared.length) problems.push('READ BUT DECLARED NOWHERE:\n  ' + undeclared.map(r => where(r.identifier.range[0]) + ' ' + r.identifier.name).join('\n  '));

// 1b. declared twice in the same scope: allowed for functions in this (non-strict) script, the later one silently wins
const twice = [];
(function visit(scope) {
  for (const v of scope.variables) if (v.defs.length > 1) twice.push(v.defs.map(d => where(d.name.range[0])).join(' and ') + ' ' + v.name);
  scope.childScopes.forEach(visit);
})(shared);
if (twice.length) problems.push('DECLARED TWICE:\n  ' + twice.join('\n  '));

// 2. declared but never read
const unread = [];
(function visit(scope) {
  for (const v of scope.variables) {
    const def = v.defs[0];
    if (!def || def.type === 'Parameter' || def.type === 'CatchClause' || v.name === 'arguments') continue;
    if (def.type === 'FunctionName' && def.node.type !== 'FunctionDeclaration') continue;   // a function expression's own name
    if (!v.references.some(r => r.isRead())) unread.push(where(def.name.range[0]) + ' ' + v.name);
  }
  scope.childScopes.forEach(visit);
})(shared);
if (unread.length) problems.push('DECLARED BUT NEVER READ:\n  ' + unread.join('\n  '));

// 3 and 4: what each file's top level shares, and which of its variables other sections change
const usedBy = Object.fromEntries(files.map(f => [f, []])), changedBy = Object.fromEntries(files.map(f => [f, new Map()]));
for (const v of shared.variables) {
  const def = v.defs[0];
  if (!def) continue;
  const own = fileAt(def.name.range[0])[1];
  const others = v.references.filter(r => !r.init && fileAt(r.identifier.range[0])[1] !== own);
  if (others.length) usedBy[own].push(v.name);
  const changeable = def.type === 'Variable' && def.parent.kind !== 'const';
  for (const r of others) if (changeable && r.isWrite() && section(fileAt(r.identifier.range[0])[1]) !== section(own))
    changedBy[own].set(v.name, (changedBy[own].get(v.name) || new Set()).add(fileAt(r.identifier.range[0])[1]));
}
const USED = '//  Used by other files: ', CHANGED = '//  Changed by other files: ';
// a file's header: its first comment lines (a banner's closing rule ends it)
function header(lines) {
  let end = 0;
  while (end < lines.length && lines[end].trim().startsWith('//')) end++;
  const close = end > 1 && /^\s*\/\/ ={5,}/.test(lines[end - 1]) ? end - 1 : end;
  return { end, close };
}
function usedLines(names) {
  const out = [], words = names.length ? names.map((n, i) => n + (i < names.length - 1 ? ',' : '')) : ['nothing'];
  let line = '  ' + USED;
  for (const w of words) {
    if (line.length + w.length + 1 > 120 && !line.endsWith(USED)) { out.push(line.trimEnd()); line = '  //    '; }
    line += w + ' ';
  }
  out.push(line.trimEnd());
  return out;
}
const write = process.argv.includes('--write');
for (const f of files) {
  let lines = text[f].split('\n');
  const h = header(lines);
  const at = lines.slice(0, h.end).findIndex(l => l.includes(USED.trim()));
  const listed = [];
  if (at >= 0) {
    let i = at, body = lines[i].split(USED.trim())[1];
    while (/^\s*\/\/ {4}[\w$]+(, [\w$]+)*,?$/.test(lines[i + 1] || '')) body += ' ' + lines[++i].replace(/^\s*\/\//, '');  // its next lines
    listed.push(...body.split(',').map(s => s.trim()).filter(s => s && s !== 'nothing'));
    if (write) lines.splice(at, i - at + 1, ...usedLines(usedBy[f]));
  } else if (write) lines.splice(h.close, 0, ...usedLines(usedBy[f]));
  if (write) { const out = lines.join('\n'); if (out !== text[f]) fs.writeFileSync(path.join(dir, f), out); }
  else {
    const missing = usedBy[f].filter(n => !listed.includes(n)), extra = listed.filter(n => !usedBy[f].includes(n));
    if (at < 0) problems.push(`${f}: no "${USED.trim()}" line in its header (run with --write)`);
    else if (missing.length || extra.length || listed.join() !== usedBy[f].join())
      problems.push(`${f}: "${USED.trim()}" differs from the code` + (missing.length ? `; not listed: ${missing.join(', ')}` : '') +
        (extra.length ? `; listed but no other file uses it: ${extra.join(', ')}` : '') + (missing.length || extra.length ? '' : '; order') +
        ' (run with --write, and read the change: it is what the file now shares)');
  }
  // the changed-by line: names, each with its reason in brackets
  const cl = lines.slice(0, header(lines).end).find(l => l.includes(CHANGED.trim()));
  const declared = cl ? cl.split(CHANGED.trim())[1].replace(/\([^)]*\)/g, '').split(',').map(s => s.trim()).filter(Boolean) : [];
  for (const [n, by] of changedBy[f]) if (!declared.includes(n))
    problems.push(`${f}: ${n} is changed by ${[...by].join(', ')}: give the change to ${f} (a function there), or name it on its "${CHANGED.trim()}" line with the reason`);
  for (const n of declared) if (!changedBy[f].has(n)) problems.push(`${f}: "${CHANGED.trim()}" names ${n}, which no other section changes: remove it`);
}
if (write) console.log('the "Used by other files" lines are rewritten: read the diff, it is what each file shares');
console.log(problems.length ? problems.join('\n') : `ok: every name read is declared and read; each file's sharing lines match the code (${files.length} files)`);
process.exit(problems.length && !write ? 1 : 0);
