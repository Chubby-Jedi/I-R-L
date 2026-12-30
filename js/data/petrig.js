// Where a pet bends. Places are pixels of its picture (512 x 608). The picture itself is never changed: a limb is cut out of it once, and turns on its joint.
// eyes: [x, y, half width, half height] of what a lid closes over.
// limbs: is: tail (bends along its length), wing (turns), lid, tongue. at: the joint. by: how far it goes, degrees one way and the other for a wing, pixels at the tip for a tail.
//   area: its outline, for pets whose picture is one piece. root: what lies this close to the joint also stays on the body. under: what shows where it has moved away. front: it lies over the body.
// parts: true when the pet has <id>.parts.png with four frames: behind everything, tail, wings, body.
const tail = (area, at, by, root = 15) => ({ is: 'tail', area, at, by, root }), wing = (area, at, by, more = {}) => ({ is: 'wing', area, at, by, root: 10, ...more });
const pair = (y, x, off, by) => [{ is: 'wing', cell: 2, side: -1, at: [x - off, y], by: by.map(v => -v) }, { is: 'wing', cell: 2, side: 1, at: [x + off, y], by }], end = (at, by) => ({ is: 'tail', cell: 1, at, by });
const green = v => (v >> 8 & 255) >= (v & 255) || (v & 255) < 90; // the wings of the sprite, and not the brass they are fixed to
export const PETRIG = {
  'pet-cat': { eyes: [[386.5, 473, 11, 12], [420, 473, 11, 12]], limbs: [tail([[470, 440], [512, 440], [512, 588], [480, 588], [479, 552], [485, 525], [474, 502], [469, 480]], [482, 574], 15, 16)] },
  'pet-dog': { eyes: [[404.5, 477, 10, 11], [437, 477, 10, 11]], limbs: [tail([[463, 538], [485, 530], [485, 482], [512, 478], [512, 575], [463, 577]], [466, 562], 24, 17)] },
  'pet-loaf': { eyes: [], limbs: [tail([[483, 500], [512, 500], [512, 582], [485, 582]], [487, 570], 11, 13)] },
  'pet-owl': { eyes: [[402.5, 456, 19, 19], [454.5, 456, 19, 19]], limbs: [wing([[350, 497], [395, 497], [395, 578], [350, 582]], [388, 506], [26, -3], { front: true, under: 0xff274565 }), wing([[460, 497], [510, 497], [510, 582], [460, 578]], [468, 506], [-26, 3], { front: true, under: 0xff274565 })] },
  'journey-owl': { eyes: [[387, 452, 18, 18], [439.5, 452, 18, 18]], limbs: [wing([[330, 488], [371, 488], [371, 572], [330, 572]], [374, 522], [17, -7], { root: 16 }), wing([[456, 470], [512, 470], [512, 572], [456, 572]], [454, 522], [-17, 7], { root: 16 })] },
  'pet-slime': { eyes: [[409, 532, 14, 15], [453, 532, 14, 15]], limbs: [], jelly: 1 },
  'pet-mimic': { eyes: [[408, 445, 14, 15], [451, 445, 14, 15]], limbs: [{ is: 'tongue', at: [430, 512], by: 5 }, { is: 'lid', at: [429, 476], by: 1 }] },
  'journey-dragon': { eyes: [[389, 468, 13, 14], [430.7, 468, 13, 14]], limbs: [wing([[472, 392], [512, 386], [512, 482], [490, 492], [464, 534], [438, 520], [450, 480], [448, 446], [464, 428]], [446, 512], [-13, 6], { root: 20 })] },
  'journey-fox': { eyes: [[393, 469, 11, 11], [433, 469, 11, 11]], limbs: [tail([[486, 438], [500, 424], [512, 424], [512, 572], [469, 572], [461, 556], [457, 520], [469, 482]], [468, 566], 13, 20)] },
  'journey-sprite': { eyes: [[419, 500, 4, 7], [439.5, 500, 4, 7]], limbs: [wing([[345, 424], [379, 424], [379, 494], [345, 494]], [384, 456], [26, -20], { root: 8, only: green }), wing([[466, 424], [512, 424], [512, 494], [464, 494], [464, 450]], [457, 456], [-26, 20], { root: 8, only: green })] },
  'friend-whale': { parts: true, eyes: [[385, 495, 10, 12]], limbs: [end([464, 512], 9)], still: true },
  'friend-dragon': { parts: true, eyes: [[417.2, 454, 14, 16], [462.8, 454, 14, 16]], limbs: [end([470, 572], 9), ...pair(508, 440, 28, [-24, 20])] },
  'pet-dragon': { parts: true, eyes: [[396.8, 445, 14, 16], [443.2, 445, 14, 16]], limbs: [end([442, 580], 10), ...pair(504, 420, 18, [-20, 26])], still: true },
  'acc-drake': { parts: true, eyes: [[396.8, 444, 14, 16], [443.2, 444, 14, 16]], limbs: [end([442, 584], 10), ...pair(504, 420, 18, [-20, 28])] },
  'pet-griffin': { parts: true, eyes: [[397.2, 443, 13, 14], [442.8, 443, 13, 14]], limbs: [end([446, 576], 10), ...pair(508, 420, 18, [-20, 30])] },
  'pet-phoenix': { parts: true, eyes: [[397.2, 442, 14, 15], [442.8, 442, 14, 15]], limbs: [{ is: 'wing', cell: 1, at: [420, 540], by: [-3, 3], fan: true }, ...pair(500, 420, 16, [-22, 34])] },
};
