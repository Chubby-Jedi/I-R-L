// Pieces shared by every screen: progress bars, category emblems, hero figures and item pictures.
import { BY_ID } from '../data/cosmetics.js';
import { CATEGORIES } from '../data/activities.js';
import { ACHIEVEMENTS } from '../data/progression.js';
import { TIER } from '../data/paths.js';
import { JOURNEY } from '../data/journeys.js';
import { WEEKLY_GOALS, MONTHLY_GOALS } from '../data/config.js';
import { SETS } from '../data/sets.js';
import { SLOTS, RARITIES, slotName } from '../data/cosmetics.js';
import { levelOf, owns, priceOf, wearing, showOff } from '../core/game.js';
import { lookOf } from '../core/colors.js';
import { hero, scene, CROPS, itemView } from '../core/art.js';
import { icon, coin } from '../core/icons.js';
import { air } from './ambience.js';
import { heart } from './wishes.js';
import { esc, plural, sheetHead } from './dom.js';

export const pressed = v => `aria-pressed="${!!v}"`;
export const ACH = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a]));
export const bar = (v, max, color, label) => `<div class="bar" style="--c:${color}" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${Math.min(v, max)}"><i style="width:${Math.min(100, v / max * 100)}%"></i></div>`;

// Every category has its own shape as well as its own color, so color is never the only clue.
const lobes = [...Array(16)].map((_, i) => { const a = i / 16 * Math.PI * 2, r = i % 2 ? 19.5 : 24; return `${(24 + Math.sin(a) * r).toFixed(1)} ${(27 - Math.cos(a) * r).toFixed(1)}`; }).join('L');
const SHAPES = {
  home: 'M24 2.500L45.500 19V45C45.500 49.500 43 51.500 39 51.500H9C5 51.500 2.500 49.500 2.500 45V19Z', health: 'M11 3H37L46 19L24 52L2 19Z', growth: 'M24 2.500C38 2.500 45 12 45 24V51.500H3V24C3 12 10 2.500 24 2.500Z',
  work: 'M24 2.500L45 9V29C45 41 36 48.500 24 52C12 48.500 3 41 3 29V9Z', self: 'M24 4A23 23 0 1 0 24 50A23 23 0 1 0 24 4Z', social: 'M3 3H45V51.500L24 42L3 51.500Z', creative: `M${lobes}Z`,
  finance: 'M14 3H34L45.500 14.500V39.500L34 51H14L2.500 39.500V14.500Z', explore: 'M24 1.500L47 27L24 52.500L1 27Z', fun: 'M3 5C10 9 17 10 24 6C31 10 38 9 45 5V28C45 40 36 47 24 52.500C12 47 3 40 3 28Z', community: 'M24 10C30 0 46 2 46 18C46 34 33 44 24 52C15 44 2 34 2 18C2 2 18 0 24 10Z',
};
export const emblem = (cat, name = CATEGORIES[cat].icon) => `<span class="emblem" data-cat="${cat}" style="--c:${CATEGORIES[cat].color}"><svg viewBox="0 0 48 54" aria-hidden="true"><path d="${SHAPES[cat]}" class="field"/><path d="${SHAPES[cat]}" fill="url(#sheen)" stroke="url(#gold)" stroke-width="3.500" stroke-linejoin="round"/></svg>${icon(name)}</span>`;
export const figure = (p, label = `${esc(p.name)}'s hero`, more = {}) => scene(p.equipped.background, '', true) + air(p.equipped.background ?? 'bg-meadow') + hero(lookOf(p), p.equipped, { label, rich: true, light: p.equipped.background ?? 'bg-meadow', ...more });
export const rarityTag = r => `<span class="rtag k-${r}">${RARITIES[r].name}</span>`;

// One sentence for every way something can be unlocked.
export const need = r => r.own ? `Own ${BY_ID[r.own].name}` : r.tiers ? `Finish ${plural(r.tiers, 'tier')} on any Paths` : r.set ? `Collect the whole ${SETS[r.set].name} set` : r.referral ? `Invite ${plural(r.referral, 'friend')} who start${r.referral === 1 ? 's' : ''} playing` : r.together ? `Finish ${plural(r.together, 'Fellowship challenge')}` : r.collect ? `Collect ${r.collect}% of all items` : r.journey ? `Claim it on day ${r.day} of the ${JOURNEY[r.journey].name}` : r.achievement ? `Earn "${ACH[r.achievement].name}"` : r.stat ? `Reach ${CATEGORIES[r.stat].stat} ${r.level}` : `Reach hero level ${r.level}`;
export const more = (act, left) => left > 0 ? `<button class="btn" data-act="${act}">Show more (${left})</button>` : '';

// Where a deed's coins came from: "5 for the deed, 10 for The First Step".
const GOAL = Object.fromEntries([...WEEKLY_GOALS, ...MONTHLY_GOALS].map(g => [g.id, g]));
export const won = a => `${a.name}${a.coins ? `, +${a.coins} coins` : ''}`; // an achievement as the messages name it
export const coinSources = e => [...(e.coins ? [`${e.coins} for the deed`] : []), ...e.ach.map(id => ACH[id]).filter(a => a?.coins).map(a => `${a.coins} for ${a.name}`), ...e.goals.map(id => GOAL[id]).filter(Boolean).map(g => `${g.coins} for the goal "${g.name}"`), ...e.tiers.map(k => `${TIER[k].prize} for tier ${TIER[k].n} of ${TIER[k].path.name}`)].join(', ');

export const without = eq => ({ ...eq, hat: null, face: null, gloves: null, back: null, held: null, neck: null, pet: null, aura: null });
export function preview(s, c) {
  if (c.slot === 'background') return scene(c.id);
  if (c.pieces) return hero(lookOf(s), showOff({ ...without(s.equipped), jacket: null }, c).equipped, { view: CROPS[c.slot] }); // a full set is shown on somebody
  return hero(lookOf(s), { [c.slot]: c.id }, { view: itemView(c), solo: c.slot });
}
export function card(s, c) {
  const own = owns(s, c.id), on = wearing(s, c), price = priceOf(s, c), rar = RARITIES[c.rarity], locked = !own && (c.reward || levelOf(s.xp).level < c.level);
  const act = own ? (on ? (c.pieces || SLOTS[c.slot].required ? `<button class="btn" disabled>Equipped</button>` : `<button class="btn" data-act="unequip" data-key="${c.slot}">Take off</button>`) : `<button class="btn good" data-act="equip" data-id="${c.id}">Equip</button>`)
    : locked ? `<p class="need">${need(c.reward ?? { level: c.level })}${c.price ? `, ${c.price.toLocaleString()} coins` : ''}</p>`
    : `<button class="btn ${s.coins >= price ? 'gold' : ''}" data-act="view" data-id="${c.id}" aria-label="Buy ${esc(c.name)} for ${price} coins">${price.toLocaleString()} ${coin}</button>`;
  return `<li class="item k-${c.rarity} ${on ? 'on' : ''}"><button class="pic ${locked ? 'locked' : ''}" data-act="view" data-id="${c.id}" aria-label="Try on ${esc(c.name)}">${preview(s, c)}${locked ? icon('lock') : on ? icon('check') : ''}</button>${own ? '' : heart(s, c)}<div><div><b>${esc(c.name)}</b><div class="rar">${rar.name}</div></div>${act}</div></li>`;
}
export const confirmSheet = (title, body, yes, act, extra = '') => `${sheetHead(title)}<p>${body}</p><div class="acts"><button class="btn" data-act="close">Cancel</button><button class="btn gold" data-act="${act}" ${extra}>${yes}</button></div>`;
export const kindOf = c => `${RARITIES[c.rarity].name} · ${slotName(c)}`;
