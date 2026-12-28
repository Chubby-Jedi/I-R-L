// Wires the page together: routing, clicks, and what happens after each action.
import { SAVE_KEY, LIMITS } from '../data/config.js';
import { CATEGORIES } from '../data/activities.js';
import { CLASSES } from '../data/progression.js';
import { BY_ID, LOOKS } from '../data/cosmetics.js';
import { createStore, cleanActivity, parseSave, newSave } from '../core/save.js';
import * as game from '../core/game.js';
import { icon, ACTIVITY_ICONS } from '../core/icons.js';
import { dayKey } from '../core/time.js';
import * as view from './screens.js';
import { $, esc, openSheet, closeSheet, sheetOpen, toast, coinBurst, countUp, clearToasts } from './dom.js';

let storage;
try { storage = window.localStorage; storage.getItem(SAVE_KEY); } catch { storage = { getItem() { throw 0; }, setItem() { throw 0; } }; }
const store = createStore(storage);
const ui = { cat: 'all', slot: 'look', shop: 'all', hideOwned: false, history: 20 };
const TABS = [['home', 'Home', 'home'], ['activities', 'Activities', 'scroll'], ['avatar', 'Avatar', 'helm'], ['shop', 'Shop', 'shop'], ['progress', 'Progress', 'trophy']];
const tab = () => TABS.some(t => t[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'home';
let draft = null, pending = null, shown = { coins: store.state.coins }, today = dayKey(Date.now());

function render() {
  const s = store.state, now = Date.now(), t = tab(), f = document.activeElement, main = $('#main');
  const inMain = main.contains(f), key = inMain && f.dataset.act ? `[data-act="${f.dataset.act}"][data-id="${CSS.escape(f.dataset.id ?? '')}"]` : inMain && f.id ? `#${f.id}` : null;
  const chips = $('.chips', main)?.scrollLeft;
  document.documentElement.classList.toggle('calm', s.settings.calm);
  main.innerHTML = view[t](...(t === 'home' ? [s, now] : t === 'avatar' || t === 'shop' ? [s, ui] : [s, ui, now]));
  if (chips && $('.chips', main)) $('.chips', main).scrollLeft = chips;
  if (inMain) ((key && $(key, main)) || main).focus({ preventScroll: true });
  $('#nav').innerHTML = `<div class="brand">I-R-L<small>Level up your real life.</small></div>` + TABS.map(([id, n, i]) => `<a href="#${id}" ${id === t ? 'aria-current="page"' : ''}>${icon(i)}${n}</a>`).join('');
  drawTop();
}
function drawTop() {
  const s = store.state, old = $('#top .bar i')?.style.width;
  $('#top').innerHTML = view.topbar(s);
  const fill = $('#top .bar i'), goal = fill.style.width;
  if (old && old !== goal) { fill.style.width = parseFloat(old) > parseFloat(goal) ? '0%' : old; fill.offsetWidth; fill.style.width = goal; }
  if (shown.coins !== s.coins) { countUp($('#coins'), shown.coins, s.coins); if (s.coins > shown.coins) $('.purse').classList.add('bump'); shown.coins = s.coins; }
}
const warnIfUnsaved = () => { if (!store.saved) toast('Progress is not being saved', 'This browser is blocking or out of storage.'); };
// Runs a rule against the save, shows any error, redraws.
function act(fn) {
  const r = store.change(fn);
  render();
  if (r?.ok === false) toast(r.error); else warnIfUnsaved();
  return r;
}

function finish(id, from) {
  const inSheet = sheetOpen(), r = act(s => game.complete(s, id, Date.now()));
  if (inSheet) refreshLog();
  if (!r.ok) return;
  const { entry } = r, total = entry.coins + entry.bonus;
  if (total) coinBurst(from, total, entry.xp);
  $('.stage .hero')?.classList.add('cheer');
  const c = CATEGORIES[entry.cat];
  toast(total ? `+${total} coins, +${entry.xp} XP` : 'Written in your history', c.praise, { label: 'Undo', icon: 'undo', run: () => undo(entry.id) }, 8000);
  const extra = [...r.ach.map(a => `Achievement: ${a.name}`), ...r.goals.map(g => `Weekly goal met: ${g.name}`), ...(r.title ? [`New title: ${CLASSES[r.title]}`] : []), ...(r.statUp ? [`${c.stat} rose to ${r.statUp}`] : [])];
  if (extra.length) toast(extra[0], extra.slice(1).join('. '), null, 8000);
  if (r.levelUp) setTimeout(() => { if (game.levelOf(store.state.xp).level >= r.levelUp) { clearToasts(); openSheet(view.levelSheet(store.state, r.levelUp)); } }, 1600);
}
function undo(id) {
  const r = act(s => game.undo(s, id, Date.now()));
  if (sheetOpen()) refreshLog();
  if (r.ok) toast('Undone', `${r.entry.name} is back on your list.`);
}
const refreshLog = () => { const el = $('#log-list'); if (el) el.innerHTML = view.logSheet(store.state, $('#log-q').value, Date.now()); };

function openEditor(id) {
  const a = store.state.activities.find(x => x.id === id);
  draft = { ...(a ?? { id: game.newId(), cat: ui.cat in CATEGORIES ? ui.cat : 'home', name: '', flavor: '', icon: '', effort: 'easy', schedule: 'daily', cooldown: 60, max: 3, pinned: true }), icons: ACTIVITY_ICONS };
  draft.isNew = !a; draft.icon ||= CATEGORIES[draft.cat].icon;
  openSheet(view.editor(draft, draft.isNew));
}
function readDraft() {
  draft.name = $('#ed-name').value; draft.pinned = $('#ed-pin').checked;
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
  const clean = cleanActivity(draft), isNew = draft.isNew;
  act(s => { const i = s.activities.findIndex(a => a.id === clean.id); if (i < 0) s.activities.push(clean); else s.activities[i] = clean; });
  closeSheet(); toast(isNew ? 'Activity created' : 'Changes saved', clean.name);
}

function review(str) {
  try { pending = parseSave(str); } catch (e) { $('#import-err').textContent = e.message; return; }
  openSheet(view.confirmSheet('Restore this save?', `It holds ${view.saveSummary(pending)}. It will replace ${view.saveSummary(store.state)}. You can bring the old one back from Settings.`, 'Restore save', 'import-yes'));
}
function adopt(next, message) { store.replace(next); shown.coins = next.coins; closeSheet(); render(); toast(message); warnIfUnsaved(); if (!next.onboarded) openSheet(view.welcome(next)); }

const actions = {
  close: closeSheet,
  log: () => openSheet(view.logFrame(store.state, Date.now())),
  complete: d => finish(d.id, d.rect), undo: d => undo(d.id),
  cat: d => { ui.cat = d.id; render(); }, slot: d => { ui.slot = d.id; render(); }, shopslot: d => { ui.shop = d.id; render(); },
  more: () => { ui.history += 40; render(); },
  toshop: d => { ui.shop = d.id; location.hash = 'shop'; },
  edit: d => openEditor(d.id),
  draft: d => { readDraft(); const auto = draft.icon === CATEGORIES[draft.cat].icon; draft[d.key] = d.id; if (d.key === 'cat' && auto) draft.icon = CATEGORIES[d.id].icon; const y = $('#sheet').scrollTop; openSheet(view.editor(draft, draft.isNew)); $('#sheet').scrollTop = y; $(`[data-key="${d.key}"][data-id="${d.id}"]`, $('#sheet')).focus({ preventScroll: true }); },
  delete: d => openSheet(view.confirmSheet('Delete this activity?', `${esc(draft.name)} will leave your list. Everything you earned from it stays.`, 'Delete activity', 'delete-yes', `data-id="${d.id}"`)),
  'delete-yes': d => { act(s => { s.activities = s.activities.filter(a => a.id !== d.id); }); closeSheet(); toast('Activity deleted'); },
  view: d => openSheet(view.itemSheet(store.state, d.id)),
  buy: d => {
    const r = act(s => { const b = game.buy(s, d.id, Date.now()); if (b.ok) game.equip(s, b.item.slot, b.item.id); return b; });
    if (!r.ok) return;
    closeSheet(); toast(`${r.item.name} is yours`, r.ach.length ? `Achievement: ${r.ach.map(a => a.name).join(', ')}` : 'Your hero is wearing it now.'); $('.stage .hero')?.classList.add('cheer');
  },
  equip: d => {
    const r = act(s => game.equip(s, BY_ID[d.id].slot, d.id));
    if ('stayOpen' in d) redrawWelcome(d); else if (r.ok) { if (sheetOpen()) closeSheet(); toast(`${BY_ID[d.id].name} equipped`, '', null, 2500); }
  },
  unequip: d => act(s => game.equip(s, d.key, null)),
  look: d => { if (!LOOKS[d.key].includes(d.id)) return; act(s => { s.look[d.key] = d.id; }); if (sheetOpen()) redrawWelcome(d); },
  begin: () => { const name = $('#hero-name').value.trim().slice(0, LIMITS.playerNameLength) || 'Hero'; act(s => { s.name = name; s.onboarded = true; }); closeSheet(); },
  rename: () => openSheet(`<div class="head"><h2 id="sheet-title">Rename your hero</h2></div><label class="f">Name<input type="text" id="new-name" maxlength="${LIMITS.playerNameLength}" value="${esc(store.state.name)}" autocomplete="off"></label><div class="acts"><button class="btn" data-act="close">Cancel</button><button class="btn gold" data-act="rename-yes">Save name</button></div>`),
  'rename-yes': () => { const n = $('#new-name').value.trim(); if (n) act(s => { s.name = n.slice(0, LIMITS.playerNameLength); }); closeSheet(); },
  settings: () => openSheet(view.settings(store.state, store.saved, !!store.backup())),
  export: () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(store.state)], { type: 'application/json' }));
    a.download = `irl-save-${dayKey(Date.now())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('Save file requested', 'If nothing downloads, use Copy as text.');
  },
  copy: async () => { const str = JSON.stringify(store.state); try { await navigator.clipboard.writeText(str); toast('Save copied', 'Paste it somewhere safe.'); } catch { const t = $('#import-text'); t.value = str; t.focus(); t.select(); toast('Copy was blocked', 'Your save is in the text box, ready to copy.'); } },
  import: () => review($('#import-text').value),
  'import-yes': () => adopt(pending, 'Save restored'),
  restore: () => { const b = store.backup(); if (b) adopt(b, 'Earlier save restored'); },
  reset: () => openSheet(view.confirmSheet('Start over?', `This clears ${view.saveSummary(store.state)}. You can bring it back once from Settings.`, 'Start over', 'reset-yes')),
  'reset-yes': () => adopt(newSave(), 'A new story begins'),
};
function redrawWelcome(d) {
  const name = $('#hero-name').value, y = $('#sheet').scrollTop;
  openSheet(view.welcome(store.state)); $('#hero-name').value = name; $('#sheet').scrollTop = y;
  $(`[data-act="${d.act}"][data-id="${CSS.escape(d.id)}"]`, $('#sheet'))?.focus({ preventScroll: true });
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el) actions[el.dataset.act]?.({ ...el.dataset, rect: el.getBoundingClientRect() });
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'edit-form') saveDraft(); });
document.addEventListener('input', e => { if (e.target.id === 'log-q') refreshLog(); });
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'hide-owned') { ui.hideOwned = t.checked; render(); }
  if (t.id === 'title-pick') act(s => { s.title = s.titles.includes(t.value) ? t.value : null; });
  if (t.id === 'calm') act(s => { s.settings.calm = t.checked; });
  if (t.id === 'import-file' && t.files[0]) { if (t.files[0].size > 2e7) $('#import-err').textContent = 'That file is too large to be a save.'; else review(await t.files[0].text()); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'new-name') actions['rename-yes'](); });
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
// Another tab changed the save.
addEventListener('storage', e => { if (e.key === SAVE_KEY || e.key === null) { store.load(); shown.coins = store.state.coins; render(); } });
// Keep cooldowns and the midnight reset current.
const tick = () => { if (document.hidden) return; const d = dayKey(Date.now()), t = tab(); if (d !== today || t === 'home' || t === 'activities') { today = d; render(); if (sheetOpen()) refreshLog(); } };
setInterval(tick, 30000);
document.addEventListener('visibilitychange', tick);

render();
if (!store.state.onboarded) openSheet(view.welcome(store.state));
