// What the game says after a deed. The first line of each list belongs to its category; ANY can follow anything.
const ANY = ['Another one for the ballads.', 'The realm is slightly better now.', 'Small deed. Real progress.', 'Somewhere, a bard takes notes.', 'That one counts.', 'Your future self says thanks.', 'Done is a beautiful word.'];
const LINES = {
  home: ['Your hall stands in good order.', 'The dust has filed a complaint.', 'The castle approves.', 'Order: one. Chaos: still ahead, but nervous.', 'A clean corner is a small kingdom.'],
  health: ['Your strength grows.', 'Your legs will send a letter tomorrow.', 'The mountain looks shorter today.', 'Heart: working. Excuses: defeated.', 'One more brick in the fortress.'],
  growth: ['Knowledge won is never lost.', 'The library just got one book bigger.', 'Wisdom gained. No goats harmed.', 'You know more than you did this morning.', 'An owl nods, slowly.'],
  work: ['Your word is as good as iron.', 'The to-do list has asked for mercy.', 'Later has been cancelled.', 'Crossed off, with a flourish.', 'The task never saw you coming.'],
  self: ['A rested hero is a ready hero.', 'Even dragons nap.', 'The kettle salutes you.', 'Quiet is also a victory.', 'You are allowed to do that. Encouraged, even.'],
  social: ['No one walks the road alone.', 'Somebody smiled because of that.', 'The table just got longer.', 'Friendship: watered.', 'The tavern raises a mug.'],
  creative: ['The world has something new in it.', 'The muse owes you a drink.', 'It did not exist this morning.', 'Weird. Wonderful. Finished.', 'Glue is a kind of magic.'],
  finance: ['A well-kept vault weathers any winter.', 'The coins feel seen.', 'A dragon would be proud.', 'Your ledger sleeps well tonight.', 'Boring today, brilliant later.'],
  explore: ['The map grows wider.', 'You were somewhere else for a while. Good.', 'The horizon backed up a step.', 'New dust on the boots.', 'Fog of war: reduced.'],
  community: ['Kindness travels farther than you will see.', 'Someone\'s day got lighter.', 'The village remembers.', 'Good deed. No witness required.', 'One more lantern lit.'],
  fun: ['Joy counts. Write it down.', 'The bards have a new verse.', 'Fun was had. Witnesses exist.', 'Your spirit is a size larger.', 'Somewhere, a goblin applauds.'],
};
// Walks through the lines instead of rolling dice, so the same one never comes twice in a row.
export const praise = (cat, n) => { const lines = [...LINES[cat], ...ANY]; return lines[(n * 5) % lines.length]; };
