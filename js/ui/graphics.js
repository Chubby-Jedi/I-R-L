// How much heroes and scenes may move. The frame rates are in ui/clock.js. Kept on this device only, because a phone and a desktop want different answers.
const KEY = 'irl.graphics', LEVELS = { low: { density: .4 }, medium: { density: .8 }, high: { density: 1 } };
export const GRAPHICS = Object.keys(LEVELS);
let now = 'medium'; try { const kept = globalThis.localStorage?.getItem(KEY); if (Object.hasOwn(LEVELS, kept ?? '')) now = kept; } catch { /* storage is blocked: medium it is */ }
const show = () => { if (globalThis.document) document.documentElement.dataset.graphics = now; }; show();
export const graphics = () => now, density = () => LEVELS[now].density;
export function setGraphics(level) { if (!Object.hasOwn(LEVELS, level)) return; now = level; try { localStorage.setItem(KEY, level); } catch { /* lasts until the page closes */ } show(); }
