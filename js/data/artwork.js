// Finished artwork goes here. Anything not listed keeps its built-in vector drawing.
//
//   'hat-wizard': { main: 'assets/art/hat-wizard.png' },
//   'back-cape':  { behind: 'assets/art/cape-back.png', main: 'assets/art/cape-clasp.png' },
//   'shirt-linen': { main: { default: 'linen.png', stout: 'linen-stout.png', 'feminine-slender': 'linen-fs.png' } },
//   'hair-bob':   { behind: 'bob-back.png', main: 'bob-front.png', tint: 'hair' },
//   'body':       { main: { default: 'body.png', stout: 'body-stout.png' }, tint: 'skin' },
//
// Keys are item ids from cosmetics.js, hairstyle ids from character.js, or 'body' and 'head'.
// Every file is a transparent PNG, WebP or SVG of the whole canvas: 1200 x 2008 px, which maps to
// x 0..300, y 14..516. Draw on the template from tests/template.mjs so everything lines up.
// `behind` sits behind the body, `main` at the item's normal place. Choose a variant by build,
// or by "bodytype-build". `tint` multiplies a grayscale file by the player's skin or hair color.
export const ARTWORK = {};
