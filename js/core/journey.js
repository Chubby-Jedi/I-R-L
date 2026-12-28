// Login rewards. One claim per calendar day, in order. Missing days changes nothing, and nothing is ever taken back.
// Run claim() through store.change(): it re-reads the save first, so a second tab or a double click finds the claim already made.
import { JOURNEYS, JOURNEY } from '../data/journeys.js';
import { dayKey } from './time.js';

const count = (s, j) => s.journeys[j.id]?.length ?? 0;
// The first unfinished collection, or the last one when all are complete.
export const currentJourney = s => JOURNEYS.find(j => count(s, j) < j.items.length) ?? JOURNEYS.at(-1);
const lastClaim = s => Object.values(s.journeys).flat().reduce((d, c) => c.day > d ? c.day : d, '');
export function journeyStatus(s, now, id) {
  const j = JOURNEY[id] ?? currentJourney(s), claimed = count(s, j), total = j.items.length, complete = claimed >= total;
  // Later than, not different from: turning the clock back does not open a second claim.
  const ready = !complete && j === currentJourney(s) && dayKey(now) > lastClaim(s);
  return { journey: j, claimed, total, complete, ready, next: complete ? null : j.items[claimed] };
}
export function claim(s, now) {
  const st = journeyStatus(s, now);
  if (st.complete) return { ok: false, error: 'You have claimed every reward here.' };
  if (!st.ready) return { ok: false, error: 'You have claimed today. The next reward opens tomorrow.' };
  (s.journeys[st.journey.id] ??= []).push({ day: dayKey(now), t: now });
  return { ok: true, item: st.next, day: st.claimed + 1, complete: st.claimed + 1 === st.total };
}
