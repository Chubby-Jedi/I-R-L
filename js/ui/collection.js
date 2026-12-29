// The Collections page, opened from the Avatar screen. Every number is counted from the catalog by core/collection.js.
import { RARITIES } from '../data/cosmetics.js';
import { TITLES } from '../data/progression.js';
import { collection } from '../core/collection.js';
import { icon, coin } from '../core/icons.js';
import { esc } from './dom.js';
import { heart, wishButton } from './wishes.js';
import { bar, more, need, pressed, preview } from './parts.js';

export const howTo = c => c.retired ? 'No longer available' : `${c.limited ? 'Limited time. ' : ''}${c.reward ? need(c.reward) : `Shop, ${c.price.toLocaleString()} ${coin}<span class="sr"> coins</span>${c.level > 1 ? `, from level ${c.level}` : ''}`}`;
const NOTES = { friends: 'Beside the main collection. Earned with friends, and never needed for 100%.', past: 'Not counted in the main collection, because they cannot be earned any more or only at certain times.' };
const pct = (n, of) => of ? Math.floor(n / of * 100) : 0;
function piece(s, { c, own }) {
  return `<li class="item k-${c.rarity} ${own ? 'have' : 'miss'}"><button class="pic" data-act="view" data-id="${c.id}" aria-label="${esc(c.name)}, ${RARITIES[c.rarity].name}, ${own ? 'owned' : 'not owned'}">${preview(s, c)}${own ? icon('check') : ''}</button>${own ? '' : heart(s, c)}<div><b>${esc(c.name)}</b><div class="rar">${RARITIES[c.rarity].name}</div><p class="need">${own ? 'Owned' : howTo(c)}</p></div></li>`;
}
export function collections(s, ui) {
  const all = collection(s), g = all.groups.find(x => x.id === ui.group) ?? all.groups[0], list = [...g.items].sort((a, b) => b.own - a.own);
  return `<div class="page"><div class="head"><h1>Collections</h1><span class="headbtns">${wishButton(s)}<a class="btn" href="#avatar">${icon('helm')}Avatar</a></span></div>
  <section class="panel whole"><div class="head"><h2>${all.pct}% complete</h2><span class="soft num">${all.have} of ${all.all} items</span></div>${bar(all.have, all.all, 'var(--gold)', 'Whole collection')}
  <ul class="rarities">${all.rarities.map(r => `<li class="k-${r.id}"><span class="top"><span>${RARITIES[r.id].name}</span><b class="num">${r.have}/${r.all}</b></span>${bar(r.have, r.all, RARITIES[r.id].color, RARITIES[r.id].name)}</li>`).join('')}</ul>
  <ul class="marks">${TITLES.filter(t => t.collect).map(t => { const got = s.titles.includes(t.id); return `<li class="k-${t.rarity} ${got ? 'got' : ''}">${icon(got ? 'check' : 'lock')}<span><b>${t.collect}%</b> <span>${t.name}</span><span class="sr">${got ? ', earned' : ', not yet earned'}</span></span></li>`; }).join('')}</ul><p class="soft">New colors never count as new items.</p></section>
  <div class="aisles" role="group" aria-label="Categories">${all.groups.map(x => `<button data-act="group" data-id="${x.id}" ${pressed(x === g)}><span class="top"><span>${x.name}</span><b class="num">${x.have}/${x.all}</b></span>${bar(x.have, x.all, x.have === x.all ? 'var(--good)' : '#8a7cff', x.name)}</button>`).join('')}</div>
  <section class="list" id="group"><div class="head"><h2>${g.name}</h2><span class="soft num">${g.have} of ${g.all}, ${pct(g.have, g.all)}%</span></div>${NOTES[g.id] ? `<p class="soft">${NOTES[g.id]}</p>` : ''}
  <ul class="items">${list.slice(0, ui.shopMax).map(x => piece(s, x)).join('')}</ul>${more('shopmore', list.length - ui.shopMax)}</section></div>`;
}
