// Themed sets. Each is made of pieces that are also sold and worn on their own. Owning every piece earns a title and an aura that are never sold.
// A new set needs an entry in SETS, its new pieces in SET_ITEMS, and their pictures in tools/hero-art/sets.mjs. Nothing else.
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
};
const i = (slot, id, name, rarity, price, level, desc) => ({ slot, id, name, rarity, price, level, desc });
export const SET_ITEMS = [
  i('hat', 'set-frost-crown', 'Icicle Crown', 'epic', 560, 5, 'Do not lick it. You were going to.'), i('back', 'set-frost-cloak', 'Cloak of First Snow', 'epic', 620, 5, 'Still has that first morning quiet in it.'),
  i('hat', 'set-shadow-hood', "Shadowkeeper's Hood", 'rare', 340, 3, 'Excellent for sneaking past the biscuits.'), i('pants', 'set-shadow-legs', 'Duskweave Leggings', 'rare', 300, 3, 'Quieter than your thoughts at two in the morning.'), i('held', 'set-shadow-lantern', 'Lantern of Small Hours', 'epic', 640, 5, 'The flame has a face. It is friendly, mostly.'),
  i('hat', 'set-royal-hat', "Cavalier's Plumed Hat", 'rare', 360, 3, 'The feather arrives slightly before you do.'), i('back', 'set-royal-cape', 'Ermine Court Cape', 'epic', 640, 5, 'No ermines were consulted.'), i('held', 'set-royal-rapier', "Duelist's Rapier", 'epic', 600, 5, 'Mostly used to point at cake.'),
  i('pants', 'set-wood-legs', 'Barkwoven Leggings', 'rare', 320, 3, 'Grows a ring every year. So do you.'), i('shoes', 'set-wood-boots', 'Mossfoot Boots', 'rare', 290, 3, 'The mushrooms were already there. It felt rude to ask.'),
  i('back', 'set-star-cloak', 'Cloak of the Milky Way', 'epic', 720, 6, 'Dry clean only. Allow four billion years.'), i('held', 'set-star-staff', 'Staff of the Small World', 'epic', 700, 6, 'Somebody lives on it. They say hello.'),
  ...Object.entries(SETS).map(([set, s]) => ({ slot: 'aura', id: s.aura, name: { frost: 'Heart of Winter', shadow: 'The Watching Dark', royal: 'Coronation', wood: 'The Leaning Grove', star: 'Wheel of the Sky' }[set], rarity: 'legendary', price: 0, level: 1, reward: { set }, desc: `Given to whoever collects the whole ${s.name} set.` })),
];
