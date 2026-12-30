import { unpack } from '../js/core/png.js'; import { ART, HEADROOM as H } from '../js/data/artwork.js';
export const HEADROOM = H; const kept = new Map(), got = new Map();
export async function readFiles(paths) { await Promise.all(paths.map(p => { if (!kept.has(p)) kept.set(p, unpack(ART + p).then(f => got.set(p, f), () => console.warn('Missing artwork', p))); return kept.get(p); })); return p => got.get(p); }
