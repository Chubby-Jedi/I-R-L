// All resets use the player's local clock.
const pad = n => String(n).padStart(2, '0');
export const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const weekStart = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7); };
export const weekKey = t => dayKey(weekStart(t));
// Months, seasons and years are read off a day key, so an entry never has to store them.
export const monthOf = day => day.slice(0, -3);
export const seasonOf = day => { const m = monthOf(day); return m.slice(0, -2) + 'q' + Math.ceil(Number(m.slice(-2)) / 3); };
export const yearOf = day => day.slice(0, -6);
export const daysBetween = (a, b) => Math.round((Date.parse(b + 'T12:00Z') - Date.parse(a + 'T12:00Z')) / 864e5);
export const weekDays = t => { const s = weekStart(t); return [0, 1, 2, 3, 4, 5, 6].map(i => new Date(s.getFullYear(), s.getMonth(), s.getDate() + i)); };
export const clock = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
export const duration = ms => { const m = Math.max(1, Math.ceil(ms / 60000)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
