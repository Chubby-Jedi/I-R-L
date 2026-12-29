// Illustrated medals, drawn as SVG. Rarer ones get a grander frame: ribbon, laurels, wings, then a crown of flame.
import { ICONS } from '../core/icons.js';
import { ART } from '../data/artwork.js';
const METAL = { // light, middle, dark, field, glow
  common: ['#f3d9c0', '#b98058', '#6d4128', '#5a3b50'], uncommon: ['#f4f8ff', '#a9b8d8', '#566488', '#1f6e4c'], rare: ['#fff3c0', '#e0a63c', '#8a5418', '#1f53a8'],
  epic: ['#fff3c0', '#e8ad3e', '#8a5418', '#5b2fa6'], legendary: ['#fffbe0', '#ffc944', '#a8620f', '#9a4a10'], mythic: ['#ffe9f4', '#ff6fae', '#8c1650', '#4a0f52'], locked: ['#5b629a', '#3b4178', '#20254f', '#171b42'],
};
const FRAMES = {
  common: 'M48 16A32 32 0 1 0 48 80A32 32 0 1 0 48 16Z', uncommon: 'M48 13L76 25V49C76 66 63 77 48 83C33 77 20 66 20 49V25Z', rare: 'M48 12L79 30V66L48 84L17 66V30Z',
  epic: 'M48 9L58 20L73 18L74 33L86 43L78 56L80 71L65 73L56 85L48 79L40 85L31 73L16 71L18 56L10 43L22 33L23 18L38 20Z',
  legendary: 'M48 6L56 17L68 11L71 25L85 26L81 39L91 48L81 57L85 70L71 71L68 85L56 79L48 90L40 79L28 85L25 71L11 70L15 57L5 48L15 39L11 26L25 25L28 11L40 17Z',
};
FRAMES.mythic = FRAMES.legendary;
const leafs = side => [0, 1, 2, 3, 4].map(i => { const a = (-62 + i * 27) * Math.PI / 180, x = 48 + side * Math.cos(a) * 41, y = 50 + Math.sin(a) * 38; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="8" ry="3.800" transform="rotate(${(side * (i * 27 + 40)).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join('');
const wing = side => `<path d="M${48 + side * 26} 40C${48 + side * 38} 18 ${48 + side * 46} 14 ${48 + side * 47} 16C${48 + side * 48} 24 ${48 + side * 47} 26 ${48 + side * 45} 30C${48 + side * 49} 31 ${48 + side * 47} 39 ${48 + side * 43} 41C${48 + side * 46} 44 ${48 + side * 43} 51 ${48 + side * 38} 52C${48 + side * 40} 57 ${48 + side * 33} 62 ${48 + side * 26} 60Z"/>`;
// Medals painted as pixel art: the tiers of a path, and the titles of Spirit. Drawn by tools/hero-art/medals.mjs, 128 x 128.
export const picture = (file, rarity, { earned = true, label = '' } = {}) => `<span class="badgeart painted b-${rarity} ${earned ? '' : 'dim'}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><img class="pix" src="${globalThis.IRL_ART?.[file] ?? ART + file}" width="128" height="128" alt="" draggable="false"></span>`;
let made = 0;
// mark: an icon name, or a number for level medals. rarity decides the frame.
export function badge(mark, rarity, { earned = true, label = '', cls = '', stat = '' } = {}) {
  if (stat === 'fun' && typeof mark === 'number') return picture(`ui/spirit-${mark}.png`, rarity, { earned, label });
  const [hi, mid, lo, field] = METAL[earned ? rarity : 'locked'], id = 'b' + made++, grand = ['epic', 'legendary', 'mythic'].includes(rarity), frame = FRAMES[rarity];
  const inner = rarity === 'common' ? 25 : rarity === 'uncommon' ? 23 : 25, number = typeof mark === 'number';
  return `<span class="badgeart b-${rarity} ${earned ? '' : 'dim'} ${cls}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><svg viewBox="0 0 96 96"><defs><linearGradient id="${id}m" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".48" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></linearGradient><radialGradient id="${id}f" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="color-mix(in srgb,${field} 60%,#fff)"/><stop offset=".45" stop-color="${field}"/><stop offset="1" stop-color="color-mix(in srgb,${field} 45%,#0a0620)"/></radialGradient></defs>
  ${grand && rarity !== 'epic' ? `<g fill="url(#${id}m)" stroke="#1c0f2e" stroke-width="2.500" stroke-linejoin="round">${wing(1)}${wing(-1)}</g>` : ''}
  <path d="M34 70L26 94L36 89L42 95L48 76L54 95L60 89L70 94L62 70Z" fill="${earned ? field : lo}" stroke="#1c0f2e" stroke-width="2.500" stroke-linejoin="round"/>
  <path d="${frame}" fill="url(#${id}m)" stroke="#1c0f2e" stroke-width="3" stroke-linejoin="round"/>${rarity === 'rare' || rarity === 'epic' ? `<g fill="${hi}" stroke="${lo}" stroke-width="1">${leafs(1)}${leafs(-1)}</g>` : ''}
  <circle cx="48" cy="48" r="${inner + 2.5}" fill="${lo}"/><circle cx="48" cy="48" r="${inner}" fill="url(#${id}f)"/><path d="M${48 - inner + 4} 44A${inner - 4} ${inner - 4} 0 0 1 60 ${48 - inner + 7}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2.500" stroke-linecap="round"/>
  ${number ? `<text x="48" y="${mark > 99 ? 56 : 58}" text-anchor="middle" font-family="Alegreya,Georgia,serif" font-weight="900" font-size="${mark > 99 ? 24 : 30}" fill="#fff8e0" stroke="#1c0f2e" stroke-width="4" paint-order="stroke">${mark}</text>` : `<g transform="translate(31.500 31.500) scale(1.030)" color="#1c0f2e" opacity=".55"><g transform="translate(1 2)">${ICONS[mark] ?? ICONS.star}</g></g><g transform="translate(31.500 31.500) scale(1.030)" color="${earned ? '#fff3d2' : '#7d84b8'}">${ICONS[mark] ?? ICONS.star}</g>`}
  ${rarity === 'mythic' ? `<path d="M36 13L40 4L45 10L48 1L51 10L56 4L60 13Z" fill="url(#${id}m)" stroke="#1c0f2e" stroke-width="2" stroke-linejoin="round"/>` : ''}</svg></span>`;
}
