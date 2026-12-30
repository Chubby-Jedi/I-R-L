// What moves in each background. Positions are in the scene's own 480 x 300 pixels.
// Each entry is [effect, options]. The effects themselves are in ui/ambience.js.
// light: a flickering glow at each [x, y, radius]. drift: many small things moving across an area [x, y, width, height].
const WARM = '255,190,90', FIRE = '255,130,50', ICE = '150,220,255', TEAL = '110,240,225';
const light = (at, color = WARM, more = {}) => ['light', { at, color, ...more }];
const drift = (kind, n, colors, more = {}) => ['drift', { kind, n, colors, area: [0, 0, 480, 300], ...more }];
const twinkle = (n, area, colors = ['#ffffff', '#cfe6ff']) => ['twinkle', { n, area, colors }];
const falls = (x, y, w, h, colors = ['#ffffff', '#bfe6ff', '#8fd0f5']) => ['falls', { x, y, w, h, colors }];
const flame = (x, y, w, h) => ['flame', { x, y, w, h }];
const glint = (n, area, colors) => ['glint', { n, area, colors }];
const string = (...xy) => { const at = []; for (let i = 0; i < xy.length; i += 2) at.push([xy[i], xy[i + 1], 9]); return light(at); };
// weather: something that visits for a while. rain, or a gust of snow, leaves or petals.
const weather = (kind, n, colors, more = {}) => ['weather', { kind, n, colors, every: 100, lasts: 22, ...more }], rain = more => weather('rain', 70, ['#cfe3ff', '#9fc0f0'], more);
const NIGHT = [0, 0, 480, 90];

export const AMBIENCE = {
  'bg-meadow': [twinkle(16, [150, 0, 330, 60]), light([[180, 105, 34], [102, 142, 30], [40, 171, 16]]), drift('firefly', 22, ['#fff3a0', '#d8ff8a'], { area: [130, 165, 350, 125] }), drift('petal', 7, ['#c9a0ff', '#e6ccff'], { area: [0, 90, 220, 200] }), weather('petal', 34, ['#c9a0ff', '#e6ccff', '#9ad05a'], { at: 20 })],
  'bg-village': [twinkle(18, NIGHT), string(67, 68, 105, 72, 142, 76, 180, 79, 218, 80, 293, 76, 331, 72, 368, 67, 119, 107, 154, 115, 191, 110, 224, 125, 259, 126, 276, 123), light([[73, 125, 20], [414, 125, 20], [41, 180, 16], [98, 180, 16], [380, 180, 16], [438, 180, 16], [9, 192, 24], [470, 192, 24]]), drift('smoke', 6, ['#8d7fb0', '#a596c4'], { area: [86, 40, 20, 50] }), drift('firefly', 8, ['#ffd98a'], { area: [40, 150, 400, 110] }), rain({ at: 45, floor: 215 })],
  'bg-pines': [drift('leaf', 13, ['#8fd05a', '#d8c24a', '#5fae4a']), drift('mote', 24, ['#fffbd6', '#e8ffd0'], { area: [120, 20, 250, 220] }), ['rays', { at: [[205, 0, 40, 210], [270, 0, 30, 200]], color: '255,250,215' }], weather('leaf', 36, ['#8fd05a', '#d8c24a', '#d88a3a'], { at: 30 })],
  'bg-tavern': [light([[240, 190, 95]], FIRE, { deep: 1.6 }), flame(243, 212, 62, 78), light([[112, 34, 30], [368, 34, 30], [192, 63, 12], [292, 63, 12]]), drift('ember', 14, ['#ffd070', '#ff9a40', '#ff6a30'], { area: [195, 90, 90, 130] })],
  'bg-library': [twinkle(18, [182, 40, 110, 110]), light([[174, 65, 22], [308, 65, 22], [96, 236, 20], [350, 250, 20], [385, 214, 20], [464, 214, 20]]), drift('mote', 26, ['#ffe9a8', '#bcd2ff'], { area: [40, 20, 400, 250] })],
  'bg-cavern': [['water', { areas: [[130, 248, 220, 40, .7]] }], light([[33, 180, 40], [448, 200, 42], [77, 232, 28], [400, 238, 30], [173, 182, 18], [305, 180, 18]], '190,130,255', { slow: 1 }), light([[240, 262, 80]], TEAL, { slow: 1 }), glint(16, [130, 245, 220, 40], ['#c9fff5', '#7fe9e0']), twinkle(18, [10, 130, 90, 120], ['#ffffff', '#ffc9f5', '#c9f5ff']), twinkle(18, [385, 130, 85, 130], ['#ffffff', '#ffc9f5', '#c9f5ff']), drift('mote', 18, ['#9ff5ea', '#d0b0ff']), drift('drip', 3, ['#c9f5ff'], { area: [120, 90, 240, 165] })],
  'bg-peak': [light([[242, 70, 46]], FIRE, { deep: 1.6 }), light([[60, 255, 60], [430, 250, 60]], FIRE, { slow: 1 }), drift('ember', 34, ['#ffd070', '#ff9a40', '#ff5a30']), drift('smoke', 5, ['#5a2438', '#6d2c3c'], { area: [226, 0, 32, 60] }), weather('ember', 30, ['#ffd070', '#ff9a40'], { at: 50 })],
  'bg-citadel': [falls(82, 151, 7, 38), falls(419, 168, 9, 30), falls(354, 107, 4, 24), twinkle(14, [140, 30, 200, 100], ['#ffffff', '#fff2a8']), drift('cloud', 4, ['#ffffff'], { area: [0, 175, 480, 40] }), drift('petal', 8, ['#ffffff', '#ffe9b0']), weather('petal', 26, ['#ffffff', '#ffe9b0'], { at: 25 })],
  'bg-sea': [['water', { areas: [[0, 172, 480, 76]] }], glint(34, [205, 172, 76, 72], ['#fff3c0', '#ffd98a', '#ffffff']), glint(20, [170, 180, 310, 55], ['#8fb6ff', '#c9a8e8']), light([[402, 100, 26]], WARM, { slow: 1 }), twinkle(14, NIGHT), rain({ at: 60, floor: 180 })],
  'bg-bedroom': [string(7, 9, 49, 14, 91, 7, 133, 13, 175, 6, 217, 13, 259, 6, 301, 13, 343, 7, 385, 14, 427, 9, 469, 13), light([[400, 175, 40]], WARM, { slow: 1 }), twinkle(9, [184, 24, 100, 34]), drift('mote', 12, ['#ffe9c8'], { area: [120, 50, 260, 200] })],
  'bg-beach': [['water', { areas: [[0, 164, 480, 52]] }], glint(44, [0, 164, 480, 58], ['#ffffff', '#c9fbff']), drift('mote', 8, ['#ffffff'], { area: [0, 60, 480, 100] }), drift('leaf', 5, ['#5fae4a', '#9ad05a'], { area: [0, 80, 480, 200] }), weather('leaf', 18, ['#5fae4a', '#9ad05a'], { at: 40 })],
  'bg-city': [twinkle(16, NIGHT), string(12, 136, 40, 144, 79, 156, 100, 156, 121, 152, 141, 146, 162, 137, 198, 146, 232, 156, 249, 156, 283, 146, 319, 137, 340, 146, 381, 156, 403, 156, 443, 146, 464, 137), light([[317, 86, 24], [427, 272, 24]]), twinkle(26, [0, 90, 480, 95], ['#ffe08a', '#fff3c0', '#ff9ad0']), rain({ at: 35, floor: 230 })],
  'bg-frost': [flame(134, 217, 16, 26), flame(346, 217, 16, 26), light([[134, 206, 40], [346, 206, 40]], FIRE), light([[30, 235, 26], [455, 235, 26]], ICE, { slow: 1 }), ['aurora', { area: [0, 12, 480, 110], color: '130,255,210' }], drift('snow', 60, ['#ffffff', '#e3f3ff']), weather('snow', 90, ['#ffffff', '#e3f3ff'], { at: 25 })],
  'bg-sunken': [light([[240, 170, 52]], TEAL, { slow: 1 }), ['rays', { at: [[130, 0, 50, 220], [235, 0, 40, 190], [330, 0, 50, 220]], color: '190,255,245' }], drift('bubble', 26, ['#d8fffb', '#9feee6']), drift('mote', 14, ['#c9fff5'])],
  'bg-stars': [twinkle(46, [0, 0, 480, 190], ['#ffffff', '#ffd9f5', '#c9e4ff']), falls(409, 188, 7, 70, ['#ffffff', '#a8f0ff', '#6fd0f0']), light([[113, 158, 34], [368, 156, 34]], '190,190,255', { slow: 1 }), light([[240, 265, 90]], '120,170,255', { slow: 1 }), ['comet', { every: 7 }], drift('mote', 14, ['#c9d8ff', '#ffd0f0'], { area: [80, 190, 320, 100] })],
  'journey-garden': [twinkle(14, [90, 0, 280, 60]), light([[328, 172, 34]]), falls(86, 190, 3, 26), falls(98, 190, 3, 26), drift('petal', 22, ['#ffb0dc', '#e6a8ff', '#ffd9ee']), drift('firefly', 14, ['#fff3a0', '#d8ff8a'], { area: [100, 170, 370, 120] }), weather('petal', 40, ['#ffb0dc', '#e6a8ff', '#ffd9ee'], { at: 20 })],
};
