// A scene fills its stage at whatever size that is, say 1.77 screen pixels for one of its own. The browser then makes some pixels wider than others,
// and fine leaves turn to noise. Here the scene is drawn again so that all its pixels are equally large.
// If the next whole number is near, the scene grows to it: perfectly crisp, and a little less of its edges is seen (at most NEAR times larger).
// If it is not, the scene is enlarged by that whole number and brought to the exact size after that: only the outermost edge of a pixel is mixed.
// The plain picture stays underneath for as long as this one is not there. Its size and that of the air follow through --even, so they stay in place.
const SIZE = 'devicePixelContentBoxSize', NEAR = 1.06;
// Which part of a w x h picture covers a W x H stage, as object-fit: cover shows it with this object-position (as shares). grow: how much larger than cover needs.
export function cover(w, h, W, H, [px, py] = [.5, 1]) {
  const need = Math.max(W / w, H / h), times = Math.max(1, Math.ceil(need - 1e-3)), whole = times / need <= NEAR, k = whole ? times : need, x = (w - W / k) * px, y = (h - H / k) * py;
  return { k, times, whole, grow: k / need, x: whole ? Math.round(x * k) / k : x, y: whole ? Math.round(y * k) / k : y, w: W / k, h: H / k };
}
// The size of a stage in screen pixels. Browsers that imitate a phone tell the exact size in page pixels, so it only counts if it fits the density.
export function room(w, h, density, exact) { const near = [w * density, h * density]; return near.map((v, i) => exact && Math.abs(exact[i] - v) < 1.5 ? exact[i] : Math.round(v)); }
let work = null;
function paint(c) {
  const img = c.parentElement?.querySelector(':scope > :is(img.scene, img.vista)'), [W, H] = c.room ?? []; if (!img || !W || !H) return;
  c.parentElement.style.setProperty('--even', cover(img.naturalWidth || 960, img.naturalHeight || 600, W, H).grow.toFixed(5));
  if (!img.complete || !img.naturalWidth) { img.addEventListener('load', () => c.isConnected && paint(c), { once: true }); return; }
  const at = getComputedStyle(img).objectPosition.split(' ').map(v => v.endsWith('%') ? parseFloat(v) / 100 : NaN), spot = at.length === 2 && at.every(Number.isFinite) ? at : [.5, 1], key = `${img.currentSrc.slice(-200)}|${W}|${H}|${spot}`; if (c.key === key) return;
  const v = cover(img.naturalWidth, img.naturalHeight, W, H, spot), x = Math.max(0, Math.floor(v.x)), y = Math.max(0, Math.floor(v.y)), w = Math.min(img.naturalWidth, Math.ceil(v.x + v.w)) - x, h = Math.min(img.naturalHeight, Math.ceil(v.y + v.h)) - y;
  try {
    work ??= document.createElement('canvas'); work.width = w * v.times; work.height = h * v.times; const big = work.getContext('2d'); big.imageSmoothingEnabled = false; big.drawImage(img, x, y, w, h, 0, 0, work.width, work.height);
    c.width = W; c.height = H; const g = c.getContext('2d'); g.imageSmoothingEnabled = !v.whole; g.imageSmoothingQuality = 'low'; g.drawImage(work, (v.x - x) * v.times, (v.y - y) * v.times, v.w * v.times, v.h * v.times, 0, 0, W, H); c.key = key;
  } catch { c.width = c.height = 1; c.key = ''; c.parentElement.style.removeProperty('--even'); } finally { if (work) work.width = work.height = 0; }
}
export function startEven() {
  const all = new Set(), sizes = new ResizeObserver(list => { for (const e of list) { const s = e[SIZE]?.[0], b = e.contentRect; e.target.room = room(b.width, b.height, devicePixelRatio, s && [s.inlineSize, s.blockSize]); paint(e.target); } });
  const watch = c => { try { sizes.observe(c, { box: 'device-pixel-content-box' }); } catch { sizes.observe(c); } };
  const find = () => { for (const c of all) if (!c.isConnected) { all.delete(c); sizes.unobserve(c); c.width = c.height = 0; } for (const c of document.querySelectorAll('canvas[data-even]')) if (!all.has(c)) { all.add(c); watch(c); } };
  new MutationObserver(find).observe(document.body, { childList: true, subtree: true }); find();
}
