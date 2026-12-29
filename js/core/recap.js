// One week in numbers, read from the history. Nothing here is stored except when a purchase was made, so every past week can be opened too.
import { COSMETICS, BY_ID } from '../data/cosmetics.js';
import { ACHIEVEMENTS, TITLE } from '../data/progression.js';
import { TIER } from '../data/paths.js';
import { coinsOf, levelOf, statOf } from './game.js';
import { weekKey, dayKey, weekDays } from './time.js';

// A finished tier pays experience to its path's own category, which may not be the category of the deed that finished it.
const shares = e => [[e.cat, e.xp + (e.boost?.xp ?? 0)], ...e.tiers.filter(k => TIER[k]).map(k => [TIER[k].path.cat, TIER[k].prize])];
const xpOf = (e, cat) => shares(e).reduce((n, [c, xp]) => n + (!cat || c === cat ? xp : 0), 0);
const noon = day => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d, 12).getTime(); };
export const shiftWeek = (week, by) => { const d = new Date(noon(week)); d.setDate(d.getDate() + by * 7); return weekKey(d.getTime()); };
// Every week that has something in it, newest first. This week is always there.
export const weeksOf = (s, now) => [...new Set([weekKey(now), ...s.history.map(e => e.week), ...Object.values(s.journeys).flat().map(c => weekKey(noon(c.day)))])].sort().reverse();

function numbers(s, week) {
  const list = s.history.filter(e => e.week === week), cats = {};
  const at = cat => cats[cat] ??= { cat, deeds: 0, coins: 0, xp: 0 };
  for (const e of list) { const c = at(e.cat); c.deeds++; c.coins += coinsOf(e); for (const [cat, xp] of shares(e)) at(cat).xp += xp; }
  const by = Object.values(cats).sort((a, b) => b.xp - a.xp || b.deeds - a.deeds);
  return { list, by, deeds: list.length, days: new Set(list.map(e => e.day)).size, coins: list.reduce((n, e) => n + coinsOf(e), 0), xp: list.reduce((n, e) => n + xpOf(e), 0) };
}
export function recap(s, week) {
  const now = numbers(s, week), before = numbers(s, shiftWeek(week, -1)), days = weekDays(noon(week)).map(d => ({ d, n: now.list.filter(e => e.day === dayKey(d)).length })), pick = f => [...new Set(now.list.flatMap(f))];
  // Levels at the start and the end of the week: today's experience without what came later.
  const later = s.history.filter(e => e.week > week), minus = (list, cat) => list.reduce((n, e) => n + xpOf(e, cat), 0);
  const heroEnd = levelOf(Math.max(0, s.xp - minus(later))).level, heroStart = levelOf(Math.max(0, s.xp - minus(later) - now.xp)).level;
  const stats = now.by.map(c => { const end = Math.max(0, s.catXp[c.cat] - minus(later, c.cat)); return { cat: c.cat, from: statOf(Math.max(0, end - c.xp)).level, to: statOf(end).level }; }).filter(x => x.to > x.from);
  const feats = pick(e => e.ach).filter(id => ACHIEVEMENTS.some(a => a.id === id)), items = [];
  for (const c of COSMETICS) {
    const r = c.reward; if (c.pieces) continue;
    if (r?.journey) { const got = s.journeys[r.journey]?.[r.day - 1]; if (got && weekKey(noon(got.day)) === week && !(r.before && got.t >= r.before)) items.push(c.id); }
    else if (r?.achievement) { if (feats.includes(r.achievement)) items.push(c.id); }
    else if (r?.stat) { if (stats.some(x => x.cat === r.stat && r.level > x.from && r.level <= x.to)) items.push(c.id); }
    else if (r?.level && !r.stat) { if (r.level > heroStart && r.level <= heroEnd) items.push(c.id); }
  }
  for (const [id, t] of Object.entries(s.bought)) if (BY_ID[id] && weekKey(t) === week) items.push(id);
  return { week, ...now, days, activeDays: now.days, before: before.deeds ? before : null, best: now.by[0]?.xp ? now.by[0] : null, level: heroEnd > heroStart ? heroEnd : 0, stats, titles: pick(e => e.titles).filter(id => TITLE[id]), feats, tiers: pick(e => e.tiers).filter(k => TIER[k]), items: [...new Set(items)] };
}
