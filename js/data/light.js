// Where the light comes from in every scene and room, so a hero looks like they stand there. amb: the light all around.
// key: the main light. rim: what glows behind or beside them. dir points toward the light: right, down, toward the viewer.
const moon = { amb: [.90, .90, 1], key: { dir: [.55, -.7, .55], color: [.80, .84, 1.06], power: .30 }, rim: { dir: [.8, -.6, 0], color: [.72, .78, 1.25], power: .75 } };
const lamps = { amb: [.90, .88, .94], key: { dir: [.45, -.6, .7], color: [.9, .88, 1], power: .28 }, rim: { dir: [-.9, -.1, 0], color: [1.3, .72, .3], power: .7 } };
const fire = { amb: [.82, .77, .80], key: { dir: [-.7, -.1, .6], color: [1.18, .86, .58], power: .40 }, rim: { dir: [-.9, .1, 0], color: [1.4, .66, .24], power: .8 } };
const sun = { amb: [.88, .90, .95], key: { dir: [-.5, -.75, .55], color: [1.12, 1.04, .86], power: .36 }, rim: { dir: [-.7, -.7, 0], color: [1.25, 1.1, .7], power: .6 } };
const cloudy = { amb: [.95, .96, 1], key: { dir: [0, -.8, .6], color: [.95, .98, 1.02], power: .20 }, rim: { dir: [-.4, -.9, 0], color: [.9, 1, 1.05], power: .4 } };
const glow = (color, dir = [.8, -.3, 0]) => ({ amb: [.87, .87, .97], key: { dir: [-.4, -.7, .6], color: [.92, .92, 1.04], power: .28 }, rim: { dir, color, power: .8 } });
export const LIGHT = {
  'bg-meadow': lamps, 'bg-village': lamps, 'bg-pines': cloudy, 'bg-tavern': fire, 'bg-library': lamps, 'bg-cavern': glow([.7, .55, 1.35]), 'bg-peak': glow([1.45, .6, .25]), 'bg-citadel': sun, 'bg-sea': sun,
  'bg-bedroom': lamps, 'bg-beach': sun, 'bg-city': glow([1.1, .5, 1.3]), 'bg-frost': glow([.5, 1.1, 1.2], [0, -1, 0]), 'bg-sunken': glow([.4, 1.05, 1.25], [0, -1, 0]), 'bg-stars': glow([.85, .65, 1.35]), 'journey-garden': sun,
  hearth: fire, garden: moon, study: lamps, trophies: lamps, tower: moon,
};
