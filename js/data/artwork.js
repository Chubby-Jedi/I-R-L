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
export const ART = 'assets/pixel/';
export const CANVAS = { w: 576, h: 608, center: 288 };
export const NARROW = 320, WIDE = 512;
const WIDE_SLOTS = ['back', 'held', 'face', 'neck', 'pet', 'aura'];
export const frameWidth = path => WIDE_SLOTS.some(s => path.startsWith(`items/${s}/`)) ? WIDE : NARROW;

// Items with a second file in front of the clothes.
export const FRONTS = ['friend-cape', 'back-pack', 'back-cape', 'back-raven', 'back-spirit', 'back-mantle', 'back-bedroll',
  'back-school', 'back-towel', 'back-quiver', 'back-guitar', 'back-swords', 'back-shell', 'back-leaf', 'back-mech', 'back-dawn', 'journey-satchel', 'journey-cloak', 'journey-cape'];
// Hats that close over the head: hair above the line tucks inside. Open crowns leave hair alone.
const BRIM = 124;
export const COVERS = {
  ...Object.fromEntries(['hat-wool', 'hat-straw', 'hat-feather', 'hat-horned', 'hat-wizard', 'hat-scholar', 'hat-resolve',
    'hat-beanie', 'hat-cap', 'hat-chef', 'hat-bucket', 'hat-tophat', 'hat-cowboy', 'hat-pirate', 'hat-beret', 'hat-mushroom', 'hat-witch', 'hat-jester', 'hat-plume', 'hat-kraken',
    'journey-cap', 'journey-tophat'].map(id => [id, BRIM])),
  'hat-frog': 196, 'hat-knight': 224, // these close around the cheeks too
};
export const NO_HORNS = ['hat-horned',
  'hat-knight', 'hat-frog', 'hat-antlers', 'hat-kraken', 'hat-mushroom', 'hat-jester', 'hat-storm'];            // this helm has horns of its own
export const OVER_SHOES = ['pants-skirt',
  'pants-bell', 'pants-hakama', 'pants-gown', 'pants-harem', 'pants-widecut'];         // hems that fall over tall boots
// Legwear with spikes at the shin loses them inside a tall boot: nothing is drawn below the line.
export const TUCKS = { 'pants-frost': 500, 'pants-demon': 500, 'pants-wrapped': 500 }, TALL = ['shoes-tall', 'shoes-cowboy', 'shoes-frost', 'shoes-knight', 'shoes-pirate', 'shoes-rain', 'journey-boots', 'journey-cavalier'];
export const OVER_SLEEVES = ['gloves-gauntlet',
  'gloves-bracer', 'gloves-knight', 'gloves-dish', 'gloves-paw', 'gloves-boxing', 'journey-gloves'];   // cuffs that close over a sleeve
export const GRIPPED = ['acc-staff', 'acc-broom', 'acc-brush', 'acc-beacon', 'acc-sword',
  'acc-balloon', 'acc-umbrella', 'acc-fishing', 'acc-pan', 'acc-axe', 'acc-bow', 'acc-frost', 'acc-scythe', 'acc-trident', 'acc-hammer', 'acc-world', 'journey-wand', 'journey-inferno',
  ...['home', 'health', 'growth', 'work', 'self', 'social', 'creative', 'finance', 'explore', 'community', 'fun'].map(k => 'relic-' + k)]; // the hand closes over these
export const HAIR_BEHIND = ['hair-bob', 'hair-curls', 'hair-long', 'hair-waves', 'hair-pony', 'hair-mane',
  'hair-locs', 'hair-twintails', 'hair-hime', 'hair-curtain', 'hair-ringlets', 'hair-mullet', 'hair-tendrils'];
// Hair that points up is dyed from the top when it has colored tips.
export const UPWARD = ['hair-topknot', 'hair-swept', 'hair-mohawk', 'hair-tuft', 'hair-spines', 'hair-crest', 'hair-spiky', 'hair-quiff', 'hair-flattop', 'hair-shortlocs', 'hair-spacebuns', 'hair-bun', 'hair-puffs', 'hair-leaves', 'hair-afro'];

// Color ramps, ten steps, dark to light. Parts are painted in the first ramp of their kind and recolored to match the player.
export const RAMPS = {
  skin: ['#7a3a3e', '#994f46', '#b5664f', '#cf7f5a', '#e0966b', '#edac7e', '#f6bf92', '#fccea5', '#ffdcb8', '#ffe9cc'],
  hair: ['#2c1420', '#3e1d27', '#52292c', '#673630', '#7e4534', '#965539', '#ad6840', '#c4804b', '#d99b5c', '#edb873'],
  eye: ['#1a1f5c', '#212f7c', '#284299', '#2f57b4', '#3a70cd', '#4b89e0', '#62a3ec', '#81bdf5', '#a3d3fb', '#c9e6ff'],
  horn: ['#5d4660', '#7c6475', '#9a8186', '#b59c92', '#cdb8a3', '#dfceb3', '#ecdfc4', '#f4ead3', '#faf4e3', '#fffdf4'],
  mark: ['#430c2a', '#641335', '#851c3c', '#a82840', '#c83c45', '#e0534f', '#f06e5c', '#f78d74', '#fcb095', '#ffd8c0'],
};
// Hand-picked ramps. Every other color in the creator is worked out from its swatch.
export const EXACT = {
  skin: { '#f6c7a0': RAMPS.skin, '#7fbf5a': ['#1f5a4a', '#2a734b', '#388b4b', '#4aa448', '#61b949', '#79ca4f', '#93d95a', '#afe671', '#caf08d', '#e4f9b0'] },
  hair: { '#5a3524': RAMPS.hair },
  eye: { '#2f6fb5': RAMPS.eye, '#8a5cd0': ['#25124a', '#351b69', '#472686', '#5a34a2', '#6f43be', '#8557d4', '#9c70e4', '#b48cf0', '#cbabf9', '#e2ceff'] },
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

// What hides what. Trying on a piece takes these off the picture first, or the page would show the jacket and not the shirt
// that was tapped. Read it as: to see a <slot>, put aside this slot if it holds one of these (true: whatever it holds).
// tests/preview.test.js measures the artwork and fails if a piece can be hidden that is not listed here.
export const HIDDEN_BY = {
  hat: { held: ['relic-health'] },
  shirt: { jacket: true, neck: ['journey-scarf'] },
  jacket: { neck: ['journey-scarf'] },
  pants: { shirt: ['journey-tunic', 'shirt-apron', 'shirt-blue', 'shirt-bones', 'shirt-camp', 'shirt-chain', 'shirt-corset', 'shirt-fern', 'shirt-gi', 'shirt-gown', 'shirt-guild', 'shirt-hooded', 'shirt-hoodie', 'shirt-iron', 'shirt-layered', 'shirt-linen', 'shirt-mermaid', 'shirt-nebula', 'shirt-oath', 'shirt-peasant', 'shirt-pirate', 'shirt-rune', 'shirt-scale', 'shirt-stripe', 'shirt-sun', 'shirt-sweater', 'shirt-toga', 'shirt-track', 'shirt-vest', 'shirt-wrap'], jacket: true },
  shoes: { shirt: ['shirt-gown', 'shirt-nebula'], jacket: ['jacket-hoard', 'jacket-king', 'jacket-necro', 'jacket-oracle', 'jacket-sage', 'journey-robe'], pants: ['pants-bell', 'pants-gown', 'pants-hakama', 'pants-harem', 'pants-widecut'] },
  back: { hat: ['hat-knight'], shirt: ['shirt-mermaid', 'shirt-nebula', 'shirt-rune', 'shirt-sun', 'shirt-toga'], jacket: ['jacket-admiral', 'jacket-battlemage', 'jacket-demon', 'jacket-frost', 'jacket-hoard', 'jacket-king', 'jacket-mech', 'jacket-necro', 'jacket-oracle', 'jacket-plate', 'jacket-rain', 'jacket-sage', 'jacket-samurai', 'jacket-titan', 'journey-celestial', 'journey-robe'], held: ['acc-umbrella', 'journey-inferno', 'relic-community', 'relic-explore', 'relic-finance', 'relic-health', 'relic-social'] },
  neck: { face: ['face-bandit'], held: ['acc-shield', 'journey-book'] },
  gloves: { shirt: ['journey-tunic', 'shirt-baseball', 'shirt-bones', 'shirt-braces', 'shirt-flannel', 'shirt-henley', 'shirt-hooded', 'shirt-hoodie', 'shirt-layered', 'shirt-mermaid', 'shirt-nebula', 'shirt-pirate', 'shirt-rune', 'shirt-sun', 'shirt-sweater', 'shirt-track', 'shirt-turtleneck', 'shirt-vest', 'shirt-wrap'], jacket: true },
  face: { hat: ['hat-antlers', 'hat-beanie', 'hat-beret', 'hat-bucket', 'hat-cap', 'hat-chef', 'hat-cowboy', 'hat-crystal', 'hat-dawn', 'hat-dragon', 'hat-feather', 'hat-flowers', 'hat-halo', 'hat-headband', 'hat-horned', 'hat-jester', 'hat-keeper', 'hat-knight', 'hat-kraken', 'hat-laurel', 'hat-mushroom', 'hat-party', 'hat-pirate', 'hat-plume', 'hat-resolve', 'hat-scholar', 'hat-storm', 'hat-straw', 'hat-tophat', 'hat-vault', 'hat-will', 'hat-witch', 'hat-wizard', 'hat-wool', 'journey-cap', 'journey-circlet', 'journey-eternal', 'journey-silver', 'journey-tophat'], held: ['acc-axe', 'relic-health'] },
};
