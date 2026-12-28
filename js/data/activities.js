// Categories double as character stats.
export const CATEGORIES = {
  home:   { name: 'Home',            stat: 'Hearth',     color: '#ff9d4d', icon: 'hearth', praise: 'Your hall stands in good order.' },
  health: { name: 'Health',          stat: 'Vigor',      color: '#ff6e78', icon: 'sword',  praise: 'Your strength grows.' },
  growth: { name: 'Personal growth', stat: 'Wits',       color: '#62b6ff', icon: 'book',   praise: 'Knowledge won is never lost.' },
  work:   { name: 'Productivity',    stat: 'Craft',      color: '#b99aff', icon: 'hammer', praise: 'Fine work, well finished.' },
  self:   { name: 'Self-care',       stat: 'Spirit',     color: '#4fd9c2', icon: 'leaf',   praise: 'A rested hero is a ready hero.' },
  social: { name: 'Social',          stat: 'Fellowship', color: '#ff93d0', icon: 'heart',  praise: 'No one walks the road alone.' },
};

const a = (id, cat, icon, name, flavor, effort, schedule, extra = {}) =>
  ({ id, cat, icon, name, flavor, effort, schedule, cooldown: 60, max: 3, pinned: false, ...extra });

export const STARTER_ACTIVITIES = [
  a('dishes', 'home', 'plate', 'Wash dishes', 'Restore the feasting ware', 'easy', 'repeat', { cooldown: 120, max: 3, pinned: true }),
  a('vacuum', 'home', 'broom', 'Vacuum', 'Drive the dust from the hall', 'moderate', 'daily'),
  a('laundry', 'home', 'shirt', 'Do a load of laundry', 'Ready the garments for the road', 'moderate', 'repeat', { cooldown: 180, max: 2 }),
  a('room', 'home', 'bed', 'Clean a room', 'Reclaim a chamber of the keep', 'demanding', 'daily'),
  a('water', 'health', 'drop', 'Drink a glass of water', 'Drink from the clear spring', 'quick', 'repeat', { cooldown: 45, max: 8, pinned: true }),
  a('walk', 'health', 'boot', 'Go for a walk', 'Scout the lands beyond the gate', 'moderate', 'daily', { pinned: true }),
  a('exercise', 'health', 'sword', 'Exercise for 30 minutes', 'Train in the yard', 'heroic', 'daily'),
  a('stretch', 'health', 'bow', 'Stretch', 'Limber up like a drawn bow', 'easy', 'daily', { pinned: true }),
  a('read', 'growth', 'book', 'Read for 30 minutes', 'Study the old chronicles', 'demanding', 'daily', { pinned: true }),
  a('study', 'growth', 'quill', 'Study for 30 minutes', 'Apprentice yourself to the masters', 'demanding', 'repeat', { cooldown: 60, max: 3 }),
  a('skill', 'growth', 'lute', 'Practice a skill', 'Hone a craft of your own', 'demanding', 'daily'),
  a('assignment', 'work', 'scroll', 'Finish an assignment', 'Deliver on a sworn commission', 'heroic', 'repeat', { cooldown: 60, max: 2 }),
  a('workspace', 'work', 'hammer', 'Organize a workspace', 'Set the workshop in order', 'moderate', 'daily'),
  a('plan', 'work', 'map', 'Plan the week ahead', 'Chart the road before you ride', 'moderate', 'weekly', { pinned: true }),
  a('teeth', 'self', 'brush', 'Brush teeth', 'Keep the morning and evening rite', 'quick', 'repeat', { cooldown: 240, max: 2, pinned: true }),
  a('shower', 'self', 'rain', 'Take a shower', 'Stand beneath the waterfall', 'easy', 'daily'),
  a('break', 'self', 'cup', 'Take a real break', 'Rest a while by the fire', 'easy', 'repeat', { cooldown: 120, max: 2 }),
  a('help', 'social', 'hand', 'Help someone', 'Answer a call for aid', 'moderate', 'repeat', { cooldown: 120, max: 2 }),
  a('call', 'social', 'horn', 'Call a friend', 'Sound the horn to an ally', 'moderate', 'daily'),
  a('family', 'social', 'heart', 'Spend time with family', 'Gather at the long table', 'demanding', 'daily'),
  a('goal', 'growth', 'crown', 'Complete a major personal goal', 'Slay the dragon you named', 'grand', 'once'),
];
