// How long a reward stays spent, for every schedule that pays less than daily. The server applies the same periods: irl.period in supabase/1-schema.sql.
import { monthOf, seasonOf, yearOf } from './time.js';
const PERIOD = { weekly: e => e.week, few: e => e.week, monthly: e => monthOf(e.day), seasonal: e => seasonOf(e.day), yearly: e => yearOf(e.day) };
export const paid = e => e.coins + e.xp > 0;
export const samePeriod = (schedule, x, y) => { const f = PERIOD[schedule]; return f ? f(x) === f(y) : schedule === 'once' || x.day === y.day; };
// Is this deed's reward used up at `at` ({ day, week }), given the paid deeds of the same kind?
export function spent(a, deeds, at) {
  if (a.schedule === 'few' && deeds.some(e => e.day === at.day)) return true;
  return deeds.filter(e => samePeriod(a.schedule, e, at)).length >= (a.schedule === 'few' ? a.max : 1);
}
