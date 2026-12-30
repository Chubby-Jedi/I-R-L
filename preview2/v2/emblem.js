import { CATEGORIES } from '../js/data/activities.js'; import { icon } from '../js/core/icons.js';
const lobes = [...Array(16)].map((_, i) => { const a = i / 16 * Math.PI * 2, r = i % 2 ? 19.5 : 24; return `${(24 + Math.sin(a) * r).toFixed(1)} ${(27 - Math.cos(a) * r).toFixed(1)}`; }).join('L');
const SHAPES = {
  home: 'M24 2.500L45.500 19V45C45.500 49.500 43 51.500 39 51.500H9C5 51.500 2.500 49.500 2.500 45V19Z', health: 'M11 3H37L46 19L24 52L2 19Z', growth: 'M24 2.500C38 2.500 45 12 45 24V51.500H3V24C3 12 10 2.500 24 2.500Z',
  work: 'M24 2.500L45 9V29C45 41 36 48.500 24 52C12 48.500 3 41 3 29V9Z', self: 'M24 4A23 23 0 1 0 24 50A23 23 0 1 0 24 4Z', social: 'M3 3H45V51.500L24 42L3 51.500Z', creative: `M${lobes}Z`,
  finance: 'M14 3H34L45.500 14.500V39.500L34 51H14L2.500 39.500V14.500Z', explore: 'M24 1.500L47 27L24 52.500L1 27Z', fun: 'M3 5C10 9 17 10 24 6C31 10 38 9 45 5V28C45 40 36 47 24 52.500C12 47 3 40 3 28Z', community: 'M24 10C30 0 46 2 46 18C46 34 33 44 24 52C15 44 2 34 2 18C2 2 18 0 24 10Z',
};
export const emblem = (cat, name = CATEGORIES[cat].icon) => `<span class="emblem" data-cat="${cat}" style="--c:${CATEGORIES[cat].color}"><svg viewBox="0 0 48 54" aria-hidden="true"><path d="${SHAPES[cat]}" class="field"/><path d="${SHAPES[cat]}" fill="url(#sheen)" stroke="url(#gold)" stroke-width="3.500" stroke-linejoin="round"/></svg>${icon(name)}</span>`;
