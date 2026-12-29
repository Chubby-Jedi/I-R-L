// The weekly recap on Progress. It says what happened and what went well, and never what did not.
import { CATEGORIES } from '../data/activities.js';
import { ACHIEVEMENTS, TITLE } from '../data/progression.js';
import { TIER } from '../data/paths.js';
import { BY_ID } from '../data/cosmetics.js';
import { recap, weeksOf } from '../core/recap.js';
import { weekKey } from '../core/time.js';
import { icon, coin } from '../core/icons.js';
import { esc, plural } from './dom.js';
import { bar, emblem, preview } from './parts.js';
import { badge } from './badges.js';
import { tierBadge } from './climb.js';

const ACH = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a])), date = d => d.toLocaleDateString([], { month: 'short', day: 'numeric' });
// More than last week is worth a word. Less is only a number beside another number.
const beside = (now, was) => was === undefined ? '' : `<small>${now > was ? `<span class="up">+${(now - was).toLocaleString()}</span> on the week before` : now === was ? 'Same as the week before' : `${was.toLocaleString()} the week before`}</small>`;
function kindWord(r, current) {
  if (!r.deeds) return current ? 'A fresh week. Whatever you do in it counts.' : 'A quiet week. Everything you had earned was still yours.';
  const c = r.best && CATEGORIES[r.best.cat].stat;
  if (r.before && r.deeds > r.before.deeds) return `A bigger week than the one before, with ${c ?? 'plenty'} in front.`;
  if (r.activeDays >= 5) return `Something done on ${r.activeDays} different days. That is how legends are written.`;
  if (r.by.length >= 5) return `${r.by.length} different stats trained. A well-rounded hero.`;
  return c ? `${c} grew the most this week. Every deed here is yours for good.` : 'Every deed here is yours for good.';
}
export function recapPanel(s, ui, now) {
  const weeks = weeksOf(s, now), current = weekKey(now), week = weeks.includes(ui.week) ? ui.week : current, i = weeks.indexOf(week), r = recap(s, week), max = Math.max(4, ...r.days.map(x => x.n)), was = r.before, most = Math.max(1, ...r.by.map(c => c.xp)), today = new Date(now).toDateString();
  const step = (to, label, name) => `<button class="iconbtn" data-act="week" data-id="${to ?? ''}" data-key="${name}" aria-label="${label}" ${to ? '' : 'disabled'}>${icon('chevron')}</button>`;
  const wins = [...(r.level ? [[badge(r.level, r.level % 10 ? 'uncommon' : 'rare'), `Hero level ${r.level}`, 'Level up']] : []), ...r.stats.map(x => [emblem(x.cat), `${CATEGORIES[x.cat].stat} ${x.to}`, 'Stat level']), ...r.titles.map(id => [badge(TITLE[id].level ?? 'crown', TITLE[id].rarity, { stat: TITLE[id].stat }), TITLE[id].name, 'Title']),
    ...r.feats.map(id => [badge(ACH[id].icon, ACH[id].rarity), ACH[id].name, 'Achievement']), ...r.tiers.map(k => [tierBadge(TIER[k]), `${TIER[k].path.name}, tier ${TIER[k].n}`, 'Path']), ...r.items.map(id => [`<span class="thumb k-${BY_ID[id].rarity}">${preview(s, BY_ID[id])}</span>`, BY_ID[id].name, 'Cosmetic'])];
  return `<section class="panel recap" id="recap"><div class="head"><div><h2>Weekly recap</h2><small class="soft">${date(r.days[0].d)} to ${date(r.days[6].d)}${week === current ? ', this week' : ''}</small></div><span class="weeknav">${step(weeks[i + 1], 'Earlier week', 'back')}${step(weeks[i - 1], 'Later week', 'next')}</span></div>
  <p class="kind">${kindWord(r, week === current)}</p>
  <div class="week">${r.days.map(x => `<div class="day ${x.n ? '' : 'zero'} ${x.d.toDateString() === today ? 'now' : ''}"><span>${x.n || ''}</span><i style="height:${x.n / max * 70}%"></i><span aria-label="${x.d.toLocaleDateString([], { weekday: 'long' })}, ${plural(x.n, 'activity', 'activities')}">${x.d.toLocaleDateString([], { weekday: 'narrow' })}</span></div>`).join('')}</div>
  <div class="facts"><div><b>${r.deeds}</b>activities${beside(r.deeds, was?.deeds)}</div><div><b>${r.coins.toLocaleString()} ${coin}</b>coins earned${beside(r.coins, was?.coins)}</div><div><b>${r.xp.toLocaleString()}</b>XP gained${beside(r.xp, was?.xp)}</div></div>
  ${r.best ? `<p class="strongest" style="--c:${CATEGORIES[r.best.cat].color}">${emblem(r.best.cat)}<span><small>Strongest stat</small><b>${CATEGORIES[r.best.cat].stat}</b></span><span class="num">+${r.best.xp} XP</span></p>` : ''}
  ${r.by.length ? `<h3>By category</h3><ul class="bycat">${r.by.map(c => `<li>${emblem(c.cat)}<span class="grow"><span class="top"><span>${CATEGORIES[c.cat].name}</span><span class="soft num">${plural(c.deeds, 'deed')} · ${c.coins} ${coin} · ${c.xp} XP</span></span>${bar(c.xp, most, CATEGORIES[c.cat].color, `${CATEGORIES[c.cat].name} experience`)}</span></li>`).join('')}</ul>` : ''}
  ${wins.length ? `<h3>New this week</h3><ul class="wins">${wins.slice(0, 24).map(([art, name, kind]) => `<li>${art}<span><b>${esc(name)}</b><small>${kind}</small></span></li>`).join('')}</ul>${wins.length > 24 ? `<p class="soft">And ${wins.length - 24} more.</p>` : ''}` : ''}</section>`;
}
