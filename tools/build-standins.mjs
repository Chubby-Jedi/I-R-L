// Packs a plain body, face and hair into js/data/standins.js, so a hero has a head even when the real artwork cannot be fetched.
// Run it after redrawing one of these pieces:  node tools/build-standins.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const PIECES = { body: 'body', head: 'head-round', eyes: 'eyes-round', nose: 'nose-small', mouth: 'mouth-smile', hair: 'hair-crop' };
const at = f => new URL(`../assets/pixel/look/${f}.png`, import.meta.url);
const lines = Object.entries(PIECES).map(([k, f]) => `  ${k}: 'data:image/png;base64,${readFileSync(at(f)).toString('base64')}',`);
writeFileSync(new URL('../js/data/standins.js', import.meta.url), `// Made by tools/build-standins.mjs. Shown in place of a body, face or hair file that cannot be fetched.\nexport const STANDINS = {\n${lines.join('\n')}\n};\n// Which stand-in fits a file, if any. Extras such as horns, marks and clothes have none: the hero is whole without them.\nexport const standinFor = path => { const m = /^look\\/(body|(?:head|eyes|nose|mouth|hair)(?=-))[^.]*\\.png$/.exec(path); return m ? m[1] : null; };\n`);
