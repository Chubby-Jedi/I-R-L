// Wires the page together: routing, clicks, and what happens after each action.
import { SAVE_KEY, OLD_SAVE_KEY, LIMITS } from '../data/config.js';
import { CATEGORIES } from '../data/activities.js';
import { CATALOG_BY_ID } from '../data/catalog.js';
import { COSMETICS, BY_ID } from '../data/cosmetics.js';
import { JOURNEY } from '../data/journeys.js';
import { TRAITS, PRESETS, DEFAULT_LOOK, allows, cleanLook, keep, reroll } from '../data/character.js';
import { cloudReady, currentUser, lastAccount, openAccount, retireGuest, signIn, call } from '../cloud/account.js';
import { createLiveSocial } from '../social/live.js';
import { createStore, cleanActivity, parseSave, newSave, resetCharacter } from '../core/save.js';
import * as game from '../core/game.js';
import * as quests from '../core/quests.js';
import { featureWish, goalOf, saveFor, settleWishes, toggleWish } from '../core/wishes.js';
import * as tiers from '../core/tiers.js';
import { GOODS } from '../data/goods.js';
import { SETS } from '../data/sets.js';
import { PATH, TIER } from '../data/paths.js';
import { claim, journeyStatus } from '../core/journey.js';
import { icon, ACTIVITY_ICONS } from '../core/icons.js';
import { dayKey } from '../core/time.js';
import * as view from './screens.js';
import * as fel from './fellowship.js';
import { createDemoSocial } from '../social/demo.js';
import { shares } from '../social/privacy.js';
import { praise } from '../data/praise.js';
import { heroFeels, petFeels, startHeroes, swingHeld, warm } from './heroes.js';
import { setGraphics } from './graphics.js';
import { archiveActivity, deleteActivity, sameRule, saveActivity } from '../core/custom.js';
import { PLAN } from './weekly.js';
import { startAmbience } from './ambience.js';
import { startEven } from './even.js';
import { coinSources, won } from './parts.js';
import { SPENDS, aimedAt, afterPress, did, hold, isPressed, pressDone, sameSpot, settled, stray, tookMoves } from './steady.js';
import { boughtParty, party, partyLine } from './party.js';
import { boost, boostState } from '../core/boost.js';
import { hornsKeep, hornsOf, isHex, partsOf, setColors, setHornColor } from '../core/colors.js';
import { dressingActions } from './dressing.js';
import { progressActions } from './progress.js';
import { petActions } from './pets.js';
import { journalActions } from './journal.js';
import { dueList, setDue } from '../core/journal.js';
import { strongholdActions } from './stronghold.js';
import { liveIn } from '../core/stronghold.js';
import { askSheet } from './challenges.js';
import { boostSheet } from './boost.js';
import { colorControls, colorName, colorSheet, colorStage, newDye } from './colors.js';
import { KINDS, deviceType, feedbackSheet, feedbackText, reviewSheet, shrink } from './feedback.js';
import { inviteLink, inviteText } from './invite.js';
import { APP_VERSION, FEEDBACK, REFERRAL } from '../data/config.js';
import { $, esc, openSheet, closeSheet, sheetOpen, scroller, toast, coinBurst, flourish, xpTrail, placeToasts, stampCheck, dropToasts } from './dom.js';
import { patch } from './patch.js';
import { startRoomLife } from './roomlife.js';
import { keepFiles } from './keepfiles.js';

let storage;
try { storage = window.localStorage; storage.getItem(SAVE_KEY); } catch { storage = { getItem() { throw 0; }, setItem() { throw 0; } }; }
// A guest's save lives on this device. A signed-in player's store is the account's copy, kept in step by cloud/account.js.
let guest = createStore(storage), store = guest, account = null;
const demo = createDemoSocial(storage), live = createLiveSocial(call); let social = demo;
const freshUi = () => ({ cat: 'home', logCat: '', slot: 'hat', free: { cat: 'home', effort: 'easy', picked: false, sure: '' }, make: null, shop: 'all', rarity: 'all', tryOn: '', shopQ: '', afford: false, road: '', pathCat: 'health', homeTab: 'daily', group: '', invite: null, challenges: null, crew: [], shopMax: 48, actQ: '', actMax: 20, logMax: 20, history: 20, doneOpen: false, week: '', fel: 'feed', query: '', results: [] });
const ui = freshUi();
let fellows = null; // latest social snapshot
// Four places and one button. Every screen lives in one of the places, one tap below it.
const PLACES = [['home', 'Home', 'home', []], ['quests', 'Quests', 'scroll', [['activities', 'Activities'], ['journal', 'Journal'], ['paths', 'Paths']]],
  ['hero', 'Hero', 'helm', [['avatar', 'Avatar'], ['shop', 'Shop'], ['dressing', 'Dressing Room'], ['sets', 'Sets'], ['collections', 'Collections'], ['progress', 'Progress']]],
  ['realm', 'Realm', 'castle', [['stronghold', 'Stronghold'], ['fellowship', 'Fellowship']]]];
const placeOf = t => PLACES.find(p => p[3].some(x => x[0] === t)) ?? PLACES[0], lastIn = {}; // each place opens on the screen last used there
const ROUTES = ['home', 'journey', ...PLACES.flatMap(p => p[3].map(x => x[0]))];
const tab = () => ROUTES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
let draft = null, pending = null, shown = { coins: store.state.coins }, today = dayKey(Date.now());

const landing = () => !account && !store.state.onboarded && !ui.local && !lastAccount(storage);
let navShown = '';
// Everything that redraws on its own, such as the clock, the cloud or another tab, waits until no button is being pressed.
function catchUp() { if (tab() === 'fellowship' || !typing()) render(); if (sheetOpen()) refreshLog(); }
let shownTab = '';
// On a phone the list below comes into view once the taps stop. Scrolling at once pulled the next button away from under the finger.
let bringing = 0; const bring = sel => { clearTimeout(bringing); if (innerWidth < 900) bringing = setTimeout(() => { if (isPressed()) return bring(sel); $(sel)?.scrollIntoView({ block: 'start', behavior: store.state.settings.calm ? 'auto' : 'smooth' }); }, 420); };
function render() {
  if (isPressed()) return afterPress(catchUp);
  const s = store.state, now = Date.now(), t = tab(), f = document.activeElement, main = $('#main');
  const inMain = main.contains(f), key = inMain && f.dataset.act ? `[data-act="${f.dataset.act}"][data-id="${CSS.escape(f.dataset.id ?? '')}"]${f.dataset.key ? `[data-key="${f.dataset.key}"]` : ''}` : inMain && f.id ? `#${f.id}` : null;
  document.body.dataset.tab = landing() ? 'landing' : t;
  document.documentElement.classList.toggle('calm', s.settings.calm);
  if (landing()) { if (!$('.landing', main)) main.innerHTML = view.landing(cloudReady(), !!invitedBy()); $('#nav').innerHTML = $('#top').innerHTML = navShown = ''; return; }
  const slid = $('.subnav')?.scrollLeft ?? 0;
  if (shownTab !== t) { shownTab = t; main.classList.remove('fresh'); requestAnimationFrame(() => main.classList.add('fresh')); setTimeout(() => main.classList.remove('fresh'), 260); } // a new screen comes in softly, a redraw does not
  const here = placeOf(t), kids = here[3]; if (kids.length) lastIn[here[0]] = t;
  const waiting = fellows?.incoming.length ? `<i class="dot ${fellows.demo ? 'demo' : ''}">${fellows.incoming.length}${fellows.demo ? ' demo' : ''}<span class="sr"> friend requests</span></i>` : '', due = view.dueCount(s, now), news = { quests: due ? `<i class="dot">${due}<span class="sr"> due</span></i>` : '', realm: waiting };
  // The row of screens is part of the page from the start. Added afterwards, it made the browser scroll by its height and quick taps missed.
  const row0 = kids.length && !ui.make ? `<nav class="subnav" aria-label="${here[1]}">${kids.map(([id, n]) => `<a href="#${id}" ${id === t ? 'aria-current="page"' : ''}>${n}${id === 'fellowship' ? waiting : ''}</a>`).join('')}</nav>` : '';
  if (main.dataset.screen !== t) { main.replaceChildren(); main.dataset.screen = t; }
  patch(main, row0 + (t === 'fellowship' ? fel.fellowship(s, ui, now, fellows, account?.username, { guest: !account, error: ui.inviteError, button: view.googleButton }) : view[t](...(t === 'home' ? [s, now, !!account, ui] : ['avatar', 'shop', 'collections', 'stronghold', 'dressing', 'sets'].includes(t) ? [s, ui] : [s, ui, now]))));
  if (inMain) ((key && $(key, main)) || main).focus({ preventScroll: true });
  const nav = `<div class="brand">I-R-L<small>Level up your real life.</small></div>` + PLACES.map(([id, n, i, kids]) => `<a href="#${lastIn[id] ?? kids[0]?.[0] ?? id}" data-place="${id}" ${id === here[0] ? 'aria-current="page"' : ''}>${icon(i)}<span>${n}</span>${news[id] ?? ''}</a>`).join('') + `<button class="btn gold checkin" data-act="log">${icon('plus')}<span>Check In</span></button>` + view.sideArt;
  if (nav !== navShown) $('#nav').innerHTML = navShown = nav; // left alone when nothing changed, so an open dialog can hand focus back to its button
  const row = $('.subnav', main), on = row && $('[aria-current]', row); if (on) { row.scrollLeft = slid; const l = on.offsetLeft - 16, r = on.offsetLeft + on.offsetWidth + 40; if (l < row.scrollLeft) row.scrollLeft = l; else if (r > row.scrollLeft + row.clientWidth) row.scrollLeft = r - row.clientWidth; }
  drawTop(); placeToasts();
}
const replay = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }; // plays an animation from its start
function drawTop() {
  const s = store.state, old = $('#top .bar i')?.style.width;
  patch($('#top'), view.topbar(s, account?.status));
  const fill = $('#top .bar i'), goal = fill.style.width;
  if (old && old !== goal) { replay(fill.parentElement, 'surge'); fill.style.width = parseFloat(old) > parseFloat(goal) ? '0%' : old; fill.offsetWidth; fill.style.width = goal; }
  // The number is always the real balance. Only the purse around it celebrates.
  if (shown.coins !== s.coins) { if (s.coins > shown.coins) replay($('.purse'), 'bump'); shown.coins = s.coins; }
}
const warnIfUnsaved = () => { if (!store.saved) toast('Progress is not being saved', 'This browser is blocking or out of storage.'); };
// Runs a rule against the save, shows any error, redraws.
function act(fn, quiet = false) {
  let granted = [];
  const r = store.change(s => { const r = fn(s); if (r?.ok !== false) granted = settleWishes(s, Date.now()); return r; });
  if (r?.ok !== false) account?.soon();
  render();
  if (r?.ok === false) toast(r.error); else warnIfUnsaved();
  const wish = granted.length && `${granted.map(id => goalOf(id).name).join(', ')} ${granted.length > 1 ? 'are' : 'is'} yours`;
  if (wish && quiet) r.wish = wish; else if (wish) toast('Wish granted', wish + '.', null, 5000, '', 'win');
  return r;
}

// `what` is an activity id or a free check-in. The rules make sure one deed pays once.
// `on` names the paths whose own card was pressed.
function finish(what, from, again = false, on = []) {
  const inSheet = sheetOpen(), find = s => typeof what === 'string' ? game.findActivity(s, what) ?? game.recentFree(s, 20).find(a => a.id === what) : what;
  const cat = find(store.state)?.cat, was = cat && game.statOf(store.state.catXp[cat]);
  settleSoon();
  const r = act(s => { const a = find(s); return game.complete(s, a ?? what, Date.now(), { shared: !!a && shares(s, a), again, on }); }, true);
  if (!r.ok) { if (inSheet) refreshLog(); return false; }
  if (inSheet) refreshLog();
  const { entry } = r, total = entry.coins + entry.bonus, climbed = cat => r.tiers.reduce((n, t) => n + (!cat || t.path.cat === cat ? t.prize : 0), 0), gained = entry.xp + climbed(), trained = entry.xp + climbed(entry.cat), c = CATEGORIES[entry.cat], stat = game.statOf(store.state.catXp[entry.cat]);
  stampCheck(from, c.color); flourish(from, entry.cat, c.color); if (gained) xpTrail(from);
  if (gained) coinBurst(from, total, r.tiers.length ? [] : [[`+${trained} ${c.stat}`, c.color], [`+${gained} XP`, '#9fd0ff']]);
  for (const el of document.querySelectorAll(`[data-row="${CSS.escape(entry.aid)}"]`)) replay(el, 'just');
  const start = r.statUp ? 0 : was.into / was.need * 100, end = stat.into / stat.need * 100;
  const meter = gained ? `<span class="meter"><span>${c.stat} ${stat.level}</span><span class="bar" style="--c:${c.color};--from:${start}%"><i class="grow-in" style="width:${end}%"></i></span></span>` : '';
  dropToasts(d => d.kind.startsWith('deed')); // only the latest deed can be undone, so older Undo buttons go
  const paid = gained ? [`${gained} hero XP`, `${trained} ${c.stat} XP`] : [], from2 = entry.bonus ? ` (${coinSources(entry)})` : '';
  const milestone = view.isMilestone(r), fresh = r.levelUp ? view.shopNews(store.state, r.levelUp) : [], pay = total || paid.length ? `+${[...(total ? [`${total} coins${from2}`] : []), ...paid].join(', +')}` : c.praise;
  // Everything one deed brought goes on one card: the biggest news on top, then the pay, then the rest.
  const lines = [...(r.wish ? [`Wish granted: ${r.wish}`] : []), ...(r.levelUp && !milestone ? [fresh.length ? `New in the shop: ${fresh.slice(0, 2).map(x => x.name).join(', ')}${fresh.length > 2 ? ' and more' : ''}` : 'Stronger than this morning'] : []),
    ...r.steps.filter(t => !r.tiers.some(x => x.key === t.key)).map(t => { const x = tiers.pathState(store.state, PATH[t.key.split('.')[0]], entry); return `${x.p.name}: ${x.value} of ${t.need} toward tier ${t.n}`; }),
    ...(r.short ? [`${c.name} is full for today: ${c.dailyCoins} of ${c.dailyCoins} coins. You can still log more`] : []), ...(r.statUp ? [`${c.stat} rose to ${r.statUp}`] : []), ...r.ach.map(a => `Achievement: ${won(a)}`), ...r.goals.map(g => `Goal met: ${g.name}, +${g.coins} coins`), ...(r.goods.length ? [`Earned: ${r.goods.map(c => c.name).join(', ')}`] : [])];
  const [lead, said] = milestone ? partyLine(r, store.state) : [r.levelUp ? `Level ${r.levelUp}!` : gained ? praise(entry.cat, store.state.history.length) : 'Written in your history', ''], known = lines.filter(l => !milestone || !l.startsWith(lead) && !said.includes(l));
  const celebrate = { label: 'Celebrate', icon: 'star', keep: true, run: () => { if (store.state.history.some(e => e.id === entry.id)) openSheet(view.celebrate(store.state, r)); } }, boostable = !['easy', 'quick'].includes(entry.effort) && boostState(store.state, entry, Date.now()) === 'ready';
  if (milestone) ui.party = r; const may = offersFor(entry.id);
  toast(lead, pay, [...(milestone ? [celebrate] : []), ...(may.length ? [{ label: 'Count for a path?', icon: 'peak', keep: true, run: () => { const list = offersFor(entry.id); if (list.length) openSheet(view.creditSheet(store.state, list)); } }] : []), ...(boostable ? [{ label: 'Went all out?', icon: 'star', run: () => openBoost(entry.id) }] : []), { label: 'Undo', icon: 'undo', run: () => undo(entry.id) }], milestone ? 14000 : known.length ? 9000 : 6000, meter, milestone || r.levelUp || r.ach.length ? 'deed win' : 'deed', entry.id, said ? [said, ...known] : known);
  { const joy = milestone || r.levelUp || r.ach.length || r.tiers.length ? 'party' : 'cheer'; petFeels(joy); heroFeels(joy); }
  if (r.tiers.length) view.tierUp(store.state, r.tiers);
  party(r, entry); // light and sound for the eyes only: it lies over the page and never takes a tap
  return true;
}
// Paths that could take a deed as today's step, once the player says it met the tier.
const offersFor = id => tiers.creditOffers(store.state, dayKey(Date.now()), id).filter(o => !view.declined.has(`${id}|${o.p.id}`));
function settleCredit(entryId, pathId, from) {
  const r = act(s => game.creditPath(s, entryId, pathId, Date.now()), true); if (!r.ok) return false;
  const p = PATH[pathId], c = CATEGORIES[p.cat], t = r.tiers[0], now = tiers.pathState(store.state, p, r.entry); stampCheck(from, c.color); if (t) xpTrail(from);
  toast(t ? `Tier ${t.n} of ${p.name} finished` : 'Step counted', t ? `+${r.coins} coins, +${t.prize} ${c.stat} XP` : `${p.name}: ${now.value} of ${now.tier.need} toward tier ${now.tier.n}`, null, 6000, '', t ? 'win' : '', '', [...(r.wish ? [`Wish granted: ${r.wish}`] : []), ...(r.levelUp ? [`Level ${r.levelUp}!`] : []), ...r.ach.map(a => `Achievement: ${won(a)}`), ...(r.goods.length ? [`Earned: ${r.goods.map(c => c.name).join(', ')}`] : [])]);
  const joy = t ? 'party' : 'cheer'; petFeels(joy); heroFeels(joy); if (t) view.tierUp(store.state, r.tiers); return true;
}
function undo(id) {
  settleSoon();
  const r = act(s => game.undo(s, id, Date.now()));
  if (r.ok) {
    dropToasts(d => d.deed === id); $('#fx').replaceChildren(); // nothing keeps announcing what no longer happened
    if ($('#sheet .levelup') && ui.party?.entry?.id === id) closeSheet();
  }
  if (sheetOpen()) refreshLog();
  if (r.ok) { const { name } = r.entry, coins = game.coinsOf(r.entry), xp = r.entry.xp + (r.entry.boost?.xp ?? 0) + r.entry.tiers.reduce((n, k) => n + TIER[k].prize, 0); toast('Undone', `${name} is back on your list.${xp || coins ? ` Its ${coins} coins and ${xp} XP were returned.` : ''}`, null, 5000); }
}
// Lists keep their order while someone is tapping, then settle once the taps stop and the pointer has left the rows.
let settling = 0;
function settleSoon() { hold(true); clearTimeout(settling); settling = setTimeout(letGo, 2500); }
function letGo() {
  if (isPressed() || (matchMedia('(hover: hover)').matches && $('.row:hover'))) { settling = setTimeout(letGo, 700); return; }
  const at = () => new Map([...document.querySelectorAll('[data-row]')].map(r => [r.dataset.row, Math.round(r.getBoundingClientRect().top)])), was = at();
  hold(false); tookMoves(); if (tab() !== 'fellowship' && !typing()) render(); if (sheetOpen()) refreshLog();
  if (tookMoves()) settled([...at()].filter(([id, y]) => was.has(id) && Math.abs(was.get(id) - y) > 8).map(([id]) => id));
}
const typing = () => $('#main').contains(document.activeElement) && document.activeElement.matches('input,textarea');
function refreshLog() {
  if (!$('#log-list')) return; if (isPressed()) return afterPress(catchUp);
  const q = $('#log-q').value, now = Date.now();
  if (!ui.free.picked) ui.free.cat = (CATEGORIES[ui.logCat] && ui.logCat) || game.guessCategory(store.state, q) || 'home';
  patch($('#log-list'), view.logList(store.state, q, ui.logCat, now, ui.logMax));
  $('#log-free').innerHTML = view.logFree(store.state, q, ui.free, now);
  $('#log-private').innerHTML = view.logPrivate(store.state, !!account);
}
const refreshActs = () => { const box = $('#act-list'); if (box) patch(box, view.actList(store.state, ui, Date.now())); };
// Changes a quest setting while its sheet stays open.
function retune(fn, d) { act(fn); const y = scroller().scrollTop; openSheet(view.questSheet(store.state)); scroller().scrollTop = y; $(`#sheet [data-act="${d.act}"][data-id="${d.id}"]${d.key ? `[data-key="${d.key}"]` : ''}`)?.focus({ preventScroll: true }); }
function repath(fn, d) { act(fn); const y = scroller().scrollTop; openSheet(view.pathSheet(store.state, d.id, Date.now())); scroller().scrollTop = y; ($(`#sheet [data-act="${d.act}"]${d.key ? `[data-key="${d.key}"]` : ''}:not(:disabled)`) ?? $('#sheet .stepper button:not(:disabled)'))?.focus({ preventScroll: true }); }
const pickFree = (d, key) => { ui.free[key] = d.id; if (key === 'cat') ui.free.picked = true; const y = scroller().scrollTop; refreshLog(); scroller().scrollTop = y; $(`#log-free [data-act="${d.act}"][data-id="${d.id}"]`)?.focus({ preventScroll: true }); };
function logFreely(rect) {
  const q = $('#log-q').value; if (q.trim().length < 2) return;
  const { activity } = game.freeActivity(store.state, q, ui.free.cat, ui.free.effort);
  if (!finish(activity, rect, true)) return;
  $('#log-q').value = ''; ui.free.picked = false; ui.free.effort = 'easy'; ui.free.sure = ''; refreshLog(); scroller().scrollTop = 0;
}
// ---- character creator. The draft is only written to the save by Save or Begin.
const newDraft = s => ({ look: { ...s.look }, colors: structuredClone(s.colors), wear: { ...s.equipped }, section: 'race', parts: {}, bare: true, locks: {}, pets: s.pets });
function redrawMaker(d) {
  if ($('#hero-name')) {
    const y = scroller().scrollTop;
    patch($('#sheet .preview'), view.makerStage(ui.make)); patch($('#maker'), view.makerControls(ui.make));
    scroller().scrollTop = y;
    if (d) $(`#maker [data-act="${d.act}"][data-id="${CSS.escape(d.id)}"]${d.key ? `[data-key="${d.key}"]` : ''}`)?.focus({ preventScroll: true });
  } else render();
  // The row of parts can be wider than a phone: keep the chosen one in view.
  const on = $('#maker .parts [aria-pressed=true]'); if (on) on.parentElement.scrollLeft = on.offsetLeft - (on.parentElement.clientWidth - on.offsetWidth) / 2;
}
// A race or a roll that brings its own horn color replaces an older one.
function newLook(look) { const m = ui.make, was = m.look.hornColor; m.look = { ...look }; if (look.hornColor !== was && !hornsKeep(look)) setHornColor(m, look.hornColor); }
function rollMaker(section) {
  const m = ui.make, free = slot => COSMETICS.filter(c => c.slot === slot && c.rarity === 'starter');
  if (section !== 'wear') newLook(reroll(m.look, { section, locks: m.locks }));
  // Randomize all never swaps out something you earned. Only the clothes tab does that.
  if (!section || section === 'wear') for (const slot of ['shirt', 'pants', 'shoes']) { const list = free(slot); if (!m.locks[slot] && (section || list.some(c => c.id === m.wear[slot]))) m.wear = { ...m.wear, [slot]: list[Math.floor(Math.random() * list.length)].id }; }
}
function commitDraft(s) { s.look = cleanLook(ui.make.look); const horns = hornsOf(s.look), tint = ui.make.colors[horns]; if (horns && tint) s.colors[horns] = [...tint]; else if (horns) delete s.colors[horns]; // only the horns that were kept, not every pair tried on
  for (const slot of ['shirt', 'pants', 'shoes']) if (ui.make.wear[slot] !== s.equipped[slot]) { const r = game.equip(s, slot, ui.make.wear[slot]); if (!r.ok) return r; } }
const openBoost = id => { const e = store.state.history.find(x => x.id === id); if (e && boostState(store.state, e, Date.now()) === 'ready') openSheet(boostSheet(store.state, e)); };
// ---- item colors. The draft lives in ui.dye and is only written to the save by Save.
function redrawDye(d) { const y = scroller().scrollTop; patch($('#dye-stage'), colorStage(store.state, ui.dye)); patch($('#dye-controls'), colorControls(ui.dye)); scroller().scrollTop = y; if (d) $(`#dye-controls [data-act="${d.act}"][data-id="${d.id}"]`)?.focus({ preventScroll: true }); }
const redrawFeedback = () => { ui.feedback.text = $('#fb-text')?.value ?? ui.feedback.text; const y = scroller().scrollTop; openSheet(feedbackSheet(ui.feedback, !!account)); scroller().scrollTop = y; };
const openWelcome = () => { ui.make = newDraft(store.state); openSheet(view.welcome(store.state, ui.make, store.state.name === 'Hero' ? '' : store.state.name)); };
function saveOutfitForm(form) {
  const id = form.dataset.id || null, name = $('#outfit-name').value, keep = id && !$('#outfit-replace').checked;
  const r = store.change(s => { const old = s.outfits.find(o => o.id === id), worn = old && { ...old.equipped }, x = game.saveOutfit(s, name, id); if (x.ok && keep && old) old.equipped = worn; return x; }); if (r.ok) account?.soon();
  if (!r.ok) { $('#outfit-err').textContent = r.error; $('#outfit-name').focus(); return; }
  closeSheet(); render(); toast('Outfit saved', name.trim(), null, 3000); warnIfUnsaved();
}
// Social calls are async so a live service can take the demo's place.
async function loadChallenges() { try { ui.challenges = await social.challenges(store.state); } catch { ui.challenges = null; } }
// Every change to a challenge answers with how things stand now.
async function challenge(work, done = '') {
  if (ui.busy) return; ui.busy = true;
  try { const r = await work; if (r.error) toast(r.error); else if (done) toast(done, '', null, 2500); await loadChallenges(); } catch (e) { toast('That did not work', e?.message?.startsWith('A group') ? e.message : 'Check your connection and try again.'); } finally { ui.busy = false; }
  if (tab() === 'fellowship') render();
}
async function sync(work) {
  try { await work; fellows = await social.snapshot(); if (ui.fel === 'together' || account) await loadChallenges(); if (ui.query) ui.results = await social.search(ui.query); }
  catch { toast('Fellowship is out of reach', 'Your own progress is safe.'); return; }
  render();
}
const someone = id => [...(fellows ? [...fellows.friends, ...fellows.incoming, ...fellows.sent, ...fellows.blocked] : []), ...ui.results].find(p => p.id === id);

// Any activity on screen, also a one-off deed that was never kept.
const anyActivity = (s, id) => game.findActivity(s, id) ?? game.recentFree(s, 20).find(a => a.id === id);
function openEditor(id, start = {}) {
  const a = id ? game.findActivity(store.state, id) : null;
  draft = { ...(a ?? { id: game.newId(), cat: ui.cat in CATEGORIES ? ui.cat : 'home', name: ui.actQ, flavor: '', icon: '', effort: 'easy', schedule: 'daily', cooldown: 60, max: 3, private: false, ...start }), icons: ACTIVITY_ICONS };
  draft.plan = a ? quests.planOf(store.state, a, Date.now()) ?? '' : 'daily';
  draft.due = a ? dueList(store.state, Date.now()).find(x => x.id === a.id)?.day ?? '' : start.due ?? ''; draft.minDue = dayKey(Date.now()); draft.wasDue = a ? draft.due : ''; // a new task has no date yet, so one filled in by the calendar still has to be saved
  draft.isNew = !a; draft.icon ||= CATEGORIES[draft.cat].icon;
  openSheet(view.editor(draft, draft.isNew, store.state));
}
function readDraft() {
  draft.name = $('#ed-name').value; draft.flavor = $('#ed-note').value; draft.private = $('#ed-private').checked; draft.due = $('#ed-due').value;
  if ($('#ed-week')) draft.max = $('#ed-week').valueAsNumber;
  if ($('#ed-cool')) { draft.cooldown = $('#ed-cool').valueAsNumber; draft.max = $('#ed-max').valueAsNumber; }
}
function saveDraft() {
  readDraft();
  const err = m => { $('#ed-err').textContent = m; };
  if (!draft.name.trim()) { err('Give the activity a name.'); $('#ed-name').focus(); return; }
  if (draft.schedule === 'repeat' && draft.effort !== 'grand') {
    if (!(draft.cooldown >= LIMITS.minCooldown && draft.cooldown <= LIMITS.maxCooldown)) return err(`Cooldown must be ${LIMITS.minCooldown} to ${LIMITS.maxCooldown} minutes.`);
    if (!(draft.max >= 1 && draft.max <= LIMITS.maxPerDay)) return err(`Rewards per day must be 1 to ${LIMITS.maxPerDay}.`);
  }
  if (draft.schedule === 'few' && draft.effort !== 'grand' && !(draft.max >= 1 && draft.max <= LIMITS.perWeek)) return err(`Rewarded days per week must be 1 to ${LIMITS.perWeek}.`);
  const clean = cleanActivity(draft), isNew = draft.isNew, was = isNew ? null : game.findActivity(store.state, clean.id);
  if (isNew) { // shares its id with a matching check-in, so making it a quest cannot pay for it again
    const same = game.freeActivity(store.state, clean.name, clean.cat, clean.effort);
    if (same.known) { err(`You already have "${same.activity.name}".`); $('#ed-like').innerHTML = view.editorLike([same.activity]); return; }
    const like = draft.sure === draft.name.trim() ? [] : game.lookalikes(store.state, clean.name);
    if (like.length) { err(''); $('#ed-like').innerHTML = view.editorLike(like); $('#ed-like').scrollIntoView({ block: 'nearest' }); return; }
    clean.id = same.activity.id;
  }
  else if (was && clean.name !== was.name) { // two tasks with one name would share their limits and confuse everyone
    const others = { ...store.state, activities: store.state.activities.filter(a => a.id !== clean.id) }, same = game.freeActivity(others, clean.name, clean.cat, clean.effort);
    if (same.known && same.activity.id !== clean.id) { err(`You already have "${same.activity.name}". Pick another name.`); $('#ed-name').focus(); return; }
  }
  if (draft.due && draft.due !== draft.wasDue && draft.due < dayKey(Date.now())) return err('Pick a due date from today on.');
  let dated = { ok: true };
  act(s => { saveActivity(s, clean); if (draft.due !== draft.wasDue) dated = setDue(s, clean.id, draft.due, Date.now()); return quests.setPlan(s, clean.id, quests.plansFor(clean).includes(draft.plan) ? draft.plan : null); });
  if (!dated.ok) { closeSheet(); return toast(`${clean.name} is saved, without its date`, dated.error); }
  closeSheet(); toast(isNew ? 'Activity created' : 'Changes saved', isNew ? `${clean.name} is in Activities, under My own.` : was && !sameRule(was, clean) && store.state.oldRules[clean.id] ? 'The new limits take over once the ones you already used are up.' : clean.name);
}

function review(str) {
  try { pending = parseSave(str); } catch (e) { $('#import-err').textContent = e.message; return; }
  openSheet(view.confirmSheet('Restore this save?', `It holds ${view.saveSummary(pending)}. It will replace ${view.saveSummary(store.state)}. You can bring the old one back from Settings.`, 'Restore save', 'import-yes'));
}
function adopt(next, message) { ui.local = true; store.replace(next); shown.coins = next.coins; closeSheet(); render(); toast(message); warnIfUnsaved(); ui.make = null; if (!next.onboarded) openWelcome(); }

// The one till. A signed-in purchase is decided by the server, a guest's by the same rule on this device. `then` runs on the save right after.
async function acquire(id, then = () => {}) {
  if (!account) return act(s => { const b = game.buy(s, id, Date.now()); if (b.ok) then(s); return b; });
  if (ui.busy) return null; ui.busy = true; const r = await account.buy(id); ui.busy = false; render(); if (!r.ok) { toast(r.error); return null; }
  return act(s => { s.bought[id] ??= Date.now(); const ach = game.award(s, Date.now()), titles = game.grantTitles(s); then(s); return { ok: true, item: BY_ID[id] ?? GOODS[id], ach, titles }; });
}
// The sheet that plans one task: its pin, its due date and today's focus.
const planSheet = id => { const s = store.state, a = anyActivity(s, id), now = Date.now(); if (a) openSheet(view.pinSheet(a, quests.planOf(s, a, now), now, a.loose ? '' : view.dateParts(s, a, now), game.status(s, a, now))); else toast('That activity no longer exists.'); };
const app = { ui, state: () => store.state, act, render, acquire, someone, pinAgain: id => { const y = $('#sheet').scrollTop; planSheet(id); $('#sheet').scrollTop = y; } };
const actions = {
  ...strongholdActions(app), ...journalActions(app), ...dressingActions(app), ...petActions(app), ...progressActions(app),
  close: closeSheet,
  log: () => { ui.logCat = ''; ui.logMax = 20; ui.free = { cat: 'home', effort: 'easy', picked: false, sure: '' }; openSheet(view.logFrame(store.state, '', Date.now(), !!account)); },
  free: d => logFreely(d.rect),
  // Turns a one-off deed, typed just now or logged before, into an activity the player keeps.
  reuse: d => {
    if (d.id && store.state.activities.some(a => a.id === d.id)) return openEditor(d.id); // already kept
    const old = d.id && game.recentFree(store.state, 20).find(a => a.id === d.id), name = old ? old.name : $('#log-q')?.value.trim() ?? '', { cat, effort } = old || ui.free;
    openEditor('', { name, cat, effort, sure: name });
  },
  freenew: () => { ui.free.sure = $('#log-q').value.trim(); refreshLog(); $('#log-free')?.scrollIntoView({ block: 'nearest' }); $('#log-free [data-act=freecat]')?.focus({ preventScroll: true }); },
  usethis: d => { if (game.findActivity(store.state, d.id)?.archived) act(s => archiveActivity(s, d.id, false)); closeSheet(); draft = null; ui.actQ = game.findActivity(store.state, d.id)?.name ?? ''; ui.actMax = 20; if (tab() === 'activities') render(); location.hash = 'activities'; },
  itsnew: () => { draft.sure = $('#ed-name').value.trim(); saveDraft(); }, freecat: d => pickFree(d, 'cat'), freeeffort: d => pickFree(d, 'effort'),
  logcat: d => { ui.logCat = ui.logCat === d.id ? '' : d.id; ui.logMax = 20; $('#log-cats').innerHTML = view.logCats(ui.logCat); $(`#log-cats [data-id="${d.id}"]`).focus({ preventScroll: true }); $('#log-q').value = ''; refreshLog(); },
  private: () => { act(s => { s.settings.private = !s.settings.private; }); refreshLog(); toast(store.state.settings.private ? 'New check-ins stay private' : 'Sharing is on', store.state.settings.private ? 'You still earn full rewards.' : account ? 'Your privacy choices for each category still apply.' : 'As a guest, shared deeds appear only in Fellowship, under My profile, on this device.', null, 3500); },
  share: d => act(s => { const e = s.history.find(x => x.id === d.id); if (e) e.shared = !e.shared; }),
  make: () => { ui.make = newDraft(store.state); render(); scrollTo(0, 0); }, leavemaker: () => { ui.make = null; render(); scrollTo(0, 0); },
  section: d => {
    ui.make.section = d.id; redrawMaker(d);
    if ($('#hero-name')) return; // a new tab starts at its top, right under the preview
    const tabs = $('.makertabs'), top = $('#maker').getBoundingClientRect().top - parseFloat(getComputedStyle(tabs).top); if (top < 0) scrollBy(0, top);
  },
  part: d => { ui.make.parts[ui.make.section] = d.id; redrawMaker(d); },
  lock: d => { ui.make.locks[d.id] = !ui.make.locks[d.id]; redrawMaker(d); },
  bare: d => { ui.make.bare = !ui.make.bare; render(); $('[data-act=bare]')?.focus({ preventScroll: true }); },
  preset: d => { if (Object.hasOwn(PRESETS, d.id)) newLook(keep(ui.make.look, PRESETS[d.id].look, ui.make.locks)); redrawMaker(d); },
  hornpart: () => { ui.make.section = 'extra'; ui.make.parts.extra = 'horns'; redrawMaker(); $('#maker [data-key=hornColor]')?.scrollIntoView({ block: 'center' }); },
  trait: d => { const look = ui.make.look; if (d.key === 'hornColor') { if (!d.id || allows(d.key, d.id)) setHornColor(ui.make, d.id); }
    else if (TRAITS[d.key]) { if (allows(d.key, d.id)) { look[d.key] = d.id; if (d.key === 'fireColor' && d.id !== 'original') look.hairColor = d.id; } } else if (game.owns(store.state, d.id)) ui.make.wear = { ...ui.make.wear, [d.key]: d.id }; redrawMaker(d); },
  randomize: d => { rollMaker(''); redrawMaker(d); }, reroll: d => { rollMaker(d.id); redrawMaker(d); },
  resetlook: () => { const s = store.state; ui.make.look = s.onboarded ? { ...s.look } : { ...DEFAULT_LOOK }; ui.make.wear = { ...s.equipped }; ui.make.colors = structuredClone(s.colors); redrawMaker(); },
  savelook: () => { if (act(commitDraft)?.ok === false) return; ui.make = null; render(); scrollTo(0, 0); toast('Character saved', '', null, 2500); },
  boost: d => openBoost(d.id),
  'boost-yes': d => { const r = act(s => boost(s, d.id, $('#boost-note')?.value, Date.now())); closeSheet(); if (!r.ok) return; dropToasts(x => x.deed === d.id); coinBurst(d.rect, r.coins, [[`+${r.xp} XP`, '#9fd0ff']]); toast('That took real effort', `+${r.coins} coins, +${r.xp} XP on top${r.titles.length ? `. New title: ${r.titles.map(t => t.name).join(', ')}` : ''}${r.levelUp ? `. You reached level ${r.levelUp}` : ''}`, null, 5000, '', r.levelUp || r.titles.length ? 'win' : '', d.id); },
  hometab: d => { ui.homeTab = quests.PLANS.includes(d.id) ? d.id : 'daily'; hold(false); render(); },
  weekpin: d => { const r = act(s => quests.toggleWeeklyPin(s, d.id, Date.now())); if (r.ok) toast(r.on ? 'Pinned to Home' : 'Unpinned', r.on ? 'It leaves by itself when it is done or the week ends.' : '', null, 2500); },
  group: d => { ui.group = d.id; ui.shopMax = 48; render(); bring('#group'); },
  dye: d => { if (!partsOf(d.id) || (BY_ID[d.id] && !game.owns(store.state, d.id))) return; ui.dye = newDye(store.state, d.id); openSheet(colorSheet(store.state, ui.dye)); },
  dyepart: d => { ui.dye.part = Number(d.id); redrawDye(d); }, dyepick: d => { ui.dye.list[ui.dye.part] = isHex(d.id) ? d.id : null; redrawDye(d); }, dyereset: () => { ui.dye.list = ui.dye.list.map(() => null); redrawDye(); },
  dyesave: () => { const { id, list } = ui.dye, r = act(s => setColors(s, id, list)); if (!r.ok) return; closeSheet(); toast(list.some(Boolean) ? 'Colors saved' : 'Original colors restored', colorName(store.state, id), null, 2500); },
  feedback: () => { ui.feedback = { kind: 'bug', text: '', shots: [], screen: ui.make ? 'Character creator' : PLACES.flatMap(p => p[3]).find(x => x[0] === tab())?.[1] ?? tab()[0].toUpperCase() + tab().slice(1) }; openSheet(feedbackSheet(ui.feedback, !!account)); },
  fbkind: d => { if (KINDS[d.id]) ui.feedback.kind = d.id; redrawFeedback(); }, fbdrop: d => { ui.feedback.shots.splice(Number(d.id), 1); redrawFeedback(); },
  fbcopy: async () => { ui.feedback.text = $('#fb-text').value; if (ui.feedback.text.trim().length < 3) { $('#fb-err').textContent = 'Write a few words first.'; return; } try { await navigator.clipboard.writeText(feedbackText(ui.feedback)); toast('Feedback copied', 'Paste it into a message.'); } catch { $('#fb-err').textContent = 'Copying was blocked. Select the text and copy it by hand.'; } },
  fblist: d => readFeedback(d.id), fbolder: d => readFeedback(ui.review.status, Number(d.id)),
  fbshots: async d => { try { ui.review.open[d.id] = await call('feedback_images', { p_id: Number(d.id) }); drawReview(); } catch (e) { toast('Could not load it', e.message); } },
  fbmark: async d => { try { await call('mark_feedback', { p_id: Number(d.id), p_status: d.key }); await readFeedback(ui.review.status); } catch (e) { toast('Not saved', e.message); } },
  chask: d => { ui.crew = []; openSheet(askSheet(d.id, fellows, ui.challenges, ui.crew)); }, chfriends: () => { closeSheet(); ui.fel = 'friends'; render(); },
  chpick: d => { ui.crew = ui.crew.includes(d.id) ? ui.crew.filter(x => x !== d.id) : [...ui.crew, d.id]; const y = scroller().scrollTop; openSheet(askSheet(d.key, fellows, ui.challenges, ui.crew)); scroller().scrollTop = y; $(`#sheet [data-act=chpick][data-id="${CSS.escape(d.id)}"]`)?.focus({ preventScroll: true }); },
  chstart: d => { const ids = ui.crew; closeSheet(); challenge(social.start(d.id, ids), fellows.demo ? 'Demo challenge started' : 'Invitations sent'); },
  chjoin: d => challenge(social.answer(d.id, true), 'You are in'), chno: d => challenge(social.answer(d.id, false)), 
  chleave: d => openSheet(view.confirmSheet('Leave this challenge?', 'What you did stays yours. Your part leaves the group\'s total, and the others carry on.', 'Leave challenge', 'chleave-yes', `data-id="${esc(d.id)}"`)), 'chleave-yes': d => { closeSheet(); challenge(social.leave(d.id)); },
  chclaim: async d => {
    if (!account) return openSheet(view.confirmSheet('Well done!', 'This was a demo: nobody else really took part, so there is no reward to keep. Sign in with Google and add real friends to earn these for good.', 'Sign in with Google', 'signin'));
    if (ui.busy) return; ui.busy = true; const r = await account.claimChallenge(d.id); ui.busy = false; if (!r.ok) { toast(r.error); await loadChallenges(); return render(); }
    act(s => { if (r.item) game.wear(s, r.item); }); await loadChallenges(); render(); toast(r.item ? `${BY_ID[r.item].name} is yours` : 'Challenge finished', r.item ? 'Your hero is wearing it now.' : `That makes ${r.wins} together.`, null, 6000, '', 'win');
  },
  invitereload: () => loadInvite(),
  inviteshare: async () => { if (!navigator.share) return actions.invitecopy(); try { await navigator.share({ title: 'I-R-L', text: 'Come level up your real life with me in I-R-L.', url: inviteLink(ui.invite.code) }); } catch (e) { if (e.name !== 'AbortError') actions.invitecopy(); } },
  invitecopy: async () => { try { await navigator.clipboard.writeText(inviteText(ui.invite.code)); toast('Invite copied', 'Send it to anyone you like.', null, 3000); } catch { toast('Copying was blocked', `Your code is ${ui.invite.code}.`); } },
  inviteuse: async () => { const code = $('#invite-enter').value.trim(); if (!code) return; try { const r = await call('use_referral', { p_code: code }); if (r.error) { $('#invite-err').textContent = r.error; return; } toast('Invite accepted', welcomeNote); loadInvite(); } catch { $('#invite-err').textContent = 'You are offline. Try again in a moment.'; } },
  inviteclaim: async d => { if (ui.busy || !account) return; ui.busy = true; const r = await account.claimReferral(Number(d.id)); ui.busy = false; if (!r.ok) { toast(r.error); return loadInvite(); } const c = BY_ID[r.item], won2 = act(s => { game.wear(s, c.id); return { ok: true, titles: game.grantTitles(s) }; }); loadInvite(); toast(`${c.name} is yours`, `${won2.titles.length ? `New title: ${won2.titles.map(t => t.name).join(', ')}. ` : ''}Your hero has it on now.`, null, 7000, '', 'win'); },
  outfit: d => openSheet(view.outfitSheet(store.state, store.state.outfits.find(o => o.id === d.id))),
  wearoutfit: d => { const r = act(s => game.wearOutfit(s, d.id)); if (r.ok) toast(`Wearing ${r.name}`, '', null, 2000); },
  dropoutfit: d => { act(s => { s.outfits = s.outfits.filter(o => o.id !== d.id); }); closeSheet(); toast('Outfit deleted', 'You still own every piece.', null, 3000); },
  titles: () => openSheet(view.titlesSheet(store.state)), 
  stat: d => { ui.road = ui.road === d.id ? '' : d.id; const at = $(`[data-act=stat][data-id="${d.id}"]`).getBoundingClientRect().top; render(); scrollBy(0, $(`[data-act=stat][data-id="${d.id}"]`).getBoundingClientRect().top - at); },
  tocat: d => { ui.cat = d.id; ui.actQ = ''; ui.actMax = 20; closeSheet(); if (tab() === 'activities') render(); location.hash = 'activities'; },
  title: d => { act(s => { if (s.titles.includes(d.id)) s.title = d.id; }); if (!sheetOpen()) return toast(`You are now ${game.titleOf(store.state)}`, '', null, 2500); const y = scroller().scrollTop; openSheet($('#sheet .levelup') ? view.celebrate(store.state, ui.party) : view.titlesSheet(store.state)); scroller().scrollTop = y; },
  wear: d => { act(s => game.wear(s, d.id)); openSheet(view.celebrate(store.state, ui.party)); },
  feltab: d => { ui.fel = d.id; render(); if (d.id === 'together') loadChallenges().then(() => { if (tab() === 'fellowship') render(); }); if (d.id === 'invite') loadInvite(); },
  profile: d => { const p = someone(d.id); if (p) openSheet(fel.profileSheet(fellows, p, Date.now())); },
  react: d => sync(social.react(d.id, d.key)),
  request: async d => { if (sheetOpen()) closeSheet(); await sync(social.request(d.id)); toast('Friend request sent', '', null, 2500); setTimeout(() => sync(), 5500); },
  cancelreq: d => { if (sheetOpen()) closeSheet(); sync(social.cancel(d.id)); },
  accept: async d => { const p = someone(d.id); if (sheetOpen()) closeSheet(); await sync(social.respond(d.id, true)); toast(`${p.name} joined your fellowship`); },
  decline: d => { if (sheetOpen()) closeSheet(); sync(social.respond(d.id, false)); },
  unfriend: d => openSheet(fel.removeSheet(someone(d.id))), block: d => openSheet(fel.blockSheet(someone(d.id))),
  'unfriend-yes': d => { closeSheet(); sync(social.remove(d.id)); }, 'block-yes': d => { closeSheet(); sync(social.block(d.id)); }, unblock: d => sync(social.unblock(d.id)),
  pick: d => { let full = false; act(s => { const p = s.privacy.picks; if (p.includes(d.id)) s.privacy.picks = p.filter(x => x !== d.id); else if (p.length < LIMITS.showcase) p.push(d.id); else full = true; }); if (full) toast(`You can feature ${LIMITS.showcase}`, 'Take one off first.'); },
  complete: d => finish(d.id, d.rect), again: d => finish(d.id, d.rect, true),
  credit: d => { const inSheet = $('#sheet .ladder') ? d.id : ''; if (settleCredit(d.key, d.id, d.rect) && sheetOpen()) { const more = offersFor(d.key); if (inSheet) openSheet(view.pathSheet(store.state, inSheet, Date.now())); else if (more.length) openSheet(view.creditSheet(store.state, more)); else closeSheet(); } },
  nocredit: d => { view.declined.add(`${d.key}|${d.id}`); render(); if (!sheetOpen()) return; const more = offersFor(d.key); if ($('#sheet .ladder')) openSheet(view.pathSheet(store.state, d.id, Date.now())); else if (more.length) openSheet(view.creditSheet(store.state, more)); else closeSheet(); },
  step: d => { const t = PATH[d.id] && tiers.currentTier(store.state, PATH[d.id]); if (!t) return; if ($('#sheet .ladder')) closeSheet(); finish(t.logs, d.rect, false, [d.id]); },
  path: d => { if (PATH[d.id]) openSheet(view.pathSheet(store.state, d.id, Date.now())); }, pathcat: d => { ui.pathCat = d.id; render(); },
  goal: d => repath(s => tiers.setGoal(s, d.id, tiers.goalOf(s, PATH[d.id]) + Number(d.key) * PATH[d.id].goal.step), d),
  follow: d => repath(s => tiers.followPath(s, d.id, !s.paths.follow.includes(d.id), LIMITS.follow), d), hidepath: d => repath(s => tiers.hidePath(s, d.id, !s.paths.hidden.includes(d.id)), d),
  undo: d => undo(d.id),
  cat: d => { ui.cat = d.id; ui.actQ = ''; ui.actMax = 20; render(); }, slot: d => { ui.slot = d.id; ui.shopMax = 48; render(); bring('.wardrobe'); }, shopslot: d => { ui.shop = d.id; ui.shopMax = 48; render(); }, rarity: d => { ui.rarity = d.id; ui.shopMax = 48; render(); },
  afford: () => { ui.afford = !ui.afford; ui.shopMax = 48; render(); }, shopclear: () => { ui.shopQ = ''; ui.afford = false; ui.rarity = 'all'; ui.shopMax = 48; render(); },
  shopmore: () => { ui.shopMax += 48; render(); }, actmore: () => { ui.actMax += 40; refreshActs(); }, logmore: () => { ui.logMax += 40; const y = scroller().scrollTop; refreshLog(); scroller().scrollTop = y; },
  fav: d => { const r = act(s => quests.toggleFavorite(s, d.id, LIMITS.favorites)); if (sheetOpen()) { const y = scroller().scrollTop; refreshLog(); scroller().scrollTop = y; $(`#log-list [data-act=fav][data-id="${d.id}"]`)?.focus({ preventScroll: true }); } if (r.ok) toast(r.on ? 'Added to favorites' : 'Removed from favorites', '', null, 2000); },
  claim: async () => {
    if (!account) { const r = act(s => { const x = claim(s, Date.now()); if (x.ok) x.titles = game.grantTitles(s); return x; }); if (r.ok) { openSheet(view.claimed(store.state, r)); boughtParty([r.item]); } return; }
    if (ui.busy) return; ui.busy = true; const at = journeyStatus(store.state, Date.now()), r = await account.claim(); ui.busy = false; if (r.ok) act(s => { game.grantTitles(s); }); else render(); // the server's clock decides
    if (!r.ok) return toast(r.error); openSheet(view.claimed(store.state, { item: JOURNEY[r.journey].items[r.day - 1] ?? at.next, day: r.day, complete: r.complete })); boughtParty([JOURNEY[r.journey].items[r.day - 1] ?? at.next]);
  },
  signin: async () => { if (!cloudReady()) return toast('Google sign-in is not switched on yet', 'You can play right now. Your progress is saved on this device and can move to an account later.', null, 6000); try { await signIn(); } catch { toast('Could not reach Google sign-in', 'Check your connection and try again. Your progress is safe.'); } },
  local: () => { ui.local = true; render(); openWelcome(); },
  cast: d => { ui.cast = Number(d.id); castHero(); },
  'move-yes': () => settle(async () => { await joining.start(guest.state); retireGuest(storage, SAVE_KEY, OLD_SAVE_KEY); guest = createStore(storage); toast('Your progress now follows you', 'Sign in on any device to continue.'); }),
  'move-no': () => settle(async () => { await joining.start(newSave()); }),
  'join-yes': () => settle(async () => {}), 'join-no': async () => { const a = joining; joining = null; await a?.signOut(); closeSheet(); render(); },
  signout: async () => { const a = account; if (!a) return; const clean = await a.sync() && !a.dirty(); if (!clean && !ui.sure) { ui.sure = true; return openSheet(view.confirmSheet('Sign out while offline?', 'Your latest changes have not reached your account. They stay on this device and will upload the next time you sign in here.', 'Sign out', 'signout')); } ui.sure = false; await a.signOut(); closeSheet(); leave(); toast('Signed out', 'Your progress is safe in your account.'); },
  syncnow: async () => { const ok = await account?.sync(); toast(ok ? 'Everything is saved' : 'Still offline', ok ? '' : 'Your changes are safe on this device.', null, 2500); },
  username: async () => { const r = await account.rename($('#username').value).catch(() => ({ error: 'You are offline. Try again in a moment.' })); $('#username-err').textContent = r.error ?? ''; if (r.username) { toast(`You are now @${r.username}`, '', null, 2500); render(); } },
  quests: () => openSheet(view.questSheet(store.state)),
  interest: d => retune(s => quests.setInterests(s, s.interests.includes(d.id) ? s.interests.filter(x => x !== d.id) : [...s.interests, d.id], Date.now()), d),
  redraw: d => { const draw = s => quests.redraw(s, d.id, Date.now()); hold(false); if (d.key) retune(draw, d); else act(draw); toast('New suggestions drawn', 'Finished quests and pins stayed where they were.', null, 2500); },
  questcount: d => retune(s => { s.quests[d.key] = Number(d.id); }, d),
  unpin: d => retune(s => quests.setPlan(s, d.id, null), d), unhide: d => retune(s => quests.hideQuest(s, d.id, false), d),
  questmenu: d => openSheet(view.questMenu(store.state, d.id, d.key)),
  swapquest: d => { act(s => quests.skipQuest(s, d.key, d.id, Date.now())); closeSheet(); toast('Swapped', 'It is still in the catalog whenever you want it.', null, 2500); },
  pinsheet: d => planSheet(d.id),
  setpin: d => {
    const r = act(s => { const a = anyActivity(s, d.id); if (a?.loose) saveActivity(s, cleanActivity(a)); return quests.setPlan(s, d.id, d.key || null); }); if (!r.ok) return;
    closeSheet(); $(`#main [data-act=pinsheet][data-id="${CSS.escape(d.id)}"]`)?.focus({ preventScroll: true }); toast(d.key ? PLAN[d.key].on : 'Unpinned', d.key ? `You will find it on Home, under ${d.key[0].toUpperCase() + d.key.slice(1)}.` : 'It is still in Activities.', null, 3000);
  },
  archive: d => { const r = act(s => archiveActivity(s, d.id)); if (r.ok) { closeSheet(); toast('Archived', 'It is under My own, at the bottom, with everything you logged.', null, 4000); } },
  restoretask: d => { const r = act(s => archiveActivity(s, d.id, false)); if (r.ok) toast('Restored', '', null, 2500); },
  hidequest: d => { act(s => quests.hideQuest(s, d.id)); closeSheet(); toast('Never suggested again', 'You can allow it under Choose my quests.', null, 3500); },
  toshop: d => { ui.shop = d.id; ui.shopQ = ''; ui.afford = false; ui.rarity = 'all'; ui.shopMax = 48; location.hash = 'shop'; },
  edit: d => openEditor(d.id, d.key ? { due: d.key } : {}),
  draft: d => { readDraft(); const auto = draft.icon === CATEGORIES[draft.cat].icon; draft[d.key] = d.id; if (d.key === 'cat' && auto) draft.icon = CATEGORIES[d.id].icon; const y = scroller().scrollTop; openSheet(view.editor(draft, draft.isNew, store.state)); scroller().scrollTop = y; $(`[data-key="${d.key}"][data-id="${d.id}"]`, $('#sheet')).focus({ preventScroll: true }); },
  delete: d => CATALOG_BY_ID[d.id] ? actions['delete-yes'](d) : openSheet(view.confirmSheet('Delete this activity?', `${esc(game.findActivity(store.state, d.id)?.name ?? '')} will leave your list. Everything you earned from it stays.`, 'Delete activity', 'delete-yes', `data-id="${d.id}"`)),
  'delete-yes': d => { act(s => deleteActivity(s, d.id, !!CATALOG_BY_ID[d.id])); closeSheet(); toast(CATALOG_BY_ID[d.id] ? 'Back to the original' : 'Activity deleted'); },
  week: d => { if (!d.id) return; ui.week = d.id; const at = $('#recap').getBoundingClientRect().top; render(); scrollBy(0, $('#recap').getBoundingClientRect().top - at); ($(`#recap [data-act=week][data-key="${d.key}"]:not(:disabled)`) ?? $('#recap [data-act=week]:not(:disabled)'))?.focus({ preventScroll: true }); },
  wishes: () => openSheet(view.wishSheet(store.state)),
  // The heart. Only the hearts on screen change, so a long shop list stays exactly where it is.
  wish: d => { const r = act(s => toggleWish(s, d.id)); if (!r.ok) return; if ($('#sheet [data-item]')?.dataset.item === d.id) { const y = scroller().scrollTop; openSheet(view.itemSheet(store.state, d.id)); scroller().scrollTop = y; $('#sheet [data-act=wish]')?.focus({ preventScroll: true }); } toast(r.on ? 'Added to your wishlist' : 'Taken off your wishlist', r.main ? 'It is featured on Home.' : '', null, 2500); },
  unwish: d => { act(s => toggleWish(s, d.id)); openSheet(view.wishSheet(store.state)); }, feature: d => { const r = act(s => featureWish(s, d.id)); if (r.ok) { openSheet(view.wishSheet(store.state)); toast('Featured on Home', goalOf(d.id).name, null, 2500); } },
  // Make something the goal on Home, or take it off again. The sheet it was pressed in stays open and where it was.
  goalset: d => {
    const off = store.state.wishes.main === d.id, r = act(s => off ? toggleWish(s, d.id) : saveFor(s, d.id)); if (r.ok === false) return;
    const b = $(`#sheet [data-act=goalset][data-id="${CSS.escape(d.id)}"]`); if (b) { const t = document.createElement('template'); t.innerHTML = view.goalButton(store.state, d.id); b.replaceWith(t.content); $(`#sheet [data-act=goalset][data-id="${CSS.escape(d.id)}"]`)?.focus({ preventScroll: true }); }
    toast(off ? 'No longer your goal' : 'Your new goal', off ? '' : `${goalOf(d.id).name} is on Home now.`, null, 2500);
  },
  // From a goal to the place where it can be had.
  goalgo: d => {
    const g = goalOf(d.id); if (!g) return; if (g.kind === 'item') return actions.view(d);
    const go = (hash, then) => { if (sheetOpen()) closeSheet(); if (location.hash === `#${hash}`) return then(); addEventListener('hashchange', () => setTimeout(then), { once: true }); location.hash = hash; };
    if (g.kind === 'set') return go('sets', () => actions.setview({ id: g.set }));
    if (g.kind === 'room') return go('stronghold', () => { actions.holdroom({ id: g.c.room }); actions.holdpeek({ id: g.id }); });
    if (store.state.equipped.pet) { actions.pet(); actions.petwear({ id: g.id }); $('#sheet .chosen')?.scrollIntoView({ block: 'center' }); } else { toast('This needs a pet', 'Accessories are tried on together with a pet. Take one along first.', null, 4500); ui.slot = 'pet'; location.hash = 'avatar'; }
  },
  view: d => openSheet(view.itemSheet(store.state, d.id)),
  // The fitting room above the shelves. The first tap puts a piece on, a second tap on the same piece opens its page. Nothing is bought or equipped.
  try: d => { if (ui.tryOn === d.id) return openSheet(view.itemSheet(store.state, d.id)); ui.tryOn = d.id; const at = $('.fitting'); if (!at) return render(); at.outerHTML = view.fitting(store.state, ui); for (const b of document.querySelectorAll('#shop-list [data-act=try]')) b.setAttribute('aria-pressed', b.dataset.id === d.id); },
  closer: d => { ui.closer = { how: d.key || 'item', zoom: 1 }; openSheet(view.closerSheet(store.state, d.id, ui.closer)); },
  zoom: d => { ui.closer.zoom = Math.max(1, Math.min(4, ui.closer.zoom + Number(d.key))); openSheet(view.closerSheet(store.state, d.id, ui.closer)); const box = $('#sheet .closer'); box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2; box.scrollTop = (box.scrollHeight - box.clientHeight) / 2; ($(`#sheet [data-act=zoom][data-key="${d.key}"]:not(:disabled)`) ?? $('#sheet [data-act=zoom]:not(:disabled)'))?.focus({ preventScroll: true }); },
  buy: async d => {
    const r = await acquire(d.id, s => game.wear(s, d.id)); if (!r?.ok) return;
    if ($('#sheet [data-item]')?.dataset.item === d.id) closeSheet(); // someone may be looking at another item by now
    toast(`${r.item.name} is yours`, [...r.ach.map(a => `Achievement: ${won(a)}`), ...r.titles.map(t => `New title: ${t.name}`)].join('. ') || worn(d.id) || 'Your hero is wearing it now.'); petFeels(['epic', 'legendary', 'mythic'].includes(r.item.rarity) ? 'party' : 'cheer'); $('.stage .hero')?.classList.add('cheer'); boughtParty([r.item], r.titles);
  },
  equip: d => {
    const r = act(s => { if (BY_ID[d.id]?.slot === 'background') liveIn(s, null); return game.wear(s, d.id); }); // choosing a scene takes the hero out of their room
    if (r.ok) { if (sheetOpen()) closeSheet(); const hid = worn(d.id); toast(`${BY_ID[d.id].name} equipped`, hid, null, hid ? 5000 : 2500); }
  },
  unequip: d => act(s => game.equip(s, d.key, null)),
  begin: () => { const name = $('#hero-name').value.trim().slice(0, LIMITS.playerNameLength) || 'Hero'; act(s => { commitDraft(s); s.name = name; s.onboarded = true; }); ui.make = null; closeSheet(); render(); },
  rename: () => openSheet(`<div class="head"><h2 id="sheet-title">Rename your hero</h2></div><label class="f">Name<input type="text" id="new-name" maxlength="${LIMITS.playerNameLength}" value="${esc(store.state.name)}" autocomplete="off"></label><div class="acts"><button class="btn" data-act="close">Cancel</button><button class="btn gold" data-act="rename-yes">Save name</button></div>`),
  'rename-yes': () => { const n = $('#new-name').value.trim(); if (n) act(s => { s.name = n.slice(0, LIMITS.playerNameLength); }); closeSheet(); },
  graphics: d => { setGraphics(d.id); for (const b of document.querySelectorAll('[data-act=graphics]')) b.setAttribute('aria-pressed', b.dataset.id === d.id); },
  settings: () => openSheet(view.settings(store.state, store.saved, !!store.backup(), account && { status: account.status, username: account.username, admin: account.admin })),
  export: () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(store.state)], { type: 'application/json' }));
    a.download = `irl-save-${dayKey(Date.now())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('Save file requested', 'If nothing downloads, use Copy as text.');
  },
  copy: async () => { const str = JSON.stringify(store.state); try { await navigator.clipboard.writeText(str); toast('Save copied', 'Paste it somewhere safe.'); } catch { const t = $('#import-text'); t.value = str; t.focus(); t.select(); toast('Copy was blocked', 'Your save is in the text box, ready to copy.'); } },
  import: () => review($('#import-text').value),
  'import-yes': () => account || adopt(pending, 'Save restored'),
  restore: () => { const b = store.backup(); if (b) adopt(b, 'Earlier save restored'); },
  reset: () => account || openSheet(view.resetSheet(store.state, true)),
  resetlook1: () => openSheet(view.resetSheet(store.state, false)),
  'resetlook-yes': () => { const r = act(resetCharacter); if (!r.ok) return; closeSheet(); location.hash = 'avatar'; ui.make = newDraft(store.state); render(); scrollTo(0, 0); toast('Your hero is a blank page', 'Everything you earned is still yours.'); },
  'reset-yes': () => {
    if (account) return;
    demo.reset(); dropToasts(() => true); $('#fx').replaceChildren(); hold(false); for (const k in ui) delete ui[k]; Object.assign(ui, freshUi()); fellows = null; // nothing on screen remembers the last hero
    if (tab() !== 'home') history.replaceState(null, '', location.pathname); adopt(newSave(), 'A new story begins'); sync();
  },
};
document.addEventListener('click', e => { const c = e.target.closest?.('.stage canvas.hero'); if (c) swingHeld(c); });
document.addEventListener('click', e => { const owed = pressDone(); try { press(e); } finally { if (owed) setTimeout(owed); } }, false);
function press(e) {
  const el = aimedAt(e);
  // A double tap that closes a page must not press the link that was under it.
  if (!el) { if (e.detail && e.target.closest('a[href^="#"]') && sameSpot(e)) e.preventDefault(); return; }
  const { act: name, id = '', key = '' } = el.dataset;
  if (stray(e, `${name}|${id}|${key}`, ['complete', 'free', 'step', 'again', 'boost-yes'].includes(name), [...SPENDS, 'equip', 'unequip', 'wearoutfit'].includes(name) && !!e.target.closest('dialog'), el.closest('[data-row]')?.dataset.row)) return;
  did(`${name}|${id}`); actions[name]?.({ ...el.dataset, rect: el.getBoundingClientRect() });
}
// A fold stays open or closed while the page redraws around it.
document.addEventListener('toggle', e => { if (e.target.dataset?.fold === 'done') ui.doneOpen = e.target.open; if (e.target.dataset?.fold === 'jdone' && ui.journal) ui.journal.done = e.target.open; if (e.target.dataset?.fold === 'jfilters' && ui.journal) ui.journal.filters = e.target.open; }, true);
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'feedback-form') sendFeedback(); if (e.target.id === 'edit-form') saveDraft(); if (e.target.id === 'outfit-form') saveOutfitForm(e.target); });
document.addEventListener('input', e => { actions.progTyped(e.target); if (e.target.id === 'fb-text') ui.feedback.text = e.target.value;
  // The controls stay as they are while the phone's own color picker is open. Only the hero changes.
  if (e.target.id === 'dye-any' && isHex(e.target.value)) { ui.dye.list[ui.dye.part] = e.target.value; $('#dye-hex').textContent = `Using ${e.target.value}`; cancelAnimationFrame(ui.dyeing); ui.dyeing = requestAnimationFrame(() => { const box = $('#dye-stage'); if (box) box.innerHTML = colorStage(store.state, ui.dye); }); }
  if (e.target.id === 'log-q') { ui.logMax = 20; refreshLog(); } if (e.target.id === 'act-q') { ui.actQ = e.target.value; ui.actMax = 20; refreshActs(); } if (e.target.id === 'friend-q') find(e.target.value);
  if (e.target.id === 'shop-q') { ui.shopQ = e.target.value; ui.shopMax = 48; patch($('#shop-list'), view.shopList(store.state, ui)); }
  if (e.target.id === 'ed-name') $('#ed-like').innerHTML = $('#ed-err').textContent = ''; });
async function find(text) {
  ui.query = text; const found = await social.search(text).catch(() => []);
  if (ui.query !== text) return; // a newer search is under way
  ui.results = found; const box = $('#friend-results'); if (box) box.innerHTML = fel.searchResults(fellows, ui);
}
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'shop-aisle' || t.id === 'shop-rarity') { ui[t.id === 'shop-aisle' ? 'shop' : 'rarity'] = t.value; ui.shopMax = 48; patch($('#shop-list'), view.shopList(store.state, ui)); $('#' + t.id).focus(); }
  if (t.id === 'pv-all') act(s => { s.settings.private = t.checked; });
  if (t.id === 'pv-stats') act(s => { s.privacy.stats = t.checked; });
  if (t.id === 'pv-ach') act(s => { s.privacy.achievements = t.checked; });
  if (t.id === 'pv-hold' || t.id === 'hold-share') act(s => { s.stronghold.shared = t.checked; });
  if (t.id === 'pv-milestones') act(s => { s.privacy.milestones = t.checked; });
  if (t.dataset.share) act(s => { const c = t.dataset.share; s.privacy.share[c] = t.checked; if (!t.checked) for (const e of s.history) if (e.cat === c) e.shared = false; });
  actions.changed(t); actions.progPicked(t);
  if (t.id === 'dye-any') redrawDye();
  if (t.id === 'fb-file' && t.files[0]) { try { const shot = await shrink(t.files[0]); if (ui.feedback.shots.length < FEEDBACK.shots) ui.feedback.shots.push(shot); redrawFeedback(); } catch (x) { $('#fb-err').textContent = x.message; } }
  if (t.id === 'calm') act(s => { s.settings.calm = t.checked; });
  if (t.id === 'import-file' && t.files[0]) { if (t.files[0].size > 2e7) $('#import-err').textContent = 'That file is too large to be a save.'; else review(await t.files[0].text()); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'new-name') actions['rename-yes'](); if (e.key === 'Enter' && e.target.id === 'log-q') { e.preventDefault(); $('#log-free [data-act=free]')?.focus(); $('#log-free')?.scrollIntoView({ block: 'nearest' }); } });
// Artwork the player is likely to see next, fetched while nothing else is going on: what they own, then the pieces of their outfits, plans and wishes, the sets, and the first pages of the shop.
const small = c => !c.pieces && !['background', 'aura'].includes(c.slot);
const warmUp = () => { if (navigator.connection?.saveData) return; const s = store.state, mine = COSMETICS.filter(c => small(c) && c.rarity !== 'starter' && game.owns(s, c.id)); const soon = [...s.outfits, ...s.plans].flatMap(o => Object.values(o.equipped)).concat(s.wishes.ids.flatMap(id => goalOf(id)?.c.pieces ?? id), Object.values(SETS).flatMap(x => x.pieces)).map(id => BY_ID[id]).filter(c => c && small(c)); warm([...mine, ...soon, ...view.shopFirst(s, 60).filter(small)]); };
addEventListener('hashchange', () => { hold(false); ui.shopMax = 48; if (tab() === 'fellowship') { sync(); if (ui.fel === 'invite') loadInvite(); } render(); scrollTo(0, 0); });
// Another tab changed the save.
addEventListener('storage', e => { if (e.key === (account?.key ?? SAVE_KEY) || e.key === null) { store.load(); shown.coins = store.state.coins; render(); } });
// Keep cooldowns and the midnight reset current.
const tick = () => { if (document.hidden) return; const d = dayKey(Date.now()), t = tab(); if (d !== today || !['avatar', 'shop', 'collections'].includes(t)) { today = d; if (t === 'fellowship') { if (!['friend-q', 'invite-enter', 'username'].includes(document.activeElement?.id)) sync(); } else if (document.activeElement?.id !== 'act-q') render(); if (sheetOpen()) refreshLog(); } };
setInterval(tick, 30000);
document.addEventListener('visibilitychange', tick);

// ---- accounts
let joining = null; // an account that still needs an answer from the player
function castHero() { const box = $('#cast'); if (box) box.innerHTML = view.castFigure(ui.cast ??= 0); }
setInterval(() => { if (document.hidden || !$('#cast') || matchMedia('(prefers-reduced-motion: reduce)').matches) return; ui.cast = ((ui.cast ?? 0) + 1) % view.CAST.length; castHero(); }, 4500);
// The cloud copy changed, or the connection did. Never redraws under someone who is typing.
function cloudChanged() { if (!account || document.activeElement?.matches('input,textarea')) return; render(); if (sheetOpen()) refreshLog(); }
// ---- invites. The code from a link waits on this device until a new account can use it. The server decides whether it counts.
const INVITE = 'irl.invite', welcomeNote = `Log ${REFERRAL.deeds} paid deeds over ${REFERRAL.days} different days and ${REFERRAL.welcome} coins are yours.`;
function invitedBy() { try { return storage.getItem(INVITE); } catch { return null; } }
{ const q = new URLSearchParams(location.search), ref = q.get('ref'); if (ref !== null) { if (/^[A-Za-z0-9]{4,12}$/.test(ref)) try { storage.setItem(INVITE, ref); } catch { /* the code can be typed in later */ } q.delete('ref'); history.replaceState(null, '', location.pathname + (String(q) ? '?' + q : '') + location.hash); } }
async function useInvite() {
  const code = invitedBy(); if (!code || !account) return;
  try { const r = await call('use_referral', { p_code: code }); if (r.ok || r.final) storage.removeItem(INVITE); if (r.ok) toast('Invite accepted', welcomeNote); else if (r.final) toast('Invite not used', r.error); } catch { /* tried again at the next visit */ }
}
async function loadInvite() {
  if (!account) return; ui.inviteError = '';
  try { ui.invite = await call('my_referrals'); } catch { ui.inviteError = ui.invite ? '' : 'Your invite could not be fetched.'; }
  if (tab() === 'fellowship' && ui.fel === 'invite' && document.activeElement?.id !== 'invite-enter') render();
}
// What a piece that was just put on is hidden under, in words.
function worn(id) { const c = BY_ID[id], over = game.coveredBy(store.state, c); return over.by.length && game.wearing(store.state, c) ? `${over.all ? 'It is hidden' : 'Most of it is'} under your ${over.by.map(x => BY_ID[x].name).join(' and ')}. Take that off to show it.` : ''; }
// ---- feedback
async function sendFeedback() {
  const f = ui.feedback, say = m => { const box = $('#fb-err'); if (box) box.textContent = m; }; if (!account || ui.sending) return; f.text = $('#fb-text').value;
  if (f.text.trim().length < 3) return say('Write a few words first.');
  ui.sending = true; $('#fb-send').disabled = true; say('Sending…');
  try { const r = await call('send_feedback', { p_kind: f.kind, p_body: f.text.trim(), p_version: APP_VERSION, p_device: deviceType(), p_screen: f.screen, p_shots: f.shots }); if (r.error) say(r.error); else { closeSheet(); toast('Thank you', 'Your feedback was sent.', null, 4000); } }
  catch { say('It was not sent. Check your connection and try again. Your message is still here.'); }
  ui.sending = false; if ($('#fb-send')) $('#fb-send').disabled = false;
}
const drawReview = () => { const y = scroller().scrollTop; openSheet(reviewSheet(ui.review.data, ui.review.status, ui.review.open)); scroller().scrollTop = y; };
async function readFeedback(status, before = null) { try { ui.review = { status, open: {}, data: await call('review_feedback', { p_status: status || null, p_before: before }) }; drawReview(); } catch (e) { toast('Could not read the feedback', e.message); } }
function use(a) { ui.invite = null; account = a; store = a.store; social = live; fellows = null; ui.local = false; shown.coins = store.state.coins; closeSheet(); render(); sync(); if (!store.state.onboarded) openWelcome(); useInvite(); }
function leave() { account = null; ui.invite = null; store = guest; store.load(); social = demo; fellows = null; shown.coins = store.state.coins; if (location.hash && location.hash !== '#home') history.replaceState(null, '', location.pathname); render(); sync(); }
async function settle(work) { if (!joining || ui.busy) return; ui.busy = true; try { await work(); const a = joining; joining = null; a.choose(); use(a); } catch { toast('Could not reach your account', 'Nothing was changed. Try again in a moment.'); } finally { ui.busy = false; } }
async function enter(uid) {
  const a = openAccount(storage, uid, cloudChanged);
  if (a.known()) { use(a); a.sync(); return; }
  try {
    const cloud = await a.look(), played = guest.state.onboarded; joining = a;
    if (!cloud.state) { if (played) openSheet(view.moveSheet(guest.state)); else await settle(() => a.start(newSave())); return; }
    await a.sync(); if (!a.loaded()) throw 0;
    if (played) openSheet(view.joinSheet(a.store.state, guest.state)); else await settle(async () => {});
  } catch { a.close(); joining = null; try { storage.removeItem('irl.account'); } catch { /* blocked */ } render(); toast('Could not reach your account', 'Reload to try again. Nothing on this device was changed.'); }
}
async function boot() {
  const last = cloudReady() && lastAccount(storage); if (last) { const a = openAccount(storage, last, cloudChanged); if (a.known()) use(a); else a.close(); }
  let uid; try { uid = await currentUser(storage); } catch (e) { if (!account) { toast('Sign-in is out of reach', e.message.startsWith('Google') ? e.message : 'Your progress on this device is safe.'); if (!store.state.onboarded) { try { storage.removeItem('irl.account'); } catch { /* blocked */ } render(); } } else account.sync(); return; }
  if (uid && uid !== account?.uid) { if (account) { account.close(); leave(); } await enter(uid); } else if (uid) account.sync(); else if (account) { account.close(); try { storage.removeItem('irl.account'); } catch { /* blocked */ } leave(); toast('You were signed out', 'Sign in again to continue with your account.'); }
}

addEventListener('pointerdown', () => { const el = $('#fx .tierup'); if (el) el.classList.add('leaving'); }, true); // the medal gets out of the way of the next tap
startHeroes();
startAmbience(); startEven();
startRoomLife();
render();
if (!landing()) sync();
boot();
setTimeout(warmUp, 1200);
globalThis.IRL_BOOT?.up(); // the lanterns are lit
keepFiles();
