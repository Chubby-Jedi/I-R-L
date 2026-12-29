// Writes supabase/2-catalog.sql, so the server's prices and names always match the game's.
// Run it after changing items, achievements, activities or journeys, then run the file in the Supabase SQL Editor.
import { writeFileSync } from 'node:fs';
import { COSMETICS } from '../js/data/cosmetics.js';
import { ACHIEVEMENTS } from '../js/data/progression.js';
import { WEEKLY_GOALS, MONTHLY_GOALS, BOOST, REFERRAL } from '../js/data/config.js';
import { GOODS } from '../js/data/goods.js';
import { PATHS } from '../js/data/paths.js';
import { JOURNEYS } from '../js/data/journeys.js';
import { STARTER_ACTIVITIES, CATEGORIES } from '../js/data/activities.js';
import { CATALOG, RETIRED, MERGED } from '../js/data/catalog.js';
import { REFERRALS } from '../js/data/referrals.js';
import { CHALLENGES, TOGETHER } from '../js/data/challenges.js';
import { TITLES } from '../js/data/progression.js';
import { boostableActivity, BOOST_OPEN, BOOST_WORDS } from '../js/core/boost.js';
import { FILLER, LIGHT_STEMS, IRREGULAR, PHRASES, meaning } from '../js/core/match.js';
const q = v => v === null ? 'null' : typeof v === 'number' || typeof v === 'boolean' ? String(v) : Array.isArray(v) ? `'{${v.join(',')}}'` : `'${v.replaceAll("'", "''")}'`;
const ALL = [...STARTER_ACTIVITIES, ...CATALOG], unique = rows => [...new Map([...rows].reverse().map(r => [r[0].join(' '), r])).values()].reverse(); // an activity's own name wins over an alias
const fill = (table, cols, rows) => `insert into public.${table} (${cols.join(', ')}) values\n${rows.map(r => `  (${r.map(q).join(', ')})`).join(',\n')}\non conflict (${cols[0]}) do update set ${cols.slice(1).map(c => `${c} = excluded.${c}`).join(', ')};\n`;
writeFileSync(new URL('../supabase/2-catalog.sql', import.meta.url), `-- Made by tools/build-catalog-sql.mjs. Do not edit by hand. Safe to run again after every update.\nbegin;\n${[
  fill('items', ['id', 'slot', 'price', 'level', 'earned', 'pieces', 'rarity', 'needs'], [...COSMETICS.map(c => [c.id, c.slot ?? 'set', c.price, c.level ?? 1, !!c.reward, c.pieces ?? [], c.rarity, null]), ...Object.values(GOODS).map(c => [c.id, c.kind === 'room' ? 'room' : c.id.startsWith('gear-') ? 'gear' : 'decor', c.price, c.level ?? 1, !!c.reward, [], c.rarity, c.needs ?? null])]),
  fill('category_caps', ['cat', 'coins'], Object.entries(CATEGORIES).map(([k, c]) => [k, c.dailyCoins])),
  fill('achievements', ['id', 'coins'], ACHIEVEMENTS.map(a => [a.id, a.coins ?? 0])),
  fill('weekly_goals', ['id', 'coins'], [...WEEKLY_GOALS, ...MONTHLY_GOALS].map(g => [g.id, g.coins])),
  fill('journeys', ['id', 'position', 'days'], JOURNEYS.map((j, i) => [j.id, i + 1, j.items.length])),
  'delete from public.journey_items;\n' + fill('journey_items', ['id', 'journey', 'day'], JOURNEYS.flatMap(j => j.items.map((c, i) => [c.id, j.id, i + 1]))),
  fill('activity_rules', ['id', 'schedule', 'cooldown', 'most', 'same', 'boost'], [...ALL, ...RETIRED].map(a => [a.id, a.schedule, a.cooldown ?? 60, a.max ?? 3, MERGED[a.id] ?? null, boostableActivity(a)])),
  fill('boost_rules', ['id', 'bonus', 'per_day', 'cats', 'words'], [[1, BOOST.bonus, BOOST.perDay, BOOST_OPEN, BOOST_WORDS.replaceAll('\\b', '\\y')]]),
  fill('referral_rules', ['id', 'deeds', 'days', 'welcome', 'fresh_days'], [[1, REFERRAL.deeds, REFERRAL.days, REFERRAL.welcome, REFERRAL.freshDays]]),
  'delete from public.referral_rewards;\n' + fill('referral_rewards', ['n', 'item', 'title'], REFERRALS.map(r => [r.n, r.id, TITLES.find(t => t.referral === r.n)?.id ?? null])),
  fill('challenge_rules', ['id', 'per_day', 'most', 'each', 'target', 'everyone'], CHALLENGES.map(c => [c.id, c.perDay, c.most, c.each, c.target, !!c.all])),
  'delete from public.challenge_rewards;\n' + fill('challenge_rewards', ['n', 'item'], TOGETHER.map(r => [r.n, r.id])),
  'delete from public.tier_prizes;\n' + fill('tier_prizes', ['id', 'path', 'tier', 'cat', 'prize'], PATHS.flatMap(p => p.tiers.map(t => [t.key, p.id, t.n, p.cat, t.prize]))),
  'delete from public.plain_words;\n' + fill('plain_words', ['word', 'kind', 'root'], [...FILLER.map(w => [w, 'filler', '']), ...LIGHT_STEMS.map(w => [w, 'light', '']), ...Object.entries(IRREGULAR).map(([w, r]) => [w, 'root', r])]),
  'delete from public.activity_phrases;\n' + fill('activity_phrases', ['phrase', 'id', 'words', 'alias'], unique([...ALL.map(a => [meaning(a.name), a.id, false]), ...PHRASES.map(p => [p.words, p.id, true])]).map(([w, id, alias]) => [w.join(' '), id, w, alias])),
  'delete from public.activity_names;\n' + fill('activity_names', ['id', 'name'], [...ALL, ...RETIRED].filter(a => !a.private).map(a => [a.id, a.name])),
].join('\n')}commit;\n`);
