// Every tunable number in the economy lives here.
export const SAVE_KEY = 'irl.save';
export const SOCIAL_KEY = 'irl.social.demo';
export const SAVE_VERSION = 2;

// Effort decides the reward. Change these and the whole game follows.
// xp is paid twice: once to the hero, once to the activity's stat.
export const EFFORTS = {
  quick:     { name: 'Quick',      size: 'Small task',       hint: 'A minute or two',         coins: 2,  xp: 2 },
  easy:      { name: 'Easy',       size: 'Small task',       hint: 'About ten minutes',       coins: 5,  xp: 5 },
  moderate:  { name: 'Moderate',   size: 'Standard task',    hint: 'About twenty minutes',    coins: 10, xp: 10 },
  demanding: { name: 'Demanding',  size: 'Significant task', hint: 'Half an hour of focus',   coins: 15, xp: 15 },
  heroic:    { name: 'Heroic',     size: 'Significant task', hint: 'Real sweat or real grit', coins: 20, xp: 20 },
  grand:     { name: 'Grand goal', size: 'Major goal',       hint: 'One time only',           coins: 50, xp: 50 },
};

export const SCHEDULES = {
  daily:  { name: 'Daily',      hint: 'Once a day, resets at midnight' },
  weekly: { name: 'Weekly',     hint: 'Once a week, resets on Monday' },
  repeat: { name: 'Repeatable', hint: 'Several times a day, with a cooldown' },
  once:   { name: 'One time',   hint: 'Finish it once and it is done' },
};

export const LIMITS = {
  undoMs: 10 * 60 * 1000,            // the latest deed can be undone for this long
  minCooldown: 5, maxCooldown: 1440, // minutes
  maxPerDay: 20,
  nameLength: 60, playerNameLength: 20,
  outfits: 20, outfitNameLength: 24,
  freeCooldown: 60, freePerDay: 3,   // the same custom check-in, written the same way
  againMs: 60 * 1000,                // unpaid repeats closer than this count as an accidental tap
  favorites: 60, quests: 6,           // most favorites, and most suggested quests of each kind
  showcase: 3,                       // achievements a player can feature on their profile
};
// Each category's daily coin limit is `dailyCoins` in data/activities.js.

// Suggested quests a new player sees: per day and per week. Players can change both.
export const QUEST_DEFAULTS = { daily: 3, weekly: 3 };

// XP needed to leave a level: base + step for every level already gained.
export const LEVEL_CURVE = { base: 30, step: 15 };
export const STAT_CURVE = { base: 20, step: 10 };
// Stat levels that unlock each stat's titles and cosmetics, in order.
export const STAT_TITLE_LEVELS = [2, 5, 9, 14];
export const STAT_ITEM_LEVELS = [3, 7, 14]; // the last is mastery

export const WEEKLY_GOALS = [
  { id: 'deeds', name: 'Complete 15 activities', target: 15, coins: 30 },
  { id: 'days',  name: 'Be active on 4 days',    target: 4,  coins: 30 },
  { id: 'cats',  name: 'Train 4 different stats', target: 4, coins: 30 },
];
