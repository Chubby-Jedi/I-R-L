// The arithmetic of a weekly challenge. The server does the same in irl.part() and irl.challenge_view(). Here it runs for the demo and for the tests.
import { CHALLENGE } from '../data/challenges.js';

// What one hero's own history brings to a challenge in one week. Only numbers leave this function, except the list of stats, which stays with whoever counts.
export function partOf(kind, history, week) {
  const c = CHALLENGE[kind], paid = history.filter(e => e.week === week && e.coins + e.xp > 0), days = new Map(), cats = [];
  for (const e of paid) { days.set(e.day, (days.get(e.day) ?? 0) + 1); if (!cats.includes(e.cat) && cats.length < c.most) cats.push(e.cat); }
  const value = kind === 'five' ? cats.length : [...days.values()].reduce((n, d) => n + Math.min(c.perDay, d), 0);
  return { value: Math.min(c.most, value), cats: kind === 'five' ? cats : [] };
}
// members: [{ value, cats }]. What the group has, what it needs, and whether it is done.
export function sumUp(kind, members) {
  const c = CHALLENGE[kind];
  if (kind === 'five') { const total = new Set(members.flatMap(m => m.cats)).size; return { total: Math.min(total, c.target), target: c.target, done: members.length > 1 && total >= c.target && members.every(m => m.value > 0) }; }
  const target = c.each * members.length, total = members.reduce((n, m) => n + m.value, 0);
  return { total: Math.min(total, target), target, done: members.length > 1 && (c.all ? members.every(m => m.value >= c.each) : total >= target && members.every(m => m.value > 0)) };
}
