// The catalogue. Artwork for each `art` key lives in core/art.js.
// price: 0 = starter. level: player level needed to buy. reward: earned, never sold.
export const SLOTS = {
  hair:       { name: 'Hair',        required: true },
  hat:        { name: 'Hats' },
  shirt:      { name: 'Shirts',      required: true },
  jacket:     { name: 'Jackets' },
  pants:      { name: 'Pants',       required: true },
  shoes:      { name: 'Shoes',       required: true },
  back:       { name: 'Back' },
  accessory:  { name: 'Accessories' },
  background: { name: 'Backgrounds', required: true },
};
export const RARITIES = {
  starter:   { name: 'Starter',   color: '#a9b3d6' },
  common:    { name: 'Common',    color: '#c9d2ee', range: [25, 75] },
  uncommon:  { name: 'Uncommon',  color: '#5fdc9a', range: [100, 200] },
  rare:      { name: 'Rare',      color: '#5cb8ff', range: [250, 500] },
  legendary: { name: 'Legendary', color: '#ffb43d', range: [750, 1500] },
  earned:    { name: 'Earned',    color: '#ff93d0' },
};
const i = (slot, id, name, rarity, price = 0, extra = {}) => ({ slot, id, name, rarity, price, level: 1, ...extra });
const free = (slot, id, name) => i(slot, id, name, 'starter');
const won = (slot, id, name, reward) => i(slot, id, name, 'earned', 0, { reward });

export const COSMETICS = [
  free('hair', 'hair-crop', 'Cropped'), free('hair', 'hair-bob', 'Bob'), free('hair', 'hair-curls', 'Curls'),
  free('hair', 'hair-long', 'Long'), free('hair', 'hair-shaved', 'Shaved'),
  i('hair', 'hair-topknot', 'Topknot', 'common', 40),
  i('hair', 'hair-braids', 'Shieldmaiden Braids', 'common', 50),
  i('hair', 'hair-mane', 'Wild Mane', 'uncommon', 120),
  i('hair', 'hair-flame', 'Living Flame', 'rare', 300, { level: 4 }),

  i('hat', 'hat-wool', 'Wool Cap', 'common', 30),
  i('hat', 'hat-straw', 'Harvest Straw Hat', 'common', 40),
  i('hat', 'hat-flowers', 'Wildflower Crown', 'common', 55),
  i('hat', 'hat-feather', 'Feathered Cap', 'uncommon', 130),
  i('hat', 'hat-horned', 'Horned Helm', 'uncommon', 190),
  i('hat', 'hat-wizard', 'Stargazer Hat', 'rare', 300, { level: 4 }),
  i('hat', 'hat-dragon', 'Crown of the Last Dragon', 'legendary', 1200, { level: 10 }),
  won('hat', 'hat-laurel', 'Laurel of Thirty Suns', { achievement: 'days30' }),

  free('shirt', 'shirt-linen', 'Homespun Tunic'), free('shirt', 'shirt-fern', 'Fern Tunic'),
  i('shirt', 'shirt-blue', "Dyer's Blue Tunic", 'common', 25),
  i('shirt', 'shirt-stripe', 'Harbor Stripes', 'common', 35),
  i('shirt', 'shirt-guild', 'Guild Doublet', 'uncommon', 150),
  i('shirt', 'shirt-rune', 'Runewoven Robe', 'rare', 320, { level: 5 }),
  i('shirt', 'shirt-scale', 'Dragonscale Mail', 'legendary', 1100, { level: 9 }),
  won('shirt', 'shirt-oath', 'Oathbound Tabard', { achievement: 'ten' }),

  i('jacket', 'jacket-vest', 'Tinker Vest', 'common', 60),
  i('jacket', 'jacket-ranger', "Ranger's Coat", 'uncommon', 180),
  i('jacket', 'jacket-royal', 'Winter Court Coat', 'rare', 400, { level: 5 }),
  i('jacket', 'jacket-star', 'Starlit Greatcoat', 'legendary', 950, { level: 8 }),

  free('pants', 'pants-brown', 'Trail Breeches'), free('pants', 'pants-slate', 'Slate Trousers'),
  i('pants', 'pants-moss', 'Moss Leggings', 'common', 25),
  i('pants', 'pants-skirt', "Wayfarer's Skirt", 'common', 45),
  i('pants', 'pants-squire', "Squire's Greaves", 'uncommon', 140),
  i('pants', 'pants-moon', 'Moonsilver Greaves', 'rare', 280, { level: 3 }),

  free('shoes', 'shoes-worn', 'Worn Boots'), free('shoes', 'shoes-sandal', 'Pilgrim Sandals'),
  i('shoes', 'shoes-felt', 'Felt Slippers', 'common', 25),
  i('shoes', 'shoes-red', 'Red Riding Boots', 'common', 50),
  i('shoes', 'shoes-fur', 'Fur-lined Boots', 'uncommon', 120),
  i('shoes', 'shoes-wing', 'Winged Boots', 'rare', 350, { level: 5 }),
  won('shoes', 'shoes-gold', 'Gilded Sabatons', { level: 5 }),

  i('back', 'back-pack', "Traveler's Pack", 'common', 70),
  i('back', 'back-cape', 'Crimson Cape', 'uncommon', 160),
  i('back', 'back-raven', 'Raven Cloak', 'rare', 420, { level: 6 }),
  i('back', 'back-phoenix', 'Phoenix Wings', 'legendary', 1500, { level: 12 }),
  won('back', 'back-banner', 'Banner of the Six', { achievement: 'six' }),

  i('accessory', 'acc-specs', 'Round Spectacles', 'common', 35),
  i('accessory', 'acc-scarf', 'Knitted Scarf', 'common', 45),
  i('accessory', 'acc-staff', 'Walking Staff', 'common', 65),
  i('accessory', 'acc-lantern', 'Wayfinder Lantern', 'uncommon', 110),
  i('accessory', 'acc-tome', 'Spellbook', 'uncommon', 175),
  i('accessory', 'acc-shield', 'Oaken Shield', 'rare', 260, { level: 3 }),
  i('accessory', 'acc-drake', 'Ember Drakeling', 'legendary', 1400, { level: 10 }),
  won('accessory', 'acc-sword', "Dragonslayer's Blade", { achievement: 'dragon' }),

  free('background', 'bg-meadow', 'Moonlit Meadow'),
  i('background', 'bg-village', 'Lantern Village', 'common', 75),
  i('background', 'bg-pines', 'Misty Pines', 'uncommon', 120),
  i('background', 'bg-tavern', 'Tavern Hearth', 'uncommon', 150),
  i('background', 'bg-library', "Archmage's Library", 'rare', 350, { level: 4 }),
  i('background', 'bg-cavern', 'Crystal Cavern', 'rare', 450, { level: 6 }),
  i('background', 'bg-peak', "Dragon's Peak", 'legendary', 1300, { level: 10 }),
  won('background', 'bg-citadel', 'Citadel in the Clouds', { level: 10 }),
];
export const BY_ID = Object.fromEntries(COSMETICS.map(c => [c.id, c]));

// Free appearance options, always available.
export const LOOKS = {
  skin: ['#ffe0c7', '#f6c7a0', '#dfa274', '#bd7c4f', '#8f5736', '#5f3826', '#9ccf8f', '#a8b8ec'],
  hairColor: ['#2b2233', '#5a3524', '#96552e', '#e0b050', '#d9512f', '#dfe4f2', '#3f8f83', '#8a5cd0'],
  eyes: ['#3a2a24', '#2f6fb5', '#2f8a56', '#8a5cd0', '#b5702a'],
  face: ['cheerful', 'resolute', 'calm', 'smirk'],
  feature: ['none', 'freckles', 'scar', 'stubble', 'moustache', 'beard'],
};
export const DEFAULT_LOOK = { skin: LOOKS.skin[2], hairColor: LOOKS.hairColor[1], eyes: LOOKS.eyes[0], face: 'cheerful', feature: 'none' };
export const DEFAULT_EQUIP = {
  hair: 'hair-crop', hat: null, shirt: 'shirt-linen', jacket: null, pants: 'pants-brown',
  shoes: 'shoes-worn', back: null, accessory: null, background: 'bg-meadow',
};
