// Pets take an interest in what stands around them in a room: now and then they play with the toy beside them, stretch in their bed or look at something.
// Only for the eye. Nothing is logged, earned or lost, nothing happens while nobody can see it, and with reduced motion they simply rest.
import { petFeels } from './heroes.js';
import { HOLD } from '../data/stronghold.js';
import { PETS } from '../data/pets.js';
const FIRST = 5000, SHORT = 15000, LONG = 32000; let next = 0, room = null;
const calm = () => document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen = el => { const b = el.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight && b.width > 0; };
const petIn = view => { for (const c of view.querySelectorAll('.napper canvas[data-hero],.dweller canvas[data-hero]')) { const id = JSON.parse(c.dataset.hero).eq.pet; if (id && PETS[id]) return { id, bed: !!c.closest('.napper') }; } return null; };
export function petLooksAround(view, chance = Math.random()) {
  const pet = petIn(view); if (!pet) return null; const toy = [...view.querySelectorAll('.placed[data-slot]')].find(x => HOLD[x.dataset.piece]?.kind === 'toy');
  if (toy && (chance < .6 || PETS[pet.id].loves === toy.dataset.piece && chance < .85)) { petFeels('played', pet.id); toy.classList.remove('toyed'); void toy.offsetWidth; toy.classList.add('toyed'); setTimeout(() => toy.classList.remove('toyed'), 2600); return 'toy'; }
  petFeels(pet.bed ? 'dozy' : 'noticed', pet.id); return pet.bed ? 'bed' : 'look';
}
export function startRoomLife() {
  setInterval(() => {
    if (document.hidden || calm() || document.querySelector('dialog[open]')) return; const view = [...document.querySelectorAll('.roomview')].find(v => v.querySelector('.dweller') && seen(v)), now = performance.now();
    if (!view) { room = null; return; } const key = view.className.match(/g-\w+/)?.[0]; if (key !== room) { room = key; next = now + FIRST; } if (now < next) return; next = now + SHORT + Math.random() * (LONG - SHORT); petLooksAround(view);
  }, 1000);
}
