// Small pixel drawing tools for the big moments (festival.js) and the milestones of the eleven stats (milestones.js).
export const N = 144, TAU = Math.PI * 2; // a small canvas, shown enlarged so its pixels stay square
export const S = Math.sin, C = Math.cos, clamp = v => Math.max(0, Math.min(1, v)), part = (t, a, b) => clamp((t - a) / (b - a)), out = v => 1 - (1 - v) ** 3, hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const back = v => 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2; // arrives a little too far, then settles
export const INK = '#2a1638', GOLD = ['#8a4a16', '#d98a22', '#ffcb4e', '#fff0b0'];
let g; export const dip = pen => { g = pen; }; // which canvas everything below paints on
export const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
// Rows of characters, each standing for a color. A dot is nothing.
export const art = (rows, x, y, colors, k = 1) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') px(x + i * k, y + j * k, k, k, colors[r[i]] ?? INK); });
export const spark = (x, y, r, c) => { r = Math.round(r); if (r < 1) return px(x, y, 1, 1, c); px(x - r, y, r * 2 + 1, 1, c); px(x, y - r, 1, r * 2 + 1, c); if (r > 1) px(x - 1, y - 1, 3, 3, '#fffaf0'); };
const RUNES = [['#.#', '##.', '#.#', '#..'], ['.#.', '###', '.#.', '#.#'], ['##.', '#.#', '##.', '#..'], ['#..', '##.', '#.#', '..#'], ['#.#', '.#.', '.#.', '###'], ['.##', '#..', '.#.', '##.']];
export const ring = (r, n, turn, c, squash = 1, k = 1, show = 1) => { for (let i = 0; i < n * show; i++) { const a = i / n * TAU + turn, x = 72 + C(a) * r, y = 66 + S(a) * r * squash; art(RUNES[i % 6], x - 1.5 * k, y - 2 * k, { '#': c }, k); } };
export const circle = (r, c, dash = 1, squash = 1, turn = 0) => { const n = Math.round(r * 6.3); for (let i = 0; i < n; i++) if (dash === 1 || i % dash) { const a = i / n * TAU + turn; px(72 + C(a) * r, 66 + S(a) * r * squash, 1, 1, c); } };
export const rays = (r0, r1, n, turn, colors, wide = .12) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = x - 72, dy = y - 66, r = Math.hypot(dx, dy); if (r < r0 || r > r1) continue; const a = ((Math.atan2(dy, dx) + turn) / TAU * n % 1 + 1) % 1; if (a < wide * 2 && (r < r1 * .6 || (x + y) % 2)) px(x, y, 1, 1, colors[Math.floor(((Math.atan2(dy, dx) + turn) / TAU * n % n + n) % n) % colors.length]); } };
export const SHIELD = ['.kkkkkkkkkkkkkkk.', 'kddddddddddddddsk', 'kdbbbbbbbbbbbbbsk', 'kdbhhbbbbbbbbbbsk', 'kdbhbbbbbbbbbbbsk', 'kdbhbbbbbbbbbbbsk', 'kdbbbbbbbbbbbbbsk', 'kdbbbbbbbbbbbbbsk', 'kdbbbbbbbbbbbbbsk', 'kdbbbbbbbbbbbbbsk', 'kdbbbbbbbbbbbbbsk', '.kdbbbbbbbbbbbsk.', '.kdbbbbbbbbbbbsk.', '..kdbbbbbbbbbsk..', '...kdbbbbbbbsk...', '....kddbbbssk....', '.....kkdsskk.....', '.......kkk.......'];
const DIGIT = ['###|#.#|#.#|#.#|###', '.#.|##.|.#.|.#.|###', '###|..#|###|#..|###', '###|..#|.##|..#|###', '#.#|#.#|###|..#|..#', '###|#..|###|..#|###', '###|#..|###|#.#|###', '###|..#|..#|.#.|.#.', '###|#.#|###|#.#|###', '###|#.#|###|..#|###'].map(d => d.split('|'));
export const number = (n, x, y, k, c) => { const s = String(n), w = s.length * 4 * k - k; [...s].forEach((d, i) => { const X = x - w / 2 + i * 4 * k; for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1], [1, 1]]) art(DIGIT[d], X + dx, y + dy, { '#': INK }, k); art(DIGIT[d], X, y, { '#': c }, k); }); };
export const mix = (a, b, t) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), [x, y] = [p(a), p(b)]; return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const ramp = c => [mix(c, '#1a1038', .55), mix(c, '#1a1038', .2), c, mix(c, '#ffffff', .55)];
