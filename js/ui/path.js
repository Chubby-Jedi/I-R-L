// Long-term progress: each stat's road from level 1 to 100, and the medals for achievements.
import { STAT_CURVE, MILESTONES } from '../data/config.js';
import { CATEGORIES } from '../data/activities.js';
import { ACHIEVEMENTS, TITLES } from '../data/progression.js';
import { COSMETICS, RARITIES } from '../data/cosmetics.js';
import { statOf, statXpAt, showOff } from '../core/game.js';
import { icon } from '../core/icons.js';
import { esc } from './dom.js';
import { badge } from './badges.js';
import { bar, emblem, figure, kindOf, preview, rarityTag } from './parts.js';

const RANK = Object.keys(RARITIES);
// Everything waiting on one stat's road, gathered by level.
const ROADS = Object.fromEntries(Object.keys(CATEGORIES).map(k => {
  const stops = new Map(), at = level => stops.get(level) ?? stops.set(level, { level, titles: [], items: [] }).get(level);
  for (const t of TITLES) if (t.stat === k && !t.retired) at(t.level).titles.push(t);
  for (const c of COSMETICS) if (c.reward?.stat === k) at(c.reward.level).items.push(c);
  return [k, [...stops.values()].sort((a, b) => a.level - b.level).map(x => ({ ...x, rarity: x.titles[0]?.rarity ?? MILESTONES.findLast(m => m[0] <= x.level)?.[1] ?? 'common' }))];
}));

function stop(s, k, x, xp, level, next) {
  const c = CATEGORIES[k], got = level >= x.level, now = x === next, left = statXpAt(x.level) - xp;
  return `<li class="stop k-${x.rarity} ${got ? 'got' : now ? 'next' : 'far'}">${badge(x.level, x.rarity, { earned: got, stat: x.titles.length ? k : '', label: `${c.stat} ${x.level}, ${got ? 'reached' : 'not reached yet'}` })}<div class="grow">
  ${x.titles.map(t => `<b>${t.name}</b><small>${rarityTag(t.rarity)} title</small>`).join('')}
  ${x.items.map(i => `<button class="spoil k-${i.rarity}" data-act="view" data-id="${i.id}" aria-label="Preview ${esc(i.name)}"><span class="thumb">${preview(s, i)}</span><span><b>${esc(i.name)}</b><small>${kindOf(i)}</small></span></button>`).join('')}
  ${got ? '' : now ? `${bar(xp, statXpAt(x.level), c.color, `Progress to ${c.stat} ${x.level}`)}<small class="num">${left.toLocaleString()} ${c.stat} XP to go</small>` : `<small class="num">${left.toLocaleString()} XP away</small>`}</div></li>`;
}
export function statCard(s, k, open) {
  const c = CATEGORIES[k], xp = s.catXp[k], t = statOf(xp), road = ROADS[k], next = road.find(x => x.level > t.level), nextTitle = road.find(x => x.level > t.level && x.titles.length)?.titles[0], prize = road.find(x => x.level > t.level && x.items.length)?.items[0] ?? road.at(-1).items[0], top = road.at(-1);
  return `<section class="statbox panel ${open ? 'open' : ''} ${t.max ? 'mastered' : ''}" style="--c:${c.color}"><h3><button class="stat" data-act="stat" data-id="${k}" aria-expanded="${open}" aria-controls="road-${k}">${emblem(k)}<span class="grow"><span class="top"><b>${c.stat}</b><b class="lv num"><small>Level </small>${t.level}</b></span>${bar(t.into, t.need, c.color, t.max ? `${c.stat} mastered` : `Progress to ${c.stat} level ${t.level + 1}`)}<small class="split"><span>${t.max ? 'Mastered' : `${Math.floor(t.into / t.need * 100)}% to level ${t.level + 1}`}</span><span class="tomax">Mastery ${t.level} of ${STAT_CURVE.max}<i style="--m:${t.level}%"></i></span></small><small>${t.max ? 'Nothing left to prove here' : `${nextTitle.name} at level ${nextTitle.level}`}</small></span>${icon('chevron')}</button></h3>
  ${open ? `<div class="road" id="road-${k}"><div class="roadtop"><div class="preview">${figure({ ...s, equipped: showOff(s.equipped, prize).equipped }, `Your hero with ${esc(prize.name)}`)}<span class="trying">${prize.reward.level > t.level ? `At ${c.stat} ${prize.reward.level}` : 'Yours'}: ${esc(prize.name)}</span></div>
  <div class="roadfacts"><p><b class="big">${c.stat} ${t.level}</b></p><p class="soft">${c.name} deeds train this. ${t.max ? 'You have reached the summit. There is nothing left to prove here.' : `${(t.need - t.into).toLocaleString()} XP to level ${t.level + 1}, and ${(statXpAt(STAT_CURVE.max) - xp).toLocaleString()} to mastery.`}</p>
  <div class="rail" role="img" aria-label="${road.filter(x => t.level >= x.level).length} of ${road.length} milestones reached"><i style="width:${t.level}%"></i>${road.map(x => `<span class="k-${x.rarity} ${t.level >= x.level ? 'got' : ''}" style="left:${x.level}%"></span>`).join('')}</div>
  <button class="spoil k-mythic" data-act="view" data-id="${top.items[0].id}" aria-label="Preview the level 100 reward, ${esc(top.items[0].name)}"><span class="thumb">${preview(s, top.items[0])}</span><span><small>Mastery reward</small><b>${esc(top.items[0].name)}</b></span></button>
  <button class="btn" data-act="tocat" data-id="${k}">See ${c.name.toLowerCase()} activities</button></div></div>
  <ol class="stops" style="--rows:${Math.ceil(road.length / 2)}">${road.map(x => stop(s, k, x, xp, t.level, next)).join('')}</ol></div>` : ''}</section>`;
}

export function medals(s, sum, list = ACHIEVEMENTS) {
  const reward = a => [a.coins && `${a.coins} coins`, COSMETICS.find(c => c.reward?.achievement === a.id)?.name, TITLES.filter(t => t.achievement === a.id).map(t => `"${t.name}" title`)[0]].filter(Boolean).join(', ');
  return `<ul class="medals">${list.map(a => {
    const has = !!s.achievements[a.id], v = Math.min(a.value(sum), a.target), won = reward(a);
    return `<li data-ach="${a.id}" class="medal k-${a.rarity} ${has ? 'has' : 'no'}">${badge(a.icon, a.rarity, { earned: has })}<b>${a.name}</b><small>${a.text}</small>${has ? `<small class="goldtext">Earned ${new Date(s.achievements[a.id]).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</small>` : `${bar(v, a.target, RARITIES[a.rarity].color, a.name)}<small class="num">${v.toLocaleString()} of ${a.target.toLocaleString()}</small>`}${won ? `<small class="won">${won}</small>` : ''}</li>`;
  }).join('')}</ul>`;
}
