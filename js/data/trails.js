// The look of the Paths page: one painted trail for every category (tools/stronghold/trails.mjs) and what it is called.
// Every painting has the same road on it, in a picture of 480 x 300, so tiers always stand on the road.
export const ROAD = [[40, 290], [120, 274], [230, 262], [330, 240], [348, 218], [262, 202], [190, 190], [196, 176], [290, 169], [394, 166]];
export const STOPS = { 3: [[62, 285], [340, 229], [226, 196]], 4: [[62, 285], [230, 262], [340, 229], [194, 188]], 5: [[62, 285], [216, 263], [342, 231], [250, 200], [292, 169]] };
export const TRAILS = {
  home: ['Lamplight Lane', 'A lane of small lit windows. One of them is yours.'], health: ['The High Pass', 'Up past the falls, to the flag on the peak.'], growth: ["The Scholars' Rise", 'Somebody has left books all over it. On purpose.'],
  work: ['The Keep Road', 'Red canyon, straight ahead, gate at the end.'], self: ['The Still Shore', 'Quiet water. The road is in no hurry and neither are you.'], social: ['Festival Way', 'You can hear the music from here.'],
  creative: ['The Painted Mile', 'The windmill turns, and the sky changes color.'], finance: ['Harvest Track', 'Golden fields, and a vault door under the hill.'], explore: ['The Shore Road', 'Boards, sand and one very patient lighthouse.'],
  fun: ['The Night Fair', 'Sweets, lights and a wheel that never stops.'], community: ['Orchard Road', 'Everyone along it waves.'],
};
