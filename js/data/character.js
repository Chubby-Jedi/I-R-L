// Who the hero is. Everything here is free and can be changed at any time.
// This file knows nothing about artwork: core/art.js draws whatever ids it finds here.
const pick = (name, section, choices) => ({ name, section, choices: Object.entries(choices).map(([id, label]) => ({ id, label })) });
const color = (name, section, list) => ({ name, section, color: true, choices: Object.entries(list).map(([label, id]) => ({ id, label })) });

export const SECTIONS = { race: 'Race', body: 'Body', face: 'Face', hair: 'Hair', extra: 'Fantasy features' };
export const TRAITS = {
  frame: pick('Body type', 'body', { feminine: 'Feminine', neutral: 'Neutral', masculine: 'Masculine' }),
  height: pick('Height', 'body', { short: 'Short', standard: 'Standard', tall: 'Tall' }),
  build: pick('Build', 'body', { slender: 'Slim', average: 'Average', athletic: 'Athletic', muscular: 'Muscular', sturdy: 'Sturdy', curvy: 'Curvy', stocky: 'Stocky', stout: 'Stout' }),
  skin: color('Skin color', 'body', { Porcelain: '#ffe0c7', Peach: '#f6c7a0', Tan: '#dfa274', Bronze: '#bd7c4f', Umber: '#8f5736', Ebony: '#5f3826', 'Goblin green': '#7fbf5a', 'Orc olive': '#8a9a4e', 'Frost blue': '#7fb4ea', 'Twilight purple': '#a58ae0', 'Ember red': '#d9695a', 'Moon gray': '#b4bccb', 'Sea teal': '#5fc2b4', 'Bubblegum pink': '#f59ac4', Ruddy: '#e6a583', 'Moss green': '#9cbf4c', 'Troll blue': '#6a9cb8', 'Grave gray': '#a7b596', 'Moonlit pale': '#e3d6e2', 'Hellfire crimson': '#c2434c', 'Star silver': '#cdd6fa', 'Dragon jade': '#4b9a74', 'Tawny fur': '#e2a35a', 'Wolf gray': '#8b94aa', 'Deep sea': '#3f9fb4', Ironclad: '#93a0b4' }),
  texture: pick('Skin texture', 'body', { none: 'None', scales: 'Scales', fur: 'Fur', stone: 'Stone', plates: 'Metal plates', undead: 'Undead' }),
  shape: pick('Face shape', 'face', { round: 'Round', heart: 'Heart', square: 'Square', long: 'Long', broad: 'Broad', gaunt: 'Gaunt', jaw: 'Heavy jaw', imp: 'Wide cheeks', diamond: 'Diamond', whiskered: 'Feline', ruff: 'Fur ruff', block: 'Forged' }),
  eyes: pick('Eye shape', 'face', { round: 'Round', lashed: 'Long lashes', almond: 'Almond', closed: 'Serene', alien: 'Otherworldly', sly: 'Sly', cat: 'Feline', reptile: 'Reptilian', wolf: 'Lupine', beady: 'Deep set', hollow: 'Hollow', ember: 'Ember', starry: 'Starlit', lens: 'Lens', deep: 'Deep sea' }),
  eyeColor: color('Eye color', 'face', { Brown: '#3a2a24', Amber: '#b5702a', Blue: '#2f6fb5', Green: '#2f8a56', Violet: '#8a5cd0', Red: '#c8323e', Gold: '#e0a92e', Ice: '#8fd8ee' }),
  eyeColor2: color('Right eye color', 'face', { 'Same as left': 'same', Brown: '#3a2a24', Amber: '#b5702a', Blue: '#2f6fb5', Green: '#2f8a56', Violet: '#8a5cd0', Red: '#c8323e', Gold: '#e0a92e', Ice: '#8fd8ee' }),
  brows: pick('Eyebrows', 'face', { soft: 'Soft', straight: 'Straight', angled: 'Fierce', raised: 'Raised', bushy: 'Bushy', none: 'None' }),
  nose: pick('Nose', 'face', { small: 'Small', button: 'Button', broad: 'Broad', pointed: 'Pointed', slits: 'Slits', bulb: 'Bulb', hooked: 'Hooked', droop: 'Heavy', cavity: 'Skeletal', cat: 'Cat muzzle', wolf: 'Wolf snout', dragon: 'Dragon snout', plate: 'Plated' }),
  mouth: pick('Mouth', 'face', { smile: 'Smile', grin: 'Grin', neutral: 'Steady', smirk: 'Smirk', fangs: 'Fangs', tusks: 'Tusks', snaggle: 'Snaggle grin', underbite: 'Great tusks', bared: 'Bared teeth', cat: 'Cat smile', wolf: 'Wolf fangs', dragon: 'Dragon fangs', fish: 'Full lips', grille: 'Grille' }),
  hair: pick('Hairstyle', 'hair', { 'hair-crop': 'Cropped', 'hair-bob': 'Bob', 'hair-curls': 'Curls', 'hair-long': 'Long', 'hair-waves': 'Waves', 'hair-pony': 'Ponytail', 'hair-topknot': 'Topknot', 'hair-braids': 'Braids', 'hair-mane': 'Wild mane', 'hair-flame': 'Living flame', 'hair-shaved': 'Shaved', 'hair-none': 'Bald', 'hair-slick': 'Slicked back', 'hair-swept': 'Swept up', 'hair-mohawk': 'Mohawk', 'hair-tuft': 'Tied tuft', 'hair-forelock': 'Forelock', 'hair-tatters': 'Tattered', 'hair-spines': 'Spines', 'hair-crest': 'Fin crest' }),
  hairColor: color('Hair color', 'hair', { Black: '#2b2233', Brown: '#5a3524', Auburn: '#96552e', Blond: '#e0b050', Copper: '#d9512f', Silver: '#dfe4f2', Teal: '#3f8f83', Purple: '#8a5cd0', Pink: '#ee7ab4', Green: '#5fae4c', Blue: '#3f78d1' }),
  beard: pick('Facial hair', 'hair', { none: 'None', stubble: 'Stubble', moustache: 'Moustache', goatee: 'Goatee', beard: 'Full beard', braided: 'Braided beard' }),
  beardColor: color('Facial hair color', 'hair', { 'Same as hair': 'same', Black: '#2b2233', Brown: '#5a3524', Auburn: '#96552e', Blond: '#e0b050', Copper: '#d9512f', Silver: '#dfe4f2' }),
  ears: pick('Ears', 'extra', { human: 'Round', elf: 'Long pointed', orc: 'Short pointed', fins: 'Fins', none: 'None', short: 'Slight points', goblin: 'Wide', troll: 'Drooping', torn: 'Torn', bat: 'Bat', wings: 'Feathered', frill: 'Frill', gill: 'Great fins', gears: 'Gears', cat: 'Cat', wolf: 'Wolf' }),
  horns: pick('Horns', 'extra', { none: 'None', nubs: 'Small horns', ram: 'Ram horns', demon: 'Tall horns', antennae: 'Antennae', devil: 'Great curved', dragon: 'Dragon', halo: 'Radiant crown' }),
  hornColor: color('Horn color', 'extra', { Ivory: '#ecdfc4', Charcoal: '#3a3346', Bone: '#c9b48a', Crimson: '#a03038', Gold: '#e0a92e', Frost: '#a9d8ee' }),
  marks: pick('Markings', 'extra', { none: 'None', freckles: 'Freckles', scar: 'Scar', paint: 'War paint', spots: 'Spots', stripes: 'Stripes', runes: 'Runes', constellation: 'Constellation', circuits: 'Circuits', gills: 'Gills' }),
  markColor: color('Marking color', 'extra', { Crimson: '#d84648', Ink: '#3a2f4e', Azure: '#3fa9f0', Violet: '#9a62e8', Gold: '#f0b93a', Mint: '#4fd8a8', White: '#f2ecff', Umber: '#7a4326' }),
  tail: pick('Tail', 'extra', { none: 'None', cat: 'Cat', wolf: 'Wolf', devil: 'Spade', dragon: 'Dragon', fish: 'Fin' }),
};
export const DEFAULT_LOOK = { frame: 'neutral', build: 'average', skin: '#f6c7a0', shape: 'round', eyes: 'round', eyeColor: '#3a2a24', brows: 'soft', nose: 'small', mouth: 'smile', hair: 'hair-crop', hairColor: '#5a3524', beard: 'none', ears: 'human', horns: 'none', marks: 'none', height: 'standard', texture: 'none', eyeColor2: 'same', beardColor: 'same', hornColor: '#ecdfc4', markColor: '#d84648', tail: 'none' };
// Starting points only. Every trait stays open to everyone afterwards.
export const PRESETS = {
  human: { name: 'Human', look: { ...DEFAULT_LOOK, eyeColor: '#2f6fb5' } },
  elf: { name: 'Elf', look: { ...DEFAULT_LOOK, build: 'slender', skin: '#ffe0c7', shape: 'heart', eyes: 'almond', eyeColor: '#2f8a56', brows: 'raised', nose: 'pointed', hair: 'hair-long', hairColor: '#dfe4f2', ears: 'elf' } },
  orc: { name: 'Orc', look: { ...DEFAULT_LOOK, frame: 'masculine', build: 'sturdy', skin: '#8a9a4e', shape: 'square', eyeColor: '#b5702a', brows: 'bushy', nose: 'broad', mouth: 'tusks', hair: 'hair-topknot', hairColor: '#2b2233', ears: 'orc', marks: 'paint' } },
  alien: { name: 'Alien', look: { ...DEFAULT_LOOK, skin: '#7fbf5a', shape: 'heart', eyes: 'alien', eyeColor: '#8a5cd0', brows: 'none', nose: 'slits', mouth: 'neutral', hair: 'hair-none', ears: 'none', horns: 'antennae', marks: 'spots' } },
  dwarf: { name: 'Dwarf', look: { ...DEFAULT_LOOK, height: 'short', build: 'stocky', frame: 'masculine', skin: '#e6a583', shape: 'broad', eyeColor: '#b5702a', brows: 'bushy', nose: 'bulb', hair: 'hair-swept', hairColor: '#d9512f', beard: 'braided' } },
  goblin: { name: 'Goblin', look: { ...DEFAULT_LOOK, height: 'short', build: 'slender', skin: '#9cbf4c', shape: 'imp', eyes: 'sly', eyeColor: '#c8323e', brows: 'angled', nose: 'hooked', mouth: 'snaggle', hair: 'hair-tuft', hairColor: '#2b2233', ears: 'goblin' } },
  troll: { name: 'Troll', look: { ...DEFAULT_LOOK, height: 'tall', build: 'muscular', frame: 'masculine', skin: '#6a9cb8', shape: 'jaw', eyes: 'beady', eyeColor: '#e0a92e', brows: 'angled', nose: 'droop', mouth: 'underbite', hair: 'hair-mohawk', hairColor: '#d9512f', ears: 'troll' } },
  undead: { name: 'Undead', look: { ...DEFAULT_LOOK, build: 'slender', skin: '#a7b596', texture: 'undead', shape: 'gaunt', eyes: 'hollow', eyeColor: '#8fd8ee', brows: 'none', nose: 'cavity', mouth: 'bared', hair: 'hair-tatters', hairColor: '#2b2233', ears: 'torn' } },
  vampire: { name: 'Vampire', look: { ...DEFAULT_LOOK, height: 'tall', build: 'slender', skin: '#e3d6e2', shape: 'diamond', eyes: 'almond', eyeColor: '#c8323e', brows: 'angled', nose: 'pointed', mouth: 'fangs', hair: 'hair-slick', hairColor: '#2b2233', ears: 'short' } },
  demon: { name: 'Demonkin', look: { ...DEFAULT_LOOK, build: 'athletic', skin: '#c2434c', shape: 'diamond', eyes: 'ember', eyeColor: '#e0a92e', brows: 'angled', nose: 'pointed', mouth: 'fangs', hair: 'hair-slick', hairColor: '#2b2233', ears: 'bat', horns: 'devil', hornColor: '#3a3346', marks: 'runes', markColor: '#f0b93a', tail: 'devil' } },
  celestial: { name: 'Celestial', look: { ...DEFAULT_LOOK, height: 'tall', skin: '#cdd6fa', shape: 'heart', eyes: 'starry', eyeColor: '#e0a92e', brows: 'none', hair: 'hair-waves', hairColor: '#dfe4f2', ears: 'wings', horns: 'halo', marks: 'constellation', markColor: '#f0b93a' } },
  dragon: { name: 'Dragonkin', look: { ...DEFAULT_LOOK, height: 'tall', build: 'athletic', skin: '#4b9a74', texture: 'scales', shape: 'square', eyes: 'reptile', eyeColor: '#e0a92e', brows: 'none', nose: 'dragon', mouth: 'dragon', hair: 'hair-spines', hairColor: '#e0b050', ears: 'frill', horns: 'dragon', tail: 'dragon' } },
  feline: { name: 'Feline', look: { ...DEFAULT_LOOK, build: 'athletic', skin: '#e2a35a', texture: 'fur', shape: 'whiskered', eyes: 'cat', eyeColor: '#2f8a56', brows: 'none', nose: 'cat', mouth: 'cat', hair: 'hair-none', ears: 'cat', marks: 'stripes', markColor: '#7a4326', tail: 'cat' } },
  wolf: { name: 'Wolfkin', look: { ...DEFAULT_LOOK, height: 'tall', build: 'sturdy', skin: '#8b94aa', texture: 'fur', shape: 'ruff', eyes: 'wolf', eyeColor: '#e0a92e', brows: 'none', nose: 'wolf', mouth: 'wolf', hair: 'hair-forelock', hairColor: '#dfe4f2', ears: 'wolf', tail: 'wolf' } },
  aquatic: { name: 'Aquatic', look: { ...DEFAULT_LOOK, skin: '#3f9fb4', texture: 'scales', shape: 'diamond', eyes: 'deep', eyeColor: '#8a5cd0', brows: 'none', nose: 'slits', mouth: 'fish', hair: 'hair-crest', hairColor: '#ee7ab4', ears: 'gill', marks: 'gills', markColor: '#4fd8a8', tail: 'fish' } },
  construct: { name: 'Living Construct', look: { ...DEFAULT_LOOK, build: 'stocky', frame: 'masculine', skin: '#93a0b4', texture: 'plates', shape: 'block', eyes: 'lens', eyeColor: '#8fd8ee', brows: 'none', nose: 'plate', mouth: 'grille', hair: 'hair-none', ears: 'gears', marks: 'circuits', markColor: '#3fa9f0' } },
};
export const allows = (trait, id) => TRAITS[trait].choices.some(c => c.id === id);
export const cleanLook = raw => Object.fromEntries(Object.keys(TRAITS).map(k => [k, allows(k, raw?.[k]) ? raw[k] : DEFAULT_LOOK[k]]));
export const randomLook = (rnd = Math.random) => Object.fromEntries(Object.entries(TRAITS).map(([k, t]) => [k, t.choices[Math.floor(rnd() * t.choices.length)].id]));
// Rolls one tab, or everything, and leaves locked traits alone. Two eye colors stay a rare surprise.
export function reroll(look, { section = '', locks = {}, rnd = Math.random } = {}) {
  const fresh = randomLook(rnd);
  if (rnd() < .8) fresh.eyeColor2 = 'same';
  if (section === 'race') { const all = Object.values(PRESETS); return keep(look, all[Math.floor(rnd() * all.length)].look, locks); }
  return { ...look, ...Object.fromEntries(Object.keys(TRAITS).filter(k => !locks[k] && (!section || TRAITS[k].section === section)).map(k => [k, fresh[k]])) };
}
// Puts on a new look, except for the locked traits.
export const keep = (look, next, locks = {}) => ({ ...next, ...Object.fromEntries(Object.keys(TRAITS).filter(k => locks[k]).map(k => [k, look[k]])) });

// The first release kept hair with the clothes and had one "face" setting.
const FACE = { cheerful: { mouth: 'grin' }, resolute: { brows: 'angled', mouth: 'neutral' }, calm: { eyes: 'closed' }, smirk: { brows: 'raised', mouth: 'smirk' } };
export function lookFromV1(old = {}, hair) {
  const { frame, skin, hairColor, eyes, face, feature, ...rest } = old ?? {}, marks = ['freckles', 'scar'].includes(feature);
  return cleanLook({ ...DEFAULT_LOOK, skin, hairColor, eyeColor: eyes, hair, frame, ...(frame === 'feminine' ? { eyes: 'lashed', shape: 'heart' } : frame === 'masculine' ? { shape: 'square' } : {}), ...FACE[face], [marks ? 'marks' : 'beard']: feature, ...rest });
}
