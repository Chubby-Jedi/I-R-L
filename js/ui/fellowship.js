// Fellowship screens. They see only public profiles, never a save, except to draw your own controls.
import { CATEGORIES } from '../data/activities.js';
import { ACHIEVEMENTS, TITLE } from '../data/progression.js';
import { BY_ID, RARITIES } from '../data/cosmetics.js';
import { LIMITS } from '../data/config.js';
import { levelOf, statOf } from '../core/game.js';
import { hero, CROPS } from '../core/art.js';
import { icon, coin } from '../core/icons.js';
import { REACTIONS } from '../social/demo.js';
import { publicProfile } from '../social/privacy.js';
import { esc, plural, sheetHead } from './dom.js';
import { bar, emblem, figure, pressed, confirmSheet } from './screens.js';

const ACH = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a]));
const ago = (t, now) => { const h = (now - t) / 3600000; return h < 1 ? 'Within the last hour' : h < 24 ? `About ${plural(Math.round(h), 'hour')} ago` : h < 48 ? 'Yesterday' : `${Math.floor(h / 24)} days ago`; };
const face = p => `<span class="face">${hero(p.look, p.equipped, { view: CROPS.bust })}</span>`;
const rank = p => `${esc(TITLE[p.title]?.name ?? 'Adventurer')}, level ${levelOf(p.xp).level}`;

function says(p, e) {
  const who = `<b>${esc(p.name)}</b> `;
  if (e.kind === 'activity') return `${who}completed ${e.name ? `"${esc(e.name)}"` : `a ${CATEGORIES[e.cat].stat} deed`}`;
  if (e.kind === 'title') return `${who}earned the title <b>${esc(TITLE[e.ref].name)}</b>`;
  if (e.kind === 'level') return `${who}reached <b>level ${esc(e.ref)}</b>`;
  if (e.kind === 'achievement') return `${who}earned <b>${esc(ACH[e.ref].name)}</b>`;
  return `${who}claimed <b>${esc(BY_ID[e.ref].name)}</b> (${RARITIES[BY_ID[e.ref].rarity].name.toLowerCase()})`;
}
const gains = e => e.kind !== 'activity' ? '' : `<p class="gains">${e.coins ? `<span>+${e.coins} ${coin}<span class="sr"> coins</span></span><span class="xp">+${e.xp} XP</span><span style="color:${CATEGORIES[e.cat].color}">+${e.xp} ${CATEGORIES[e.cat].stat} XP</span>` : 'Recorded'}</p>`;
const post = (p, e, now) => `<li class="post ${e.kind === 'activity' ? '' : 'big-news'}"><button class="facebtn" data-act="profile" data-id="${esc(p.id)}" aria-label="${esc(p.name)}'s profile">${face(p)}</button><div class="grow"><p>${says(p, e)}</p><small>${rank(p)} · ${ago(e.t, now)}</small>${gains(e)}
  <div class="react">${e.reactions.map(r => `<button data-act="react" data-id="${esc(e.id)}" data-key="${r.kind}" ${pressed(r.mine)}>${icon(REACTIONS[r.kind].icon)}${REACTIONS[r.kind].name}${r.count ? ` <span class="num">${r.count}</span>` : ''}</button>`).join('')}</div></div></li>`;

const person = (p, buttons) => `<li class="row person"><button class="facebtn" data-act="profile" data-id="${esc(p.id)}" aria-label="${esc(p.name)}'s profile">${face(p)}</button><div class="txt"><b>${esc(p.name)}</b><small>@${esc(p.username)}</small><small>${rank(p)}</small></div><div class="acts">${buttons}</div></li>`;
const act = (a, id, label, cls = '') => `<button class="opt ${cls}" data-act="${a}" data-id="${esc(id)}">${label}</button>`;
function relation(f, p) {
  if (f.friends.some(x => x.id === p.id)) return `<span class="on">Friend</span>`;
  if (f.incoming.some(x => x.id === p.id)) return act('accept', p.id, 'Accept', 'yes') + act('decline', p.id, 'Decline');
  if (f.sent.some(x => x.id === p.id)) return `<span class="soft">Request sent</span>${act('cancelreq', p.id, 'Cancel')}`;
  return act('request', p.id, 'Add friend', 'yes');
}
export const searchResults = (f, ui) => !ui.query.trim() ? '' : ui.results.length ? `<ul class="list">${ui.results.map(p => person(p, relation(f, p))).join('')}</ul>` : `<p class="empty">No player has that username.</p>`;

export function fellowship(s, ui, now, f, username) {
  const tabs = [['feed', 'Feed'], ['friends', `Friends${f?.incoming.length ? ` (${f.incoming.length} new)` : ''}`], ['me', 'My profile']];
  const head = `<div class="head"><h1>Fellowship</h1></div>${f?.demo ? `<p class="demo"><b>Demo.</b> Everyone here is fictional and lives only on this device. Nothing you do is sent to anyone.</p>` : ''}<div class="chips" role="group" aria-label="Fellowship sections">${tabs.map(([k, n]) => `<button class="chip" data-act="feltab" data-id="${k}" ${pressed(ui.fel === k)}>${n}</button>`).join('')}</div>`;
  if (!f) return `<div class="page">${head}<p class="panel empty">Gathering the fellowship…</p></div>`;
  return `<div class="page narrow">${head}${ui.fel === 'feed' ? feed(f, now) : ui.fel === 'friends' ? friends(f, ui) : me(s, now, username)}</div>`;
}
const feed = (f, now) => f.feed.length ? `<ul class="list">${f.feed.map(e => post(f.friends.find(p => p.id === e.who), e, now)).join('')}</ul>` : `<p class="panel empty">${f.friends.length ? 'All quiet for now.' : 'Add a friend and their good news will show up here.'}</p>`;
const friends = (f, ui) => `<section class="panel"><h2>Find a player</h2><input type="search" id="friend-q" aria-label="Search by username" placeholder="Search by username" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(ui.query)}">${f.demo ? '<p class="soft">Try "lark", "priya", "finn" or "yuki". Demo players accept after a few seconds.</p>' : ''}<div id="friend-results">${searchResults(f, ui)}</div></section>
  ${f.incoming.length ? `<section class="list"><h2>Friend requests</h2><ul class="list">${f.incoming.map(p => person(p, relation(f, p))).join('')}</ul></section>` : ''}
  ${f.sent.length ? `<section class="list"><h2>Sent</h2><ul class="list">${f.sent.map(p => person(p, relation(f, p))).join('')}</ul></section>` : ''}
  <section class="list"><h2>Friends</h2>${f.friends.length ? `<ul class="list">${f.friends.map(p => person(p, act('profile', p.id, 'View'))).join('')}</ul>` : '<p class="panel empty">No friends here yet.</p>'}</section>
  ${f.blocked.length ? `<section class="list"><h2>Blocked</h2><ul class="list">${f.blocked.map(p => `<li class="row person"><div class="txt"><b>${esc(p.name)}</b><small>@${esc(p.username)}</small></div>${act('unblock', p.id, 'Unblock')}</li>`).join('')}</ul></section>` : ''}`;

export function profileBody(p, now) {
  const l = levelOf(p.xp);
  return `<div class="preview tallp">${figure(p)}</div><div class="center"><p class="big">${esc(p.name)}</p><p class="goldtext">${esc(TITLE[p.title]?.name ?? 'Adventurer')}</p><p class="soft">${p.username ? `@${esc(p.username)}, level ${l.level}` : `Level ${l.level}`}</p></div>
  ${p.achievements.length ? `<h3>Achievements</h3><div class="ach">${p.achievements.map(id => `<div><span class="medal">${icon('trophy')}</span><div class="grow"><b>${ACH[id].name}</b><small>${ACH[id].text}</small></div></div>`).join('')}</div>` : ''}
  <h3>Stats</h3>${p.stats ? `<div class="ministats">${Object.entries(CATEGORIES).map(([k, c]) => { const t = statOf(p.stats[k] ?? 0); return `<div>${emblem(k)}<span class="grow"><span class="top"><span>${c.stat}</span><b>${t.level}</b></span>${bar(t.into, t.need, c.color, c.stat)}</span></div>`; }).join('')}</div>` : `<p class="soft">${esc(p.name)} keeps their stats private.</p>`}
  <h3>Recent activity</h3>${p.events.length ? `<ul class="hist">${p.events.slice(0, 8).map(e => `<li><span>${says(p, e)}<small>${ago(e.t, now)}</small>${gains(e)}</span></li>`).join('')}</ul>` : `<p class="soft">Nothing shared lately.</p>`}`;
}
export const profileSheet = (f, p, now) => `${sheetHead('Profile')}${p.demo ? '<p class="demo"><b>Demo player.</b> Not a real person.</p>' : ''}${profileBody(p, now)}<div class="acts">${f.friends.some(x => x.id === p.id) ? act('unfriend', p.id, 'Remove friend') : f.blocked.some(x => x.id === p.id) ? '' : relation(f, p)}${act('block', p.id, 'Block', 'danger')}</div>`;
export const removeSheet = p => confirmSheet('Remove friend?', `${esc(p.name)} will leave your feed. They are not told, and you can add them again later.`, 'Remove friend', 'unfriend-yes', `data-id="${esc(p.id)}"`);
export const blockSheet = p => confirmSheet('Block this player?', `${esc(p.name)} will not be able to find you or see anything you share. They are not told.`, 'Block player', 'block-yes', `data-id="${esc(p.id)}"`);

function me(s, now, username) {
  const got = ACHIEVEMENTS.filter(a => s.achievements[a.id]), v = s.privacy;
  return `<div class="duo"><section class="panel"><h2>What friends can see</h2><p class="soft">This is your whole public profile.${username ? ' Someone who searches your username sees only your hero, name, title and level.' : ''}</p>${username ? `<label class="f" for="username">Username<input type="text" id="username" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(username)}"></label><p class="err" id="username-err" role="alert"></p><button class="btn" data-act="username">Save username</button>` : ''}${profileBody(publicProfile(s), now)}</section>
  <section class="panel"><h2>Privacy</h2><p class="soft">Private activities earn full rewards. Names you type, coin totals and your save are never shared.</p>
  <label class="switch"><input type="checkbox" id="pv-all" ${s.settings.private ? 'checked' : ''}>Keep all new check-ins private</label>
  <fieldset><legend>Share activities from</legend>${Object.entries(CATEGORIES).map(([k, c]) => `<label class="switch"><input type="checkbox" data-share="${k}" ${v.share[k] ? 'checked' : ''}>${emblem(k)}<span>${c.name}${c.shared ? '' : '<small>Private unless you turn it on</small>'}</span></label>`).join('')}<p class="soft">Turning one off also hides what you shared from it before.</p></fieldset>
  <fieldset><legend>Profile</legend><label class="switch"><input type="checkbox" id="pv-stats" ${v.stats ? 'checked' : ''}>Show my stat levels</label><label class="switch"><input type="checkbox" id="pv-ach" ${v.achievements ? 'checked' : ''}>Show achievements</label></fieldset>
  ${v.achievements && got.length ? `<fieldset><legend>Featured achievements, up to ${LIMITS.showcase}</legend><div class="opts">${got.map(a => `<button class="opt" data-act="pick" data-id="${a.id}" ${pressed(v.picks.includes(a.id))}>${a.name}</button>`).join('')}</div></fieldset>` : ''}</section></div>`;
}
