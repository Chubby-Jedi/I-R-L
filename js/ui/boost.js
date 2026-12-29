// Exceptional Effort: the small button beside a finished deed, and the page it opens. The rules are in core/boost.js.
import { BOOST } from '../data/config.js';
import { boostOf, boostState, boostsOn } from '../core/boost.js';
import { icon, coin } from '../core/icons.js';
import { esc, sheetHead } from './dom.js';

export const boostMark = (s, e, now) => e.boost ? `<span class="boosted">${icon('star')}Exceptional effort, +${e.boost.coins} ${coin}${e.boost.note ? `<span class="soft"> ${esc(e.boost.note)}</span>` : ''}</span>`
  : boostState(s, e, now) === 'ready' ? `<button class="boostbtn" data-act="boost" data-id="${esc(e.id)}">${icon('star')}Went all out?</button>` : '';
export function boostSheet(s, e) {
  const b = boostOf(e), left = BOOST.perDay - boostsOn(s, e.day).length;
  return `${sheetHead('Exceptional effort')}<p><b>${esc(e.name)}</b></p><p>Did you go well beyond the usual? The whole kitchen instead of a tidy, the whole garage instead of one shelf. Then this deed earns a little more.</p>
  <p class="big goldtext boostpay">+${b.coins} ${coin} and +${b.xp} XP</p>
  <label class="f" for="boost-note">What did you do? <span class="soft">Optional, and only you see it</span><input type="text" id="boost-note" maxlength="${BOOST.noteLength}" autocomplete="off" placeholder="Scrubbed every cupboard, top to bottom"></label>
  <button class="btn gold wide" data-act="boost-yes" data-id="${esc(e.id)}">${icon('star')}Mark as exceptional</button><p class="soft">${left} of ${BOOST.perDay} left today. An ordinary day's work is already worth its full reward.</p>`;
}
