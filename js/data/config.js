// Every tunable number in the economy lives here.
export const SAVE_KEY = 'irl.save';
export const SAVE_VERSION = 1;

// Effort decides the reward. Change these and the whole game follows.
export const EFFORTS = {
  quick:     { name: 'Quick',      hint: 'A minute or two',        coins: 2,  xp: 5 },
  easy:      { name: 'Easy',       hint: 'About ten minutes',      coins: 5,  xp: 10 },
  moderate:  { name: 'Moderate',   hint: 'About twenty minutes',   coins: 10, xp: 20 },
  demanding: { name: 'Demanding',  hint: 'Half an hour of focus',  coins: 15, xp: 30 },
  heroic:    { name: 'Heroic',     hint: 'Real sweat or real grit', coins: 20, xp: 40 },
  grand:     { name: 'Grand goal', hint: 'A major goal, one time only', coins: 50, xp: 100 },
};

export const SCHEDULES = {
  daily:  { name: 'Daily',      hint: 'Once a day, resets at midnight' },
  weekly: { name: 'Weekly',     hint: 'Once a week, resets on Monday' },
  repeat: { name: 'Repeatable', hint: 'Several times a day, with a cooldown' },
  once:   { name: 'One time',   hint: 'Finish it once and it is done' },
};

export const LIMITS = {
  dailyCoins: 250,            // activity coins per day; later deeds are still recorded
  undoMs: 10 * 60 * 1000,     // the latest deed can be undone for this long
  minCooldown: 5, maxCooldown: 1440, // minutes
  maxPerDay: 20,
  nameLength: 60, playerNameLength: 20,
};

// XP to go from this level to the next.
export const xpForLevel = level => 60 + 30 * (level - 1);
export const xpForStat = level => 40 + 20 * (level - 1);

export const WEEKLY_GOALS = [
  { id: 'deeds', name: 'Complete 15 activities', target: 15, coins: 30 },
  { id: 'days',  name: 'Be active on 4 days',    target: 4,  coins: 30 },
  { id: 'cats',  name: 'Train 4 different stats', target: 4, coins: 30 },
];
