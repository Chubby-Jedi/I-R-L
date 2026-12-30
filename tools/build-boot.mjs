// Gives every script, style and picture an address that changes when its content does, and writes those addresses into index.html.
//   node tools/build-boot.mjs          run it after any change to js, css or assets. tests/boot.test.js says when it was forgotten
// Why: the host lets browsers keep files for ten minutes, so right after a release a page could mix old scripts with new ones and never start.
// With these addresses a page always gets the files it was written for, and sw.js may keep them for good.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), sha = data => createHash('sha256').update(data).digest('hex').slice(0, 10), files = (dir, end) => readdirSync(root + dir, { recursive: true }).map(f => `${dir}/${f}`).filter(f => f.endsWith(end)).sort();
export function build() {
  const art = createHash('sha256'); for (const f of files('assets/pixel', '.png')) art.update(f).update(readFileSync(root + f));
  const artFile = `// Written by tools/build-boot.mjs. One number for all the artwork: it is part of every picture's address.\nexport const ART_VERSION = '${art.digest('hex').slice(0, 10)}';\n`;
  const read = f => f === 'js/data/artversion.js' ? artFile : readFileSync(root + f), now = f => `${f}?v=${sha(read(f))}`;
  const scripts = files('js', '.js').filter(f => f !== 'js/data/artversion.js').concat('js/data/artversion.js').filter(f => !f.startsWith('js/vendor/')); scripts.sort();
  const map = JSON.stringify({ imports: Object.fromEntries(scripts.map(f => ['./' + f, './' + now(f)])) }), styles = ['style', 'rpg', 'beta', 'play', 'look'].map(n => `<link rel="stylesheet" href="${now(`css/${n}.css`)}">`).join('\n');
  const part = (html, name, body) => { const re = new RegExp(`(<!-- ${name} -->)[^]*?(<!-- /${name} -->)`); if (!re.test(html)) throw new Error(`index.html has no place for ${name}`); return html.replace(re, (_, a, b) => `${a}\n${body}\n${b}`); };
  const html = part(part(readFileSync(root + 'index.html', 'utf8'), 'scripts', `<script type="importmap">${map}</script>`), 'styles', styles);
  return { 'index.html': html, 'js/data/artversion.js': artFile };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const [f, body] of Object.entries(build())) writeFileSync(root + f, body);
