// The 30-day login collection: the notice on Home, the reward board and the reveal.
import { JOURNEYS, JOURNEY } from '../data/journeys.js';
import { RARITIES } from '../data/cosmetics.js';
import { showOff } from '../core/game.js';
import { journeyStatus } from '../core/journey.js';
import { icon } from '../core/icons.js';
import { esc } from './dom.js';
import { bar, figure, kindOf, preview, rarityTag } from './parts.js';

const GREAT = new Set([7, 14, 21, 29, 30]); // the days worth looking forward to
export function journeyNotice(s, now) {
  const j = journeyStatus(s, now), it = j.next;
  if (j.ready) return `<section class="gift k-${it.rarity}"><a class="giftpic" href="#journey" aria-label="See all ${j.total} rewards">${preview(s, it)}</a><div class="grow"><b>Your day ${j.claimed + 1} reward is here</b><small>${esc(it.name)}, from the ${j.journey.name}</small></div><button class="btn gold" data-act="claim">Claim</button></section>`;
  return `<a class="gift quiet" href="#journey">${icon('chest')}<span class="grow"><b>${j.journey.name}</b><small>${j.complete ? 'Every reward claimed' : `${j.claimed}/${j.total} claimed. Next: ${esc(it.name)}, tomorrow or whenever you return`}</small></span></a>`;
}
function day(s, j, c, i) {
  const got = i < j.claimed, open = j.ready && i === j.claimed, state = got ? 'Claimed' : open ? 'Ready to claim' : 'Locked', great = GREAT.has(i + 1);
  return `<li class="${got ? 'got' : open ? 'open' : 'shut'} ${great ? 'great' : ''} k-${c.rarity}"><button data-act="${open ? 'claim' : 'view'}" data-id="${c.id}" aria-label="Day ${i + 1}, ${esc(c.name)}, ${RARITIES[c.rarity].name}. ${state}"><span class="dayno">${great ? `Day ${i + 1}` : i + 1}</span><span class="daypic">${preview(s, c)}${got ? `<i class="seal">${icon('check')}</i>` : ''}</span><b>${esc(c.name)}</b>${great ? rarityTag(c.rarity) : ''}<small>${got ? '' : open ? icon('chest') : icon('lock')}${open ? 'Claim' : state}</small></button></li>`;
}
export function journey(s, ui, now) {
  const ids = JOURNEYS.filter(j => (s.journeys[j.id]?.length ?? 0) > 0 || j === journeyStatus(s, now).journey);
  return `<div class="page">${ids.map(({ id }) => {
    const j = journeyStatus(s, now, id), nextGreat = [...GREAT].find(d => d > j.claimed && d <= j.total), prize = j.journey.items[(nextGreat ?? j.total) - 1], away = nextGreat - j.claimed;
    return `<section class="list journey"><div class="quest k-${prize.rarity}"><div class="questpic">${preview(s, prize)}</div><div class="grow"><h1>${j.journey.name}</h1><p>${j.complete ? 'The whole collection is yours. It stays in your wardrobe for good.' : `${away === 1 ? 'Your very next reward' : `${away} rewards from now`}: <b>${esc(prize.name)}</b> ${rarityTag(prize.rarity)}`}</p>${bar(j.claimed, j.total, 'var(--gold)', 'Rewards claimed')}<p class="soft">${j.complete ? '' : `${j.journey.blurb} One reward per day, and missed days never set you back.`}</p></div><b class="tally num">${j.claimed}/${j.total}</b></div>
  ${j.ready ? `<button class="btn gold wide" data-act="claim">${icon('chest')}Claim day ${j.claimed + 1}: ${esc(j.next.name)}</button>` : j.complete ? '' : `<p class="panel empty">Today's reward is claimed. Day ${j.claimed + 1} opens tomorrow and waits for you.</p>`}
  <ol class="days">${j.journey.items.map((c, i) => day(s, j, c, i)).join('')}</ol></section>`; }).join('')}<a class="btn" href="#home">Back to Home</a></div>`;
}
// A chest shakes and bursts open, then the hero steps out wearing what was in it.
export function claimed(s, r) {
  const c = r.item, great = GREAT.has(r.day);
  return `<div class="levelup reveal dlg bare k-${c.rarity} ${great ? 'great' : ''}"><p class="soft">Day ${r.day} of the ${JOURNEY[c.reward.journey].name}</p><div class="preview framed"><span class="rays"></span>${figure({ ...s, equipped: showOff(s.equipped, c).equipped }, `Your hero with ${esc(c.name)}`, { fx: true })}<span class="crate" aria-hidden="true">${icon('chest')}</span><span class="flash"></span><span class="sparks" aria-hidden="true">${[...Array(great ? 18 : 10)].map((_, i) => `<i style="--a:${i * (great ? 20 : 36)}deg"></i>`).join('')}</span></div>
  <p class="big" id="sheet-title">${esc(c.name)}</p><p class="rar">${kindOf(c)}</p><p>${esc(c.desc)}</p>${r.complete ? '<p class="goldtext">That was the last one. The collection is complete!</p>' : ''}
  <button class="btn gold" data-act="equip" data-id="${c.id}">Equip now</button><button class="btn" data-act="close">Keep it for later</button></div>`;
}
