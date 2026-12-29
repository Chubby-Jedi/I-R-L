// Copies the app into a folder that can be hosted anywhere, with the artwork packed into one script.
//   node tools/build-preview.mjs out            the game as it is
//   node tools/build-preview.mjs out showcase   everything unlocked and ten mixed outfits, in its own save
import { cpSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';
import { COSMETICS, DEFAULT_EQUIP } from '../js/data/cosmetics.js';
import { ACHIEVEMENTS } from '../js/data/progression.js';
import { PRESETS } from '../js/data/character.js';
import { SAVE_KEY } from '../js/data/config.js';
import { newSave } from '../js/core/save.js';
import { JOURNEYS } from '../js/data/journeys.js';
const root = new URL('..', import.meta.url).pathname, [out, mode] = process.argv.slice(2);
if (!out) throw new Error('Name an output folder.');
mkdirSync(out, { recursive: true });
for (const d of ['js', 'css', 'assets/fonts']) { rmSync(join(out, d), { recursive: true, force: true }); cpSync(join(root, d), join(out, d), { recursive: true }); }
// A preview never talks to the real accounts.
writeFileSync(join(out, 'js/data/cloud.js'), "export const CLOUD = { url: '', key: '' };\n");
cpSync(join(root, 'assets/icon.svg'), join(out, 'assets/icon.svg'));
const base = join(root, 'assets/pixel'), art = {};
for (const f of readdirSync(base, { recursive: true })) if (f.endsWith('.png')) art[relative('.', f)] = 'data:image/png;base64,' + readFileSync(join(base, f)).toString('base64');
let js = `globalThis.IRL_ART = ${JSON.stringify(art)};\n`;
if (mode === 'showcase') {
  const s = newSave(), mix = (name, eq) => ({ id: 'mix-' + name.toLowerCase().replace(/\W+/g, '-'), name, equipped: { ...DEFAULT_EQUIP, ...eq } });
  Object.assign(s, { name: 'Showcase', onboarded: true, coins: 5000, xp: 2e4, look: PRESETS.alien.look, purchased: COSMETICS.filter(c => c.price).map(c => c.id), achievements: Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, s.createdAt])) });
  for (const k in s.catXp) s.catXp[k] = 5000;
  for (const j of JOURNEYS) s.journeys[j.id] = j.items.map((_, i) => { const d = new Date(s.createdAt - (j.items.length - i) * 864e5); return { day: d.toISOString().slice(0, 10), t: +d }; });
  s.catXp.fun = 1e6; // Spirit 100, for its aura
  s.referral = { claimed: [1, 3, 5, 10, 25], welcome: true };
  s.colors = { 'jacket-battlemage': ['#1b1a22', '#f2b32e', '#d83a40'], 'pants-squire': ['#1b1a22', '#d83a40'], 'shoes-tall': ['#1b1a22', '#f2b32e'] };
  s.outfits = [
    mix('Black, gold and red', { jacket: 'jacket-battlemage', pants: 'pants-squire', shoes: 'shoes-tall', back: 'friend-cape', pet: 'friend-dragon', background: 'bg-stars' }),
    mix('Good company', { shirt: 'shirt-gown', back: 'friend-wings', pet: 'friend-whale', aura: 'friend-aura', background: 'bg-stars' }),
    mix('Eternal Muse', { shirt: 'shirt-stripe', pants: 'pants-moon', shoes: 'shoes-gold', face: 'face-revel', neck: 'neck-bells', held: 'relic-fun', aura: 'ascend-fun', background: 'bg-stars' }),
    mix('Keeper of the flame', { jacket: 'jacket-titan', pants: 'pants-squire', shoes: 'shoes-tall', held: 'journey-inferno', back: 'journey-cape', background: 'bg-stars' }),
    mix('Moonlit gala, legs out', { jacket: 'jacket-tux', hat: 'hat-wizard', pants: 'pants-shorts', shoes: 'shoes-gold', back: 'back-hope' }),
    mix('Dragon gardener', { shirt: 'shirt-scale', pants: 'pants-skirt', shoes: 'shoes-tall', hat: 'hat-straw', held: 'acc-sword', pet: 'pet-cat' }),
    mix('Royal barkeep', { shirt: 'shirt-apron', pants: 'pants-tux', shoes: 'shoes-wing', hat: 'hat-dragon', held: 'acc-tankard', gloves: 'gloves-silk' }),
    mix('Viking oracle', { jacket: 'jacket-oracle', pants: 'pants-squire', shoes: 'shoes-casual', hat: 'hat-horned', back: 'back-pack', gloves: 'gloves-wool' }),
    mix('Heavy cleaning', { jacket: 'jacket-titan', pants: 'pants-moss', shoes: 'shoes-felt', hat: 'hat-wool', held: 'acc-broom', aura: 'aura-embers', gloves: 'gloves-gauntlet' }),
    mix('Semester abroad', { jacket: 'jacket-royal', pants: 'pants-shorts', shoes: 'shoes-tall', hat: 'hat-scholar', neck: 'acc-scarf', held: 'acc-shield', pet: 'acc-drake' }),
    mix('Beach phoenix', { shirt: 'shirt-stripe', pants: 'pants-shorts', shoes: 'shoes-sandal', hat: 'hat-flowers', back: 'back-phoenix', face: 'face-monocle' }),
    mix('Raven tinker', { jacket: 'jacket-vest', pants: 'pants-moon', shoes: 'shoes-red', hat: 'hat-laurel', back: 'back-raven', neck: 'neck-moon', held: 'acc-lantern', aura: 'aura-dreams' }),
  ];
  s.equipped = { ...s.outfits[0].equipped };
  js += `{ let real; try { real = localStorage; real.getItem('x'); } catch { const m = new Map(); real = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; }
  const box = { getItem: k => real.getItem('showcase.' + k), setItem: (k, v) => real.setItem('showcase.' + k, v) };
  try { Object.defineProperty(window, 'localStorage', { value: box, configurable: true }); } catch {}
  if (box.getItem('${SAVE_KEY}') === null) box.setItem('${SAVE_KEY}', ${JSON.stringify(JSON.stringify(s))});
  if (!location.hash) try { history.replaceState(null, '', '#avatar'); } catch { location.hash = 'avatar'; } }\n`;
}
writeFileSync(join(out, 'preview.js'), js);
writeFileSync(join(out, 'index.html'), readFileSync(join(root, 'index.html'), 'utf8').replace('<script type="module"', '<script src="preview.js"></script>\n<script type="module"').replace(/<title>.*?<\/title>/, t => mode === 'showcase' ? '<title>I-R-L pixel wardrobe</title>' : t));
