export const website = 'https://bringbackbetterapp.com';
export const calendar = website + '/api/community-events';

export function parseEventDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day, 9);
  return date.getFullYear() === year && date.getMonth() === month - 1 &&
    date.getDate() === day ? date : null;
}

export function upcomingEvents(data, now = new Date()) {
  if (!Array.isArray(data?.events)) throw new Error('The calendar response was invalid.');
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return data.events.filter(event => {
    const date = parseEventDate(event?.date);
    return date && date >= today && ['id', 'name', 'venue', 'description']
      .every(field => typeof event[field] === 'string');
  }).sort((a, b) => a.date.localeCompare(b.date));
}

export function reminderDate(event, now = new Date()) {
  const date = parseEventDate(event.date);
  return date && date > now ? date : null;
}
