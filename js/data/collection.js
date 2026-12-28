// The second collection: 200 cosmetics. Each id is also the name of its picture file, like every other item.
// One line per item: id | name | rarity | price | level needed | description
// Rewards that are never sold are marked with a reward instead of a price.
const LIST = {
  hat: `
hat-beanie|Slouch Beanie|common|30|1|Warm head, loose morals.
hat-cap|Backroad Ball Cap|common|35|1|Worn by legends of the gas station.
hat-chef|Chef's Toque|common|50|1|Taller hat, better soup. This is known.
hat-party|Party Cone|common|25|1|Somewhere, someone is celebrating. Let it be you.
hat-bucket|Fishing Bucket Hat|common|45|1|The fish respect it. Nobody else does.
hat-headband|Runner's Headband|common|25|1|Adds nothing to your speed and everything to your intent.
hat-tophat|Sunday Top Hat|uncommon|150|1|For gentlefolk, magicians and tall birds.
hat-cowboy|Dustrider Hat|uncommon|165|1|Keeps off the sun and most conversations.
hat-pirate|Tricorn of Ill Repute|uncommon|185|2|Three corners, no witnesses.
hat-beret|Painter's Beret|uncommon|115|1|You are now allowed to have opinions about blue.
hat-frog|Frog Hood|uncommon|140|1|It is not easy being this comfortable.
hat-mushroom|Toadstool Cap|uncommon|170|2|Do not lick your own hat.
hat-witch|Crooked Witch Hat|rare|340|4|Bent by years of leaning into rumors.
hat-knight|Knight's Great Helm|rare|460|6|Excellent protection. Terrible at soup.
hat-headphones|Bardic Headphones|rare|290|3|Hears only the good part of the song.
hat-jester|Jester's Bells|rare|320|4|The only person at court allowed to be right.
hat-fox|Fox Ears|rare|260|3|Clever is a look.
hat-antlers|Stagheart Antlers|epic|580|6|The forest lent them to you. Do not run through doorways.
hat-crystal|Crystal Tiara|epic|620|7|Cut from one stone by someone very patient.
hat-plume|Plumed Centurion Helm|epic|700|8|Visible from three hills away, which was the point.
hat-storm|Stormcaller's Crown|legendary|1150|10|The weather asks you first.
hat-kraken|Kraken Hat|legendary|980|9|It is not dead. It is just comfortable.
hat-halo|Halo of a Thousand Deeds|mythic|@thousand||A ring for every hundred kindnesses, and then some.
hat-will|Crown of the Iron Will|mythic|@work||Forged from every promise you kept to yourself.`,
  face: `
face-square|Square Frames|common|30|1|Makes any sentence sound researched.
face-reading|Half-Moon Readers|common|35|1|For looking over, never through.
face-sun|Sunglasses|common|45|1|You are now a person of mystery at the grocery store.
face-patch|Eye Patch|common|50|1|Nothing happened to the eye. Everything happened to the story.
face-clown|Clown Nose|common|25|1|Honk responsibly.
face-bandage|Nose Bandage|common|25|1|You should have seen the cupboard door.
face-mustache|Stick-On Moustache|common|30|1|Flawless disguise. Ten out of ten strangers agreed.
face-aviator|Aviators|uncommon|140|1|No pilot's license required.
face-heart|Heart Shades|uncommon|120|1|The world looks better already.
face-3d|Two-Tone Picture Specs|uncommon|110|1|Life was already in three dimensions. Now it knows it.
face-goggles|Tinkerer's Goggles|uncommon|175|2|Safety first. Explosions second.
face-giant|Comically Large Glasses|uncommon|160|1|You can see tomorrow from here.
face-masquerade|Masquerade Mask|rare|330|4|Everyone knows it is you. Nobody will say so.
face-visor|Neon Visor|rare|300|4|Reads the room, then highlights it.
face-bandit|Bandit's Kerchief|rare|250|3|Wanted in four counties for excellent cheekbones.
face-oracle|Third Eye|epic|640|7|Sees what you did last Thursday.`,
  neck: `
neck-bow|Bow Tie|common|30|1|Small knot, large confidence.
neck-bandana|Trail Bandana|common|35|1|Napkin, sling, flag, friend.
neck-tie|Loud Necktie|common|40|1|It speaks first in meetings.
neck-beads|Wooden Beads|common|25|1|Each one was somebody's quiet afternoon.
neck-pearls|String of Pearls|uncommon|180|2|Clutch in case of news.
neck-medal|Participation Medal|uncommon|100|1|You were there. That was the hard part.
neck-lei|Flower Garland|uncommon|125|1|Smells like a day off.
neck-ruff|Court Ruff|uncommon|155|2|Keeps crumbs from the shirt and commoners from the neck.
neck-fang|Dragonfang Necklace|rare|380|5|The dragon wanted them back. Politely declined.
neck-key|Keymaster's Ring|rare|270|3|One of these opens something wonderful.
neck-gorget|Royal Gorget|rare|420|5|Jewelry that takes a sword personally.
neck-heart|Heart of the Mountain|epic|690|8|Still warm. Still beating, if you listen.`,
  shirt: `
shirt-tee|Plain Tee|common|25|1|Not plain at all. It is smiling at you.
shirt-flannel|Lumber Flannel|common|45|1|Smells faintly of pine and unfinished projects.
shirt-hoodie|Comfy Hoodie|common|50|1|The armor of people who are staying in.
shirt-tank|Training Tank|common|30|1|Sleeves were holding you back.
shirt-sweater|Grandma's Sweater|common|55|1|Plus ten to being loved.
shirt-polo|Weekend Polo|common|40|1|Business above, barbecue below.
shirt-hawaii|Island Shirt|common|60|1|Every day is Friday if you commit.
shirt-turtleneck|Poet's Turtleneck|common|45|1|For staring out of windows.
shirt-bib|Dungaree Bib|common|40|1|One big pocket for one big plan.
shirt-baseball|Raglan Jersey|common|35|1|Team unknown. Spirit undefeated.
shirt-braces|Button-Down and Braces|uncommon|140|1|Holds up trousers and standards.
shirt-peasant|Laced Blouse|uncommon|115|1|Ruffled, but never flustered.
shirt-pirate|Corsair Blouse|uncommon|175|2|Billows even without wind.
shirt-gi|Dojo Wrap|uncommon|130|1|The belt remembers every fall.
shirt-corset|Festival Bodice|uncommon|160|2|Laced for dancing until the lanterns go out.
shirt-chain|Chainmail Shirt|uncommon|195|3|Thirty thousand rings, one itch you cannot reach.|armor
shirt-toga|Senator's Toga|rare|280|3|Yesterday, a bedsheet. Today, a government.
shirt-bones|Skeleton Suit|rare|310|3|Shows what you are made of.
shirt-sun|Sunpriest Vestment|rare|430|5|Embroidered at noon, by people facing east.|armor
shirt-gown|Evening Gown|rare|390|4|Arrives slightly after you do.
shirt-mermaid|Tidecaller Scales|epic|600|7|Always a little damp. Always worth it.|armor
shirt-nebula|Nebula Robe|epic|720|8|Contains several small galaxies. Dry clean only.|armor`,
  jacket: `
jacket-denim|Denim Jacket|common|65|1|Better every year you do not wash it.
jacket-zip|Zip-Up Hoodie|common|55|1|One zipper between you and the weather.
jacket-cardigan|Library Cardigan|common|60|1|Comes with a cough drop from 1987.
jacket-rain|Yellow Raincoat|common|70|1|Puddles are now an invitation.
jacket-leather|Biker Jacket|uncommon|190|2|You do not own a motorcycle. It does not know that.
jacket-suit|Charcoal Suit Jacket|uncommon|180|2|Pairs well with firm handshakes.
jacket-puffer|Puffer Coat|uncommon|150|1|Legally a mattress.
jacket-varsity|Varsity Jacket|uncommon|160|1|Lettered in getting things done.
jacket-lab|Alchemist's Lab Coat|uncommon|145|1|The stains are peer reviewed.
jacket-padded|Quilted Gambeson|uncommon|170|2|Armor for people who also like naps.|armor
jacket-ninja|Shadow Wrap|rare|360|4|You did not see this description.
jacket-plate|Knight's Cuirass|rare|480|6|Polished daily by someone with good habits.|armor
jacket-poncho|Desert Poncho|rare|260|3|Hides the hands, the map and the sandwich.
jacket-admiral|Admiral's Coat|rare|450|5|Commands respect, or at least a rowboat.
jacket-druid|Druid's Leaf Mantle|rare|400|5|Rustles when you are about to be wise.|armor
jacket-ivory|Ivory Dinner Jacket|rare|350|4|Do not order the soup.
jacket-samurai|Lacquered Samurai Armor|epic|740|8|Every plate tied by hand, every knot a lesson.|armor
jacket-necro|Bonewarden Robe|epic|660|7|The skulls are friendly. They are also nosy.|armor
jacket-frost|Frostguard Plate|epic|710|8|Forged in winter and refuses to talk about it.|armor
jacket-battlemage|Battlemage Robes|epic|680|7|For when the book is not enough and neither is the sword.|armor
jacket-king|King's Ermine Robe|legendary|1300|11|Heavy is the shoulder that wears the whole snowdrift.|armor
jacket-demon|Infernal Plate|legendary|1450|12|Runs warm. Judges quietly.|armor
jacket-mech|Clockwork Exosuit|legendary|1250|10|Winds itself every morning, which makes one of you.|armor
jacket-hoard|Hoardkeeper's Regalia|mythic|@finance||Every coin on it was looked after by you.|armor`,
  pants: `
pants-jeans|Trusty Blue Jeans|common|35|1|They have been through things with you.
pants-ripped|Ripped Jeans|common|40|1|Ventilated by adventure.
pants-cargo|Cargo Trousers|common|45|1|Eleven pockets. You will lose the key in all of them.
pants-sweats|Off-Duty Sweatpants|common|25|1|Officially resting.
pants-swim|Tidepool Trunks|common|35|1|Ready for any body of water, including sprinklers.
pants-gym|Gym Shorts|common|25|1|Leg day fears these.
pants-plaid|Plaid Skirt|common|45|1|Sharp pleats, sharper opinions.
pants-pajama|Moon Pajamas|common|40|1|The dress code of champions after nine.
pants-leggings|Striped Leggings|common|40|1|Bees would approve.
pants-cutoffs|Cutoff Shorts|common|30|1|Were jeans. Got ideas.
pants-suit|Charcoal Suit Trousers|uncommon|130|1|The lower half of being taken seriously.
pants-kilt|Highland Kilt|uncommon|165|2|A brisk wind and a good story.
pants-harem|Dune Trousers|uncommon|155|2|Room in here for you and a small breeze.
pants-tutu|Tutu|uncommon|120|1|Anyone can wear it. Not everyone is ready.
pants-bell|Bell-Bottoms|uncommon|135|1|The floor has never been so well swept.
pants-leather|Laced Leathers|uncommon|180|2|Creak meaningfully.
pants-patch|Patchwork Pants|uncommon|110|1|Repaired so often they are mostly memories.
pants-hakama|Swordmaster's Hakama|rare|340|4|Hides the footwork. Reveals the discipline.
pants-plate|Knight's Legplates|rare|440|5|You will be heard on the stairs.
pants-gown|Ballroom Skirt|rare|370|4|Needs its own table.
pants-jester|Motley Tights|rare|290|3|One leg for each side of the argument.
pants-frost|Frostguard Greaves|epic|610|7|Cold feet solved, colder knees introduced.
pants-flame|Emberweave Trousers|epic|650|7|Technically on fire. Technically fine.
pants-demon|Infernal Greaves|legendary|1050|10|Kneel once and the floor remembers.`,
  shoes: `
shoes-hightop|Red High-Tops|common|45|1|Squeak on purpose.
shoes-runner|Daybreak Runners|common|40|1|They have already left without you.
shoes-flipflop|Flip-Flops|common|25|1|Announces you from forty paces.
shoes-rain|Rain Boots|common|45|1|Undefeated against puddles.
shoes-loafer|Penny Loafers|common|50|1|Shoes that have read the newspaper.
shoes-clog|Orchard Clogs|common|35|1|Two small boats for land use.
shoes-socks|Socks and Sandals|common|30|1|A bad idea somebody approved.
shoes-bunny|Bunny Slippers|common|35|1|Silent, soft, slightly judgmental.
shoes-oxford|Polished Oxfords|uncommon|135|1|You can see your ambitions in them.
shoes-combat|Combat Boots|uncommon|160|2|Laced for whatever is behind that door.
shoes-cowboy|Spurred Boots|uncommon|170|2|Jingle before trouble, jingle after.
shoes-elf|Curly-Toed Shoes|uncommon|115|1|The curl does nothing. The curl is everything.
shoes-platform|Towering Platforms|uncommon|185|2|See over crowds and small buildings.
shoes-skates|Roller Skates|uncommon|150|1|Brakes sold separately.
shoes-knight|Knight's Sabatons|rare|410|5|Marching band included.
shoes-pirate|Corsair Cuffed Boots|rare|300|3|Room in the cuff for one very small treasure map.
shoes-claw|Dragon Feet|rare|330|4|Mind the rug.
shoes-frost|Frostguard Boots|epic|560|6|Leave snowflakes where you leave footprints.
shoes-rocket|Rocket Boots|epic|730|8|Do not point at furniture.
shoes-horizon|Boots of the Far Horizon|mythic|@explore||They only ever point one way: out.`,
  gloves: `
gloves-fingerless|Fingerless Gloves|common|25|1|Warm palms, free fingers, dramatic typing.
gloves-garden|Garden Gloves|common|30|1|Dirt is just unpaid soil.
gloves-dish|Dishwashing Gloves|common|25|1|The true gauntlets of heroes.
gloves-boxing|Boxing Gloves|common|60|1|Terrible for buttons. Great for Mondays.
gloves-wraps|Fighter's Wraps|uncommon|120|1|Wrapped by hand, for the hand.
gloves-lace|Lace Gloves|uncommon|145|1|Point at things more elegantly.
gloves-bracer|Archer's Bracers|uncommon|165|2|Your forearms have stories now.
gloves-paw|Beast Paws|rare|280|3|Opening jars is no longer possible.
gloves-knight|Knight's Gauntlets|rare|390|5|Handshakes become agreements.
gloves-spell|Spellfire Hands|epic|670|7|Do not clap.`,
  back: `
back-school|School Backpack|common|55|1|Homework included. Eaten by dog, pending.
back-towel|Towel Cape|common|35|1|Every hero started here.
back-quiver|Quiver of Arrows|uncommon|150|1|Three left. Choose well.
back-guitar|Traveling Lute|uncommon|185|2|Knows four chords and one heartbreak.
back-bat|Bat Wings|rare|360|4|Best worn upside down after dark.
back-butterfly|Monarch Wings|rare|420|5|You were always going to turn into something.
back-swords|Crossed Greatswords|rare|470|6|You have two hands. You have made two decisions.
back-fairy|Dragonfly Wings|rare|440|5|Hum faintly near ponds.
back-demon|Demon Wings|epic|740|8|Rented from a very reasonable demon.
back-shell|Turtle Shell|epic|540|6|Home is wherever you fall over.
back-leaf|Autumn Cloak|epic|590|6|Sheds a little all year.
back-angel|Archangel Wings|legendary|1400|12|Every feather filed under good intentions.
back-dragon|Dragon Wings|legendary|1500|12|The rest of the dragon sends its regards.
back-mech|Clockwork Wings|legendary|1200|10|Seven hundred gears and one nervous mechanic.
back-seraph|Seraph's Six Wings|mythic|@self||For the one who finally learned to rest.
back-dawn|Cape of a Hundred Dawns|mythic|@days100||Woven one sunrise at a time, in any order.`,
  held: `
acc-balloon|Red Balloon|common|25|1|Do not let go. Or do. It is a metaphor.
acc-umbrella|Sensible Umbrella|common|55|1|The weapon of a prepared mind.
acc-fishing|Fishing Rod|uncommon|130|1|Caught something. It seems surprised too.
acc-pan|Trusty Frying Pan|uncommon|115|1|Breakfast and self-defense.
acc-axe|Woodcutter's Battleaxe|rare|380|5|The trees have questions.
acc-bow|Yew Longbow|rare|350|4|Quiet, patient and usually correct.
acc-frost|Frostfire Staff|epic|700|8|Cannot decide. Wins anyway.
acc-scythe|Harvest Scythe|epic|630|7|Strictly for wheat. Strictly.
acc-trident|Tidecaller's Trident|legendary|1100|10|The sea lets you borrow it.
acc-hammer|Stormhammer|legendary|1350|11|Heavy with thunder and expectations.
acc-horn|Horn of the Fellowship|mythic|@social||Sound it and somebody will come. Somebody always comes.
acc-world|Staff of the Ten Grand Deeds|mythic|@grand10||Ten dragons fell. The world turned to look.`,
  pet: `
pet-dog|Loyal Mutt|common|75|1|Thinks you are the best person alive. Do not argue.
pet-loaf|Orange Loaf|uncommon|200|3|One brain cell, used exclusively for you.
pet-slime|Puddle the Slime|rare|350|4|Holds its shape out of affection.
pet-owl|Night Owl|rare|400|5|Asks who. Already knows.
pet-mimic|Friendly Mimic|epic|745|8|Has bitten only people who deserved it.
pet-dragon|Frost Wyrmling|legendary|1500|12|Breathes snow, steals blankets.
pet-griffin|Baby Griffin|legendary|1350|11|Half eagle, half lion, all appetite.
pet-phoenix|Beacon Phoenix|mythic|@community||Born from every light you left on for someone else.`,
  background: `
bg-bedroom|Cozy Bedroom|common|75|1|The bed is made. Admire it.
bg-beach|Sunny Beach|uncommon|160|1|Sand in everything by nightfall.
bg-city|Rooftop at Night|rare|420|5|A thousand windows and nobody watching.
bg-frost|Frostlight Pass|epic|680|7|The sky here has never repeated itself.
bg-sunken|Sunken Temple|epic|720|8|The fish run it now, and rather well.
bg-stars|Edge of the Stars|legendary|1450|12|Mind the step.`,
  aura: `
aura-bubbles|Soap Bubbles|common|65|1|Clean magic.
aura-leaves|Autumn Gust|uncommon|170|2|Follows you around like a season.
aura-snow|Snow Flurry|rare|390|5|Your own weather, politely contained.
aura-storm|Thunderhead|epic|735|8|Moods, but visible.
aura-soul|Soulfire|legendary|1300|11|Old friends, keeping you company.
aura-constellation|Tenfold Constellation|mythic|@allround||Ten stars, one for every part of a whole life.`,
};
const MASTERY = 14; // the last of STAT_ITEM_LEVELS
const STATS = ['work', 'finance', 'explore', 'self', 'social', 'community'];
export const COLLECTION = Object.entries(LIST).flatMap(([slot, rows]) => rows.trim().split('\n').map(row => {
  const [id, name, rarity, cost, level, desc, armor] = row.split('|'), key = cost.startsWith('@') && cost.slice(1);
  return {
    slot, id, name, rarity, price: key ? 0 : Number(cost), level: Number(level) || 1, desc, ...(armor && { armor: true }),
    ...(key && { reward: STATS.includes(key) ? { stat: key, level: MASTERY } : { achievement: key } }),
  };
}));
