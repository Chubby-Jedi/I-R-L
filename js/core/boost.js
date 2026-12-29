// Exceptional Effort: a bonus on a finished deed that went well beyond the usual. Never offered where "more" can be harmful:
// exercise, food, sleep, spending and screen time. The server applies the same rules in irl.boosts(), from the same lists.
import { BOOST } from '../data/config.js';
import { STARTER_ACTIVITIES } from '../data/activities.js';
import { CATALOG } from '../data/catalog.js';
import { grantTitles, levelOf, statOf } from './game.js';
import { deedKey } from './match.js';
import { dayKey } from './time.js';

// Whole categories where every known deed qualifies, except the ones named below.
export const BOOST_OPEN = ['home', 'work', 'creative', 'community', 'growth', 'social'];
const EXCEPT = new Set(`home-groceries work-shift work-no-phone work-commute work-return-item creative-dance-make creative-video creative-digital-art
blood support-local donate community-food-bank community-donor community-charity-event community-walk-instead community-waste-free community-open-source growth-language-show growth-documentary growth-news podcast
call message family game-night meet new-person social-call-family social-dinner-friends social-video-call social-gift social-coffee social-walk-friend social-workout-friend social-movie-night social-date social-online-game social-group-chat social-airport`.split(/\s+/));
const ALSO = new Set('puzzle fun-jigsaw fun-host-game-night fun-collection fun-hobby-hour fun-magic-trick fun-learn-game plan-trip explore-picnic explore-memory-map explore-world-dish explore-local-tour'.split(' '));
export const boostableActivity = a => a.effort !== 'quick' && (ALSO.has(a.id) || (BOOST_OPEN.includes(a.cat) && !EXCEPT.has(a.id)));
const KNOWN = new Map([...STARTER_ACTIVITIES, ...CATALOG].map(a => [a.id, boostableActivity(a)]));
// For deeds a player typed. \b becomes \y for Postgres in tools/build-catalog-sql.mjs.
export const BOOST_WORDS = String.raw`\b(work(ed|ing)? ?out|workout|exercis|gym\b|running\b|jogg?|marathon|(ran|run) (\d|for|a (mile|race|[0-9]+k)|around|to )|weights\b|cardio|sprint|swim|swam|swum|cycl|bik(e|ed|ing)\b|push ?-?ups?\b|squats|\d+k? steps|diet|fast(ed|ing)\b|calorie|weight|weigh|skip|ate\b|eat(ing|en|s)?\b|bought|buy|shopp|purchas|splurg|(spent|spend|spending) .{0,14}([$£€]|\d+ ?(dollar|buck|usd|euro|pound)|money|cash)|gambl|betting|bing(e|ed|ing)\b|watch|tv\b|netflix|youtube|scroll|stream|gaming|play(ed|ing)? .{0,24}games?\b|all.?night|sleep|slept|stayed up)`;
const NO = new RegExp(BOOST_WORDS, 'i');

export const boostable = e => {
  const id = deedKey(e.aid, e.name); if (e.coins <= 0 || e.effort === 'quick') return false;
  return KNOWN.get(id) ?? (BOOST_OPEN.includes(e.cat) && !NO.test(e.name)); // the word list is only for deeds a player typed
};
export const boostOf = e => ({ coins: Math.max(1, Math.round(e.coins * BOOST.bonus)), xp: Math.max(1, Math.round(e.xp * BOOST.bonus)) });
export const boostsOn = (s, day) => s.history.filter(e => e.boost && e.day === day);

// ready | done | full | twin | no
export function boostState(s, e, now) {
  if (!e || !boostable(e)) return 'no';
  if (e.boost) return 'done';
  if (e.day !== dayKey(now)) return 'no';
  const today = boostsOn(s, e.day); if (today.length >= BOOST.perDay) return 'full';
  return today.some(x => deedKey(x.aid, x.name) === deedKey(e.aid, e.name)) ? 'twin' : 'ready';
}
const WHY = { no: 'This one does not take a bonus.', done: 'You already marked this one.', full: `You can mark ${BOOST.perDay} deeds a day.`, twin: 'You already marked this activity today.' };
export function boost(s, entryId, note, now) {
  const e = s.history.find(x => x.id === entryId), st = boostState(s, e, now); if (st !== 'ready') return { ok: false, error: WHY[st] };
  const b = boostOf(e), before = levelOf(s.xp).level, was = statOf(s.catXp[e.cat]).level;
  e.boost = { ...b, note: String(note ?? '').trim().replace(/\s+/g, ' ').slice(0, BOOST.noteLength) };
  s.coins += b.coins; s.xp += b.xp; s.catXp[e.cat] += b.xp;
  const titles = grantTitles(s); e.titles.push(...titles.map(t => t.id));
  const level = levelOf(s.xp).level, stat = statOf(s.catXp[e.cat]).level;
  return { ok: true, entry: e, ...b, titles, levelUp: level > before ? level : 0, statUp: stat > was ? stat : 0 };
}
