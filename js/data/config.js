// Every tunable number in the economy lives here.
// Version 3 brought Entertainment, paths and slower schedules. It has its own place in storage, so a tab still running
// the last release cannot write over it. The older save is read once and left where it was.
export const SAVE_KEY = 'irl.save3', OLD_SAVE_KEY = 'irl.save';
export const SOCIAL_KEY = 'irl.social.demo';
export const SAVE_VERSION = 3;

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

// How often a deed pays. Doing it more often is always recorded, just without a second reward.
export const SCHEDULES = {
  daily:    { name: 'Daily',                hint: 'Pays once a day, resets at midnight' },
  few:      { name: 'A few times a week',   hint: 'Pays once a day, up to the number of days you choose each week' },
  weekly:   { name: 'Weekly',               hint: 'Pays once a week, resets on Monday' },
  monthly:  { name: 'Monthly',              hint: 'Pays once a month, resets on the 1st' },
  seasonal: { name: 'Every three months',   hint: 'Pays once every three months, from January, April, July and October' },
  yearly:   { name: 'Yearly',               hint: 'Pays once a year, resets on January 1st' },
  repeat:   { name: 'Several times a day',  hint: 'Pays several times a day, with a cooldown' },
  once:     { name: 'One time',             hint: 'Finish it once and it is done' },
};

export const LIMITS = {
  undoMs: 10 * 60 * 1000,            // the latest deed can be undone for this long
  minCooldown: 5, maxCooldown: 1440, // minutes
  maxPerDay: 20,
  nameLength: 60, playerNameLength: 20,
  outfits: 20, outfitNameLength: 24,
  freeCooldown: 60, freePerDay: 3,   // the same custom check-in, written the same way
  againMs: 60 * 1000,                // unpaid repeats closer than this count as an accidental tap
  perWeek: 7,                        // most paid days a week for an activity done a few times a week
  follow: 6,                         // paths a player can follow at a time
  favorites: 60, quests: 6,           // most favorites, and most suggested quests of each kind
  showcase: 3,                       // achievements a player can feature on their profile
};
// Each category's daily coin limit is `dailyCoins` in data/activities.js.

// Suggested quests a new player sees: each day, week and month, and how many paths are on Home. Players can change all four.
export const QUEST_DEFAULTS = { daily: 3, weekly: 3, monthly: 2, paths: 3 };

// XP needed to leave a level: base + step for every level already gained.
export const LEVEL_CURVE = { base: 30, step: 15 };
// Stats end at level 100. Each level asks a little more until level 29, then the climb stays steady at 300 XP a level,
// so the road to mastery is long but never becomes a wall. Level 100 takes 25,640 XP in one stat: well over a year of
// filling that stat's daily limit, and nearer three years at a relaxed 25 XP a day.
export const STAT_CURVE = { base: 20, step: 10, most: 300, max: 100 };
// Stat levels that unlock each stat's titles, in order, and how rare each title is.
export const MILESTONES = [[5, 'common'], [10, 'uncommon'], [20, 'uncommon'], [30, 'rare'], [40, 'rare'], [50, 'epic'], [60, 'epic'], [75, 'legendary'], [90, 'legendary'], [100, 'mythic']];
export const STAT_ITEM_LEVELS = [3, 7, 14, 50, 100]; // cosmetics: rare, epic, mythic, legendary relic, mythic ascension

// What finishing a path's tier pays, by its place on the path and by the work behind it: see prize() in data/paths.js.
export const TIER_PRIZES = [10, 20, 30, 50, 80];

export const WEEKLY_GOALS = [
  { id: 'deeds', name: 'Complete 15 activities', target: 15, coins: 30 },
  { id: 'days',  name: 'Be active on 4 days',    target: 4,  coins: 30 },
  { id: 'cats',  name: 'Train 4 different stats', target: 4, coins: 30 },
];
export const MONTHLY_GOALS = [
  { id: 'm-days',  name: 'Be active on 12 days',      target: 12, coins: 60 },
  { id: 'm-cats',  name: 'Train 8 different stats',   target: 8,  coins: 60 },
  { id: 'm-tiers', name: 'Finish 3 tiers on any path', target: 3, coins: 60 },
];
