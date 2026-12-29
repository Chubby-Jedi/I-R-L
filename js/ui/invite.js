// The Invite tab of the Fellowship. It shows counts only. The server decides who counts and what may be claimed.
import { REFERRAL } from '../data/config.js';
import { REFERRALS } from '../data/referrals.js';
import { BY_ID } from '../data/cosmetics.js';
import { TITLES } from '../data/progression.js';
import { icon } from '../core/icons.js';
import { esc, plural } from './dom.js';
import { bar, preview, rarityTag } from './parts.js';

export const inviteLink = code => `${location.origin}${location.pathname}?ref=${encodeURIComponent(code)}`;
export const inviteText = code => `Come level up your real life with me in I-R-L. ${inviteLink(code)}`;
const RULE = `A friend counts once they are new here, finish making a hero and log ${REFERRAL.deeds} paid deeds over at least ${REFERRAL.days} different days. They get ${REFERRAL.welcome} coins when they do.`;
// v: what my_referrals() returned, or null while it loads. Guests see the rewards and how to start.
export function invite(s, v, { guest = false, error = '', button = '' } = {}) {
  const have = v?.joined ?? 0, claimed = v?.claimed ?? [], model = { ...s, equipped: { ...s.equipped } };
  const top = guest ? `<p>${RULE}</p><p class="soft">Invites need an account, so the server can check them and nobody loses a reward.</p>${button}`
    : !v ? `<p class="soft">${error || 'Fetching your invite…'}</p>${error ? '<button class="btn" data-act="invitereload">Try again</button>' : ''}`
    : `<p>${RULE}</p><p class="code"><span class="soft">Your code</span><b id="invite-code">${esc(v.code)}</b></p><div class="acts"><button class="btn gold" data-act="inviteshare">${icon('users')}Share invite link</button><button class="btn" data-act="invitecopy">${icon('link')}Copy link</button></div><p class="soft">You choose who gets it. I-R-L never sees your contacts and never writes to anyone.</p>`;
  const mine = v?.invited ? `<section class="panel"><h2>You were invited</h2>${v.invited.done ? `<p>You made it. Your ${REFERRAL.welcome} welcome coins are in your purse.</p>` : `<p>Your ${REFERRAL.welcome} welcome coins arrive after ${REFERRAL.deeds} paid deeds over ${REFERRAL.days} different days.</p>${bar(v.invited.deeds, REFERRAL.deeds, 'var(--gold)', 'Paid deeds')}<p class="soft num">${Math.min(v.invited.deeds, REFERRAL.deeds)} of ${REFERRAL.deeds} deeds, ${Math.min(v.invited.days, REFERRAL.days)} of ${REFERRAL.days} days</p>`}</section>`
    : v?.canEnter ? `<section class="panel"><h2>Did a friend invite you?</h2><label class="f">Their code<input type="text" id="invite-enter" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><p class="err" id="invite-err" role="alert"></p><button class="btn" data-act="inviteuse">Use code</button></section>` : '';
  return `<section class="panel"><h2>Invite friends</h2>${top}</section>${mine}
  <section class="panel"><div class="head"><h2>Friend rewards</h2><span class="soft num">${guest || !v ? '' : `${plural(have, 'friend')} joined${v.waiting ? `, ${v.waiting} getting started` : ''}`}</span></div>
  <ul class="list ladder2">${REFERRALS.map(r => { const c = BY_ID[r.id], title = TITLES.find(t => t.referral === r.n), got = claimed.includes(r.n);
    return `<li class="row k-${c.rarity}"><button class="thumb k-${c.rarity}" data-act="view" data-id="${c.id}" aria-label="Look at ${esc(c.name)}">${preview(model, c)}</button><div class="txt"><b>${esc(c.name)}</b><small>${rarityTag(c.rarity)}${title ? ` and the title "${title.name}"` : ''}</small><div class="prog">${bar(have, r.n, got ? 'var(--good)' : 'var(--gold)', `${plural(r.n, 'friend')} for ${esc(c.name)}`)}<span class="num">${Math.min(have, r.n)} of ${r.n}</span></div></div>${got ? '<span class="on">Claimed</span>' : v && have >= r.n ? `<button class="btn gold" data-act="inviteclaim" data-id="${r.n}">Claim</button>` : icon('lock')}</li>`; }).join('')}</ul><p class="soft">Looks and a title, never an advantage.</p></section>`;
}
