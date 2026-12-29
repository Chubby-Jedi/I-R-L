// The catalogue. Each id is also the name of its picture file: see data/artwork.js.
// pieces: a set. It has no artwork of its own; it is a bundle of ordinary items, each worn separately.
// price: 0 = starter. level: player level needed to buy.
// reward: earned, never sold. { level }, { achievement }, { stat, level }, { journey, day }, { referral }, { together } or { set }.
// More items: data/collection.js (200 more) and data/journeys.js (login rewards). All of them meet in COSMETICS.
import { SET_ITEMS } from './sets.js';
import { STAT_ITEM_LEVELS } from './config.js';
import { COLLECTION } from './collection.js';
import { JOURNEYS, REPLACED } from './journeys.js';
import { REFERRAL_ITEMS } from './referrals.js';
import { TOGETHER_ITEMS } from './challenges.js';
// Slots decide what can be worn together. Anyone can wear anything.
export const SLOTS = {
  hat: { name: 'Headwear' }, face: { name: 'Glasses' }, neck: { name: 'Neckwear' },
  shirt: { name: 'Shirts', required: true }, jacket: { name: 'Jackets and armor' }, gloves: { name: 'Gloves' },
  pants: { name: 'Pants', required: true }, shoes: { name: 'Shoes', required: true },
  back: { name: 'Capes and wings' }, held: { name: 'Held items' }, pet: { name: 'Pets' }, aura: { name: 'Auras' },
  background: { name: 'Backgrounds', required: true },
};
export const slotName = c => c.pieces ? 'Full set' : SLOTS[c.slot].name;
export const RARITIES = {
  starter:   { name: 'Starter',   color: '#a9b3d6' },
  common:    { name: 'Common',    color: '#c9d2ee', range: [25, 75] },
  uncommon:  { name: 'Uncommon',  color: '#5fdc9a', range: [100, 200] },
  rare:      { name: 'Rare',      color: '#5cb8ff', range: [250, 500] },
  epic:      { name: 'Epic',      color: '#c58bff', range: [501, 749] },
  legendary: { name: 'Legendary', color: '#ffb43d', range: [750, 1500] },
  mythic:    { name: 'Mythic',    color: '#ff6fae', range: [1501, 5000] },
};
// Shop aisles. An item may appear in one aisle: the first that matches.
export const AISLES = [
  ['armor', 'Armor and robes', c => c.armor], ['hat', 'Hats and helmets', c => c.slot === 'hat'], ['tops', 'Shirts and jackets', c => c.slot === 'shirt' || c.slot === 'jacket'],
  ['pants', 'Pants and skirts', c => c.slot === 'pants'], ['shoes', 'Shoes and boots', c => c.slot === 'shoes'], ['gloves', 'Gloves', c => c.slot === 'gloves'], ['jewelry', 'Glasses and jewelry', c => c.slot === 'face' || c.slot === 'neck'],
  ['back', 'Capes and wings', c => c.slot === 'back'], ['held', 'Held items', c => c.slot === 'held'], ['costume', 'Full sets', c => !!c.pieces], ['pet', 'Pets', c => c.slot === 'pet'],
  ['background', 'Backgrounds', c => c.slot === 'background'], ['aura', 'Auras and effects', c => c.slot === 'aura'],
].map(([id, name, test]) => ({ id, name, test }));
export const aisleOf = c => AISLES.find(a => a.test(c)).id;
const i = (slot, id, name, rarity, price = 0, extra = {}) => ({ slot, id, name, rarity, price, level: 1, ...extra });
const free = (slot, id, name) => i(slot, id, name, 'starter');
const trained = (slot, id, name, stat, tier, extra) => i(slot, id, name, ['rare', 'epic', 'mythic', 'legendary', 'mythic'][tier], 0, { reward: { stat, level: STAT_ITEM_LEVELS[tier] }, ...extra });
const won = (slot, id, name, reward) => i(slot, id, name, 'epic', 0, { reward });

export const COSMETICS = [

  i('hat', 'hat-wool', 'Wool Cap', 'common', 30),
  i('hat', 'hat-straw', 'Harvest Straw Hat', 'common', 40),
  i('hat', 'hat-flowers', 'Wildflower Crown', 'common', 55),
  i('hat', 'hat-feather', 'Feathered Cap', 'uncommon', 130),
  i('hat', 'hat-horned', 'Horned Helm', 'uncommon', 190),
  i('hat', 'hat-wizard', 'Stargazer Hat', 'rare', 300, { level: 4 }),
  i('hat', 'hat-dragon', 'Crown of the Last Dragon', 'legendary', 1200, { level: 10 }),
  won('hat', 'hat-laurel', 'Laurel of Thirty Suns', { achievement: 'days30' }),

  free('shirt', 'shirt-linen', 'Homespun Tunic'), free('shirt', 'shirt-fern', 'Fern Tunic'),
  free('shirt', 'shirt-ringer', 'Sunrise Ringer Tee'), free('shirt', 'shirt-henley', 'Faded Henley'), free('shirt', 'shirt-vneck', 'Pocket V-Neck'), free('shirt', 'shirt-track', 'Zip-Up Track Top'), free('shirt', 'shirt-camp', 'Checked Camp Shirt'),
  free('shirt', 'shirt-muscle', 'Summit Sleeveless'), free('shirt', 'shirt-layered', 'Moonlit Layered Tee'), free('shirt', 'shirt-wrap', "Novice's Wrap"), free('shirt', 'shirt-vest', "Innkeeper's Vest"), free('shirt', 'shirt-hooded', "Scout's Hooded Jerkin"),
  i('shirt', 'shirt-blue', "Dyer's Blue Tunic", 'common', 25),
  i('shirt', 'shirt-stripe', 'Harbor Stripes', 'common', 35),
  i('shirt', 'shirt-guild', 'Guild Doublet', 'uncommon', 150),
  i('shirt', 'shirt-rune', 'Runewoven Robe', 'rare', 320, { level: 5, armor: true }),
  i('shirt', 'shirt-scale', 'Dragonscale Mail', 'legendary', 1100, { level: 9, armor: true }),
  won('shirt', 'shirt-oath', 'Oathbound Tabard', { achievement: 'ten' }),

  i('jacket', 'jacket-vest', 'Tinker Vest', 'common', 60),
  i('jacket', 'jacket-ranger', "Ranger's Coat", 'uncommon', 180),
  i('jacket', 'jacket-royal', 'Winter Court Coat', 'rare', 400, { level: 5 }),
  i('jacket', 'jacket-star', 'Starlit Greatcoat', 'legendary', 950, { level: 8 }),

  free('pants', 'pants-brown', 'Trail Breeches'), free('pants', 'pants-slate', 'Slate Trousers'),
  free('pants', 'pants-chinos', 'Sandy Chinos'), free('pants', 'pants-joggers', 'Red-Stripe Joggers'), free('pants', 'pants-widecut', 'Wide-Leg Denims'), free('pants', 'pants-court', 'Court Shorts'),
  free('pants', 'pants-madras', 'Checked Shorts'), free('pants', 'pants-wrapped', 'Wrapped Leggings'), free('pants', 'pants-scout', "Scout's Kneepads"), free('pants', 'pants-forager', "Forager's Shorts"),
  i('pants', 'pants-moss', 'Moss Leggings', 'common', 25),
  i('pants', 'pants-skirt', "Wayfarer's Skirt", 'common', 45),
  i('pants', 'pants-squire', "Squire's Greaves", 'uncommon', 140),
  i('pants', 'pants-moon', 'Moonsilver Greaves', 'rare', 280, { level: 3 }),

  free('shoes', 'shoes-worn', 'Worn Boots'), free('shoes', 'shoes-sandal', 'Pilgrim Sandals'),
  free('shoes', 'shoes-canvas', 'Canvas Sneakers'), free('shoes', 'shoes-slipon', 'Checkered Slip-Ons'), free('shoes', 'shoes-chelsea', 'City Ankle Boots'), free('shoes', 'shoes-slides', 'Weekend Slides'), free('shoes', 'shoes-moccasin', 'Beaded Moccasins'), free('shoes', 'shoes-footwrap', "Monk's Footwraps"),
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

  i('face', 'acc-specs', 'Round Spectacles', 'common', 35),
  i('neck', 'acc-scarf', 'Knitted Scarf', 'common', 45),
  i('held', 'acc-staff', 'Walking Staff', 'common', 65),
  i('held', 'acc-lantern', 'Wayfinder Lantern', 'uncommon', 110),
  i('held', 'acc-tome', 'Spellbook', 'uncommon', 175),
  i('held', 'acc-shield', 'Oaken Shield', 'rare', 260, { level: 3 }),
  i('pet', 'acc-drake', 'Ember Drakeling', 'legendary', 1400, { level: 10 }),
  won('held', 'acc-sword', "Dragonslayer's Blade", { achievement: 'dragon' }),

  free('background', 'bg-meadow', 'Moonlit Road'),
  i('background', 'bg-village', 'Lantern Village', 'common', 75),
  i('background', 'bg-pines', 'Misty Pines', 'uncommon', 120),
  i('background', 'bg-tavern', 'Tavern Hearth', 'uncommon', 150),
  i('background', 'bg-library', "Archmage's Library", 'rare', 350, { level: 4 }),
  i('background', 'bg-cavern', 'Crystal Cavern', 'rare', 450, { level: 6 }),
  i('background', 'bg-peak', "Dragon's Peak", 'legendary', 1300, { level: 10 }),
  won('background', 'bg-citadel', 'Citadel in the Clouds', { level: 10 }),

  // One set per stat.
  trained('shirt', 'shirt-apron', "Hearthkeeper's Apron", 'home', 0), trained('held', 'acc-broom', 'Enchanted Broom', 'home', 1),
  trained('shoes', 'shoes-strider', 'Strider Boots', 'health', 0), trained('shirt', 'shirt-iron', 'Ironheart Plate', 'health', 1, { armor: true }),
  trained('hat', 'hat-scholar', "Scholar's Cap", 'growth', 0), trained('jacket', 'jacket-sage', "Archsage's Robe", 'growth', 1, { armor: true }),
  trained('pants', 'pants-oath', 'Oathkeeper Greaves', 'work', 0), trained('hat', 'hat-resolve', 'Helm of Resolve', 'work', 1),
  trained('hat', 'hat-dawn', 'Dawn Circlet', 'self', 0), trained('back', 'back-spirit', "Spiritwarden's Veil", 'self', 1),
  trained('held', 'acc-tankard', 'Fireside Tankard', 'social', 0), trained('back', 'back-mantle', "Bannerbearer's Mantle", 'social', 1),
  trained('held', 'acc-brush', "Giant's Paintbrush", 'creative', 0), trained('jacket', 'jacket-maker', "Master Crafter's Coat", 'creative', 1),
  trained('neck', 'acc-satchel', "Coinkeeper's Satchel", 'finance', 0), trained('hat', 'hat-vault', "Vaultwarden's Crown", 'finance', 1),
  trained('back', 'back-bedroll', "Pathfinder's Bedroll", 'explore', 0), trained('background', 'bg-sea', 'The Edge of the Map', 'explore', 1),
  trained('held', 'acc-beacon', 'Beacon Staff', 'community', 0), trained('back', 'back-hope', 'Wings of Hope', 'community', 1),

  // Mastery rewards, for reaching the top title of a stat.
  trained('jacket', 'jacket-titan', 'Titanborn Armor', 'health', 2, { armor: true }), trained('jacket', 'jacket-oracle', "Oracle's Ceremonial Robes", 'growth', 2, { armor: true }),
  trained('hat', 'hat-keeper', 'Crown of the Keeper', 'home', 2), trained('aura', 'aura-dreams', 'Architect of Dreams', 'creative', 2),

  trained('face', 'face-revel', "Reveler's Half Mask", 'fun', 0), trained('neck', 'neck-bells', 'Collar of Small Bells', 'fun', 1),

  // Relics at level 50 and ascensions at level 100: one of each per stat. Never sold.
  trained('held', 'relic-home', 'Everburning Hearthbrand', 'home', 3, { desc: 'It has never gone out. Nobody has dared to ask what it burns.' }), trained('aura', 'ascend-home', 'Ascension of the Homefire', 'home', 4, { desc: 'Every meal cooked and floor swept, burning at your back.' }),
  trained('held', 'relic-health', 'Maul of the Mighty Heart', 'health', 3, { desc: 'Swings to the beat of whoever lifts it.' }), trained('aura', 'ascend-health', 'Ascension of the Undying Pulse', 'health', 4, { desc: 'A heartbeat loud enough to have its own armor.' }),
  trained('held', 'relic-growth', 'Quill of the Last Word', 'growth', 3, { desc: 'It corrects your spelling before you make the mistake.' }), trained('aura', 'ascend-growth', 'Ascension of All Knowing', 'growth', 4, { desc: 'Every page you ever read, still turning.' }),
  trained('held', 'relic-work', 'Blade of Finished Things', 'work', 3, { desc: 'Forged from a thousand crossed-off lists.' }), trained('aura', 'ascend-work', 'Ascension of the Great Clock', 'work', 4, { desc: 'Time still passes. Now it asks you first.' }),
  trained('held', 'relic-self', 'Crescent of Quiet Tides', 'self', 3, { desc: 'The moon lent it out. The moon is in no hurry.' }), trained('aura', 'ascend-self', 'Ascension of Stillness', 'self', 4, { desc: 'A lotus that opens only for the well rested.' }),
  trained('held', 'relic-social', 'Banner of the Long Table', 'social', 3, { desc: 'There is always room for one more under it.' }), trained('aura', 'ascend-social', 'Ascension of a Thousand Bonds', 'social', 4, { desc: 'Each ring is somebody who was glad you called.' }),
  trained('held', 'relic-creative', "First Maker's Lyre", 'creative', 3, { desc: 'Plays the tune you were about to think of.' }), trained('aura', 'ascend-creative', 'Ascension of the First Maker', 'creative', 4, { desc: 'Color that got tired of staying on the canvas.' }),
  trained('held', 'relic-finance', 'Key to the Patient Vault', 'finance', 3, { desc: 'Opens everything except your wallet.' }), trained('aura', 'ascend-finance', 'Ascension of the Golden Hoard', 'finance', 4, { desc: 'A dragon would call this a sensible emergency fund.' }),
  trained('held', 'relic-explore', 'Astrolabe of Elsewhere', 'explore', 3, { desc: 'Points firmly at wherever you are not.' }), trained('aura', 'ascend-explore', "Ascension of the World's Edge", 'explore', 4, { desc: 'You reached the end of the map. The map apologized.' }),
  trained('held', 'relic-community', 'Bough of the Seven Villages', 'community', 3, { desc: 'Planted by someone who never sat in its shade.' }), trained('aura', 'ascend-community', 'Ascension of a Thousand Lanterns', 'community', 4, { desc: 'One light for every person you showed up for.' }),
  trained('held', 'relic-fun', 'Sceptre of Two Faces', 'fun', 3, { desc: 'One side laughs, the other cries. Both had a wonderful evening.' }), trained('aura', 'ascend-fun', 'Ascension of the Eternal Muse', 'fun', 4, { desc: 'The curtain rises wherever you stand, and the music already knows your name.' }),

  i('costume', 'costume-tux', 'Midnight Tuxedo', 'uncommon', 150, { pieces: ['jacket-tux', 'pants-tux'] }),
  i('jacket', 'jacket-tux', 'Midnight Tailcoat', 'uncommon', 100), i('pants', 'pants-tux', 'Midnight Trousers', 'common', 50),
  i('face', 'face-monocle', "Baron's Monocle", 'common', 45), i('neck', 'neck-moon', 'Moonstone Amulet', 'uncommon', 120),
  i('pet', 'pet-cat', 'Midnight Cat', 'uncommon', 180), i('aura', 'aura-fireflies', 'Firefly Dance', 'uncommon', 160), i('aura', 'aura-embers', 'Emberstorm', 'epic', 600, { level: 6 }),

  i('pants', 'pants-shorts', 'Rambling Shorts', 'common', 30), i('shoes', 'shoes-casual', "Cobbler's Runabouts", 'common', 35), i('shoes', 'shoes-tall', 'Marshstrider Boots', 'common', 60),
  i('gloves', 'gloves-leather', 'Work Gloves', 'common', 30), i('gloves', 'gloves-wool', 'Winter Mittens', 'common', 35),
  i('gloves', 'gloves-silk', 'Opera Gloves', 'uncommon', 110), i('gloves', 'gloves-gauntlet', 'Sunforged Gauntlets', 'rare', 260, { level: 3 }),

  ...COLLECTION, ...JOURNEYS.flatMap(j => j.items), ...REPLACED, ...REFERRAL_ITEMS, ...TOGETHER_ITEMS, ...SET_ITEMS,
];
export const BY_ID = Object.fromEntries(COSMETICS.map(c => [c.id, c]));

export const DEFAULT_EQUIP = {
  hat: null, face: null, neck: null, shirt: 'shirt-linen', jacket: null, pants: 'pants-brown',
  shoes: 'shoes-worn', gloves: null, back: null, held: null, pet: null, aura: null, background: 'bg-meadow',
};
// Saves from when the tuxedo was one locked costume: the same look, now worn as separate pieces.
export function splitSets({ costume, ...worn } = {}) {
  for (const id of (Object.hasOwn(BY_ID, costume ?? '') && BY_ID[costume].pieces) || []) worn[BY_ID[id].slot] = id;
  return worn;
}
