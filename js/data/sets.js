// Themed sets. Each is made of pieces that are also sold and worn on their own. Owning every piece earns a title and an aura that are never sold.
// A new set needs an entry in SETS, its new pieces in SET_ITEMS, and their pictures in tools/hero-art/sets.mjs or firstsets.mjs.
// first: an affordable set for a hero's first days. background: matching scenery, always sold apart and never part of the set.
export const SETS = {
  frost: { name: 'Frostborn', color: '#8fd3ff', says: 'For anyone who has gone outside in January on purpose.', title: 'Winter\'s Own', aura: 'set-frost-aura', background: 'bg-frost',
    pieces: ['set-frost-crown', 'jacket-frost', 'pants-frost', 'shoes-frost', 'set-frost-cloak', 'acc-frost'] },
  shadow: { name: 'Shadowkeeper', color: '#b48cff', says: 'Gets everything done before anyone notices it needed doing.', title: 'Keeper of the Kind Dark', aura: 'set-shadow-aura', background: 'bg-cavern',
    pieces: ['set-shadow-hood', 'face-bandit', 'jacket-ninja', 'set-shadow-legs', 'back-raven', 'set-shadow-lantern'] },
  royal: { name: 'Royal Adventurer', color: '#ffd467', says: 'Dressed for the banquet. Armed for the dessert.', title: 'Crown on the Open Road', aura: 'set-royal-aura', background: 'bg-citadel',
    pieces: ['set-royal-hat', 'neck-gorget', 'jacket-royal', 'gloves-gauntlet', 'set-royal-cape', 'set-royal-rapier'] },
  wood: { name: 'Woodland Guardian', color: '#8fdc7a', says: 'The forest asked for someone reliable. It got you.', title: 'Whom the Old Trees Trust', aura: 'set-wood-aura', background: 'bg-pines',
    pieces: ['hat-antlers', 'jacket-druid', 'set-wood-legs', 'set-wood-boots', 'back-leaf', 'acc-bow'] },
  star: { name: 'Celestial Wanderer', color: '#9fb0ff', says: 'Lost, technically, but at a very impressive altitude.', title: 'Walker Among Quiet Stars', aura: 'set-star-aura', background: 'bg-stars',
    pieces: ['hat-wizard', 'neck-moon', 'jacket-star', 'pants-moon', 'set-star-cloak', 'set-star-staff'] },
  road: { name: 'Roadwarden', first: true, color: '#8fc98a', says: 'For setting out. Nobody has to know it was only to the mailbox.', title: 'Friend of the Long Road', aura: 'set-road-aura',
    pieces: ['set-road-hat', 'set-road-coat', 'set-road-trousers', 'set-road-boots', 'set-road-satchel', 'set-road-staff'] },
  ember: { name: 'Ember Squire', first: true, color: '#ff9a5c', says: 'A knight, eventually. The paperwork is in.', title: 'Keeper of the Small Flame', aura: 'set-ember-aura',
    pieces: ['set-ember-helm', 'set-ember-gambeson', 'set-ember-gauntlets', 'set-ember-legs', 'set-ember-boots', 'set-ember-sword'] },
  moon: { name: 'Moonbrook Apprentice', first: true, color: '#c9b2ff', says: 'First year. Has only set fire to the pond once.', title: 'Pupil of the Quiet Moon', aura: 'set-moon-aura',
    pieces: ['set-moon-cap', 'set-moon-robe', 'set-moon-legs', 'set-moon-slippers', 'set-moon-capelet', 'set-moon-book'] },
};
const i = (slot, id, name, rarity, price, level, desc) => ({ slot, id, name, rarity, price, level, desc });
export const SET_ITEMS = [
  i('hat', 'set-frost-crown', 'Icicle Crown', 'epic', 560, 5, 'Do not lick it. You were going to.'), i('back', 'set-frost-cloak', 'Cloak of First Snow', 'epic', 620, 5, 'Still has that first morning quiet in it.'),
  i('hat', 'set-shadow-hood', "Shadowkeeper's Hood", 'rare', 340, 3, 'Excellent for sneaking past the biscuits.'), i('pants', 'set-shadow-legs', 'Duskweave Leggings', 'rare', 300, 3, 'Quieter than your thoughts at two in the morning.'), i('held', 'set-shadow-lantern', 'Lantern of Small Hours', 'epic', 640, 5, 'The flame has a face. It is friendly, mostly.'),
  i('hat', 'set-royal-hat', "Cavalier's Plumed Hat", 'rare', 360, 3, 'The feather arrives slightly before you do.'), i('back', 'set-royal-cape', 'Ermine Court Cape', 'epic', 640, 5, 'No ermines were consulted.'), i('held', 'set-royal-rapier', "Duelist's Rapier", 'epic', 600, 5, 'Mostly used to point at cake.'),
  i('pants', 'set-wood-legs', 'Barkwoven Leggings', 'rare', 320, 3, 'Grows a ring every year. So do you.'), i('shoes', 'set-wood-boots', 'Mossfoot Boots', 'rare', 290, 3, 'The mushrooms were already there. It felt rude to ask.'),
  i('back', 'set-star-cloak', 'Cloak of the Milky Way', 'epic', 720, 6, 'Dry clean only. Allow four billion years.'), i('held', 'set-star-staff', 'Staff of the Small World', 'epic', 700, 6, 'Somebody lives on it. They say hello.'),
  // The first three sets are priced for the first days: a piece or two a day, and never more than a level or two to wait for.
  i('hat', 'set-road-hat', "Roadwarden's Hat", 'common', 55, 1, 'One side pinned up. The other side has opinions about rain.'), i('jacket', 'set-road-coat', 'Coat of Many Puddles', 'uncommon', 100, 1, 'Waterproof, in the sense that it has proof of water.'), i('pants', 'set-road-trousers', 'Patched Traveling Trousers', 'common', 45, 1, 'Every patch is a place. That one is a fence.'),
  i('shoes', 'set-road-boots', 'Nine-League Boots', 'common', 50, 1, 'One league short. That is why they were affordable.'), i('back', 'set-road-satchel', "Warden's Satchel", 'common', 70, 2, 'Bedroll, pan, and one apple of unknown age.'), i('held', 'set-road-staff', 'Lantern Walking Staff', 'common', 75, 2, 'A notch for every town. A lantern for the ones without signs.'),
  i('hat', 'set-ember-helm', 'Dented Squire Helm', 'common', 60, 1, 'The dent has a story. It gets better every time.'), i('jacket', 'set-ember-gambeson', 'Quilted Ember Gambeson', 'uncommon', 100, 1, 'One shoulder plate. The other is on layaway.'), i('gloves', 'set-ember-gauntlets', 'Practice Gauntlets', 'common', 50, 1, 'Excellent grip. Terrible for buttering toast.'),
  i('pants', 'set-ember-legs', 'Kneeguard Leggings', 'common', 50, 1, 'For all the kneeling squires seem to do.'), i('shoes', 'set-ember-boots', 'Bronze-Toe Boots', 'common', 55, 2, 'Stubbed toes are now somebody else\'s problem.'), i('held', 'set-ember-sword', 'Warm Practice Sword', 'common', 75, 2, 'Blunt on purpose. Still remembers the forge.'),
  i('hat', 'set-moon-cap', 'Sleepy Moon Cap', 'common', 60, 1, 'The tip nodded off during the lecture on staying awake.'), i('jacket', 'set-moon-robe', 'First-Year Robe', 'uncommon', 100, 1, 'Sleeves wide enough for a sandwich. Ask any wizard.'), i('pants', 'set-moon-legs', 'Midnight Leggings', 'common', 45, 1, 'Dark as the pond was, before the incident.'),
  i('shoes', 'set-moon-slippers', 'Curled Brook Slippers', 'common', 45, 1, 'Silent on stairs. Loud on geese.'), i('back', 'set-moon-capelet', 'Moonbrook Capelet', 'common', 75, 2, 'Half a cape. The other half comes with the diploma.'), i('held', 'set-moon-book', 'Borrowed Spellbook', 'common', 75, 2, 'Due back in 1412.'),
  ...Object.entries(SETS).map(([set, s]) => ({ slot: 'aura', id: s.aura, name: { frost: 'Heart of Winter', shadow: 'The Watching Dark', royal: 'Coronation', wood: 'The Leaning Grove', star: 'Wheel of the Sky', road: 'Dust and Falling Leaves', ember: 'Drifting Embers', moon: 'Moonlit Ripples' }[set], rarity: s.first ? 'rare' : 'legendary', price: 0, level: 1, reward: { set }, desc: `Given to whoever collects the whole ${s.name} set.` })),
];
