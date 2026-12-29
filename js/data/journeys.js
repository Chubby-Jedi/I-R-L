// Login reward collections. To add another: add one more entry here, draw its items, and it starts when the one before it is finished.
// Items are claimed in order, one per calendar day the player shows up. Missing days changes nothing.
// One line per day: slot | id | name | rarity | description
const collection = (id, name, blurb, rows) => ({ id, name, blurb, items: rows.trim().split('\n').map((row, i) => {
  const [slot, item, title, rarity, desc] = row.split('|');
  return { slot, id: item, name: title, rarity, price: 0, level: 1, desc, reward: { journey: id, day: i + 1 }, ...(item === 'journey-celestial' && { armor: true }) };
}) });
export const JOURNEYS = [
  collection('adventurer', "Adventurer's Journey", 'One gift for every day you return, in any order life allows.', `
hat|journey-cap|Adventurer's Cap|common|The feather was a gift. The compass was borrowed.
face|journey-aviators|Copper Aviator Glasses|common|The world, lightly toasted.
neck|journey-scarf|Traveler's Scarf|common|Always blowing, even indoors.
shirt|journey-tunic|Emerald Tunic|uncommon|Green as the first field past the gate.
shoes|journey-boots|Wayfarer's Boots|uncommon|Broken in by somebody braver.
back|journey-satchel|Leather Satchel|uncommon|Holds a map, a lunch and one bad idea.
pet|journey-sprite|Lantern Sprite|rare|Afraid of the dark, which is why it glows.
pants|journey-shorts|Crimson Shorts|common|Formal, in the right light.
gloves|journey-ring|Silver Signet Ring|uncommon|Seals letters. Ends arguments.
back|journey-cloak|Moonlit Cloak|rare|Cut from the quiet part of the night.
jacket|journey-robe|Scholar's Robe|rare|Sleeves deep enough for three books.
hat|journey-tophat|Starry Top Hat|rare|The rabbit moved out. The stars moved in.
pants|journey-moonweave|Moonweave Trousers|uncommon|Night silk, stitched by somebody who counts moons instead of sheep.
pet|journey-owl|Clockwork Owl|epic|Ticks when it thinks.
back|journey-wings|Golden Feather Wings|epic|Halfway there, and it shows.
gloves|journey-gloves|Frostweave Gloves|rare|Knitted from January.
jacket|journey-velvet|Black Velvet Jacket|rare|Absorbs light and compliments.
held|journey-wand|Crystal Wand|epic|Point it at a problem and look certain.
hat|journey-silver|Silver Crown|epic|Lighter than gold, and harder to argue with.
background|journey-garden|Twilight Garden|epic|The flowers here open when the day lets go.
pet|journey-fox|Phantom Fox|epic|Visits the living on its way elsewhere.
face|journey-shades|Sunburst Sunglasses|rare|It was not bright enough already.
shoes|journey-cavalier|Royal Cavalier Boots|epic|Enter first. Explain later.
jacket|journey-celestial|Celestial Armor|legendary|Hammered out of a very patient star.
held|journey-book|Enchanted Book|epic|Reads you back.
back|journey-cape|Dragonfire Cape|legendary|The hem has been burning for a hundred years.
hat|journey-circlet|Diamond Circlet|legendary|Pressure, turned into something worth keeping.
pet|journey-dragon|Moonfall Dragon|legendary|Fell from the moon and landed on its feet.
held|journey-inferno|Inferno's Edge|legendary|The runes still burn. So does everything else.
hat|journey-eternal|Eternal Adventurer Crown|mythic|Thirty mornings you chose to come back.`),
];
export const JOURNEY = Object.fromEntries(JOURNEYS.map(j => [j.id, j]));
// Rewards that were replaced. Whoever claimed that day before the change keeps the old piece for good, and has the new one too.
// `before` lies well after the update, so nobody still playing the older version loses what it just handed them.
export const REPLACED = [
  { slot: 'pants', id: 'journey-trousers', name: 'Slate Trousers', rarity: 'uncommon', price: 0, level: 1, retired: true, desc: 'Pressed to a line you could plan by.', reward: { journey: 'adventurer', day: 13, before: Date.UTC(2027, 1, 1) } },
];
