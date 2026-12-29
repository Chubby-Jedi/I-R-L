// Fellowship screens. They see only public profiles, never a save, except to draw your own controls.
import { CATEGORIES } from '../data/activities.js';
import { ACHIEVEMENTS, TITLE } from '../data/progression.js';
import { BY_ID, RARITIES } from '../data/cosmetics.js';
import { LIMITS } from '../data/config.js';
import { levelOf, statOf } from '../core/game.js';
import { hero, CROPS } from '../core/art.js';
import { lookOf } from '../core/colors.js';
import { invite } from './invite.js';
import { challengesTab } from './challenges.js';
import { icon, coin } from '../core/icons.js';
import { REACTIONS } from '../social/demo.js';
import { publicProfile } from '../social/privacy.js';
import { esc, plural, sheetHead } from './dom.js';
import { ACH, bar, confirmSheet, emblem, figure, pressed, preview } from './parts.js';
import { badge } from './badges.js';
import { TIER_RANK, tierBadge } from './climb.js';
import { TIER } from '../data/paths.js';

const face = (p, cls = '') => `<span class="face ${cls}">${hero(lookOf(p), p.equipped, { view: CROPS.bust })}</span>`;
const titleRarity = p => TITLE[p.title]?.rarity ?? 'common';
const rank = p => `<span class="ptitle k-${titleRarity(p)}">${esc(TITLE[p.title]?.name ?? 'Adventurer')}</span>, level ${levelOf(p.xp).level}`;
// Fictional players carry this everywhere they appear, so nobody mistakes them for a person.
const demoTag = p => p.demo ? '<span class="tag">Demo</span>' : '';

// "12 minutes ago", then the clock, then the date. The full date is in the tooltip.
function when(t, now) {
  const d = new Date(t), min = Math.max(0, Math.round((now - t) / 60000)), clock = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), day = x => new Date(x).toDateString();
  const text = min < 1 ? 'Just now' : min < 60 ? `${plural(min, 'minute')} ago` : day(t) === day(now) ? `${plural(Math.round(min / 60), 'hour')} ago, ${clock}` : day(t) === day(now - 86400000) ? `Yesterday, ${clock}` : `${d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}, ${clock}`;
  return `<time datetime="${d.toISOString()}" title="${esc(d.toLocaleString())}">${text}</time>`;
}
const rarityOf = e => e.kind === 'title' ? TITLE[e.ref].rarity : e.kind === 'achievement' ? ACH[e.ref].rarity : e.kind === 'item' ? BY_ID[e.ref].rarity : e.kind === 'tier' ? TIER_RANK[TIER[e.ref].n - 1] : e.kind === 'level' ? (e.ref % 10 ? 'uncommon' : 'rare') : null;
const RARE = ['epic', 'legendary', 'mythic'];
function says(p, e) {
  const who = `<b>${esc(p.name)}</b> `;
  if (e.kind === 'activity') return `${who}completed ${e.name ? `"${esc(e.name)}"` : `a ${CATEGORIES[e.cat].stat} deed`}`;
  if (e.kind === 'title') return `${who}earned the title <b>${esc(TITLE[e.ref].name)}</b>`;
  if (e.kind === 'tier') return `${who}finished tier ${TIER[e.ref].n} of <b>${esc(TIER[e.ref].path.name)}</b>`;
  if (e.kind === 'level') return `${who}reached <b>level ${esc(e.ref)}</b>`;
  if (e.kind === 'achievement') return `${who}earned <b>${esc(ACH[e.ref].name)}</b>`;
  return `${who}claimed <b>${esc(BY_ID[e.ref].name)}</b>`;
}
const pictureOf = (p, e) => e.kind === 'item' ? `<span class="thumb k-${rarityOf(e)}">${preview(p, BY_ID[e.ref])}</span>` : e.kind === 'tier' ? tierBadge(TIER[e.ref]) : badge(e.kind === 'title' ? TITLE[e.ref].level ?? 'crown' : e.kind === 'level' ? Number(e.ref) : ACH[e.ref].icon, rarityOf(e), { stat: e.kind === 'title' ? TITLE[e.ref].stat : '' });
const gains = e => e.kind !== 'activity' ? '' : `<p class="gains">${e.coins ? `<span class="gain">${coin}+${e.coins}<span class="sr"> coins</span></span><span class="gain xp"><i class="xpgem">XP</i>+${e.xp}<span class="sr"> XP</span></span><span class="gain" style="color:${CATEGORIES[e.cat].color}">${emblem(e.cat)}+${e.xp} ${CATEGORIES[e.cat].stat}</span>` : 'Recorded'}</p>`;
function post(p, e, now) {
  const r = rarityOf(e), loud = RARE.includes(r);
  return `<li class="post ${r ? `big-news k-${r}` : ''} ${loud ? 'loud' : ''}">${loud ? `<p class="banner">${RARITIES[r].name} ${e.kind === 'item' ? 'treasure' : e.kind}</p>` : ''}<button class="facebtn" data-act="profile" data-id="${esc(p.id)}" aria-label="${esc(p.name)}'s profile">${face(p, 'large')}</button><div class="grow"><p>${says(p, e)}</p><small class="byline">${demoTag(p)}${rank(p)}</small><small>${when(e.t, now)}</small>${gains(e)}</div>${r ? `<div class="trophy">${pictureOf(p, e)}</div>` : ''}
  <div class="react">${e.reactions.map(x => `<button data-act="react" data-id="${esc(e.id)}" data-key="${x.kind}" ${pressed(x.mine)}>${icon(REACTIONS[x.kind].icon)}${REACTIONS[x.kind].name}${x.count ? ` <span class="num">${x.count}</span>` : ''}</button>`).join('')}</div></li>`;
}

const person = (p, buttons) => `<li class="row person"><button class="facebtn" data-act="profile" data-id="${esc(p.id)}" aria-label="${esc(p.name)}'s profile">${face(p)}</button><div class="txt"><b>${esc(p.name)} ${demoTag(p)}</b><small>@${esc(p.username)}</small><small>${rank(p)}</small></div><div class="acts">${buttons}</div></li>`;
const act = (a, id, label, cls = '') => `<button class="opt ${cls}" data-act="${a}" data-id="${esc(id)}">${label}</button>`;
function relation(f, p) {
  if (f.friends.some(x => x.id === p.id)) return `<span class="on">Friend</span>`;
  if (f.incoming.some(x => x.id === p.id)) return act('accept', p.id, 'Accept', 'yes') + act('decline', p.id, 'Decline');
  if (f.sent.some(x => x.id === p.id)) return `<span class="soft">Request sent</span>${act('cancelreq', p.id, 'Cancel')}`;
  return act('request', p.id, 'Add friend', 'yes');
}
export const searchResults = (f, ui) => !ui.query.trim() ? '' : ui.results.length ? `<ul class="list">${ui.results.map(p => person(p, relation(f, p))).join('')}</ul>` : `<p class="empty">No player has that username.</p>`;

export function fellowship(s, ui, now, f, username, invites) {
  const tabs = [['feed', 'Feed'], ['together', `Challenges${ui.challenges?.invites.length ? ` (${ui.challenges.invites.length})` : ''}`], ['friends', `Friends${f?.incoming.length ? ` (${f.incoming.length} ${f.demo ? 'demo' : 'new'})` : ''}`], ['invite', 'Invite'], ['me', 'My profile']];
  const head = `<div class="head"><h1>Fellowship</h1></div>${f?.demo && ui.fel !== 'invite' ? `<p class="demo"><b>Demo.</b> Everyone here is fictional and lives only on this device. Nothing you do is sent to anyone. Check-ins you share appear only in My profile, so you can see how sharing would look.</p>` : ''}<div class="chips" role="group" aria-label="Fellowship sections">${tabs.map(([k, n]) => `<button class="chip" data-act="feltab" data-id="${k}" ${pressed(ui.fel === k)}>${n}</button>`).join('')}</div>`;
  if (!f) return `<div class="page">${head}<p class="panel empty">Gathering the fellowship…</p></div>`;
  return `<div class="page narrow">${head}${ui.fel === 'feed' ? feed(f, now) : ui.fel === 'together' ? challengesTab(s, now, f, ui.challenges) : ui.fel === 'friends' ? friends(f, ui) : ui.fel === 'invite' ? invite(s, ui.invite, invites) : me(s, now, username)}</div>`;
}
const feed = (f, now) => f.feed.length ? `<ul class="list">${f.feed.map(e => post(f.friends.find(p => p.id === e.who), e, now)).join('')}</ul>` : `<p class="panel empty">${f.friends.length ? 'All quiet for now.' : 'Add a friend and their good news will show up here.'}</p>`;
const friends = (f, ui) => `<section class="panel"><h2>Find a player</h2><input type="search" id="friend-q" aria-label="Search by username" placeholder="Search by username" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(ui.query)}">${f.demo ? '<p class="soft">Try "lark", "priya", "finn" or "yuki". Demo players accept after a few seconds.</p>' : ''}<div id="friend-results">${searchResults(f, ui)}</div></section>
  ${f.incoming.length ? `<section class="list"><h2>${f.demo ? 'Demo friend requests' : 'Friend requests'}</h2><ul class="list">${f.incoming.map(p => person(p, relation(f, p))).join('')}</ul></section>` : ''}
  ${f.sent.length ? `<section class="list"><h2>Sent</h2><ul class="list">${f.sent.map(p => person(p, relation(f, p))).join('')}</ul></section>` : ''}
  <section class="list"><h2>Friends</h2>${f.friends.length ? `<ul class="list">${f.friends.map(p => person(p, act('profile', p.id, 'View'))).join('')}</ul>` : '<p class="panel empty">No friends here yet.</p>'}</section>
  ${f.blocked.length ? `<section class="list"><h2>Blocked</h2><ul class="list">${f.blocked.map(p => `<li class="row person"><div class="txt"><b>${esc(p.name)}</b><small>@${esc(p.username)}</small></div>${act('unblock', p.id, 'Unblock')}</li>`).join('')}</ul></section>` : ''}`;

// The public profile. It is drawn only from what social/privacy.js lets out.
export function profileBody(p, now) {
  const l = levelOf(p.xp), stats = p.stats && Object.entries(CATEGORIES).map(([k, c]) => ({ k, c, t: statOf(p.stats[k] ?? 0) }));
  return `<div class="hero-card k-${titleRarity(p)}"><div class="preview tallp">${figure(p)}<span class="lvl"><small>Level</small>${l.level}</span></div><div class="plate"><p class="big">${esc(p.name)}</p><p class="ptitle k-${titleRarity(p)}">${esc(TITLE[p.title]?.name ?? 'Adventurer')}</p>${p.username ? `<p class="soft">@${esc(p.username)} ${p.demo ? demoTag(p) : ''}</p>` : ''}</div></div>
  ${p.achievements.length ? `<h3>Featured achievements</h3><ul class="medals show">${p.achievements.map(id => `<li class="medal has k-${ACH[id].rarity}">${badge(ACH[id].icon, ACH[id].rarity)}<b>${ACH[id].name}</b><small>${ACH[id].text}</small></li>`).join('')}</ul>` : ''}
  <h3>Stats</h3>${stats ? `<div class="ministats">${stats.map(({ k, c, t }) => `<div>${emblem(k)}<span class="grow"><span class="top"><span>${c.stat}</span><b>${t.level}</b></span>${bar(t.into, t.need, c.color, c.stat)}</span></div>`).join('')}</div>` : `<p class="soft">${esc(p.name)} keeps their stats private.</p>`}
  <h3>Recent activity</h3>${p.events.length ? `<ul class="hist">${p.events.slice(0, 8).map(e => `<li><span>${says(p, e)}<small>${when(e.t, now)}</small>${gains(e)}</span>${rarityOf(e) ? pictureOf(p, e) : ''}</li>`).join('')}</ul>` : `<p class="soft">Nothing shared lately.</p>`}`;
}
export const profileSheet = (f, p, now) => `${sheetHead('Profile')}${p.demo ? '<p class="demo"><b>Demo player.</b> Not a real person.</p>' : ''}${profileBody(p, now)}${p.hold ? `<button class="btn gold wide" data-act="visit" data-id="${esc(p.id)}">${icon('castle')}Visit their Stronghold</button>` : ''}<div class="acts">${f.friends.some(x => x.id === p.id) ? act('unfriend', p.id, 'Remove friend') : f.blocked.some(x => x.id === p.id) ? '' : relation(f, p)}${act('block', p.id, 'Block', 'danger')}</div>`;
export const removeSheet = p => confirmSheet('Remove friend?', `${esc(p.name)} will leave your feed. They are not told, and you can add them again later.`, 'Remove friend', 'unfriend-yes', `data-id="${esc(p.id)}"`);
export const blockSheet = p => confirmSheet('Block this player?', `${esc(p.name)} will not be able to find you or see anything you share. They are not told.`, 'Block player', 'block-yes', `data-id="${esc(p.id)}"`);

function me(s, now, username) {
  const got = ACHIEVEMENTS.filter(a => s.achievements[a.id]), v = s.privacy;
  return `<div class="duo"><section class="panel"><h2>What friends can see</h2><p class="soft">This is your whole public profile.${username ? ' Someone who searches your username sees only your hero, name, title and level.' : ''}</p>${username ? `<label class="f" for="username">Username<input type="text" id="username" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(username)}"></label><p class="err" id="username-err" role="alert"></p><button class="btn" data-act="username">Save username</button>` : ''}${profileBody(publicProfile(s), now)}</section>
  <section class="panel"><h2>Privacy</h2><p class="soft">Private activities earn full rewards. Names you type, coin totals and your save are never shared.</p>
  <label class="switch"><input type="checkbox" id="pv-all" ${s.settings.private ? 'checked' : ''}>Keep all new check-ins private</label>
  <fieldset><legend>Share activities from</legend>${Object.entries(CATEGORIES).map(([k, c]) => `<label class="switch"><input type="checkbox" data-share="${k}" ${v.share[k] ? 'checked' : ''}>${emblem(k)}<span>${c.name}${c.shared ? '' : '<small>Private unless you turn it on</small>'}</span></label>`).join('')}<p class="soft">Turning one off also hides what you shared from it before.</p></fieldset>
  <fieldset><legend>Profile</legend><label class="switch"><input type="checkbox" id="pv-stats" ${v.stats ? 'checked' : ''}>Show my stat levels</label><label class="switch"><input type="checkbox" id="pv-ach" ${v.achievements ? 'checked' : ''}>Show achievements</label><label class="switch"><input type="checkbox" id="pv-milestones" ${v.milestones ? 'checked' : ''}><span>Announce milestones<small>New titles, achievements and rare treasures appear in your friends' feeds. Never for a category you keep private.</small></span></label><label class="switch"><input type="checkbox" id="pv-hold" ${s.stronghold.shared ? 'checked' : ''}><span>Let friends visit my Stronghold<small>They see your rooms and what stands in them. Nothing about your coins or tasks.</small></span></label></fieldset>
  ${v.achievements && got.length ? `<fieldset><legend>Featured achievements, up to ${LIMITS.showcase}</legend><div class="opts">${got.map(a => `<button class="opt" data-act="pick" data-id="${a.id}" ${pressed(v.picks.includes(a.id))}>${a.name}</button>`).join('')}</div></fieldset>` : ''}</section></div>`;
}
