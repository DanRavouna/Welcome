// Build from the unmodified v52 export. No generated HTML edits.
const fs = require('node:fs');
const path = require('node:path');
const source = path.join(__dirname, 'v52.html');
const target = path.join(__dirname, '../../games/stormwalker/index.html');
const page = fs.readFileSync(source,'utf8');
const extras = fs.readFileSync(path.join(__dirname,'extras.html'),'utf8');
fs.writeFileSync(target,page+extras);
