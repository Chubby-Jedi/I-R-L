// Each screen turns the save into HTML. No screen changes the save.
import { EFFORTS, SCHEDULES, LIMITS } from '../data/config.js';
import { CATEGORIES } from '../data/activities.js';
import { ACHIEVEMENTS, CLASSES } from '../data/progression.js';
import { COSMETICS, SLOTS, RARITIES, LOOKS, BY_ID } from '../data/cosmetics.js';
import { status, summarize, weeklyGoals, levelOf, statOf, titleOf, owns, undoable, todayCoins } from '../core/game.js';
import { dayKey, weekKey, weekDays, clock, duration } from '../core/time.js';
import { hero, scene, CROPS } from '../core/art.js';
import { icon, coin } from '../core/icons.js';
import { esc, plural, sheetHead } from './dom.js';

const pressed = v => `aria-pressed="${!!v}"`;
const bar = (v, max, color, label) => `<div class="bar" style="--c:${color}" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${Math.min(v, max)}"><i style="width:${Math.min(100, v / max * 100)}%"></i></div>`;
const emblem = a => `<span class="emblem" style="--c:${CATEGORIES[a.cat].color}">${icon(a.icon)}</span>`;
export const figure = s => scene(s.equipped.background) + hero(s.look, s.equipped, { label: `${esc(s.name)}, your hero` });

const LIVE = { ready: 0, unpaid: 1, cooldown: 2, done: 3 };
const withStatus = (s, list, now) => list.map(a => ({ a, st: status(s, a, now) }));
export const available = (x, y) => LIVE[x.st.state] - LIVE[y.st.state];

export function row({ a, st }, { edit = false } = {}) {
  const e = EFFORTS[a.effort], off = st.state === 'done' || st.state === 'cooldown';
  const note = edit && st.state === 'ready' ? (a.schedule === 'repeat' ? `${st.today} of ${a.max} today` : SCHEDULES[a.schedule].name) : st.state === 'done' ? (a.schedule === 'once' ? 'Completed' : a.schedule === 'weekly' ? 'Done this week' : `Done at ${clock(st.last.t)}`)
    : st.state === 'cooldown' ? `Ready again in ${duration(st.wait)}`
    : st.state === 'unpaid' ? (st.why === 'limit' ? 'Daily reward limit reached. Still counts in your history.' : 'Coin limit reached today. Still counts in your history.')
    : a.schedule === 'repeat' ? `${a.flavor ? a.flavor + ' · ' : ''}${st.today} of ${a.max} today` : a.flavor || SCHEDULES[a.schedule].name;
  const btn = st.state === 'done' ? `<span class="do done" role="img" aria-label="Completed">${icon('check')}</span>`
    : st.state === 'cooldown' ? `<span class="do wait" role="img" aria-label="On cooldown">${icon('clock')}</span>`
    : `<button class="do" data-act="complete" data-id="${a.id}" aria-label="Complete ${esc(a.name)}">${icon('check')}</button>`;
  const text = `<b>${esc(a.name)}</b><small>${esc(note)}</small>`;
  return `<li class="row ${off ? 'off' : ''}">${emblem(a)}<div class="txt">${text}</div>${st.state === 'ready' ? `<div class="pay"><span>${e.coins} ${coin}<span class="sr"> coins</span></span><small>${e.xp} XP</small></div>` : ''}${edit ? `<button class="iconbtn" data-act="edit" data-id="${a.id}" aria-label="Edit ${esc(a.name)}">${icon('edit')}</button>` : ''}${btn}</li>`;
}

export function topbar(s) {
  const l = levelOf(s.xp);
  return `<div class="badge" title="Level ${l.level}"><svg viewBox="0 0 50 56" aria-hidden="true"><path d="M25 2L47 9V28C47 42 37 50 25 54C13 50 3 42 3 28V9Z" fill="#4a68d8" stroke="#ffc83d" stroke-width="4"/></svg><span class="sr">Level </span><span id="lv">${l.level}</span></div>
  <div class="who"><b>${esc(s.name)}</b><small><span>${esc(titleOf(s))}</span><span class="num" id="xpt" style="white-space:nowrap">${l.into}/${l.need}<span class="xpw"> XP</span></span></small>${bar(l.into, l.need, '#6fb7ff', 'Experience to next level')}</div>
  <span class="gap"></span><div class="purse num">${coin}<span id="coins">${s.coins.toLocaleString()}</span><span class="sr"> coins</span></div>
  <button class="iconbtn" data-act="settings" aria-label="Settings and save data">${icon('gear')}</button>`;
}

function weekPanel(s, now, sum) {
  const today = dayKey(now), days = weekDays(now).map(d => ({ d, k: dayKey(d), n: sum.days.get(dayKey(d))?.deeds ?? 0 })), max = Math.max(4, ...days.map(x => x.n));
  const w = sum.weeks.get(weekKey(now));
  return `<section class="panel"><h2>This week</h2><div class="week">${days.map(x => `<div class="day ${x.n ? '' : 'zero'} ${x.k === today ? 'now' : ''}"><span>${x.n || ''}</span><i style="height:${x.n / max * 70}%"></i><span aria-label="${x.d.toLocaleDateString([], { weekday: 'long' })}, ${plural(x.n, 'activity', 'activities')}">${x.d.toLocaleDateString([], { weekday: 'narrow' })}</span></div>`).join('')}</div>
  <div class="facts"><div><b>${w?.deeds ?? 0}</b>activities</div><div><b>${w?.days.size ?? 0}</b>active days</div><div><b>${w?.coins ?? 0}</b>coins earned</div></div></section>`;
}
const goalsPanel = (s, now, sum) => `<section class="panel"><h2>Weekly goals</h2>${weeklyGoals(s, now, sum).map(g => `<div class="goal"><p><span>${g.name}</span><span>${g.done ? 'Earned' : `+${g.coins} ${coin}`}</span></p>${bar(g.value, g.target, g.done ? 'var(--good)' : 'var(--gold)', g.name)}</div>`).join('')}<p class="soft">Goals are optional and pay out on their own. New ones begin on Monday.</p></section>`;

function deeds(s, list, now) {
  const u = undoable(s, now);
  return `<ul class="list hist" style="gap:0">${list.map(e => `<li><span><b>${esc(e.name)}</b><small>${e.day === dayKey(now) ? clock(e.t) : new Date(e.t).toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + clock(e.t)}${e.bonus ? `, with ${e.bonus} bonus coins` : ''}</small></span><span>${u?.id === e.id ? `<button class="opt" data-act="undo" data-id="${e.id}">Undo</button> ` : ''}${e.coins + e.bonus ? `+${e.coins + e.bonus} ${coin}` : 'Recorded'}</span></li>`).join('')}</ul>`;
}

export function home(s, now) {
  const sum = summarize(s), today = dayKey(now), done = s.history.filter(e => e.day === today).reverse();
  const board = withStatus(s, s.activities.filter(a => a.pinned && (a.schedule !== 'once' || !s.history.some(e => e.aid === a.id && e.day !== today))), now).sort(available);
  const earned = todayCoins(s, now);
  return `<div class="homegrid"><section class="stage" aria-label="Your hero">${figure(s)}<button class="btn gold" data-act="log">${icon('plus')}Log activity</button></section>
  <div class="page"><section class="list"><div class="head"><h1>Today's quests</h1><span class="soft">${done.length ? `${plural(done.length, 'deed')} done` : ''}</span></div>
  ${board.length ? `<ul class="list">${board.map(x => row(x)).join('')}</ul>` : `<div class="panel empty"><p>Your quest board is empty. Pin activities to see them here.</p><a class="btn" href="#activities" style="color:inherit;text-decoration:none">Choose activities</a></div>`}</section>
  <section class="panel"><h2>Accomplished today</h2>${done.length ? deeds(s, done, now) + (earned >= LIMITS.dailyCoins ? `<p class="soft">You reached today's limit of ${LIMITS.dailyCoins} activity coins. A day well spent.</p>` : '') : `<p class="soft">Nothing yet. A glass of water is a fine first deed.</p>`}</section>
  ${weekPanel(s, now, sum)}${goalsPanel(s, now, sum)}</div></div>`;
}

export function activities(s, ui, now) {
  const finished = a => a.schedule === 'once' && s.history.some(e => e.aid === a.id);
  const list = withStatus(s, s.activities.filter(a => ui.cat === 'finished' ? finished(a) : !finished(a) && (ui.cat === 'all' || ui.cat === a.cat)), now);
  const cats = Object.entries(CATEGORIES).filter(([c]) => list.some(x => x.a.cat === c));
  return `<div class="page"><div class="head"><h1>Activities</h1><button class="btn gold" data-act="edit" data-id="">${icon('plus')}New activity</button></div>
  <div class="chips" role="group" aria-label="Filter by category">${[['all', 'All'], ...Object.entries(CATEGORIES).map(([k, c]) => [k, c.name, c.icon]), ['finished', 'Finished goals']].map(([k, n, i]) => `<button class="chip" data-act="cat" data-id="${k}" ${pressed(ui.cat === k)}>${i ? icon(i) : ''}${n}</button>`).join('')}</div>
  ${cats.map(([c, k]) => `<section class="list"><h2>${k.name} <span class="soft" style="font:400 17px Alegreya,sans-serif">trains ${k.stat}</span></h2><ul class="list">${list.filter(x => x.a.cat === c).map(x => row(x, { edit: true })).join('')}</ul></section>`).join('') || '<p class="panel empty">Nothing here yet.</p>'}</div>`;
}

const swatches = (key, name, s) => `<fieldset><legend>${name}</legend><div class="swatches">${LOOKS[key].map((v, i) => `<button class="sw" style="--s:${v}" data-act="look" data-key="${key}" data-id="${v}" ${pressed(s.look[key] === v)} aria-label="${name} ${i + 1}"></button>`).join('')}</div></fieldset>`;
const options = (key, name, s) => `<fieldset><legend>${name}</legend><div class="opts">${LOOKS[key].map(v => `<button class="opt" data-act="look" data-key="${key}" data-id="${v}" ${pressed(s.look[key] === v)}>${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div></fieldset>`;
export const lookEditor = s => swatches('skin', 'Skin tone', s) + swatches('hairColor', 'Hair color', s) + swatches('eyes', 'Eye color', s) + options('face', 'Expression', s) + options('feature', 'Facial feature', s);

function preview(s, c) {
  if (c.slot === 'background') return scene(c.id);
  const eq = { ...s.equipped, back: null, accessory: null, hat: null, [c.slot]: c.id };
  if (c.slot === 'shirt' || c.slot === 'pants') eq.jacket = null;
  return hero(s.look, eq, { view: CROPS[c.slot] });
}
function card(s, c, shop) {
  const own = owns(s, c.id), on = s.equipped[c.slot] === c.id, lv = levelOf(s.xp).level, rar = RARITIES[c.rarity], locked = !own && (c.reward || lv < c.level);
  const how = c.reward?.level ? `Reach level ${c.reward.level} to earn this` : c.reward ? `Earned from "${ACHIEVEMENTS.find(a => a.id === c.reward.achievement).name}"` : `Unlocks at level ${c.level}`;
  const act = own ? (on ? (SLOTS[c.slot].required ? `<button class="btn" disabled>Equipped</button>` : `<button class="btn" data-act="unequip" data-key="${c.slot}">Take off</button>`) : `<button class="btn good" data-act="equip" data-id="${c.id}">Equip</button>`)
    : locked ? `<p class="need">${how}${c.price ? `, ${c.price} coins` : ''}</p>`
    : `<button class="btn ${s.coins >= c.price ? 'gold' : ''}" data-act="${shop ? 'view' : 'view'}" data-id="${c.id}" aria-label="Buy ${esc(c.name)} for ${c.price} coins">${c.price.toLocaleString()} ${coin}</button>`;
  return `<li class="item ${on ? 'on' : ''}" style="--k:${rar.color}"><button class="pic ${locked ? 'locked' : ''}" data-act="view" data-id="${c.id}" aria-label="Try on ${esc(c.name)}">${preview(s, c)}${locked ? icon('lock') : on ? icon('check') : ''}</button><div><div><b>${esc(c.name)}</b><div class="rar">${rar.name}</div></div>${act}</div></li>`;
}

export function avatar(s, ui) {
  const slot = ui.slot, mine = COSMETICS.filter(c => c.slot === slot && owns(s, c.id));
  return `<div class="page"><div class="head"><h1>Avatar</h1><button class="btn" data-act="rename">${icon('edit')}Rename</button></div><div class="two"><section class="stage round" aria-label="Your hero">${figure(s)}</section><div class="list" style="gap:16px">
  <div class="chips" role="group" aria-label="Choose what to change">${[['look', 'Appearance'], ...Object.entries(SLOTS).map(([k, v]) => [k, v.name])].map(([k, n]) => `<button class="chip" data-act="slot" data-id="${k}" ${pressed(slot === k)}>${n}</button>`).join('')}</div>
  ${slot === 'look' ? `<div class="panel" style="gap:20px">${lookEditor(s)}</div>` : mine.length ? `<ul class="items">${mine.map(c => card(s, c)).join('')}</ul>` : `<div class="panel empty"><p>You have nothing for this yet.</p></div>`}
  ${slot === 'look' ? '' : `<button class="btn" data-act="toshop" data-id="${slot}">${icon('shop')}See more ${SLOTS[slot].name.toLowerCase()} in the shop</button>`}</div></div></div>`;
}

export function shop(s, ui) {
  const list = COSMETICS.filter(c => c.rarity !== 'starter' && (ui.shop === 'all' || ui.shop === c.slot) && !(ui.hideOwned && owns(s, c.id)));
  list.sort((a, b) => (a.reward ? 1 : 0) - (b.reward ? 1 : 0) || a.price - b.price);
  return `<div class="page"><div class="head"><h1>Shop</h1><label class="switch"><input type="checkbox" id="hide-owned" ${ui.hideOwned ? 'checked' : ''}>Hide owned</label></div>
  <div class="chips" role="group" aria-label="Filter by type">${[['all', 'Everything'], ...Object.entries(SLOTS).map(([k, v]) => [k, v.name])].map(([k, n]) => `<button class="chip" data-act="shopslot" data-id="${k}" ${pressed(ui.shop === k)}>${n}</button>`).join('')}</div>
  ${list.length ? `<ul class="items">${list.map(c => card(s, c, true)).join('')}</ul>` : '<p class="panel empty">You own everything here.</p>'}</div>`;
}

export function progress(s, ui, now) {
  const sum = summarize(s), l = levelOf(s.xp), got = ACHIEVEMENTS.filter(a => s.achievements[a.id]).length;
  const next = COSMETICS.filter(c => (c.reward?.level ?? c.level) > l.level).sort((a, b) => (a.reward?.level ?? a.level) - (b.reward?.level ?? b.level)), at = next[0] && (next[0].reward?.level ?? next[0].level);
  const reward = a => COSMETICS.find(c => c.reward?.achievement === a.id);
  const u = undoable(s, now);
  return `<div class="page"><div class="head"><h1>Progress</h1></div>
  <section class="panel"><h2>Level ${l.level}</h2>${bar(l.into, l.need, '#6fb7ff', 'Experience to next level')}<p>${l.need - l.into} XP to level ${l.level + 1}. ${at ? `Level ${at} opens ${next.filter(c => (c.reward?.level ?? c.level) === at).map(c => c.name).join(', ')}.` : ''}</p></section>
  <section class="panel"><h2>Your stats</h2><div class="stats">${Object.entries(CATEGORIES).map(([k, c]) => { const t = statOf(s.catXp[k]); return `<div class="stat">${emblem({ cat: k, icon: c.icon })}<div><p>${c.stat} ${t.level}<span>${c.name}</span></p>${bar(t.into, t.need, c.color, `${c.stat} progress`)}</div></div>`; }).join('')}</div>
  <label class="f">Title<small>Your two strongest stats earn new titles. Every title you earn is yours to keep.</small><select id="title-pick"><option value="">Newest earned (${CLASSES[s.titles.at(-1)]})</option>${s.titles.map(t => `<option value="${t}" ${s.title === t ? 'selected' : ''}>${CLASSES[t]}</option>`).join('')}</select></label></section>
  <div class="two" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))">${weekPanel(s, now, sum)}${goalsPanel(s, now, sum)}</div>
  <section class="panel"><h2>Personal records</h2><div class="facts"><div><b>${sum.deeds.toLocaleString()}</b>activities in all</div><div><b>${sum.activeDays}</b>active days in all</div><div><b>${sum.bestDay}</b>most in a day</div><div><b>${sum.bestWeek}</b>most in a week</div><div><b>${sum.bestWeekDays}</b>most active days in a week</div><div><b>${sum.bestDayCoins}</b>most coins in a day</div></div><p class="soft">Days off cost you nothing. These only ever go up.</p></section>
  <section class="panel"><h2>Achievements <span class="soft">${got} of ${ACHIEVEMENTS.length}</span></h2><div class="ach">${[...ACHIEVEMENTS].sort((a, b) => !!s.achievements[b.id] - !!s.achievements[a.id]).map(a => { const has = s.achievements[a.id], v = Math.min(a.value(sum), a.target), r = reward(a); return `<div class="${has ? '' : 'no'}"><span class="medal">${icon(has ? 'trophy' : 'lock')}</span><div style="flex:1"><b>${a.name}</b><small>${a.text}${has ? '' : `, ${v} of ${a.target}`}</small><small>${r ? `Reward: ${r.name}` : `Reward: ${a.coins} coins`}</small></div></div>`; }).join('')}</div></section>
  <section class="panel"><h2>History</h2>${s.history.length ? deeds(s, s.history.slice(-ui.history).reverse(), now) : '<p class="soft">Your first deed will be written here.</p>'}${s.history.length > ui.history ? `<button class="btn" data-act="more">Show more</button>` : ''}</section></div>`;
}

// ---- dialogs
export function logSheet(s, q, now) {
  const m = q.trim().toLowerCase(), list = withStatus(s, s.activities.filter(a => (a.name + ' ' + CATEGORIES[a.cat].name).toLowerCase().includes(m) && !(a.schedule === 'once' && s.history.some(e => e.aid === a.id))), now).sort(available);
  return list.length ? `<ul class="list">${list.map(x => row(x)).join('')}</ul>` : `<p class="empty">No activity matches that. Create it below.</p>`;
}
export const logFrame = (s, now) => `${sheetHead('What did you do?')}<label class="sr" for="log-q">Search activities</label><input type="search" id="log-q" placeholder="Search activities" autocomplete="off"><div id="log-list">${logSheet(s, '', now)}</div><button class="btn wide" data-act="edit" data-id="">${icon('plus')}New activity</button>`;

export function editor(d, isNew) {
  const e = EFFORTS[d.effort], pick = (name, map, cur) => `<div class="opts">${Object.entries(map).map(([k, v]) => `<button type="button" class="opt" data-act="draft" data-key="${name}" data-id="${k}" ${pressed(cur === k)}>${v.name}</button>`).join('')}</div>`;
  return `${sheetHead(isNew ? 'New activity' : 'Edit activity')}<form id="edit-form" novalidate class="dlg" style="padding:0">
  <label class="f">Name<input type="text" id="ed-name" maxlength="${LIMITS.nameLength}" value="${esc(d.name)}" autocomplete="off" placeholder="Water the plants"></label>
  <fieldset><legend>Category</legend>${pick('cat', CATEGORIES, d.cat)}</fieldset>
  <fieldset><legend>Effort</legend>${pick('effort', EFFORTS, d.effort)}<p class="soft">${e.hint}. Pays <b style="color:var(--ink)">${e.coins} ${coin} and ${e.xp} XP</b>.</p></fieldset>
  ${d.effort === 'grand' ? '' : `<fieldset><legend>How often</legend>${pick('schedule', SCHEDULES, d.schedule)}<p class="soft">${SCHEDULES[d.schedule].hint}.</p></fieldset>`}
  ${d.schedule === 'repeat' && d.effort !== 'grand' ? `<div class="stats" style="grid-template-columns:1fr 1fr"><label class="f">Cooldown (minutes)<input type="number" id="ed-cool" inputmode="numeric" min="${LIMITS.minCooldown}" max="${LIMITS.maxCooldown}" value="${d.cooldown}"></label><label class="f">Rewards per day<input type="number" id="ed-max" inputmode="numeric" min="1" max="${LIMITS.maxPerDay}" value="${d.max}"></label></div>` : ''}
  <fieldset><legend>Icon</legend><div class="icons">${d.icons.map(i => `<button type="button" data-act="draft" data-key="icon" data-id="${i}" ${pressed(d.icon === i)} aria-label="${i}">${icon(i)}</button>`).join('')}</div></fieldset>
  <label class="switch"><input type="checkbox" id="ed-pin" ${d.pinned ? 'checked' : ''}>Pin to today's quests</label>
  <p class="err" id="ed-err" role="alert"></p>
  <div class="acts">${isNew ? '' : `<button type="button" class="btn bad" data-act="delete" data-id="${d.id}">Delete</button>`}<button class="btn gold">${isNew ? 'Create activity' : 'Save changes'}</button></div></form>`;
}

export function itemSheet(s, id) {
  const c = BY_ID[id], own = owns(s, id), lv = levelOf(s.xp).level, on = s.equipped[c.slot] === id, r = RARITIES[c.rarity];
  const eq = { ...s.equipped, [c.slot]: id }, short = c.price - s.coins;
  const act = own ? (on ? '<button class="btn" data-act="close">Equipped</button>' : `<button class="btn good" data-act="equip" data-id="${id}">Equip</button>`)
    : c.reward ? `<p>${c.reward.level ? `Reach level ${c.reward.level} to earn this. It is never sold.` : `Earn the achievement "${ACHIEVEMENTS.find(a => a.id === c.reward.achievement).name}": ${ACHIEVEMENTS.find(a => a.id === c.reward.achievement).text.toLowerCase()}. It is never sold.`}</p>`
    : lv < c.level ? `<p>Reach level ${c.level} to buy this for ${c.price.toLocaleString()} coins. You are level ${lv}.</p>`
    : short > 0 ? `<p>You need ${plural(short, 'more coin', 'more coins')}.</p><button class="btn wide" disabled>${c.price.toLocaleString()} ${coin}</button>`
    : `<button class="btn gold wide" data-act="buy" data-id="${id}">Buy for ${c.price.toLocaleString()} ${coin}</button>`;
  return `${sheetHead(c.name)}<div class="preview" style="height:min(46vh,380px)">${scene(eq.background)}${hero(s.look, eq, { label: `Your hero wearing ${esc(c.name)}` })}</div><p class="rar" style="--k:${r.color}">${r.name} · ${SLOTS[c.slot].name}</p>${act}`;
}

export const welcome = s => `<div data-stay></div><div class="preview">${figure(s)}</div><div><h1 id="sheet-title">Every hero starts somewhere</h1><p class="soft" style="margin-top:8px">Do something good in real life, check it off here, and earn coins and XP for your hero.</p></div>
<label class="f">Your name<input type="text" id="hero-name" maxlength="${LIMITS.playerNameLength}" value="${s.name === 'Hero' ? '' : esc(s.name)}" placeholder="Hero" autocomplete="off"></label>
<fieldset><legend>Hair</legend><div class="opts">${COSMETICS.filter(c => c.slot === 'hair' && c.rarity === 'starter').map(c => `<button class="opt" data-act="equip" data-stay-open data-id="${c.id}" ${pressed(s.equipped.hair === c.id)}>${c.name}</button>`).join('')}</div></fieldset>${lookEditor(s)}
<button class="btn gold wide" data-act="begin">Begin the journey</button>`;

export function levelSheet(s, level) {
  const news = COSMETICS.filter(c => (c.reward?.level ?? c.level) === level);
  return `<div class="levelup dlg" style="padding:0"><div class="preview">${figure(s)}</div><p class="big" id="sheet-title">Level ${level}</p><p>Your real life made ${esc(s.name)} stronger.</p>${news.length ? `<ul>${news.map(c => `<li><b>${c.name}</b> ${c.reward ? 'is yours to wear' : 'is now in the shop'}</li>`).join('')}</ul>` : ''}<button class="btn gold" data-act="close">Onward</button></div>`;
}
export const settings = (s, saved, hasBackup) => `${sheetHead('Settings')}${saved ? '' : '<p class="err">This browser is blocking storage, so progress will be lost when you close the page. Copy your save below.</p>'}
<label class="switch"><input type="checkbox" id="calm" ${s.settings.calm ? 'checked' : ''}>Reduce motion</label>
<div class="panel" style="padding:0"><h3>Back up your save</h3><p class="soft">Progress lives only in this browser. Keep a copy somewhere safe.</p><div class="acts"><button class="btn" data-act="export">Download file</button><button class="btn" data-act="copy">Copy as text</button></div></div>
<div class="panel" style="padding:0"><h3>Restore a save</h3><label class="f">Choose a save file<input type="file" id="import-file" accept=".json,application/json"></label><label class="f" for="import-text">Or paste save text<textarea id="import-text" spellcheck="false"></textarea></label><p class="err" id="import-err" role="alert"></p><button class="btn" data-act="import">Check this save</button>${hasBackup ? '<button class="btn" data-act="restore">Bring back the save you replaced</button>' : ''}</div>
<button class="btn bad" data-act="reset">Start over</button>`;
export const confirmSheet = (title, body, yes, act, extra = '') => `${sheetHead(title)}<p>${body}</p><div class="acts"><button class="btn" data-act="close">Cancel</button><button class="btn gold" data-act="${act}" ${extra}>${yes}</button></div>`;
export const saveSummary = s => `${esc(s.name)}, level ${levelOf(s.xp).level}, with ${plural(s.coins, 'coin')}, ${plural(s.history.length, 'activity', 'activities')} recorded and ${plural(s.purchased.length, 'item')} bought`;
