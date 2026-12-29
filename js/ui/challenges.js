// The Challenges tab of the Fellowship: this week's shared goal, who has added what, invitations, and what finishing them together earns.
// It sees names and numbers only. See irl.challenge_view() in supabase/1-schema.sql for everything that ever leaves a player's account.
import { CHALLENGES, CHALLENGE, GROUP, TOGETHER } from '../data/challenges.js';
import { BY_ID } from '../data/cosmetics.js';
import { weekDays } from '../core/time.js';
import { icon } from '../core/icons.js';
import { esc, plural, sheetHead } from './dom.js';
import { bar, pressed, preview, rarityTag } from './parts.js';
import { weekLeft } from './weekly.js';

const mark = c => `<span class="goalmark">${icon(c.icon)}</span>`, unit = (c, n) => plural(n, c.unit);
const PRIVATE = 'Your group sees your hero\'s name and a number. Never which activities, categories or notes.';

function members(ch, c) {
  return `<ul class="crew">${ch.members.map(m => { const most = c.each || c.most, met = m.joined && m.value >= (c.all ? c.each : 1); return `<li class="${m.joined ? '' : 'asked'} ${met ? 'met' : ''}"><span class="top"><b>${m.you ? 'You' : m.name ? esc(m.name) : 'A friend of a friend'}</b><span class="num">${m.joined ? `${unit(c, m.value)}${c.all ? ` of ${c.each}` : ''}` : 'Invited'}</span></span>${m.joined ? bar(m.value, most, met ? 'var(--good)' : 'var(--gold)', `${m.you ? 'Your' : 'Their'} part`) : ''}</li>`; }).join('')}</ul>`;
}
function running(ch, demo, now, last) {
  const c = CHALLENGE[ch.kind], joined = ch.members.filter(m => m.joined).length;
  return `<section class="panel challenge ${ch.done ? 'done' : ''}"><div class="head"><div class="chead">${mark(c)}<div><h2>${c.name}</h2><small class="soft">${last ? 'Last week. The reward waits for you until Sunday night.' : `${demo ? 'Demo challenge · ' : ''}${weekLeft(now)}`}</small></div></div>${demo ? '<span class="tag">Demo</span>' : ''}</div>
  <p>${c.text}</p>${bar(ch.total, ch.target, ch.done ? 'var(--good)' : 'var(--gold)', 'Progress of the group')}<p class="together"><b class="num">${ch.total} of ${ch.target}</b> <span class="soft">${ch.done ? 'Done together!' : joined < GROUP.least ? 'It starts to count for the group once a friend joins.' : 'together so far'}</span></p>
  ${members(ch, c)}<p class="soft">${c.limit} ${PRIVATE}</p>
  <div class="acts">${ch.done && !ch.won ? `<button class="btn gold" data-act="chclaim" data-id="${esc(ch.id)}">${icon('chest')}${demo ? 'See the reward' : 'Take the reward'}</button>` : ch.won ? `<span class="on">${icon('check')}Reward taken</span>` : ''}${!last && !ch.done && ch.mine && ch.members.length < GROUP.most ? `<button class="btn" data-act="chask" data-id="${ch.kind}">${icon('plus')}Ask more friends</button>` : ''}${last || ch.done ? '' : `<button class="btn" data-act="chleave" data-id="${esc(ch.id)}">Leave</button>`}</div></section>`;
}
function rewards(s, wins, demo) {
  return `<section class="list"><div class="head"><h2>Earned together</h2><span class="soft">${demo ? 'Real ones need an account' : `${plural(wins, 'challenge')} finished`}</span></div><ul class="crewgifts">${TOGETHER.map(r => { const c = BY_ID[r.id], got = !demo && wins >= r.n; return `<li class="k-${c.rarity} ${got ? 'got' : ''}"><button class="wishpic" data-act="view" data-id="${c.id}" aria-label="Look at ${esc(c.name)}">${preview(s, c)}</button><b>${esc(c.name)}</b>${rarityTag(c.rarity)}<small>${got ? 'Yours' : `Finish ${plural(r.n, 'challenge')}`}</small></li>`; }).join('')}</ul><p class="soft">Looks only. Nothing here makes a hero stronger, and there is always another week.</p></section>`;
}
export function challengesTab(s, now, f, ch) {
  if (!ch) return '<p class="panel empty">Challenges could not be fetched. Check your connection and open this tab again.</p>';
  const demo = f.demo;
  return `${ch.last ? running(ch.last, demo, now, true) : ''}${ch.invites.length ? `<section class="list"><h2>Invitations</h2><ul class="list">${ch.invites.map(i => `<li class="row person">${mark(CHALLENGE[i.kind])}<div class="txt"><b>${CHALLENGE[i.kind].name}</b><small>From ${esc(i.from)}</small><small>${CHALLENGE[i.kind].text}</small></div><div class="acts">${ch.current ? '' : `<button class="opt yes" data-act="chjoin" data-id="${esc(i.id)}">Join</button>`}<button class="opt" data-act="chno" data-id="${esc(i.id)}">No thanks</button></div></li>`).join('')}</ul>${ch.current ? '<p class="soft">You are in one already this week.</p>' : ''}</section>` : ''}
  ${ch.current ? running(ch.current, demo, now) : `<section class="list"><div class="head"><h2>Start one this week</h2><span class="soft">${weekLeft(now)}</span></div><p class="soft">Entirely optional. Pick a challenge and up to ${GROUP.most - 1} friends.</p><ul class="list">${CHALLENGES.map(c => `<li class="row">${mark(c)}<div class="txt"><b>${c.name}</b><small>${c.text}</small></div><button class="opt yes" data-act="chask" data-id="${c.id}">Choose</button></li>`).join('')}</ul></section>`}
  ${rewards(s, ch.wins, demo)}`;
}
export function askSheet(kind, f, ch, picked) {
  const c = CHALLENGE[kind], inIt = new Set((ch.current?.members ?? []).map(m => m.id)), free = f.friends.filter(p => !inIt.has(p.id)), room = GROUP.most - Math.max(1, ch.current?.members.length ?? 1);
  return `${sheetHead(c.name)}<p>${c.text}</p><p class="soft">${c.limit} ${PRIVATE}</p>${f.demo ? '<p class="demo"><b>Demo.</b> These friends are fictional. They join at once and their numbers are made up on this device.</p>' : ''}
  ${free.length ? `<fieldset><legend>Who comes along? Up to ${room}</legend><div class="opts">${free.map(p => `<button type="button" class="opt" data-act="chpick" data-id="${esc(p.id)}" data-key="${kind}" ${pressed(picked.includes(p.id))} ${picked.length >= room && !picked.includes(p.id) ? 'disabled' : ''}>${esc(p.name)}</button>`).join('')}</div></fieldset><button class="btn gold wide" data-act="chstart" data-id="${kind}" ${picked.length ? '' : 'disabled'}>${ch.current ? 'Send invitations' : 'Start the challenge'}</button>` : `<p>You need a friend for this one.</p><button class="btn gold wide" data-act="chfriends">Find friends</button>`}`;
}
