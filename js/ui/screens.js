// Each screen turns the save into HTML. No screen changes the save.
import { EFFORTS, SCHEDULES, LIMITS } from '../data/config.js';
import { CATEGORIES } from '../data/activities.js';
import { CATALOG_BY_ID } from '../data/catalog.js';
import { JOURNEYS, JOURNEY } from '../data/journeys.js';
import { ACHIEVEMENTS, TITLES, TITLE } from '../data/progression.js';
import { COSMETICS, DEFAULT_EQUIP, SLOTS, RARITIES, AISLES, BY_ID, slotName } from '../data/cosmetics.js';
import { TRAITS, SECTIONS, PRESETS } from '../data/character.js';
import { status, indexToday, summarize, weeklyGoals, levelOf, statOf, statLevel, titleOf, owns, priceOf, wearing, tryOn, undoable, recentFree, freeActivity, everyActivity, findActivity } from '../core/game.js';
import { suggested, search, recentlyDone } from '../core/quests.js';
import { journeyStatus } from '../core/journey.js';
import { dayKey, weekKey, weekDays, clock, duration } from '../core/time.js';
import { hero, scene, CROPS } from '../core/art.js';
import { ART } from '../data/artwork.js';
import { icon, coin } from '../core/icons.js';
import { esc, plural, sheetHead } from './dom.js';

export const pressed = v => `aria-pressed="${!!v}"`;
const ACH = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a]));
export const bar = (v, max, color, label) => `<div class="bar" style="--c:${color}" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${Math.min(v, max)}"><i style="width:${Math.min(100, v / max * 100)}%"></i></div>`;
export const emblem = (cat, name = CATEGORIES[cat].icon) => `<span class="emblem" style="--c:${CATEGORIES[cat].color}"><svg viewBox="0 0 48 54" aria-hidden="true"><path d="M24 2.500L45 9V29C45 41 36 48.500 24 52C12 48.500 3 41 3 29V9Z" class="field"/><path d="M24 2.500L45 9V29C45 41 36 48.500 24 52C12 48.500 3 41 3 29V9Z" fill="url(#sheen)" stroke="url(#gold)" stroke-width="3.500" stroke-linejoin="round"/></svg>${icon(name)}</span>`;
export const figure = (p, label = `${esc(p.name)}'s hero`, more = {}) => scene(p.equipped.background) + hero(p.look, p.equipped, { label, rich: true, ...more });

// One sentence for every way something can be unlocked.
const need = r => r.journey ? `Claim it on day ${r.day} of the ${JOURNEY[r.journey].name}` : r.achievement ? `Earn "${ACH[r.achievement].name}"` : r.stat ? `Reach ${CATEGORIES[r.stat].stat} ${r.level}` : `Reach hero level ${r.level}`;

const LIVE = { ready: 0, unpaid: 1, cooldown: 2, done: 3 };
const available = (x, y) => LIVE[x.st.state] - LIVE[y.st.state];
const PAGE = 20; // rows shown before "Show more"
const more = (act, left) => left > 0 ? `<button class="btn" data-act="${act}">Show more (${left})</button>` : '';
const withStatus = (s, list, now, idx = indexToday(s, now)) => list.map(a => ({ a, st: status(s, a, now, idx) }));
const finished = (s, a) => a.schedule === 'once' && s.history.some(e => e.aid === a.id);

export function row({ a, st }, { edit = false, again = false, swap = '', fav = null } = {}) {
  const e = EFFORTS[a.effort], off = st.state === 'done' || st.state === 'cooldown', count = a.schedule === 'repeat' ? `${st.today} of ${a.max} today` : '';
  const note = st.state === 'done' ? (a.schedule === 'once' ? 'Completed' : a.schedule === 'weekly' ? 'Done this week' : `Done at ${clock(st.last.t)}`)
    : st.state === 'cooldown' ? `Ready again in ${duration(st.wait)}`
    : st.state === 'unpaid' ? (st.why === 'limit' ? 'Rewards collected for today. Still counts in your history.' : `${CATEGORIES[a.cat].stat} rewards are full today. Still counts in your history.`)
    : edit ? [SCHEDULES[a.schedule].name, count].filter(Boolean).join(' · ') : [a.flavor || SCHEDULES[a.schedule].name, count].filter(Boolean).join(' · ');
  const btn = off && again && a.schedule !== 'once' ? `<button class="opt" data-act="again" data-id="${a.id}" aria-label="Log ${esc(a.name)} again without a reward">Log again</button>`
    : st.state === 'done' ? `<span class="do done" role="img" aria-label="Completed">${icon('check')}</span>`
    : st.state === 'cooldown' ? `<span class="do wait" role="img" aria-label="On cooldown">${icon('clock')}</span>`
    : `<button class="do" data-act="complete" data-id="${a.id}" aria-label="Complete ${esc(a.name)}">${icon('check')}</button>`;
  return `<li class="row ${off ? 'off' : ''}">${emblem(a.cat, a.icon)}<div class="txt"><b>${esc(a.name)}</b><small>${fav && st.state === 'ready' ? `<span class="inpay">${e.coins} ${coin}<span class="sr"> coins</span> ${e.xp} XP</span> · ` : ''}${esc(note)}</small></div>${st.state === 'ready' && !fav ? `<div class="pay"><span>${e.coins} ${coin}<span class="sr"> coins</span></span><small>${e.xp} XP</small></div>` : ''}${swap && !off ? `<button class="iconbtn" data-act="questmenu" data-id="${a.id}" data-key="${swap}" aria-label="Swap or pin ${esc(a.name)}">${icon('dice')}</button>` : ''}${fav ? `<button class="iconbtn star" data-act="fav" data-id="${a.id}" ${pressed(fav.includes(a.id))} aria-label="Favorite: ${esc(a.name)}">${icon('star')}</button>` : ''}${edit ? `<button class="iconbtn" data-act="edit" data-id="${a.id}" aria-label="Edit ${esc(a.name)}">${icon('edit')}</button>` : ''}${btn}</li>`;
}

export function topbar(s, cloud) {
  const sky = cloud && `<span class="cloud ${cloud}" title="${CLOUD_SAYS[cloud]}">${icon(cloud === 'offline' ? 'cloudoff' : 'cloud')}<span class="sr">${CLOUD_SAYS[cloud]}</span></span>`;
  const l = levelOf(s.xp);
  return `<div class="badge"><svg viewBox="0 0 66 58" aria-hidden="true"><path d="M8 22C2 32 6 44 18 50M58 22C64 32 60 44 48 50M7 30L1 27M9 39L2 40M14 46L8 50M59 30L65 27M57 39L64 40M52 46L58 50" fill="none" stroke="url(#gold)" stroke-width="3.500" stroke-linecap="round"/><path d="M33 2L54 9V28C54 42 45 50 33 54C21 50 12 42 12 28V9Z" fill="#2c49b8"/><path d="M33 2L54 9V28C54 42 45 50 33 54C21 50 12 42 12 28V9Z" fill="url(#sheen)" stroke="url(#gold)" stroke-width="4"/></svg><span class="sr">Level </span><span id="lv">${l.level}</span></div>
  <div class="who"><b>${esc(s.name)}</b><small><button class="titlebtn" data-act="titles" aria-label="Title: ${esc(titleOf(s))}. Change title">${esc(titleOf(s))}</button><span class="num" id="xpt">${l.into}/${l.need}<span class="xpw"> XP</span></span></small>${bar(l.into, l.need, '#4f9dff', 'Experience to next level')}</div>
  <span class="gap"></span>${sky || ''}<div class="purse num">${coin}<span id="coins">${s.coins.toLocaleString()}</span><span class="sr"> coins</span></div>
  <button class="iconbtn" data-act="settings" aria-label="Settings and save data">${icon('gear')}</button>`;
}
export const sideArt = `<svg class="sideart" viewBox="0 0 214 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3a94" stop-opacity="0"/><stop offset=".6" stop-color="#5b46a0"/><stop offset="1" stop-color="#2a1f58"/></linearGradient><radialGradient id="sg"><stop offset="0" stop-color="#ffb648" stop-opacity=".8"/><stop offset="1" stop-color="#ffb648" stop-opacity="0"/></radialGradient></defs><path d="M0 0H214V300H0Z" fill="url(#sa)"/><path d="M0 190V120H14V108H24V120H36V108H46V120H58V88H66V78H76V88H86V78H96V88H104V190Z" fill="#2b2160"/><path d="M0 200C60 170 150 170 214 200V300H0Z" fill="#241a4c"/><path d="M76 106H84V120H76ZM24 142H31V154H24Z" fill="#ffc45c"/><path d="M156 96V262M150 104H196" stroke="#8a5a34" stroke-width="5" stroke-linecap="round"/><path d="M162 108H192V190L177 176L162 190Z" fill="#5a35a0" stroke="#d79a35" stroke-width="2.500"/><path d="M177 122L181 136L190 140L181 144L177 160L173 144L164 140L173 136Z" fill="#ffd873"/><circle cx="84" cy="196" r="70" fill="url(#sg)"/><path d="M66 178L74 160H94L102 178Z" fill="#33243c"/><path d="M69 180H99L95 224H73Z" fill="#ffcf66"/><path d="M69 180L73 224M99 180L95 224M84 180V224M64 226H104M84 160V150" stroke="#33243c" stroke-width="4.500" stroke-linecap="round"/><path d="M34 232H132V300H34Z" fill="#574b74"/><path d="M28 226H138V242H28Z" fill="#7a6c98"/><path d="M40 252H78V270H40ZM86 252H126V270H86ZM54 276H104V294H54Z" fill="#6a5d88"/><path d="M0 300C4 270 24 262 40 276C44 262 62 270 60 300ZM140 300C146 276 170 268 182 284C192 270 212 280 214 300Z" fill="#2f5c48"/>${[[18, 276], [40, 286], [160, 284], [192, 288], [176, 294]].map(([x, y]) => [0, 72, 144, 216, 288].map(a => `<circle cx="${(x + 5 * Math.sin(a / 57.3)).toFixed(1)}" cy="${(y - 5 * Math.cos(a / 57.3)).toFixed(1)}" r="4.200" fill="#a56be0"/>`).join('') + `<circle cx="${x}" cy="${y}" r="2.500" fill="#ffe08a"/>`).join('')}</svg>`;

function weekPanel(s, now, sum) {
  const today = dayKey(now), days = weekDays(now).map(d => ({ d, k: dayKey(d), n: sum.days.get(dayKey(d))?.deeds ?? 0 })), max = Math.max(4, ...days.map(x => x.n)), w = sum.weeks.get(weekKey(now));
  return `<section class="panel"><h2>This week</h2><div class="week">${days.map(x => `<div class="day ${x.n ? '' : 'zero'} ${x.k === today ? 'now' : ''}"><span>${x.n || ''}</span><i style="height:${x.n / max * 70}%"></i><span aria-label="${x.d.toLocaleDateString([], { weekday: 'long' })}, ${plural(x.n, 'activity', 'activities')}">${x.d.toLocaleDateString([], { weekday: 'narrow' })}</span></div>`).join('')}</div>
  <div class="facts"><div><b>${w?.deeds ?? 0}</b>activities</div><div><b>${w?.days.size ?? 0}</b>active days</div><div><b>${w?.coins ?? 0}</b>coins earned</div></div></section>`;
}
const goalsPanel = (s, now, sum) => `<section class="panel"><h2>Weekly goals</h2>${weeklyGoals(s, now, sum).map(g => `<div class="goal"><p><span>${g.name}</span><span>${g.done ? 'Earned' : `+${g.coins} ${coin}`}</span></p>${bar(g.value, g.target, g.done ? 'var(--good)' : 'var(--gold)', g.name)}</div>`).join('')}<p class="soft">Goals are optional and pay out on their own. New ones begin on Monday.</p></section>`;

function deeds(s, list, now) {
  const u = undoable(s, now);
  return `<ul class="hist">${list.map(e => `<li><span><b>${esc(e.name)}</b><small>${e.day === dayKey(now) ? clock(e.t) : new Date(e.t).toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + clock(e.t)}${e.bonus ? `, with ${e.bonus} bonus coins` : ''}</small></span><span class="end">${u?.id === e.id ? `<button class="opt" data-act="undo" data-id="${e.id}">Undo</button>` : ''}<span>${e.coins + e.bonus ? `+${e.coins + e.bonus} ${coin}` : 'Recorded'}</span><button class="iconbtn" data-act="share" data-id="${e.id}" ${pressed(e.shared)} aria-label="Share with friends">${icon(e.shared ? 'eye' : 'lock')}</button></span></li>`).join('')}</ul>`;
}
const privateToggle = s => `<button class="chip small" data-act="private" data-id="" ${pressed(s.settings.private)}>${icon(s.settings.private ? 'lock' : 'eye')}${s.settings.private ? 'Private check-ins' : 'Sharing on'}</button>`;

export function journeyNotice(s, now) {
  const j = journeyStatus(s, now), it = j.next;
  if (j.ready) return `<section class="gift"><a class="giftpic" href="#journey" aria-label="See all ${j.total} rewards">${preview(s, it)}</a><div class="grow"><b>Your day ${j.claimed + 1} reward is here</b><small>${esc(it.name)}, from the ${j.journey.name}</small></div><button class="btn gold" data-act="claim">Claim</button></section>`;
  return `<a class="gift quiet" href="#journey">${icon('chest')}<span class="grow"><b>${j.journey.name}</b><small>${j.complete ? 'Every reward claimed' : `${j.claimed}/${j.total} claimed. Next: ${esc(it.name)}, tomorrow or whenever you return`}</small></span></a>`;
}
export function journey(s, ui, now) {
  const ids = JOURNEYS.filter(j => (s.journeys[j.id]?.length ?? 0) > 0 || j === journeyStatus(s, now).journey);
  return `<div class="page">${ids.map(({ id }) => { const j = journeyStatus(s, now, id); return `<section class="list journey"><div class="head"><h1>${j.journey.name}</h1><b class="tally num">${j.claimed}/${j.total}</b></div>
  ${bar(j.claimed, j.total, 'var(--gold)', 'Rewards claimed')}
  <p class="soft">${j.complete ? 'The whole collection is yours. It stays in your wardrobe for good.' : `${j.journey.blurb} One reward per day, and missed days never set you back.`}</p>
  ${j.ready ? `<button class="btn gold wide" data-act="claim">${icon('chest')}Claim day ${j.claimed + 1}: ${esc(j.next.name)}</button>` : j.complete ? '' : `<p class="panel empty">Today's reward is claimed. Day ${j.claimed + 1} opens tomorrow and waits for you.</p>`}
  <ol class="days">${j.journey.items.map((c, i) => { const got = i < j.claimed, open = j.ready && i === j.claimed, state = got ? 'Claimed' : open ? 'Ready to claim' : 'Locked'; return `<li class="${got ? 'got' : open ? 'open' : 'shut'}" style="--k:${RARITIES[c.rarity].color}"><button data-act="${open ? 'claim' : 'view'}" data-id="${c.id}" aria-label="Day ${i + 1}, ${esc(c.name)}, ${RARITIES[c.rarity].name}. ${state}"><span class="dayno">${i + 1}</span><span class="daypic">${preview(s, c)}</span><b>${esc(c.name)}</b><small>${got ? icon('check') : open ? icon('chest') : icon('lock')}${open ? 'Claim' : state}</small></button></li>`; }).join('')}</ol></section>`; }).join('')}<a class="btn" href="#home">Back to Home</a></div>`;
}
export function claimed(s, r) {
  const c = r.item, k = RARITIES[c.rarity];
  return `<div class="levelup reveal dlg bare" style="--k:${k.color}"><p class="soft">Day ${r.day} of the ${JOURNEY[c.reward.journey].name}</p><div class="preview"><span class="rays"></span><span class="flash"></span>${figure({ ...s, equipped: tryOn(s.equipped, c) }, `Your hero with ${esc(c.name)}`, { fx: true })}</div>
  <p class="big" id="sheet-title">${esc(c.name)}</p><p class="rar">${k.name} · ${slotName(c)}</p><p>${esc(c.desc)}</p>${r.complete ? '<p class="goldtext">That was the last one. The collection is complete!</p>' : ''}
  <button class="btn gold" data-act="equip" data-id="${c.id}">Equip now</button><button class="btn" data-act="close">Keep it for later</button></div>`;
}

export function home(s, now) {
  const sum = summarize(s), today = dayKey(now), done = s.history.filter(e => e.day === today).reverse(), idx = indexToday(s, now);
  const board = withStatus(s, s.activities.filter(a => a.pinned && (!finished(s, a) || done.some(e => e.aid === a.id))), now, idx).sort(available);
  const daily = suggested(s, 'daily', now, idx).sort(available), weekly = suggested(s, 'weekly', now, idx).sort(available);
  const list = (rows, o) => `<ul class="list">${rows.map(x => row(x, o)).join('')}</ul>`;
  return `<div class="homegrid"><section class="stage" aria-label="Your hero">${figure(s)}<button class="btn gold" data-act="log">${icon('plus')}Check In</button></section>
  <div class="page">${journeyNotice(s, now)}<section class="list"><div class="head"><h1>Today's quests</h1><span class="soft">${done.length ? `${plural(done.length, 'deed')} done` : ''}</span></div><div class="opts">${privateToggle(s)}<button class="chip small" data-act="quests">${icon('gear')}Choose my quests</button></div>
  ${board.length ? list(board) : daily.length ? '' : `<div class="panel empty"><p>Your quest board is empty. Pin activities or turn on suggestions.</p><button class="btn" data-act="quests">Choose my quests</button></div>`}</section>
  ${daily.length ? `<section class="list"><div class="head"><h2>Fresh today</h2><span class="soft">${s.interests.length ? 'Picked for your interests' : 'New ones tomorrow'}</span></div>${list(daily, { swap: 'daily' })}</section>` : ''}
  ${weekly.length ? `<section class="list"><div class="head"><h2>This week's quests</h2><span class="soft">New ones on Monday</span></div>${list(weekly, { swap: 'weekly' })}</section>` : ''}
  <section class="panel"><h2>Accomplished today</h2>${done.length ? deeds(s, done, now) : `<p class="soft">Nothing yet. A glass of water is a fine first deed.</p>`}</section>
  ${weekPanel(s, now, sum)}${goalsPanel(s, now, sum)}</div></div>`;
}
export function questSheet(s) {
  const count = (kind, label) => `<fieldset><legend>${label}</legend><div class="opts">${[...Array(LIMITS.quests + 1)].map((_, n) => `<button type="button" class="opt" data-act="questcount" data-key="${kind}" data-id="${n}" ${pressed(s.quests[kind] === n)}>${n || 'None'}</button>`).join('')}</div></fieldset>`;
  const pins = s.activities.filter(a => a.pinned && !finished(s, a)), hidden = s.quests.hidden.map(id => findActivity(s, id)).filter(Boolean);
  const list = (rows, act, label) => `<ul class="hist">${rows.map(a => `<li><span class="grow"><b>${esc(a.name)}</b><small>${CATEGORIES[a.cat].name}</small></span><button class="opt" data-act="${act}" data-id="${a.id}" data-key="" aria-label="${label} ${esc(a.name)}">${label}</button></li>`).join('')}</ul>`;
  return `${sheetHead('Choose my quests')}<fieldset><legend>What matters to you right now?</legend><div class="opts">${Object.entries(CATEGORIES).map(([k, c]) => `<button type="button" class="opt" data-act="interest" data-id="${k}" ${pressed(s.interests.includes(k))}>${c.name}</button>`).join('')}</div><p class="soft">Suggested quests lean toward these. Pick none and they come from everywhere.</p></fieldset>
  ${count('daily', 'Suggestions each day')}${count('weekly', 'Suggestions each week')}
  <div class="list"><h3>On my board every day</h3>${pins.length ? list(pins, 'unpin', 'Unpin') : '<p class="soft">Nothing pinned.</p>'}<button class="btn" data-act="tocat" data-id="home">Find something to pin</button></div>
  ${hidden.length ? `<div class="list"><h3>Never suggested</h3>${list(hidden, 'unhide', 'Allow')}</div>` : ''}`;
}
export function questMenu(s, id, kind) {
  const a = findActivity(s, id);
  return `${sheetHead(esc(a.name))}<p class="soft">${esc(a.flavor)}</p><button class="btn gold wide" data-act="swapquest" data-id="${a.id}" data-key="${kind}">${icon('dice')}Swap it for another</button><button class="btn wide" data-act="pin" data-id="${a.id}">${icon('pin')}Keep it on my board every day</button><button class="btn wide" data-act="hidequest" data-id="${a.id}">${icon('x')}Never suggest this</button>`;
}

const catGrid = (act, cur, extra = '') => `<div class="cats" role="group" aria-label="Category">${Object.entries(CATEGORIES).map(([k, c]) => `<button data-act="${act}" data-id="${k}" ${pressed(cur === k)}>${emblem(k)}<span>${c.name}</span></button>`).join('')}${extra}</div>`;
const VIEWS = { fav: 'Favorites', recent: 'Recent', mine: 'My own', finished: 'Finished goals' };
const usesOf = s => { const m = new Map(); for (const e of s.history.slice(-300)) m.set(e.aid, (m.get(e.aid) ?? 0) + 1); return a => (m.get(a.id) ?? 0) + (a.pinned ? 1.5 : 0) + (s.favorites.includes(a.id) ? 2 : 0); };
const recents = s => recentlyDone(s, 20, id => findActivity(s, id) ?? recentFree(s, 20).find(a => a.id === id)).filter(a => !finished(s, a));
const pool = (s, view) => view === 'fav' ? s.favorites.map(id => findActivity(s, id)).filter(Boolean) : view === 'recent' ? recents(s)
  : view === 'mine' ? s.activities.filter(a => !s.seeded.includes(a.id) && !CATALOG_BY_ID[a.id]) : view === 'finished' ? everyActivity(s).filter(a => finished(s, a))
  : everyActivity(s).filter(a => a.cat === view && !finished(s, a));
const EMPTY = { fav: 'No favorites yet. Tap the star on anything you do often.', recent: 'Nothing logged yet.', mine: 'You have not made any activities yet.', finished: 'Finished goals will be kept here.' };
export function actList(s, ui, now) {
  const q = ui.actQ.trim(), idx = indexToday(s, now), c = CATEGORIES[ui.cat]; let found = q ? search(s, q) : pool(s, ui.cat);
  if (!q && c) { const uses = usesOf(s); found = found.map(a => [uses(a), a]).sort((x, y) => y[0] - x[0]).map(x => x[1]); }
  const list = withStatus(s, found.slice(0, ui.actMax), now, idx);
  return `<div class="head"><h2>${q ? 'Matches' : c ? c.name : VIEWS[ui.cat]}</h2><span class="soft">${q || !c ? plural(found.length, 'activity', 'activities') : `Trains ${c.stat}. ${Math.min(idx.coins[ui.cat] ?? 0, c.dailyCoins)} of ${c.dailyCoins} coins today`}</span></div>
  ${list.length ? `<ul class="list rows">${list.map(x => row(x, { edit: !x.a.id.startsWith('free-'), again: ui.cat === 'recent', fav: s.favorites })).join('')}</ul>` : `<div class="panel empty"><p>${q ? 'Nothing in the catalog matches. Make it your own.' : EMPTY[ui.cat] ?? 'Nothing here yet.'}</p>${q ? '<button class="btn gold" data-act="edit" data-id="">New activity</button>' : ''}</div>`}${more('actmore', found.length - list.length)}`;
}
export function activities(s, ui, now) {
  return `<div class="page"><div class="head"><h1>Activities</h1><button class="btn gold" data-act="edit" data-id="">${icon('plus')}New activity</button></div>
  <input type="search" id="act-q" aria-label="Search every activity" placeholder="Search ${everyActivity(s).length} activities" value="${esc(ui.actQ)}" maxlength="${LIMITS.nameLength}" autocomplete="off">${catGrid('cat', ui.cat)}
  <div class="chips" role="group" aria-label="Lists">${Object.entries(VIEWS).map(([k, n]) => `<button class="chip" data-act="cat" data-id="${k}" ${pressed(ui.cat === k)}>${n}</button>`).join('')}</div>
  <section id="act-list">${actList(s, ui, now)}</section></div>`;
}

// ---- character creation. `m` is the draft: { look, wear, section, hats }.
const STARTER = ['shirt', 'pants', 'shoes'];
const without = eq => ({ ...eq, hat: null, face: null, gloves: null, back: null, held: null, neck: null, pet: null, aura: null });
function trait(key, m) {
  const t = TRAITS[key], cur = m.look[key];
  if (t.color) return `<fieldset><legend>${t.name}</legend><div class="swatches">${t.choices.map(c => `<button type="button" class="sw" style="--s:${c.id}" data-act="trait" data-key="${key}" data-id="${c.id}" ${pressed(cur === c.id)} aria-label="${t.name}: ${c.label}" title="${c.label}"></button>`).join('')}</div></fieldset>`;
  const body = t.section === 'body', eq = without(m.wear);
  return `<fieldset><legend>${t.name}</legend><div class="picks">${t.choices.map(c => `<button type="button" data-act="trait" data-key="${key}" data-id="${c.id}" ${pressed(cur === c.id)}>${hero({ ...m.look, [key]: c.id }, eq, { view: body ? CROPS.body : CROPS.head })}<span>${c.label}</span></button>`).join('')}</div></fieldset>`;
}
export const makerStage = m => figure({ name: 'Your', look: m.look, equipped: m.hats ? m.wear : { ...m.wear, hat: null, face: null } }, 'Your hero, live preview');
export const makerControls = m => `<fieldset><legend>Start from</legend><div class="presets">${Object.entries(PRESETS).map(([k, p]) => `<button type="button" data-act="preset" data-id="${k}">${hero(p.look, without(m.wear), { view: CROPS.head })}<span>${p.name}</span></button>`).join('')}</div></fieldset>
  <div class="chips tight" role="group" aria-label="What to change">${Object.entries({ ...SECTIONS, wear: 'Starter clothes' }).map(([k, n]) => `<button type="button" class="chip" data-act="section" data-id="${k}" ${pressed(m.section === k)}>${n}</button>`).join('')}</div>
  ${m.section === 'wear' ? STARTER.map(slot => `<fieldset><legend>${SLOTS[slot].name}</legend><div class="picks">${COSMETICS.filter(c => c.slot === slot && c.rarity === 'starter').map(c => `<button type="button" data-act="trait" data-key="${slot}" data-id="${c.id}" ${pressed(m.wear[slot] === c.id)}>${hero(m.look, { ...without(m.wear), jacket: null, [slot]: c.id }, { view: CROPS[slot] })}<span>${c.name}</span></button>`).join('')}</div></fieldset>`).join('')
    : Object.keys(TRAITS).filter(k => TRAITS[k].section === m.section).map(k => trait(k, m)).join('')}`;
const makerTools = `<button type="button" class="btn" data-act="randomize">${icon('dice')}Randomize</button><button type="button" class="btn" data-act="resetlook">${icon('undo')}Reset</button>`;
const hatSwitch = m => m.wear.hat || m.wear.face ? `<label class="switch"><input type="checkbox" id="maker-hats" ${m.hats ? 'checked' : ''}>Show headwear and glasses</label>` : '';

function preview(s, c) {
  if (c.slot === 'background') return scene(c.id);
  const eq = tryOn({ ...without(s.equipped), jacket: null }, c);
  return hero(s.look, eq, { view: CROPS[c.slot] });
}
function card(s, c) {
  const own = owns(s, c.id), on = wearing(s, c), price = priceOf(s, c), rar = RARITIES[c.rarity], locked = !own && (c.reward || levelOf(s.xp).level < c.level);
  const act = own ? (on ? (c.pieces || SLOTS[c.slot].required ? `<button class="btn" disabled>Equipped</button>` : `<button class="btn" data-act="unequip" data-key="${c.slot}">Take off</button>`) : `<button class="btn good" data-act="equip" data-id="${c.id}">Equip</button>`)
    : locked ? `<p class="need">${need(c.reward ?? { level: c.level })}${c.price ? `, ${c.price.toLocaleString()} coins` : ''}</p>`
    : `<button class="btn ${s.coins >= price ? 'gold' : ''}" data-act="view" data-id="${c.id}" aria-label="Buy ${esc(c.name)} for ${price} coins">${price.toLocaleString()} ${coin}</button>`;
  return `<li class="item ${on ? 'on' : ''}" style="--k:${rar.color}"><button class="pic ${locked ? 'locked' : ''}" data-act="view" data-id="${c.id}" aria-label="Try on ${esc(c.name)}">${preview(s, c)}${locked ? icon('lock') : on ? icon('check') : ''}</button><div><div><b>${esc(c.name)}</b><div class="rar">${rar.name}</div></div>${act}</div></li>`;
}

function outfits(s) {
  return `<section class="list"><button class="btn gold" data-act="outfit" data-id="">${icon('plus')}Save this look as an outfit</button>
  ${s.outfits.length ? `<ul class="items">${s.outfits.map(o => { const on = Object.keys(SLOTS).every(k => (o.equipped[k] ?? null) === (s.equipped[k] ?? null)); return `<li class="item ${on ? 'on' : ''}" style="--k:#8a7cff"><button class="pic tallpic" data-act="wearoutfit" data-id="${esc(o.id)}" aria-label="Wear ${esc(o.name)}">${hero(s.look, { ...o.equipped, background: null }, {})}${on ? icon('check') : ''}</button><div><b>${esc(o.name)}</b><div class="pairbtn">${on ? '<button class="btn" disabled>Wearing</button>' : `<button class="btn good" data-act="wearoutfit" data-id="${esc(o.id)}">Wear</button>`}<button class="iconbtn" data-act="outfit" data-id="${esc(o.id)}" aria-label="Edit ${esc(o.name)}">${icon('edit')}</button></div></div></li>`; }).join('')}</ul>` : `<p class="panel empty">Dress your hero, then save the look here to switch back to it in one tap.</p>`}</section>`;
}
export function avatar(s, ui) {
  const slot = ui.slot;
  if (ui.make) return `<div class="page"><div class="head"><h1>Character creator</h1><button class="btn" data-act="leavemaker">Cancel</button></div><div class="two making"><div class="makerstage"><section class="stage round" aria-label="Live preview">${makerStage(ui.make)}</section><div class="acts">${makerTools}<button class="btn gold" data-act="savelook">${icon('check')}Save</button></div></div>
  <div class="panel">${hatSwitch(ui.make)}${makerControls(ui.make)}</div></div></div>`;
  const mine = COSMETICS.filter(c => c.slot === slot && owns(s, c.id)), shown = mine.slice(0, ui.shopMax);
  return `<div class="page"><div class="head"><h1>Avatar</h1><button class="btn" data-act="rename">${icon('edit')}Rename</button></div><div class="two"><div class="makerstage"><section class="stage round" aria-label="Your hero">${figure(s)}</section><button class="btn gold wide" data-act="make">${icon('palette')}Edit character</button></div><div class="list wardrobe">
  <div class="chips" role="group" aria-label="Wardrobe">${[['outfits', 'Outfits'], ...Object.entries(SLOTS).map(([k, v]) => [k, v.name])].map(([k, n]) => `<button class="chip" data-act="slot" data-id="${k}" ${pressed(slot === k)}>${n}${k === 'outfits' ? '' : ` <span class="num count">${COSMETICS.filter(c => c.slot === k && owns(s, c.id)).length}</span>`}</button>`).join('')}</div>
  ${slot === 'outfits' ? outfits(s) : `${mine.length ? `<ul class="items">${shown.map(c => card(s, c)).join('')}</ul>${more('shopmore', mine.length - shown.length)}` : `<div class="panel empty"><p>You have nothing for this yet.</p></div>`}
  <button class="btn" data-act="toshop" data-id="${AISLES.find(a => a.test({ slot })).id}">${icon('shop')}Browse the shop</button>`}</div></div></div>`;
}
export const outfitSheet = (s, o) => `${sheetHead(o ? 'Edit outfit' : 'Save outfit')}<form id="outfit-form" class="dlg bare" novalidate data-id="${o ? esc(o.id) : ''}"><div class="preview">${figure(o ? { ...s, equipped: o.equipped } : s)}</div><label class="f">Outfit name<input type="text" id="outfit-name" maxlength="${LIMITS.outfitNameLength}" value="${o ? esc(o.name) : ''}" placeholder="Festival night" autocomplete="off"></label>
  ${o ? `<label class="switch"><input type="checkbox" id="outfit-replace">Replace with what I am wearing now</label>` : ''}<p class="err" id="outfit-err" role="alert"></p><div class="acts">${o ? `<button type="button" class="btn bad" data-act="dropoutfit" data-id="${esc(o.id)}">Delete</button>` : ''}<button class="btn gold">Save outfit</button></div></form>`;

// Owned items never appear here. They live in the Avatar screen.
const aisleOf = c => AISLES.find(a => a.test(c));
const forSale = s => COSMETICS.filter(c => c.rarity !== 'starter' && !c.reward?.journey && !owns(s, c.id));
const RANK = Object.keys(RARITIES);
export function shop(s, ui) {
  const all = forSale(s), inAisle = id => all.filter(c => id === 'all' ? true : id === 'earned' ? c.reward : aisleOf(c).id === id), here = inAisle(ui.shop);
  const list = here.filter(c => ui.rarity === 'all' || c.rarity === ui.rarity).sort((a, b) => !!a.reward - !!b.reward || RANK.indexOf(a.rarity) - RANK.indexOf(b.rarity) || a.price - b.price);
  const kinds = Object.entries(RARITIES).filter(([k]) => k !== 'starter');
  return `<div class="page"><div class="head"><h1>Shop</h1><a class="btn" href="#avatar">${icon('helm')}What I own</a></div>
  <div class="filters"><h2 class="mini">Category</h2><div class="chips" role="group" aria-label="Category">${[['all', 'Everything'], ...AISLES.map(a => [a.id, a.name]), ['earned', 'Exclusive rewards']].map(([k, n]) => `<button class="chip" data-act="shopslot" data-id="${k}" ${pressed(ui.shop === k)}>${n} <span class="num count">${inAisle(k).length}</span></button>`).join('')}</div>
  <h2 class="mini">Rarity</h2><div class="chips" role="group" aria-label="Rarity"><button class="chip" data-act="rarity" data-id="all" ${pressed(ui.rarity === 'all')}>Any</button>${kinds.map(([k, r]) => `<button class="chip" style="--k:${r.color}" data-act="rarity" data-id="${k}" ${pressed(ui.rarity === k)}><i class="gemdot"></i>${r.name} <span class="num count">${here.filter(c => c.rarity === k).length}</span></button>`).join('')}</div></div>
  ${ui.shop === 'earned' || ui.rarity === 'mythic' ? '<p class="soft">Coins cannot buy these. Each one waits at a stat milestone, a level or an achievement.</p>' : ''}
  ${list.length ? `<ul class="items">${list.slice(0, ui.shopMax).map(c => card(s, c)).join('')}</ul>${more('shopmore', list.length - ui.shopMax)}`
    : !here.length ? `<div class="panel empty"><p class="big">Collection complete!</p><p>Everything here is already in your wardrobe.</p><a class="btn" href="#avatar">Open Avatar</a></div>`
    : `<div class="panel empty"><p>No ${RARITIES[ui.rarity].name.toLowerCase()} items are left in this category.</p><button class="btn" data-act="rarity" data-id="all">Show every rarity</button></div>`}</div>`;
}

export function progress(s, ui, now) {
  const sum = summarize(s), l = levelOf(s.xp), got = ACHIEVEMENTS.filter(a => s.achievements[a.id]).length, reward = a => COSMETICS.find(c => c.reward?.achievement === a.id);
  return `<div class="page"><div class="head"><h1>Character stats</h1><button class="btn" data-act="titles">${icon('crown')}Titles</button></div>
  <section class="panel"><div class="head"><h2>Hero level ${l.level}</h2><span class="soft">${l.need - l.into} XP to level ${l.level + 1}</span></div>${bar(l.into, l.need, '#4f9dff', 'Experience to next level')}</section>
  <section class="stats">${Object.entries(CATEGORIES).map(([k, c]) => { const t = statOf(s.catXp[k]), next = TITLES.find(x => x.stat === k && x.level > t.level); return `<button class="stat panel" data-act="stat" data-id="${k}">${emblem(k)}<span class="grow"><span class="top"><b>${c.stat}</b><b class="lv">${t.level}</b></span>${bar(t.into, t.need, c.color, `${c.stat} progress`)}<small>${next ? `${next.name} at ${next.level}` : 'Every title earned'}</small></span></button>`; }).join('')}</section>
  <div class="duo">${weekPanel(s, now, sum)}${goalsPanel(s, now, sum)}</div>
  <section class="panel"><h2>Personal records</h2><div class="facts"><div><b>${sum.deeds.toLocaleString()}</b>activities in all</div><div><b>${sum.activeDays}</b>active days in all</div><div><b>${sum.bestDay}</b>most in a day</div><div><b>${sum.bestWeek}</b>most in a week</div><div><b>${sum.bestWeekDays}</b>most active days in a week</div><div><b>${sum.bestDayCoins}</b>most coins in a day</div></div><p class="soft">Days off cost you nothing. These only ever go up.</p></section>
  <section class="panel"><div class="head"><h2>Achievements</h2><span class="soft">${got} of ${ACHIEVEMENTS.length}</span></div><div class="ach">${[...ACHIEVEMENTS].sort((a, b) => !!s.achievements[b.id] - !!s.achievements[a.id]).map(a => { const has = s.achievements[a.id], v = Math.min(a.value(sum), a.target), r = reward(a), t = TITLES.find(x => x.achievement === a.id); return `<div class="${has ? '' : 'no'}"><span class="medal">${icon(has ? 'trophy' : 'lock')}</span><div class="grow"><b>${a.name}</b><small>${a.text}${has ? '' : `, ${v} of ${a.target}`}</small><small>Reward: ${[a.coins && `${a.coins} coins`, r?.name, t && `"${t.name}" title`].filter(Boolean).join(', ')}</small></div></div>`; }).join('')}</div></section>
  <section class="panel"><h2>History</h2>${s.history.length ? deeds(s, s.history.slice(-ui.history).reverse(), now) : '<p class="soft">Your first deed will be written here.</p>'}${s.history.length > ui.history ? `<button class="btn" data-act="more">Show more</button>` : ''}</section></div>`;
}

// ---- dialogs
const titleRow = (s, t) => { const has = s.titles.includes(t.id), on = (s.title ?? s.titles.at(-1)) === t.id; return `<li class="${has ? '' : 'no'}"><span><b>${t.name}</b><small>${t.retired ? 'From the early days of I-R-L' : has ? 'Earned' : need(t)}</small></span>${on ? '<span class="on">Equipped</span>' : has ? `<button class="opt" data-act="title" data-id="${t.id}">Equip</button>` : icon('lock')}</li>`; };
export function titlesSheet(s) {
  const mine = TITLES.filter(t => s.titles.includes(t.id)), rest = TITLES.filter(t => !t.retired && !s.titles.includes(t.id));
  return `${sheetHead('Titles')}<p class="soft">Titles you earn are yours forever.</p><ul class="hist">${mine.map(t => titleRow(s, t)).join('')}</ul><h3>Still to earn</h3><ul class="hist">${rest.map(t => titleRow(s, t)).join('')}</ul>`;
}
export function statSheet(s, k) {
  const c = CATEGORIES[k], t = statOf(s.catXp[k]), items = COSMETICS.filter(x => x.reward?.stat === k);
  return `${sheetHead(`${c.stat} ${t.level}`)}<div class="row">${emblem(k)}<div class="txt"><b>${c.name}</b><small>${t.need - t.into} XP to ${c.stat} ${t.level + 1}</small>${bar(t.into, t.need, c.color, `${c.stat} progress`)}</div></div>
  <h3>Titles</h3><ul class="hist">${TITLES.filter(x => x.stat === k).map(x => titleRow(s, x)).join('')}</ul><h3>Treasures</h3><ul class="items">${items.map(x => card(s, x)).join('')}</ul><button class="btn gold wide" data-act="tocat" data-id="${k}">See ${c.name.toLowerCase()} activities</button>`;
}

// With no search and no filter, the list leads with what this player logs most.
export function logList(s, q, view, now, max = PAGE) {
  const m = q.trim(), uses = usesOf(s); let found;
  if (m) found = [...search(s, m), ...recentFree(s, 20).filter(a => a.name.toLowerCase().includes(m.toLowerCase()))];
  else if (view) { found = view === 'recent' ? recents(s) : pool(s, view); if (CATEGORIES[view]) found = found.map(a => [uses(a), a]).sort((x, y) => y[0] - x[0]).map(x => x[1]); }
  else found = [...s.activities.filter(a => !finished(s, a) && uses(a)), ...recentFree(s)].sort((x, y) => uses(y) - uses(x)).slice(0, 16);
  let list = withStatus(s, found.filter(a => !finished(s, a)), now); const total = list.length;
  list = (m || view === 'recent' ? list : list.sort(available)).slice(0, m || view ? max : 7);
  return list.length ? `<h3>${m ? 'Matches' : CATEGORIES[view]?.name ?? VIEWS[view] ?? 'Your usual deeds'}</h3><ul class="list">${list.map(x => row(x, { again: true, fav: x.a.id.startsWith('free-') ? [] : s.favorites })).join('')}</ul>${m || view ? more('logmore', total - list.length) : ''}` : view && !m ? `<p class="soft">${EMPTY[view] ?? ''}</p>` : '';
}
// Free check-in: shown as soon as something is typed. f: { cat, effort }.
export function logFree(s, q, f, now) {
  const name = q.trim(); if (name.length < 2) return '';
  const { activity: a, known } = freeActivity(s, name, f.cat, f.effort), st = status(s, a, now), e = EFFORTS[a.effort], pays = st.state === 'ready';
  const pick = (act, map, cur, label) => Object.entries(map).map(([k, v]) => `<button type="button" class="opt" data-act="${act}" data-id="${k}" ${pressed(cur === k)}>${label(v)}</button>`).join('');
  return `<div class="panel free"><h3>${known ? 'You already have this one' : 'Something new'}</h3><p class="freename">${esc(known ? a.name : name)}</p>
  ${known ? `<p class="soft">It counts as your ${CATEGORIES[a.cat].name} activity, so it pays once.</p>` : `<fieldset><legend>Category</legend><div class="opts">${pick('freecat', CATEGORIES, f.cat, v => v.name)}</div></fieldset><fieldset><legend>Effort</legend><div class="opts">${pick('freeeffort', EFFORTS, f.effort, v => `${v.name} <span class="num">${v.coins}</span>`)}</div><p class="soft">${e.size}. ${e.hint}.</p></fieldset>`}
  ${st.state === 'done' && a.schedule === 'once' ? '<p class="soft">You finished this goal already.</p>' : `<button class="btn gold wide" data-act="free">${icon('plus')}${pays ? `Check in for ${e.coins} ${coin} and ${e.xp} ${CATEGORIES[a.cat].stat} XP` : 'Record without a reward'}</button>${pays ? '' : `<p class="soft">${st.state === 'unpaid' && st.why === 'cap' ? `${CATEGORIES[a.cat].stat} rewards are full today.` : 'This already paid out.'} It still counts in your history.</p>`}`}</div>`;
}
export const logFrame = (s, cat, now) => `${sheetHead('What did you do?')}<div class="searchline"><input type="search" id="log-q" aria-label="Search activities or type your own" placeholder="Search, or type anything you did" maxlength="${LIMITS.nameLength}" autocomplete="off" enterkeyhint="done"><span id="log-private">${privateToggle(s)}</span></div><div id="log-cats">${logCats(cat)}</div><div id="log-list">${logList(s, '', cat, now)}</div><div id="log-free"></div>`;
export const logCats = cat => `<div class="chips tight" role="group" aria-label="Lists">${[['', 'Usual'], ['fav', 'Favorites'], ['recent', 'Recent']].map(([k, n]) => `<button class="chip small" data-act="logcat" data-id="${k}" ${pressed(cat === k)}>${n}</button>`).join('')}</div>${catGrid('logcat', cat)}`;
export const logPrivate = privateToggle;

export function editor(d, isNew, s) {
  const e = EFFORTS[d.effort], pick = (name, map, cur) => `<div class="opts">${Object.entries(map).map(([k, v]) => `<button type="button" class="opt" data-act="draft" data-key="${name}" data-id="${k}" ${pressed(cur === k)}>${v.name}</button>`).join('')}</div>`;
  return `${sheetHead(isNew ? 'New activity' : 'Edit activity')}<form id="edit-form" class="dlg bare" novalidate>
  <label class="f">Name<input type="text" id="ed-name" maxlength="${LIMITS.nameLength}" value="${esc(d.name)}" autocomplete="off" placeholder="Water the plants"></label>
  <fieldset><legend>Category</legend>${pick('cat', CATEGORIES, d.cat)}<p class="soft">Trains ${CATEGORIES[d.cat].stat}.</p></fieldset>
  <fieldset><legend>Effort</legend>${pick('effort', EFFORTS, d.effort)}<p class="soft">${e.size}. ${e.hint}. Pays <b class="ink">${e.coins} ${coin} and ${e.xp} XP</b>.</p></fieldset>
  ${d.effort === 'grand' ? '' : `<fieldset><legend>How often</legend>${pick('schedule', SCHEDULES, d.schedule)}<p class="soft">${SCHEDULES[d.schedule].hint}.</p></fieldset>`}
  ${d.schedule === 'repeat' && d.effort !== 'grand' ? `<div class="pair"><label class="f">Cooldown (minutes)<input type="number" id="ed-cool" inputmode="numeric" value="${d.cooldown}"></label><label class="f">Rewards per day<input type="number" id="ed-max" inputmode="numeric" value="${d.max}"></label></div>` : ''}
  <fieldset><legend>Icon</legend><div class="icons">${d.icons.map(i => `<button type="button" data-act="draft" data-key="icon" data-id="${i}" ${pressed(d.icon === i)} aria-label="${i}">${icon(i)}</button>`).join('')}</div></fieldset>
  <label class="switch"><input type="checkbox" id="ed-pin" ${d.pinned ? 'checked' : ''}>Pin to today's quests</label>
  <label class="switch"><input type="checkbox" id="ed-private" ${d.private ? 'checked' : ''}>Never share this with friends</label>
  <p class="soft">${s.privacy.share[d.cat] ? 'If shared, friends see the stat you trained. They never see a name you typed.' : `${CATEGORIES[d.cat].name} is private for you already.`}</p>
  <p class="err" id="ed-err" role="alert"></p>
  <div class="acts">${isNew || !s.activities.some(a => a.id === d.id) ? '' : `<button type="button" class="btn bad" data-act="delete" data-id="${d.id}">${CATALOG_BY_ID[d.id] ? 'Undo my changes' : 'Delete'}</button>`}<button class="btn gold">${isNew ? 'Create activity' : 'Save changes'}</button></div></form>`;
}

export function itemSheet(s, id) {
  const c = BY_ID[id], own = owns(s, id), lv = levelOf(s.xp).level, on = wearing(s, c), r = RARITIES[c.rarity], eq = tryOn(s.equipped, c), price = priceOf(s, c), short = price - s.coins;
  const act = own ? (on ? '<button class="btn" data-act="close">Equipped</button>' : `<button class="btn good" data-act="equip" data-id="${id}">Equip</button>`)
    : c.reward ? `<p>${need(c.reward)} to claim this${c.reward.achievement ? `: ${ACH[c.reward.achievement].text.toLowerCase()}` : ''}. It is never sold.</p>`
    : lv < c.level ? `<p>Reach level ${c.level} to buy this for ${c.price.toLocaleString()} coins. You are level ${lv}.</p>`
    : short > 0 ? `<p>You need ${plural(short, 'more coin', 'more coins')}.</p><button class="btn wide" disabled>${price.toLocaleString()} ${coin}</button>`
    : `<button class="btn gold wide" data-act="buy" data-id="${id}">Buy for ${price.toLocaleString()} ${coin}</button>`;
  const set = !c.pieces ? '' : `<p class="soft">Every piece is its own item. Buy or wear them one at a time, and mix them with anything.</p><ul class="hist">${c.pieces.map(id => { const x = BY_ID[id]; return `<li><span class="grow"><b>${esc(x.name)}</b><small>${slotName(x)}</small></span>${owns(s, id) ? '<span class="on">Owned</span>' : `<button class="opt" data-act="view" data-id="${id}">${x.price} ${coin}</button>`}</li>`; }).join('')}</ul>`;
  return `${sheetHead(c.name)}<div class="preview tallp">${figure({ ...s, equipped: eq }, `Your hero wearing ${esc(c.name)}`)}</div><p class="rar" style="--k:${r.color}">${r.name} · ${slotName(c)}</p>${c.desc ? `<p>${esc(c.desc)}</p>` : ''}${set}${act}`;
}

export const welcome = (s, m, name) => `<div data-stay></div><div class="preview sticky">${makerStage(m)}</div><div><h1 id="sheet-title">Create your hero</h1><p class="soft">Look like yourself, or like nothing on earth. You can change it all later, for free.</p></div>
<label class="f">Your name<input type="text" id="hero-name" maxlength="${LIMITS.playerNameLength}" value="${esc(name)}" placeholder="Hero" autocomplete="off"></label>
<div class="acts">${makerTools}</div><div id="maker">${makerControls(m)}</div>
<button class="btn gold wide stickybtn" data-act="begin">Begin the journey</button>`;

// One celebration covers a level, new titles and new treasures together.
export function celebrate(s, { levelUp, titles, items }) {
  const shopNews = levelUp ? COSMETICS.filter(c => !c.reward && c.level === levelUp && !owns(s, c.id)).slice(0, 4) : [], t = titles.at(-1);
  return `<div class="levelup dlg bare"><div class="preview"><span class="rays"></span>${figure(s, undefined, { fx: true })}</div><p class="big" id="sheet-title">${levelUp ? `Level ${levelUp}` : t ? t.name : items[0].name}</p>
  <p>${levelUp ? `Your real life made ${esc(s.name)} stronger.` : t ? 'A new title is yours, forever.' : 'A new treasure is yours.'}</p>
  <ul class="hist">${titles.map(x => `<li><span><b>${x.name}</b><small>New title${x.stat ? ` for ${CATEGORIES[x.stat].stat} ${x.level}` : ''}</small></span>${(s.title ?? s.titles.at(-1)) === x.id ? '<span class="on">Equipped</span>' : `<button class="opt" data-act="title" data-id="${x.id}">Equip</button>`}</li>`).join('')}
  ${items.map(c => `<li><span class="thumb">${preview(s, c)}</span><span class="grow"><b>${c.name}</b><small>New treasure</small></span>${s.equipped[c.slot] === c.id ? '<span class="on">Equipped</span>' : `<button class="opt" data-act="wear" data-id="${c.id}">Equip</button>`}</li>`).join('')}
  ${shopNews.map(c => `<li><span class="thumb">${preview(s, c)}</span><span class="grow"><b>${c.name}</b><small>Now in the shop</small></span></li>`).join('')}</ul><button class="btn gold" data-act="close">Onward</button></div>`;
}
// ---- the welcome page
const dress = (look, eq) => ({ look: { ...PRESETS[look].look }, equipped: { ...DEFAULT_EQUIP, ...eq } });
export const CAST = [
  ['Starlit wizard', dress('elf', { hat: 'hat-wizard', shirt: 'shirt-rune', jacket: 'jacket-oracle', pants: 'pants-moon', shoes: 'shoes-felt', held: 'acc-staff', pet: 'pet-cat', back: 'back-hope' })],
  ['Keeper of the flame', dress('orc', { jacket: 'jacket-titan', pants: 'pants-squire', shoes: 'shoes-tall', held: 'journey-inferno', back: 'journey-cape' })],
  ['Alien, black tie', dress('alien', { jacket: 'jacket-tux', pants: 'pants-tux', hat: 'hat-tophat', shoes: 'shoes-gold', pet: 'acc-drake' })],
  ['Weekend ranger', dress('human', { hat: 'hat-feather', shirt: 'shirt-stripe', jacket: 'jacket-ranger', pants: 'pants-shorts', shoes: 'shoes-strider', back: 'back-pack', held: 'acc-lantern' })],
].map(([name, p]) => ({ name, ...p, equipped: Object.fromEntries(Object.entries(p.equipped).map(([k, id]) => [k, id && BY_ID[id]?.slot === k ? id : k in DEFAULT_EQUIP ? DEFAULT_EQUIP[k] : null])) }));
export const castFigure = i => `${hero(CAST[i].look, CAST[i].equipped, { label: `Example hero: ${CAST[i].name}`, rich: true })}<div class="who"><b>${CAST[i].name}</b><span class="dots">${CAST.map((c, k) => `<button data-act="cast" data-id="${k}" ${pressed(k === i)} aria-label="Show ${c.name}"></button>`).join('')}</span></div>`;
const G_LOGO = '<svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
export const googleButton = `<button class="google" data-act="signin">${G_LOGO}<span>Sign in with Google</span></button>`;
export const landing = ready => `<div class="landing"><div class="view"><img class="vista pix" src="${globalThis.IRL_ART?.['ui/welcome.png'] ?? ART + 'ui/welcome.png'}" width="480" height="300" alt=""><div class="mast"><h1>I-R-L</h1><p>Level up your real life.</p></div>
  <div id="cast" class="cast">${castFigure(0)}</div></div>
  <div class="gate">${googleButton}<p>${ready ? 'Your hero, coins and progress follow you to every device.' : 'With an account, your hero, coins and progress will follow you to every device. Sign-in is not switched on yet.'}</p><button class="btn" data-act="local">Play without an account</button><small>Progress is then saved on this device only. You can move it to an account later.</small></div></div>`;
const totals = s => `<div class="panel bare save"><span class="face">${hero(s.look, s.equipped, { view: CROPS.bust })}</span><div><b>${esc(s.name)}, level ${levelOf(s.xp).level}</b><small>${plural(s.coins, 'coin')}, ${plural(s.history.length, 'activity', 'activities')}, ${plural(COSMETICS.filter(c => (c.price || c.reward) && owns(s, c.id)).length, 'item')}</small></div></div>`;
export const moveSheet = s => `<div data-stay></div><div class="head"><h2 id="sheet-title">Bring your progress along?</h2></div><p>You are signed in, and this account has no hero yet. This one lives on this device:</p>${totals(s)}<p class="soft">Moving takes everything: coins, stats, items, outfits, history and Journey rewards. It happens once.</p><button class="btn gold wide" data-act="move-yes">Move my progress</button><button class="btn wide" data-act="move-no">Start a new hero instead</button><p class="soft">A new hero leaves the one on this device where it is.</p>`;
export const joinSheet = (cloud, local) => `<div data-stay></div><div class="head"><h2 id="sheet-title">Two heroes found</h2></div><p>Your account already has a hero:</p>${totals(cloud)}<p>This device has another:</p>${totals(local)}<p class="soft">They cannot be combined, because the same coins could be counted twice. Nothing is deleted either way.</p><button class="btn gold wide" data-act="join-yes">Continue with my account</button><button class="btn wide" data-act="join-no">Sign out and stay on this device</button>`;
const CLOUD_SAYS = { saved: 'Everything is saved to your account.', saving: 'Saving to your account…', offline: 'You are offline. Changes are kept on this device and upload when you reconnect.' };

export const settings = (s, saved, hasBackup, cloud) => `${sheetHead('Settings')}${saved ? '' : '<p class="err">This browser is blocking storage, so progress will be lost when you close the page. Copy your save below.</p>'}
<label class="switch"><input type="checkbox" id="calm" ${s.settings.calm ? 'checked' : ''}>Reduce motion</label>
<div class="panel bare"><h3>Account</h3>${cloud ? `<p>Signed in${cloud.username ? ` as <b>@${esc(cloud.username)}</b>` : ''}. ${CLOUD_SAYS[cloud.status]}</p><div class="acts"><button class="btn" data-act="syncnow">Save now</button><button class="btn" data-act="signout">Sign out</button></div>` : `<p class="soft">Sign in to keep this hero on every device. You will be asked before anything moves.</p>${googleButton}`}</div>
<div class="panel bare"><h3>Back up your save</h3><p class="soft">${cloud ? 'Your account keeps your save. You can also keep your own copy.' : 'Progress lives only in this browser. Keep a copy somewhere safe.'}</p><div class="acts"><button class="btn" data-act="export">Download file</button><button class="btn" data-act="copy">Copy as text</button></div></div>
${cloud ? '' : `<div class="panel bare"><h3>Restore a save</h3><label class="f">Choose a save file<input type="file" id="import-file" accept=".json,application/json"></label><label class="f" for="import-text">Or paste save text<textarea id="import-text" spellcheck="false"></textarea></label><p class="err" id="import-err" role="alert"></p><button class="btn" data-act="import">Check this save</button>${hasBackup ? '<button class="btn" data-act="restore">Bring back the save you replaced</button>' : ''}</div>
<button class="btn bad" data-act="reset">Start over</button>`}`;
export const confirmSheet = (title, body, yes, act, extra = '') => `${sheetHead(title)}<p>${body}</p><div class="acts"><button class="btn" data-act="close">Cancel</button><button class="btn gold" data-act="${act}" ${extra}>${yes}</button></div>`;
export const saveSummary = s => `${esc(s.name)}, level ${levelOf(s.xp).level}, with ${plural(s.coins, 'coin')}, ${plural(s.history.length, 'activity', 'activities')} recorded and ${plural(s.purchased.length, 'item')} bought`;
