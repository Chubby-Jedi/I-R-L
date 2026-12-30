// Where the picture of a pet accessory lives.
import { ART } from '../data/artwork.js';
import { GEAR } from '../data/pets.js';
export const gearPath = id => globalThis.IRL_ART?.[`items/petgear/${id}.png`] ?? `${ART}items/petgear/${id}.png`;
export const gearArt = id => `<span class="gearpic"><img src="${gearPath(id)}" alt="" loading="lazy" decoding="async" class="${GEAR[id].at}"></span>`;
