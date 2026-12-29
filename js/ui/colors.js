// The color page for one item, or for the hero's horns. It works on a draft: nothing changes until Save.
import { BY_ID } from '../data/cosmetics.js';
import { TRAITS } from '../data/character.js';
import { SWATCHES } from '../data/swatches.js';
import { PART_NAMES, partsOf } from '../core/colors.js';
import { MATERIALS } from '../data/dyes.js';
import { showOff } from '../core/game.js';
import { icon } from '../core/icons.js';
import { esc, sheetHead } from './dom.js';
import { figure, pressed } from './parts.js';

const BARE = { hat: null, face: null };
export const colorName = (s, id) => BY_ID[id]?.name ?? `${TRAITS.horns.choices.find(c => 'horns-' + c.id === id)?.label ?? ''} horns`;
export const newDye = (s, id) => ({ id, part: 0, list: partsOf(id).map((_, i) => s.colors[id]?.[i] ?? null) });
// d: { id, part, list }
export function colorStage(s, d) {
  const c = BY_ID[d.id], equipped = c ? showOff(s.equipped, c).equipped : { ...s.equipped, ...BARE };
  return figure({ ...s, equipped, colors: { ...s.colors, [d.id]: d.list } }, `Live preview of ${esc(colorName(s, d.id))}`);
}
const original = (id, part) => MATERIALS[partsOf(id)[part]][6];
export function colorControls(d) {
  const parts = partsOf(d.id), now = d.list[d.part], swatch = (hex, name) => `<button type="button" class="sw" style="--s:${hex}" data-act="dyepick" data-id="${hex}" ${pressed(now === hex)} aria-label="${name}" title="${name}"></button>`;
  return `${parts.length > 1 ? `<div class="chips parts" role="group" aria-label="Which part to color">${parts.map((_, i) => `<button type="button" class="chip" data-act="dyepart" data-id="${i}" ${pressed(d.part === i)}><i class="dyedot" style="--s:${d.list[i] ?? original(d.id, i)}"></i>${PART_NAMES[i]}</button>`).join('')}</div>` : ''}
  <div class="swatches"><button type="button" class="sw same" data-act="dyepick" data-id="" ${pressed(!now)} aria-label="Original color" title="Original color">${icon('undo')}</button>${SWATCHES.map(c => swatch(c.hex, c.name)).join('')}</div>
  <label class="anycolor"><input type="color" id="dye-any" value="${now ?? original(d.id, d.part)}"><span><b>Any color</b><small id="dye-hex">${now && !SWATCHES.some(c => c.hex === now) ? `Using ${now}` : 'Opens a color picker'}</small></span></label>`;
}
export const colorSheet = (s, d) => `<div class="sheettop">${sheetHead(esc(colorName(s, d.id)))}</div><div class="scroll" data-stay><div class="preview sticky" id="dye-stage">${colorStage(s, d)}</div><div id="dye-controls" class="list">${colorControls(d)}</div>
  <p class="soft">Free, as often as you like. ${['legendary', 'mythic'].includes(BY_ID[d.id]?.rarity) ? 'The gems, glow and magic of this piece keep their own colors.' : 'Folds, shine and stitching stay as they were drawn.'}</p></div>
  <div class="sheetfoot dyefoot"><button type="button" class="btn" data-act="dyereset">${icon('undo')}Original colors</button><button type="button" class="btn gold" data-act="dyesave">${icon('check')}Save colors</button></div>`;
