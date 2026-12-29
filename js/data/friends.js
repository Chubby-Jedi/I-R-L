// Fictional players for the demo Fellowship. None of these are real people.
// daily: activities they tend to share. moments: one-off celebrations, hours before the demo began.
import { lookFromV1 } from './character.js';
import { BY_ID, DEFAULT_EQUIP } from './cosmetics.js';
const dress = ({ hair, accessory, ...rest }) => ({ ...DEFAULT_EQUIP, ...rest, ...(accessory ? { [BY_ID[accessory].slot]: accessory } : {}) });
const person = (id, username, name, xp, stats, title, look, equipped, achievements, daily, moments = [], extra = {}) =>
  ({ id, username, name, xp, stats, title, look: lookFromV1({ frame: 'neutral', face: 'cheerful', feature: 'none', ...look }, equipped.hair), equipped: dress(equipped), achievements, daily, moments, showStats: true, ...extra });
const title = (id, ago) => ({ kind: 'title', id, ago }), item = (id, ago) => ({ kind: 'item', id, ago }), level = (n, ago) => ({ kind: 'level', id: String(n), ago }), tier = (id, ago) => ({ kind: 'tier', id, ago }), feat = (id, ago) => ({ kind: 'achievement', id, ago });

export const DEMO_FRIENDS = [
  person('demo-jordan', 'jordan_hale', 'Jordan', 1010, { home: 560, health: 130, growth: 90, social: 120, creative: 60, community: 50 }, 'home-lv10',
    { frame: 'masculine', skin: '#8f5736', hairColor: '#2b2233', eyes: '#3a2a24', feature: 'beard', build: 'sturdy' },
    { hair: 'hair-crop', shirt: 'shirt-apron', pants: 'pants-squire', shoes: 'shoes-red', back: 'back-cape', accessory: 'acc-broom', background: 'bg-tavern' },
    ['days7', 'c-home', 'fifty'], ['vacuum', 'dishes', 'cook', 'laundry', 'repair', 'walk'], [title('home-lv10', 5), level(11, 30)]),
  person('demo-imani', 'imani.wilds', 'Imani', 1720, { explore: 700, health: 520, growth: 160, social: 140, community: 200 }, 'explore-lv10',
    { frame: 'feminine', skin: '#5f3826', hairColor: '#2b2233', eyes: '#b5702a' },
    { hair: 'hair-curls', hat: 'hat-feather', shirt: 'shirt-fern', jacket: 'jacket-ranger', pants: 'pants-moss', shoes: 'shoes-strider', back: 'back-bedroll', accessory: 'acc-staff', background: 'bg-pines' },
    ['days30', 'c-explore', 'six'], ['hike', 'nature', 'new-route', 'cardio', 'litter', 'wildlife'], [item('acc-beacon', 9), tier('wilds.4', 20), feat('days30', 50)]),
  person('demo-soren', 'soren_ink', 'Soren', 700, { growth: 330, creative: 240, work: 60, social: 70, fun: 120 }, 'growth-lv5',
    { skin: '#ffe0c7', hairColor: '#dfe4f2', eyes: '#2f6fb5', face: 'calm', ears: 'elf', build: 'slender' },
    { hair: 'hair-long', hat: 'hat-wizard', shirt: 'shirt-rune', pants: 'pants-slate', shoes: 'shoes-felt', accessory: 'acc-tome', background: 'bg-library' },
    ['c-growth', 'days7', 'ten'], ['read', 'write', 'album', 'draw', 'notes', 'music', 'puzzle'], [item('bg-library', 14), title('growth-lv5', 40), tier('reading.3', 7)]),
  person('demo-mateo', 'mateo.forge', 'Mateo', 2360, { creative: 820, work: 610, health: 420, home: 260, growth: 150, community: 100 }, 'creative-lv10',
    { frame: 'masculine', skin: '#bd7c4f', hairColor: '#5a3524', eyes: '#2f8a56', face: 'smirk', feature: 'stubble' },
    { hair: 'hair-topknot', shirt: 'shirt-iron', jacket: 'jacket-maker', pants: 'pants-oath', shoes: 'shoes-gold', accessory: 'acc-drake', background: 'bg-cavern' },
    ['dragon', 'fifty', 'collector'], ['build', 'craft', 'focus', 'strength', 'hardest', 'finish-piece'], [item('acc-drake', 3), feat('dragon', 22)], { showStats: false }),
  person('demo-wren', 'wren_ofdawn', 'Wren', 250, { community: 110, social: 90, home: 50, fun: 60 }, 'newcomer',
    { frame: 'feminine', skin: '#f6c7a0', hairColor: '#d9512f', eyes: '#8a5cd0', feature: 'freckles' },
    { hair: 'hair-braids', hat: 'hat-flowers', shirt: 'shirt-blue', pants: 'pants-skirt', shoes: 'shoes-worn', accessory: 'acc-lantern', background: 'bg-village' },
    ['first', 'ten'], ['kindness', 'message', 'movie', 'help', 'new-artist', 'recycle'], [feat('ten', 28)]),
];
export const DEMO_REQUESTS = [
  person('demo-tamsin', 'tamsin_vale', 'Tamsin', 480, { social: 210, home: 120, health: 90, explore: 60, fun: 210 }, 'fun-lv5',
    { frame: 'feminine', skin: '#dfa274', hairColor: '#e0b050', eyes: '#2f8a56' },
    { hair: 'hair-pony', shirt: 'shirt-stripe', pants: 'pants-brown', shoes: 'shoes-red', accessory: 'acc-tankard', background: 'bg-tavern' }, ['days7', 'c-social'], ['call', 'game-night', 'board-game', 'comedy', 'cook'], [title('fun-lv5', 4)]),
  person('demo-obi', 'obi.stoneward', 'Obi', 1300, { health: 640, work: 330, home: 180, community: 100 }, 'health-lv10',
    { frame: 'masculine', skin: '#8a9a4e', hairColor: '#2b2233', eyes: '#b5702a', face: 'resolute', mouth: 'tusks', ears: 'orc', build: 'sturdy' },
    { hair: 'hair-shaved', hat: 'hat-horned', shirt: 'shirt-iron', pants: 'pants-moon', shoes: 'shoes-fur', accessory: 'acc-shield', background: 'bg-meadow' }, ['c-health', 'fifty'], ['exercise', 'strength', 'focus', 'stairs', 'litter']),
];
export const DEMO_STRANGERS = [
  person('demo-lark', 'lark_song', 'Lark', 360, { creative: 190, growth: 90, social: 60 }, 'creative-lv5', { skin: '#7fb4ea', hairColor: '#8a5cd0', eyes: '#2f6fb5', ears: 'fins' },
    { hair: 'hair-waves', shirt: 'shirt-guild', pants: 'pants-slate', shoes: 'shoes-red', accessory: 'acc-scarf', background: 'bg-village' }, ['ten', 'c-creative'], ['music', 'write', 'read', 'doodle', 'call']),
  person('demo-priya', 'priya.north', 'Priya', 900, { work: 420, growth: 300, health: 120 }, 'work-lv5', { frame: 'feminine', skin: '#bd7c4f', hairColor: '#2b2233', eyes: '#3a2a24', face: 'smirk' },
    { hair: 'hair-bob', hat: 'hat-scholar', shirt: 'shirt-guild', pants: 'pants-oath', shoes: 'shoes-worn', accessory: 'acc-specs', background: 'bg-library' }, ['fifty', 'c-work'], ['focus', 'study', 'plan', 'hardest', 'stretch']),
  person('demo-finn', 'finn_hollow', 'Finn', 70, { explore: 40, health: 30 }, 'newcomer', { frame: 'masculine', skin: '#ffe0c7', hairColor: '#96552e', eyes: '#2f8a56', feature: 'freckles' },
    { hair: 'hair-mane', shirt: 'shirt-fern', pants: 'pants-brown', shoes: 'shoes-sandal', back: 'back-pack', background: 'bg-meadow' }, ['first'], ['walk', 'new-route', 'nature', 'stars']),
  person('demo-yuki', 'yuki.frost', 'Yuki', 1500, { home: 380, creative: 400, growth: 330, social: 220 }, 'hero-10', { skin: '#f6c7a0', hairColor: '#3f8f83', eyes: '#8a5cd0', face: 'calm' },
    { hair: 'hair-bob', shirt: 'shirt-linen', jacket: 'jacket-royal', pants: 'pants-moon', shoes: 'shoes-fur', background: 'bg-pines' }, ['days30', 'six'], ['draw', 'cook', 'read', 'photo', 'plants']),
];

// Three of them keep their Stronghold open to visitors. The others show that nobody has to.
const HOLDS = {
  'demo-jordan': { stages: ['hold-hearth-2'], rooms: { hearth: { window: 'dec-win-flower', wall: 'dec-wall-clock', mantel: 'dec-wall-banner', light: 'dec-hang-herbs', light2: 'dec-hang-lantern', rug: 'dec-rug-braid', left: 'dec-table', right: 'dec-armchair', nook: 'dec-barrel', corner: 'dec-cauldron' } } },
  'demo-imani': { stages: ['hold-garden', 'hold-garden-2', 'hold-tower'], rooms: { hearth: { left: 'dec-bed-oak', wall: 'dec-wall-map', nook: 'dec-books' }, garden: { tree: 'dec-tree-apple', tree2: 'dec-tree-cherry', feature: 'dec-well', post: 'dec-post-lamp', bed: 'dec-bed-herbs', bed2: 'dec-bed-pumpkin' }, tower: { left: 'dec-telescope', rug: 'dec-rug-star', nook: 'dec-candles', corner: 'dec-globe', light: 'dec-hang-lights' } } },
  'demo-mateo': { stages: ['hold-hearth-2', 'hold-hearth-3', 'hold-trophies'], rooms: { hearth: { window: 'dec-win-stained', mantel: 'dec-wall-horns', wall: 'dec-wall-arms', light: 'dec-hang-wheel', light2: 'dec-hang-wheel', rug: 'dec-rug-royal', left: 'dec-armor', right: 'dec-loom', nook: 'dec-chest', corner: 'dec-duck' }, trophies: { one: 'dec-tro-creative', two: 'dec-tro-work', three: 'dec-tro-egg', four: 'dec-tro-rock', middle: 'dec-wall-crest', light: 'dec-hang-lantern', light2: 'dec-hang-lantern', rug: 'dec-rug-braid' } } },
};
for (const p of DEMO_FRIENDS) if (HOLDS[p.id]) p.hold = HOLDS[p.id];
