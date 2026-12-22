// Writes the skill tree, the skill lists under each project and the JSON-LD
// into index.html, from js/data.js. Run it after editing data.js:
//
//   node scripts/prerender.mjs
//
// It only replaces the text between the marker comments, so the rest of
// index.html stays hand-written.

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { treeHTML, chipsHTML, discFiltersHTML, jsonLd } from '../js/render.js';

const file = fileURLToPath(new URL('../index.html', import.meta.url));
let html = await readFile(file, 'utf8');

function fill(name, content) {
  const re = new RegExp(`(<!-- ${name} -->)[\\s\\S]*?(<!-- /${name} -->)`, 'g');
  if (!re.test(html)) throw new Error(`Marker "${name}" not found in index.html`);
  html = html.replace(re, (_, a, b) => `${a}\n${content}\n${b}`);
}

fill('skill-tree', treeHTML());
fill('disc-filters', discFiltersHTML());
fill('json-ld', `<script type="application/ld+json">\n${JSON.stringify(jsonLd(), null, 2).replace(/</g, '\\u003c')}\n</script>`);
for (const [, pid] of html.matchAll(/<!-- skills:([\w-]+) -->/g)) fill(`skills:${pid}`, chipsHTML(pid));

await writeFile(file, html);
console.log('index.html updated');
