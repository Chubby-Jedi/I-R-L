// Titles come from your two strongest stats. One dominant stat gives a pure class.
export const CLASSES = {
  wanderer: 'Wanderer',
  home: 'Hearthwarden', health: 'Vanguard', growth: 'Loremaster',
  work: 'Artificer', self: 'Sage', social: 'Herald',
  'home+health': 'Castellan', 'growth+home': 'Alchemist', 'home+work': 'Steward',
  'home+self': 'Druid', 'home+social': 'Innkeeper', 'growth+health': 'Spellblade',
  'health+work': 'Siegewright', 'health+self': 'Monk', 'health+social': 'Paladin',
  'growth+work': 'Runesmith', 'growth+self': 'Oracle', 'growth+social': 'Bard',
  'self+work': 'Candlewright', 'social+work': 'Guildmaster', 'self+social': 'Cleric',
};
export const RANKS = [[25, 'Fabled'], [15, 'Renowned'], [10, 'Veteran'], [5, 'Journeyman'], [1, 'Novice']];

// value(summary) reads the totals built by summarize() in core/game.js.
const cat = (id, name, key, text) => ({ id, name, text, target: 10, coins: 25, value: s => s.byCat[key] });
export const ACHIEVEMENTS = [
  { id: 'first', name: 'The First Step', text: 'Complete your first activity', target: 1, coins: 10, value: s => s.deeds },
  { id: 'ten', name: 'Sworn to the Road', text: 'Complete 10 activities', target: 10, coins: 0, value: s => s.deeds },
  { id: 'fifty', name: 'Songs Are Sung', text: 'Complete 50 activities', target: 50, coins: 50, value: s => s.deeds },
  { id: 'twofifty', name: 'Carved in Stone', text: 'Complete 250 activities', target: 250, coins: 150, value: s => s.deeds },
  { id: 'thousand', name: 'Legend of the Realm', text: 'Complete 1,000 activities', target: 1000, coins: 500, value: s => s.deeds },
  { id: 'six', name: 'The Six Virtues', text: 'Train all six stats in one week', target: 6, coins: 0, value: s => s.bestWeekCats },
  { id: 'days7', name: 'Seven Sunrises', text: 'Be active on 7 days, in any order', target: 7, coins: 30, value: s => s.activeDays },
  { id: 'days30', name: 'Thirty Sunrises', text: 'Be active on 30 days, in any order', target: 30, coins: 0, value: s => s.activeDays },
  { id: 'dragon', name: 'Dragonslayer', text: 'Complete a grand goal', target: 1, coins: 0, value: s => s.grand },
  { id: 'outfit', name: 'Properly Outfitted', text: 'Buy your first item from the shop', target: 1, coins: 10, value: s => s.bought },
  { id: 'collector', name: 'Keeper of Treasures', text: 'Buy 10 items from the shop', target: 10, coins: 50, value: s => s.bought },
  cat('c-home', 'Keeper of the Hearth', 'home', 'Complete 10 Home activities'),
  cat('c-health', 'Trained in the Yard', 'health', 'Complete 10 Health activities'),
  cat('c-growth', 'Reader of Runes', 'growth', 'Complete 10 Personal growth activities'),
  cat('c-work', 'Master of the Bench', 'work', 'Complete 10 Productivity activities'),
  cat('c-self', 'At Peace', 'self', 'Complete 10 Self-care activities'),
  cat('c-social', 'Friend to Many', 'social', 'Complete 10 Social activities'),
];
