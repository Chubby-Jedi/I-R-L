// Which picture files dress the hero, and how each one sits. No drawing happens here.
//
// To replace a drawing, save a new PNG over the old one: same name, same size, nothing else to change.
//   assets/pixel/items/<slot>/<item id>.png         one piece, transparent, never a whole character
//   assets/pixel/items/<slot>/<item id>.front.png   optional: straps or clasps that sit over the clothes
//   assets/pixel/look/<trait>-<choice>.png          free character features; hair may add .behind.png
//   assets/pixel/fx/                                level-up effect
// Files are 320 x 608, or 512 x 608 for anything that needs room at the sides. Both are centred on
// the body. Pixels are fully opaque or fully clear. A file several frames wide plays as a loop.
// Positions (hands, waist, ground and so on) are in art-tests/template-v2/template.json.
import { ART_VERSION } from './artversion.js';
export const ART = 'assets/pixel/';
// Where to get a picture. The preview packs them all into one script. Everywhere else the address changes when the artwork does.
export const artUrl = path => globalThis.IRL_ART?.[path] ?? `${ART}${path}?v=${ART_VERSION}`;
export const CANVAS = { w: 576, h: 608, center: 288 };
export const NARROW = 320, WIDE = 512;
const WIDE_SLOTS = ['back', 'held', 'face', 'neck', 'pet', 'petgear', 'aura'];
export const frameWidth = path => WIDE_SLOTS.some(s => path.startsWith(`items/${s}/`)) ? WIDE : NARROW;

// Items with a second file in front of the clothes.
export const FRONTS = ['set-road-satchel', 'set-moon-capelet', 'set-frost-cloak', 'set-royal-cape', 'set-star-cloak', 'friend-cape', 'together-quilt', 'back-pack', 'back-cape', 'back-raven', 'back-spirit', 'back-mantle', 'back-bedroll',
  'back-school', 'back-towel', 'back-quiver', 'back-guitar', 'back-swords', 'back-shell', 'back-leaf', 'back-mech', 'back-dawn', 'journey-satchel', 'journey-cloak', 'journey-cape'];
// Hats that close over the head: hair above the line tucks inside. Open crowns leave hair alone.
const BRIM = 124;
export const COVERS = {
  ...Object.fromEntries(['hat-wool', 'hat-straw', 'hat-feather', 'hat-horned', 'hat-wizard', 'hat-scholar', 'hat-resolve',
    'hat-beanie', 'hat-cap', 'hat-chef', 'hat-bucket', 'hat-tophat', 'hat-cowboy', 'hat-pirate', 'hat-beret', 'hat-mushroom', 'hat-witch', 'hat-jester', 'hat-plume', 'hat-kraken',
    'journey-cap', 'journey-tophat', 'set-royal-hat', 'set-road-hat', 'set-ember-helm', 'set-moon-cap'].map(id => [id, BRIM])),
  'hat-frog': 196, 'set-shadow-hood': 200, 'hat-knight': 224, // these close around the cheeks too
};
export const NO_HORNS = ['hat-horned', 'set-ember-helm', 'set-moon-cap', 'set-road-hat',
  'hat-knight', 'hat-frog', 'set-shadow-hood', 'hat-antlers', 'hat-kraken', 'hat-mushroom', 'hat-jester', 'hat-storm'];            // this helm has horns of its own
export const OVER_SHOES = ['pants-skirt',
  'pants-bell', 'pants-hakama', 'pants-gown', 'pants-harem', 'pants-widecut'];         // hems that fall over tall boots
// Legwear with spikes at the shin loses them inside a tall boot: nothing is drawn below the line.
export const TUCKS = { 'pants-frost': 500, 'pants-demon': 500, 'pants-wrapped': 500, 'journey-moonweave': 500 }, TALL = ['shoes-tall', 'shoes-cowboy', 'shoes-frost', 'shoes-knight', 'shoes-pirate', 'shoes-rain', 'journey-boots', 'journey-cavalier'];
export const OVER_SLEEVES = ['set-ember-gauntlets', 'gloves-gauntlet',
  'gloves-bracer', 'gloves-knight', 'gloves-dish', 'gloves-paw', 'gloves-boxing', 'journey-gloves'];   // cuffs that close over a sleeve
export const GRIPPED = ['acc-lantern', 'together-lantern', 'set-shadow-lantern', 'acc-tankard', 'acc-horn', 'set-road-staff', 'set-ember-sword', 'set-royal-rapier', 'set-star-staff', 'acc-staff', 'acc-broom', 'acc-brush', 'acc-beacon', 'acc-sword',
  'acc-balloon', 'acc-umbrella', 'acc-fishing', 'acc-pan', 'acc-axe', 'acc-bow', 'acc-frost', 'acc-scythe', 'acc-trident', 'acc-hammer', 'acc-world', 'journey-wand', 'journey-inferno',
  ...['home', 'health', 'growth', 'work', 'self', 'social', 'creative', 'finance', 'explore', 'community', 'fun'].map(k => 'relic-' + k)]; // the hand closes over these
export const MITTS = ['gloves-boxing', 'gloves-paw', 'gloves-spell']; // these swallow the whole hand, open or closed
export const NO_GRIP = [...MITTS, 'gloves-bracer', 'journey-ring'];     // and these leave it bare, so none of them has a closed picture of its own
export const HAIR_BEHIND = ['hair-bob', 'hair-curls', 'hair-long', 'hair-waves', 'hair-pony', 'hair-mane',
  'hair-locs', 'hair-twintails', 'hair-hime', 'hair-curtain', 'hair-ringlets', 'hair-mullet', 'hair-tendrils'];
// Hair that points up is dyed from the top when it has colored tips.
export const UPWARD = ['hair-topknot', 'hair-swept', 'hair-mohawk', 'hair-tuft', 'hair-spines', 'hair-crest', 'hair-spiky', 'hair-quiff', 'hair-flattop', 'hair-shortlocs', 'hair-spacebuns', 'hair-bun', 'hair-puffs', 'hair-leaves', 'hair-afro'];

// Ten hand-picked steps become nineteen: every step, and the one halfway to the next.
const fine = r => r.flatMap((c, i) => i ? ['#' + [1, 3, 5].map(k => Math.round((parseInt(r[i - 1].slice(k, k + 2), 16) + parseInt(c.slice(k, k + 2), 16)) / 2).toString(16).padStart(2, '0')).join(''), c] : [c]);
// Color ramps, nineteen steps, dark to light. Parts are painted in the first ramp of their kind and recolored to match the player.
export const RAMPS = {
  skin: fine(['#7a3a3e', '#994f46', '#b5664f', '#cf7f5a', '#e0966b', '#edac7e', '#f6bf92', '#fccea5', '#ffdcb8', '#ffe9cc']),
  hair: fine(['#2c1420', '#3e1d27', '#52292c', '#673630', '#7e4534', '#965539', '#ad6840', '#c4804b', '#d99b5c', '#edb873']),
  eye: fine(['#1a1f5c', '#212f7c', '#284299', '#2f57b4', '#3a70cd', '#4b89e0', '#62a3ec', '#81bdf5', '#a3d3fb', '#c9e6ff']),
  horn: fine(['#5d4660', '#7c6475', '#9a8186', '#b59c92', '#cdb8a3', '#dfceb3', '#ecdfc4', '#f4ead3', '#faf4e3', '#fffdf4']),
  mark: fine(['#430c2a', '#641335', '#851c3c', '#a82840', '#c83c45', '#e0534f', '#f06e5c', '#f78d74', '#fcb095', '#ffd8c0']),
};
// Hand-picked ramps. Every other color in the creator is worked out from its swatch.
export const EXACT = {
  skin: { '#f6c7a0': RAMPS.skin, '#7fbf5a': fine(['#1f5a4a', '#2a734b', '#388b4b', '#4aa448', '#61b949', '#79ca4f', '#93d95a', '#afe671', '#caf08d', '#e4f9b0']) },
  hair: { '#5a3524': RAMPS.hair },
  eye: { '#2f6fb5': RAMPS.eye, '#8a5cd0': fine(['#25124a', '#351b69', '#472686', '#5a34a2', '#6f43be', '#8557d4', '#9c70e4', '#b48cf0', '#cbabf9', '#e2ceff']) },
  horn: { '#ecdfc4': RAMPS.horn },
  mark: { '#d84648': RAMPS.mark },
};
export const BLUSHES = ['#ffe0c7', '#f6c7a0', '#dfa274', '#f59ac4']; // skin the pink cheeks suit

// Backgrounds that are pictures: assets/pixel/scenes/<id>.png, 480 x 300, painted by tools/paint-backgrounds.mjs.
// The hero stands on the ground at y = 264. Keep the middle calm, because the hero and pet cover it.
export const PIXEL_SCENES = ['bg-meadow', 'bg-village', 'bg-pines', 'bg-tavern', 'bg-library', 'bg-cavern', 'bg-peak', 'bg-citadel', 'bg-sea', 'bg-bedroom', 'bg-beach', 'bg-city', 'bg-frost', 'bg-sunken', 'bg-stars', 'journey-garden'];

// ---- features that sit in an unusual place
export const TOP_EARS = ['cat', 'wolf'];                             // these stand on top of the head, so they go over the hair
export const SNOUTS = ['bulb', 'hooked', 'droop', 'cat', 'wolf', 'dragon', 'plate']; // big enough to share the skin's texture
export const BIG_HORNS = ['devil', 'halo'];                          // these come off while any hat is on
export const TALL_HORNS = ['antlers', 'crystal', 'broken', 'unicorn', 'ridge', 'thorn', 'moth', 'bolt']; // these come off under a hat that closes over the head
export const HORNS_TINTED = ['devil', 'dragon', 'antlers', 'crystal', 'broken', 'unicorn', 'curled', 'ridge', 'bull', 'thorn', 'swept', 'moth'];
export const MARKS_ON_SKIN = ['tribal', 'swirls', 'tears', 'star', 'crescent', 'bolt', 'vines', 'rosettes', 'dots', 'visor', 'sunburst', 'hearts', 'brand', 'phases', 'barcode', 'claws', 'petals']; // kept inside the edge of the face
export const MARKS_TINTED = ['stripes', 'runes', 'constellation', 'circuits', 'gills', ...MARKS_ON_SKIN];
export const DETAILS_ON_TOP = ['monocle', 'piercings'];             // over the eyes and mouth. The rest go under them
export const FACE_TONES = ['jaw', 'cheeks', 'age', 'freckles', 'scar']; // gray pictures that shade the head itself: look/tone-<trait>-<choice>.png
// Height: pixel rows taken out of, or added to, the chest and the legs. Head, hands and feet keep their drawing.
export const HEIGHTS = { short: [-22, -34], standard: null, tall: [16, 24] };
export const CHEST = [276, 372], LEGS = [432, 540], HEADROOM = 40;
export const UNBLINKING = ['closed', 'hollow', 'starry', 'lens']; // eyes with no lids to shut

