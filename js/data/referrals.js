// What inviting friends brings, by the number of friends who really started playing. The server counts them and records each claim:
// see claim_referral() in supabase/1-schema.sql. These are cosmetics only, and nothing here can be bought.
export const REFERRALS = [
  { n: 1, slot: 'pet', id: 'friend-dragon', name: 'Hatchling of the Open Door', rarity: 'epic', desc: 'Follows whoever brings friends. Sneezes when happy. Sneezes are hot.' },
  { n: 3, slot: 'back', id: 'friend-cape', name: 'Cape of Good Company', rarity: 'epic', desc: 'Every star in it is somebody who said yes.' },
  { n: 5, slot: 'back', id: 'friend-wings', name: 'Wings of the Gathered Sky', rarity: 'legendary', desc: 'It takes five friends to hold up a sky this size.' },
  { n: 10, slot: 'pet', id: 'friend-whale', name: 'Whale of the Long Sky', rarity: 'legendary', desc: 'Swims through air, hums off key and always waits for the slowest walker.' },
  { n: 25, slot: 'aura', id: 'friend-aura', name: 'The Great Fellowship', rarity: 'mythic', desc: 'Twenty-five lights, walking the same way as you.' },
];
export const REFERRAL_ITEMS = REFERRALS.map(({ n, ...c }) => ({ ...c, price: 0, level: 1, reward: { referral: n } }));
