// Which picture files dress the hero, and how each one sits. No drawing happens here.
//
// To replace a drawing, save a new PNG over the old one: same name, same size, nothing else to change.
//   assets/pixel/items/<slot>/<item id>.png         one piece, transparent, never a whole character
//   assets/pixel/items/<slot>/<item id>.front.png   optional: straps or clasps that sit over the clothes
//   assets/pixel/look/<trait>-<choice>.png          free character features; hair may add .behind.png
//   assets/pixel/fx/                                level-up effect
// Files are 160 x 304, or 256 x 304 for anything that needs room at the sides. Both are centred on
// the body. Pixels are fully opaque or fully clear. A file several frames wide plays as a loop.
// Positions (hands, waist, ground and so on) are in art-tests/template-v2/template.json.
export const ART = 'assets/pixel/';
export const CANVAS = { w: 288, h: 304, center: 144 };
export const NARROW = 160, WIDE = 256;
const WIDE_SLOTS = ['back', 'held', 'face', 'neck', 'pet', 'aura'];
export const frameWidth = path => WIDE_SLOTS.some(s => path.startsWith(`items/${s}/`)) ? WIDE : NARROW;

// Items with a second file in front of the clothes.
export const FRONTS = ['back-pack', 'back-cape', 'back-raven', 'back-spirit', 'back-mantle', 'back-bedroll',
  'back-school', 'back-towel', 'back-quiver', 'back-guitar', 'back-swords', 'back-shell', 'back-leaf', 'back-mech', 'back-dawn', 'journey-satchel', 'journey-cloak', 'journey-cape'];
// Hats that close over the head: hair above the line tucks inside. Open crowns leave hair alone.
const BRIM = 62;
export const COVERS = {
  ...Object.fromEntries(['hat-wool', 'hat-straw', 'hat-feather', 'hat-horned', 'hat-wizard', 'hat-scholar', 'hat-resolve',
    'hat-beanie', 'hat-cap', 'hat-chef', 'hat-bucket', 'hat-tophat', 'hat-cowboy', 'hat-pirate', 'hat-beret', 'hat-mushroom', 'hat-witch', 'hat-jester', 'hat-plume', 'hat-kraken',
    'journey-cap', 'journey-tophat'].map(id => [id, BRIM])),
  'hat-frog': 98, 'hat-knight': 112, // these close around the cheeks too
};
export const NO_HORNS = ['hat-horned',
  'hat-knight', 'hat-frog', 'hat-antlers', 'hat-kraken', 'hat-mushroom', 'hat-jester', 'hat-storm'];            // this helm has horns of its own
export const OVER_SHOES = ['pants-skirt',
  'pants-bell', 'pants-hakama', 'pants-gown', 'pants-harem'];         // hems that fall over tall boots
// Legwear with spikes at the shin loses them inside a tall boot: nothing is drawn below the line.
export const TUCKS = { 'pants-frost': 250, 'pants-demon': 250 }, TALL = ['shoes-tall', 'shoes-cowboy', 'shoes-frost', 'shoes-knight', 'shoes-pirate', 'shoes-rain', 'journey-boots', 'journey-cavalier'];
export const OVER_SLEEVES = ['gloves-gauntlet',
  'gloves-bracer', 'gloves-knight', 'gloves-dish', 'gloves-paw', 'gloves-boxing', 'journey-gloves'];   // cuffs that close over a sleeve
export const GRIPPED = ['acc-staff', 'acc-broom', 'acc-brush', 'acc-beacon', 'acc-sword',
  'acc-balloon', 'acc-umbrella', 'acc-fishing', 'acc-pan', 'acc-axe', 'acc-bow', 'acc-frost', 'acc-scythe', 'acc-trident', 'acc-hammer', 'acc-world', 'journey-wand', 'journey-inferno',
  ...['home', 'health', 'growth', 'work', 'self', 'social', 'creative', 'finance', 'explore', 'community'].map(k => 'relic-' + k)]; // the hand closes over these
export const HAIR_BEHIND = ['hair-bob', 'hair-curls', 'hair-long', 'hair-waves', 'hair-pony', 'hair-mane'];

// Color ramps, dark to light. Parts are painted in the first ramp of their kind and recolored to match the player.
export const RAMPS = {
  skin: ['#7a3a3e', '#a85a4a', '#cf7f5a', '#e8a274', '#f6bf92', '#ffd6ae', '#ffe9cc'],
  hair: ['#2c1420', '#47222a', '#673630', '#8a4c36', '#ad6840', '#cf8c50', '#edb873'],
  eye: ['#1a1f5c', '#24378c', '#2f57b4', '#3f7cda', '#62a3ec', '#90caf9', '#c9e6ff'],
};
// Hand-picked ramps. Every other color in the creator is worked out from its swatch.
export const EXACT = {
  skin: { '#f6c7a0': RAMPS.skin, '#7fbf5a': ['#1f5a4a', '#2f7f4c', '#4aa448', '#6cc34a', '#93d95a', '#bdec7c', '#e4f9b0'] },
  hair: { '#5a3524': RAMPS.hair },
  eye: { '#2f6fb5': RAMPS.eye, '#8a5cd0': ['#25124a', '#3d1f78', '#5a34a2', '#7a4bcc', '#9c70e4', '#c09af6', '#e2ceff'] },
};
export const BLUSHES = ['#ffe0c7', '#f6c7a0', '#dfa274', '#f59ac4']; // skin the pink cheeks suit

// Backgrounds that are pictures: assets/pixel/scenes/<id>.png, 480 x 300, painted by tools/paint-backgrounds.mjs.
// The hero stands on the ground at y = 264. Keep the middle calm, because the hero and pet cover it.
export const PIXEL_SCENES = ['bg-meadow', 'bg-village', 'bg-pines', 'bg-tavern', 'bg-library', 'bg-cavern', 'bg-peak', 'bg-citadel', 'bg-sea', 'bg-bedroom', 'bg-beach', 'bg-city', 'bg-frost', 'bg-sunken', 'bg-stars', 'journey-garden'];
