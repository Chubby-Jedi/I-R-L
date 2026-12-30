import { MILESTONES } from './config.js';
import { SETS } from './sets.js';
import { CATEGORIES } from './activities.js';

// Ten titles per stat, unlocked at the levels in MILESTONES.
const LADDERS = {
  home: ['Ember Tender', 'Guardian of the Larder', 'Bearer of Keys and Candles', 'Hall-Warden', 'Tamer of the Dust Wyrm', 'Seneschal of the Gilded Hall', 'Mason of Unshaken Walls', 'The Unextinguished Hearth', 'Sovereign of the Ten Hearths', 'Homefire Eternal'],
  health: ['Mudboot Recruit', 'Wall-Runner', 'Oxheart', 'Breaker of Ill Winds', 'Champion of the Yard', 'Mountain-Shouldered', 'Tireless of the Long March', 'Dragon-Lunged', 'Colossus Unbowed', 'The Undying Pulse'],
  growth: ['Inkfinger', 'Candle-Reader', 'Keeper of Marginalia', 'Cipherwright', 'Voice of the Quiet Stacks', 'Starlit Scholar', 'Oracle of the Ninth Shelf', 'Master of Forgotten Tongues', 'The Living Library', 'Omen of All Knowing'],
  work: ['Sworn Hand', 'Dawn-Riser', 'Slayer of Later', 'Quartermaster of Hours', 'Forgemaster of Habit', 'Warden of the Unbroken Oath', 'Marshal of the Thousand Tasks', 'Bane of the Undone', 'Iron Regent', 'Inevitable'],
  self: ['Napping Squire', 'Teapot Mystic', 'Tender of Quiet Gardens', 'Friend of the Moon', 'Mender of Small Cracks', 'Abbot of the Soft Chair', 'Lightkeeper Within', 'Tidecalmer', 'The Unhurried Saint', 'Stillness Itself'],
  social: ['Open-Door Neighbor', 'Toastmaker', 'Friend of Every Tavern', 'Knotter of Bonds', 'Herald of Good News', 'Captain of the Long Table', 'Peacemaker of Rival Houses', 'Bard of a Hundred Names', 'Crown of the Company', 'The Ever-Burning Welcome'],
  creative: ['Scribbler of Omens', 'Spark-Catcher', 'Glueblood', 'Binder of Color', 'Tinker of Impossible Things', 'Maestro of the Moonlit Forge', 'Architect of Reverie', 'Painter of Lost Horizons', 'Hand of the Muse', 'First Maker'],
  finance: ['Penny Squire', 'Counter of Copper', 'Ledger-Knight', 'Bane of Hidden Fees', 'Warden of the Strongbox', 'Merchant Prince of Patience', 'Dragon of Modest Hoard', 'Goldtongue', 'High Exchequer', 'The Unborrowing'],
  explore: ['Gate-Leaver', 'Trail-Whisperer', 'Drinker of Strange Rivers', 'Reader of Wind and Moss', 'Lantern of the Lost Road', 'Cartographer of the Unseen', 'Stormroad Rider', 'Walker Between Maps', 'Discoverer of the Ninth Sea', 'Where the World Ends'],
  community: ['Door-Holder', 'Bringer of Soup', 'Hands of the Village', 'Shield of the Small', 'Planter of Shade Trees', 'Voice for the Voiceless', 'Keeper of the Common Flame', 'Patron of Forgotten Folk', 'Saint of the Seven Villages', 'Light Upon Every Road'],
  fun: ['Wanderer', 'Reveler', 'Bard', 'Dreamweaver', 'Storykeeper', 'Festival Champion', 'Master of Revels', 'Legendary Bard', 'Keeper of Joy', 'Eternal Muse'],
};
// The first ladder: four short titles per stat, by level 14. Whoever earned one keeps it for good. No longer earned.
const FIRST = {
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

// Each title names exactly one way to earn it: a stat level, a hero level, an achievement, a share of the collection or friends invited.
export const TITLES = [
  { id: 'newcomer', name: 'Newly Sworn', level: 1, rarity: 'common' },
  ...Object.entries(LADDERS).flatMap(([stat, names]) => names.map((name, i) => ({ id: `${stat}-lv${MILESTONES[i][0]}`, name, stat, level: MILESTONES[i][0], rarity: MILESTONES[i][1] }))),
  { id: 'hero-5', name: 'Sworn Adventurer', level: 5, rarity: 'common' },
  { id: 'hero-10', name: 'Hero of the Vale', level: 10, rarity: 'uncommon' },
  { id: 'hero-20', name: 'Living Legend', level: 20, rarity: 'rare' },
  { id: 'collect-25', name: 'Keeper of Shiny Things', collect: 25, rarity: 'uncommon' },
  { id: 'collect-50', name: 'Curator of Curiosities', collect: 50, rarity: 'rare' },
  { id: 'collect-75', name: 'Warden of the Endless Wardrobe', collect: 75, rarity: 'legendary' },
  { id: 'collect-100', name: 'Owner of Absolutely Everything', collect: 100, rarity: 'mythic' },
  { id: 'referral-25', name: 'The Open Door', referral: 25, rarity: 'mythic' },
  ...Object.entries(SETS).map(([set, s]) => ({ id: 'set-' + set, name: s.title, set, rarity: s.first ? 'rare' : 'epic' })),
  { id: 'dragonslayer', name: 'Dragonslayer', achievement: 'dragon', rarity: 'rare' },
  { id: 'suns', name: 'Child of Thirty Suns', achievement: 'days30', rarity: 'epic' },
  ...Object.entries(FIRST).flatMap(([stat, names]) => names.map((name, i) => ({ id: `${stat}-${i + 1}`, name, stat, retired: true, rarity: ['common', 'uncommon', 'rare', 'epic'][i] }))),
  ...Object.entries(OLD).map(([id, name]) => ({ id: oldTitleId(id), name, retired: true, rarity: 'uncommon' })),
];
export const TITLE = Object.fromEntries(TITLES.map(t => [t.id, t]));

// rarity and icon choose the medal each achievement is drawn as: see ui/badges.js.
// value(summary) reads the totals built by summarize() in core/game.js.
const cat = (key, name, label) => ({ id: 'c-' + key, rarity: 'uncommon', icon: CATEGORIES[key].icon, name, text: `Complete 10 ${label} activities`, target: 10, coins: 25, value: s => s.byCat[key] });
// Leisure came later. "A Whole Life" still asks for the ten categories it always did, so nobody's progress went backwards.
const FOUNDING = ['home', 'health', 'growth', 'work', 'self', 'social', 'creative', 'finance', 'explore', 'community'];
export const ACHIEVEMENTS = [
  { id: 'first', rarity: 'common', icon: 'boot', name: 'The First Step', text: 'Complete your first activity', target: 1, coins: 10, value: s => s.deeds },
  { id: 'ten', rarity: 'uncommon', icon: 'sword', name: 'Sworn to the Road', text: 'Complete 10 activities', target: 10, coins: 0, value: s => s.deeds },
  { id: 'fifty', rarity: 'rare', icon: 'lute', name: 'Songs Are Sung', text: 'Complete 50 activities', target: 50, coins: 50, value: s => s.deeds },
  { id: 'twofifty', rarity: 'epic', icon: 'mountain', name: 'Carved in Stone', text: 'Complete 250 activities', target: 250, coins: 150, value: s => s.deeds },
  { id: 'thousand', rarity: 'mythic', icon: 'crown', name: 'Legend of the Realm', text: 'Complete 1,000 activities', target: 1000, coins: 500, value: s => s.deeds },
  { id: 'six', rarity: 'rare', icon: 'star', name: 'The Six Virtues', text: 'Train any six stats in one week', target: 6, coins: 0, value: s => s.bestWeekCats },
  { id: 'days100', rarity: 'legendary', icon: 'sun', name: 'A Hundred Dawns', text: 'Be active on 100 days, in any order', target: 100, coins: 0, value: s => s.activeDays },
  { id: 'grand10', rarity: 'legendary', icon: 'dragon', name: 'Ten Dragons Down', text: 'Complete 10 grand goals', target: 10, coins: 0, value: s => s.grand },
  { id: 'allround', rarity: 'mythic', icon: 'tree', name: 'A Whole Life', text: 'Complete 25 activities in each of the ten founding categories', target: 25, coins: 0, value: s => Math.min(...FOUNDING.map(c => s.byCat[c])) },
  { id: 'days7', rarity: 'uncommon', icon: 'sun', name: 'Seven Sunrises', text: 'Be active on 7 days, in any order', target: 7, coins: 30, value: s => s.activeDays },
  { id: 'days30', rarity: 'epic', icon: 'sun', name: 'Thirty Sunrises', text: 'Be active on 30 days, in any order', target: 30, coins: 0, value: s => s.activeDays },
  { id: 'dragon', rarity: 'rare', icon: 'dragon', name: 'The Dragon Falls', text: 'Complete a grand goal', target: 1, coins: 0, value: s => s.grand },
  { id: 'outfit', rarity: 'common', icon: 'shirt', name: 'Properly Outfitted', text: 'Buy your first item from the shop', target: 1, coins: 10, value: s => s.bought },
  { id: 'collector', rarity: 'uncommon', icon: 'chest', name: 'Keeper of Treasures', text: 'Buy 10 items from the shop', target: 10, coins: 50, value: s => s.bought },
  cat('home', 'Embers Never Die', 'Home'), cat('health', 'Trained in the Yard', 'Health'), cat('growth', 'Reader of Runes', 'Personal growth'),
  cat('work', 'A Promise Kept', 'Productivity'), cat('self', 'At Peace', 'Self-care'), cat('social', 'Friend to Many', 'Social'),
  cat('creative', 'Sparks from the Anvil', 'Creativity'), cat('finance', 'Vault in Order', 'Finances'), cat('explore', 'Dust on Your Boots', 'Exploration'), cat('community', 'Lights in the Window', 'Community'),
  cat('fun', 'The Night Is Young', 'Leisure'),
  { id: 'c-fun-ten', rarity: 'rare', icon: 'dice', name: 'A Taste of Everything', text: 'Try 10 different Leisure activities', target: 10, coins: 50, value: s => s.funKinds },
  { id: 'c-fun-live', rarity: 'epic', icon: 'masks', name: 'You Had to Be There', text: 'See 5 things live: a show, a game, a gig or a street musician', target: 5, coins: 75, value: s => s.live },
  { id: 'tier', rarity: 'common', icon: 'peak', name: 'One Step Up', text: 'Finish your first tier on any path', target: 1, coins: 10, value: s => s.tiers },
  { id: 'tiers25', rarity: 'epic', icon: 'peak', name: 'The Long Climb', text: 'Finish 25 tiers', target: 25, coins: 100, value: s => s.tiers },
  { id: 'path', rarity: 'rare', icon: 'flag', name: "Road's End", text: 'Finish every tier of a path', target: 1, coins: 50, value: s => s.paths },
  { id: 'paths10', rarity: 'legendary', icon: 'flag', name: 'Ten Roads Walked', text: 'Finish 10 whole paths', target: 10, coins: 250, value: s => s.paths },
];
