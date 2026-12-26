// Preserve existing cartridges and use the studio publisher's JSON registry format.
const fs = require('node:fs'),
  file = __dirname + '/../index.js';
const src = fs.readFileSync(file, 'utf8'),
  start = src.indexOf('[');
const list = JSON.parse(src.slice(start, src.lastIndexOf(']') + 1));
if (!list.some((g) => g.id === 'racing')) {
  list.push({
    id: 'racing',
    name: 'Apex Hop',
    year: 2026,
    kind: 'html',
    href: 'games/racing/index.html',
  });
  const rows = list.map(
    (g) =>
      '  { ' +
      Object.entries(g)
        .map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v))
        .join(', ') +
      ' }',
  );
  fs.writeFileSync(file, src.slice(0, start) + '[\n' + rows.join(',\n') + '\n];\n');
}
