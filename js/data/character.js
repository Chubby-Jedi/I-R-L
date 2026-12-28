// Who the hero is. Everything here is free and can be changed at any time.
// This file knows nothing about artwork: core/art.js draws whatever ids it finds here.
const pick = (name, section, choices) => ({ name, section, choices: Object.entries(choices).map(([id, label]) => ({ id, label })) });
const color = (name, section, list) => ({ name, section, color: true, choices: Object.entries(list).map(([label, id]) => ({ id, label })) });

export const SECTIONS = { body: 'Body', face: 'Face', hair: 'Hair', extra: 'Fantasy features' };
export const TRAITS = {
  frame: pick('Body type', 'body', { feminine: 'Feminine', neutral: 'Neutral', masculine: 'Masculine' }),
  build: pick('Build', 'body', { slender: 'Slender', average: 'Average', sturdy: 'Sturdy', stout: 'Stout' }),
  skin: color('Skin color', 'body', { Porcelain: '#ffe0c7', Peach: '#f6c7a0', Tan: '#dfa274', Bronze: '#bd7c4f', Umber: '#8f5736', Ebony: '#5f3826', 'Goblin green': '#7fbf5a', 'Orc olive': '#8a9a4e', 'Frost blue': '#7fb4ea', 'Twilight purple': '#a58ae0', 'Ember red': '#d9695a', 'Moon gray': '#b4bccb', 'Sea teal': '#5fc2b4', 'Bubblegum pink': '#f59ac4' }),
  shape: pick('Face shape', 'face', { round: 'Round', heart: 'Heart', square: 'Square', long: 'Long' }),
  eyes: pick('Eye shape', 'face', { round: 'Round', lashed: 'Long lashes', almond: 'Almond', closed: 'Serene', alien: 'Otherworldly' }),
  eyeColor: color('Eye color', 'face', { Brown: '#3a2a24', Amber: '#b5702a', Blue: '#2f6fb5', Green: '#2f8a56', Violet: '#8a5cd0', Red: '#c8323e', Gold: '#e0a92e', Ice: '#8fd8ee' }),
  brows: pick('Eyebrows', 'face', { soft: 'Soft', straight: 'Straight', angled: 'Fierce', raised: 'Raised', bushy: 'Bushy', none: 'None' }),
  nose: pick('Nose', 'face', { small: 'Small', button: 'Button', broad: 'Broad', pointed: 'Pointed', slits: 'Slits' }),
  mouth: pick('Mouth', 'face', { smile: 'Smile', grin: 'Grin', neutral: 'Steady', smirk: 'Smirk', fangs: 'Fangs', tusks: 'Tusks' }),
  hair: pick('Hairstyle', 'hair', { 'hair-crop': 'Cropped', 'hair-bob': 'Bob', 'hair-curls': 'Curls', 'hair-long': 'Long', 'hair-waves': 'Waves', 'hair-pony': 'Ponytail', 'hair-topknot': 'Topknot', 'hair-braids': 'Braids', 'hair-mane': 'Wild mane', 'hair-flame': 'Living flame', 'hair-shaved': 'Shaved', 'hair-none': 'Bald' }),
  hairColor: color('Hair color', 'hair', { Black: '#2b2233', Brown: '#5a3524', Auburn: '#96552e', Blond: '#e0b050', Copper: '#d9512f', Silver: '#dfe4f2', Teal: '#3f8f83', Purple: '#8a5cd0', Pink: '#ee7ab4', Green: '#5fae4c', Blue: '#3f78d1' }),
  beard: pick('Facial hair', 'hair', { none: 'None', stubble: 'Stubble', moustache: 'Moustache', goatee: 'Goatee', beard: 'Full beard' }),
  ears: pick('Ears', 'extra', { human: 'Round', elf: 'Long pointed', orc: 'Short pointed', fins: 'Fins', none: 'None' }),
  horns: pick('Horns', 'extra', { none: 'None', nubs: 'Small horns', ram: 'Ram horns', demon: 'Tall horns', antennae: 'Antennae' }),
  marks: pick('Markings', 'extra', { none: 'None', freckles: 'Freckles', scar: 'Scar', paint: 'War paint', spots: 'Spots' }),
};
export const DEFAULT_LOOK = { frame: 'neutral', build: 'average', skin: '#f6c7a0', shape: 'round', eyes: 'round', eyeColor: '#3a2a24', brows: 'soft', nose: 'small', mouth: 'smile', hair: 'hair-crop', hairColor: '#5a3524', beard: 'none', ears: 'human', horns: 'none', marks: 'none' };
// Starting points only. Every trait stays open to everyone afterwards.
export const PRESETS = {
  human: { name: 'Human', look: { ...DEFAULT_LOOK, eyeColor: '#2f6fb5' } },
  elf: { name: 'Elf', look: { ...DEFAULT_LOOK, build: 'slender', skin: '#ffe0c7', shape: 'heart', eyes: 'almond', eyeColor: '#2f8a56', brows: 'raised', nose: 'pointed', hair: 'hair-long', hairColor: '#dfe4f2', ears: 'elf' } },
  orc: { name: 'Orc', look: { ...DEFAULT_LOOK, frame: 'masculine', build: 'sturdy', skin: '#8a9a4e', shape: 'square', eyeColor: '#b5702a', brows: 'bushy', nose: 'broad', mouth: 'tusks', hair: 'hair-topknot', hairColor: '#2b2233', ears: 'orc', marks: 'paint' } },
  alien: { name: 'Alien', look: { ...DEFAULT_LOOK, skin: '#7fbf5a', shape: 'heart', eyes: 'alien', eyeColor: '#8a5cd0', brows: 'none', nose: 'slits', mouth: 'neutral', hair: 'hair-none', ears: 'none', horns: 'antennae', marks: 'spots' } },
};
export const allows = (trait, id) => TRAITS[trait].choices.some(c => c.id === id);
export const cleanLook = raw => Object.fromEntries(Object.keys(TRAITS).map(k => [k, allows(k, raw?.[k]) ? raw[k] : DEFAULT_LOOK[k]]));
export const randomLook = (rnd = Math.random) => Object.fromEntries(Object.entries(TRAITS).map(([k, t]) => [k, t.choices[Math.floor(rnd() * t.choices.length)].id]));

// The first release kept hair with the clothes and had one "face" setting.
const FACE = { cheerful: { mouth: 'grin' }, resolute: { brows: 'angled', mouth: 'neutral' }, calm: { eyes: 'closed' }, smirk: { brows: 'raised', mouth: 'smirk' } };
export function lookFromV1(old = {}, hair) {
  const { frame, skin, hairColor, eyes, face, feature, ...rest } = old ?? {}, marks = ['freckles', 'scar'].includes(feature);
  return cleanLook({ ...DEFAULT_LOOK, skin, hairColor, eyeColor: eyes, hair, frame, ...(frame === 'feminine' ? { eyes: 'lashed', shape: 'heart' } : frame === 'masculine' ? { shape: 'square' } : {}), ...FACE[face], [marks ? 'marks' : 'beard']: feature, ...rest });
}
