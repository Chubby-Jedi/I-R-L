import { STAT_TITLE_LEVELS } from './config.js';

// Four titles per stat, unlocked at STAT_TITLE_LEVELS.
const LADDERS = {
  home: ['Hearthkeeper', 'Steward of the Hall', 'High Castellan', 'Keeper of the Realm'],
  health: ['Trailblazer', 'Shieldbreaker', 'Ironheart', 'Giant of the North'],
  growth: ['Apprentice Scholar', 'Lorekeeper', 'Runesage', 'Archsage'],
  work: ['Oathkeeper', 'Taskwarden', 'Will of Iron', 'Master of Resolve'],
  self: ['Dawnkeeper', 'Keeper of Still Waters', 'Moonlit Sage', 'Spiritwarden'],
  social: ['Fireside Friend', 'Teller of Tales', 'Bannerbearer', 'Heart of the Fellowship'],
  creative: ['Artificer', 'Dreamwright', 'Runesmith', 'Master Crafter'],
  finance: ['Coinkeeper', 'Knight of the Ledger', 'Vaultwarden', 'Treasurer of the Crown'],
  explore: ['Wanderer', 'Pathfinder', 'Mapmaker of the Wilds', 'Horizon Chaser'],
  community: ['Kindred Spirit', 'Lantern of the Village', 'Champion of the People', 'Beacon of Hope'],
};
// Titles held by players from before the ten stats. Kept for good, no longer earned.
const OLD = { home: 'Hearthwarden', health: 'Vanguard', growth: 'Loremaster', work: 'Tinkerer', self: 'Sage', social: 'Herald', 'home+health': 'Castellan', 'growth+home': 'Alchemist', 'home+work': 'Steward', 'home+self': 'Druid', 'home+social': 'Innkeeper', 'growth+health': 'Spellblade', 'health+work': 'Siegewright', 'health+self': 'Monk', 'health+social': 'Paladin', 'growth+work': 'Runewright', 'growth+self': 'Oracle', 'growth+social': 'Bard', 'self+work': 'Candlewright', 'social+work': 'Guildmaster', 'self+social': 'Cleric' };
export const oldTitleId = id => id === 'wanderer' ? 'newcomer' : 'old-' + id.replace('+', '-');

// Each title names exactly one way to earn it: a stat level, a hero level or an achievement.
export const TITLES = [
  { id: 'newcomer', name: 'Newly Sworn', level: 1 },
  ...Object.entries(LADDERS).flatMap(([stat, names]) => names.map((name, i) => ({ id: `${stat}-${i + 1}`, name, stat, level: STAT_TITLE_LEVELS[i] }))),
  { id: 'hero-5', name: 'Sworn Adventurer', level: 5 },
  { id: 'hero-10', name: 'Hero of the Vale', level: 10 },
  { id: 'hero-20', name: 'Living Legend', level: 20 },
  { id: 'dragonslayer', name: 'Dragonslayer', achievement: 'dragon' },
  { id: 'suns', name: 'Child of Thirty Suns', achievement: 'days30' },
  ...Object.entries(OLD).map(([id, name]) => ({ id: oldTitleId(id), name, retired: true })),
];
export const TITLE = Object.fromEntries(TITLES.map(t => [t.id, t]));

// value(summary) reads the totals built by summarize() in core/game.js.
const cat = (key, name, label) => ({ id: 'c-' + key, name, text: `Complete 10 ${label} activities`, target: 10, coins: 25, value: s => s.byCat[key] });
export const ACHIEVEMENTS = [
  { id: 'first', name: 'The First Step', text: 'Complete your first activity', target: 1, coins: 10, value: s => s.deeds },
  { id: 'ten', name: 'Sworn to the Road', text: 'Complete 10 activities', target: 10, coins: 0, value: s => s.deeds },
  { id: 'fifty', name: 'Songs Are Sung', text: 'Complete 50 activities', target: 50, coins: 50, value: s => s.deeds },
  { id: 'twofifty', name: 'Carved in Stone', text: 'Complete 250 activities', target: 250, coins: 150, value: s => s.deeds },
  { id: 'thousand', name: 'Legend of the Realm', text: 'Complete 1,000 activities', target: 1000, coins: 500, value: s => s.deeds },
  { id: 'six', name: 'The Six Virtues', text: 'Train any six stats in one week', target: 6, coins: 0, value: s => s.bestWeekCats },
  { id: 'days100', name: 'A Hundred Dawns', text: 'Be active on 100 days, in any order', target: 100, coins: 0, value: s => s.activeDays },
  { id: 'grand10', name: 'Ten Dragons Down', text: 'Complete 10 grand goals', target: 10, coins: 0, value: s => s.grand },
  { id: 'allround', name: 'A Whole Life', text: 'Complete 25 activities in every one of the ten categories', target: 25, coins: 0, value: s => Math.min(...Object.values(s.byCat)) },
  { id: 'days7', name: 'Seven Sunrises', text: 'Be active on 7 days, in any order', target: 7, coins: 30, value: s => s.activeDays },
  { id: 'days30', name: 'Thirty Sunrises', text: 'Be active on 30 days, in any order', target: 30, coins: 0, value: s => s.activeDays },
  { id: 'dragon', name: 'The Dragon Falls', text: 'Complete a grand goal', target: 1, coins: 0, value: s => s.grand },
  { id: 'outfit', name: 'Properly Outfitted', text: 'Buy your first item from the shop', target: 1, coins: 10, value: s => s.bought },
  { id: 'collector', name: 'Keeper of Treasures', text: 'Buy 10 items from the shop', target: 10, coins: 50, value: s => s.bought },
  cat('home', 'Embers Never Die', 'Home'), cat('health', 'Trained in the Yard', 'Health'), cat('growth', 'Reader of Runes', 'Personal growth'),
  cat('work', 'A Promise Kept', 'Productivity'), cat('self', 'At Peace', 'Self-care'), cat('social', 'Friend to Many', 'Social'),
  cat('creative', 'Sparks from the Anvil', 'Creativity'), cat('finance', 'Vault in Order', 'Finances'), cat('explore', 'Dust on Your Boots', 'Exploration'), cat('community', 'Lights in the Window', 'Community'),
];
