import test from 'node:test';
import assert from 'node:assert/strict';
import { parseEventDate, upcomingEvents, reminderDate } from './events.mjs';

test('calendar drops expired and malformed entries and orders upcoming events', () => {
  const now = new Date(2026, 11, 5, 15);
  const event = { id: 'one', name: 'Concert', venue: 'Park', description: 'Music' };
  const dates = ['2026-12-10', '2026-12-05', '2026-12-04', '2026-02-31'];
  const events = dates.map((date, i) => ({ ...event, id: String(i), date }));
  assert.deepEqual(upcomingEvents({ events }, now).map(e => e.date), ['2026-12-05', '2026-12-10']);
  assert.throws(() => upcomingEvents({}), /invalid/);
});

test('reminder is 9 a.m. on the local event date and rejects past times', () => {
  const event = { date: '2026-12-05' };
  assert.deepEqual(reminderDate(event, new Date(2026, 11, 5, 8)), new Date(2026, 11, 5, 9));
  assert.equal(reminderDate(event, new Date(2026, 11, 5, 10)), null);
  assert.equal(parseEventDate('2026-02-29'), null);
});
