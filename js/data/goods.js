// Things that are owned but not worn by the hero: Stronghold rooms and decorations, and pet accessories.
// They go through the same till as cosmetics: owns(), buy() and the server's purchase_item(). None of them changes any reward.
import { HOLD } from './stronghold.js';
import { GEAR } from './pets.js';
export const GOODS = { ...HOLD, ...GEAR };
