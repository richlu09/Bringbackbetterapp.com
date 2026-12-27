export type CommunityEvent = {id: string; name: string; date: string; venue: string; description: string; sourceUrl?: string};
export type SavedEvent = CommunityEvent & { reminderId?: string; reminderAt?: string; personal?: boolean };
export function localDay(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}
export function isValidDay(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day+'T00:00:00Z');
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0,10) === day;
}
export function readableDate(day: string) {
  return new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(day+'T00:00:00Z'));
}
export function normalizeEvents(payload: unknown, now = new Date()): CommunityEvent[] {
  if (!payload || typeof payload !== 'object' || !('events' in payload) || !Array.isArray(payload.events)) throw new Error('The calendar returned an unexpected response.');
  return payload.events.filter((event):event is CommunityEvent => !!event && typeof event.id==='string' && typeof event.name==='string' && typeof event.date==='string' && isValidDay(event.date) && typeof event.venue==='string' && typeof event.description==='string').filter(e=>e.date>=localDay(now)).sort((a,b)=>a.date.localeCompare(b.date));
}
export function combineCalendars(community: unknown, curated: unknown, now = new Date()): CommunityEvent[] {
  const submissions=normalizeEvents(community,now).map(({sourceUrl,...event})=>event);
  const independent=normalizeEvents(curated,now).filter(e=>e.id.startsWith('curated-')&&typeof e.sourceUrl==='string'&&/^https:\/\//.test(e.sourceUrl));
  return [...new Map([...independent,...submissions].map(e=>[e.id,e])).values()].sort((a,b)=>a.date.localeCompare(b.date));
}
export function reminderDate(day: string, previousDay: boolean, now = new Date()) {
  if (!isValidDay(day)) return null;
  const [year,month,date] = day.split('-').map(Number);
  const time = new Date(year, month-1, date-(previousDay?1:0), 9, 0, 0, 0);
  return time>now ? time : null;
}
export function makePersonal(name: string, day: string, venue: string, details: string): SavedEvent {
  if (!name.trim() || name.length>100 || !venue.trim() || venue.length>150 || details.length>800 || !isValidDay(day) || day<localDay()) throw new Error('Enter an event name, upcoming date and public venue.');
  return {id:'personal-'+Date.now()+'-'+Math.random().toString(36).slice(2),name:name.trim(),date:day,venue:venue.trim(),description:details.trim(),personal:true};
}
