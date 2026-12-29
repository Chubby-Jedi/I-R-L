// Weekly challenges for a fellowship of friends. The server counts them and records each win: see "Fellowship challenges" in supabase/1-schema.sql.
// Only rewarded deeds count, and nobody can carry a whole group: every hero's part has a daily and a weekly limit.
// perDay: deeds that count in a day. most: the largest part one hero can bring. each / target: how much is needed, per hero or in all.
export const CHALLENGES = [
  { id: 'gather', icon: 'users', name: 'The Shared Road', perDay: 3, most: 14, each: 10, target: 0, unit: 'deed', text: 'Finish 10 rewarded activities for every hero in the group, all added together.', limit: 'Up to 3 a day and 14 in all count for each hero.' },
  { id: 'promise', icon: 'flag', name: 'A Promise Each', perDay: 1, most: 4, each: 4, target: 0, all: true, unit: 'day', text: 'Every hero is active on 4 different days. Any days, any activities.', limit: 'One day counts once, however much you do in it.' },
  { id: 'five', icon: 'star', name: 'Five Virtues', perDay: 5, most: 3, each: 0, target: 5, unit: 'stat', text: 'Train five different stats between you.', limit: 'Each hero can bring up to 3 stats.' },
];
export const CHALLENGE = Object.fromEntries(CHALLENGES.map(c => [c.id, c]));
export const GROUP = { least: 2, most: 5 };
// Earned by finishing challenges together, by how many. Cosmetics only.
export const TOGETHER = [
  { n: 1, slot: 'neck', id: 'together-ring', name: 'Ring of Five Friends', rarity: 'rare', desc: 'Five stones, five colors, one heart in the middle. Nobody remembers whose idea it was.' },
  { n: 4, slot: 'back', id: 'together-quilt', name: 'Quilt of Many Hands', rarity: 'epic', desc: 'Everyone sewed a square. No two agree on what a square is.' },
  { n: 8, slot: 'held', id: 'together-lantern', name: 'Lantern of the Last One Home', rarity: 'legendary', desc: 'It stays lit until everybody is back. Everybody always is.' },
];
export const TOGETHER_ITEMS = TOGETHER.map(({ n, ...c }) => ({ ...c, price: 0, level: 1, reward: { together: n } }));
