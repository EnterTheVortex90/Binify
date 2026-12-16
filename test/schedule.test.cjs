const test = require('node:test');
const assert = require('node:assert/strict');
const { bins, schedule: rawSchedule } = require('../schedule-data.js');
const { dayLabel, getUpcomingCollections, nextRefreshTime } = require('../app-logic.js');

const schedule = rawSchedule.map(collection => ({ ...collection, date: new Date(`${collection.date}T00:00:00`) }));

test('the supplied schedule is ordered, unique, and uses known bin types', () => {
  const dates = schedule.map(collection => collection.date.getTime());
  assert.deepEqual(dates, [...dates].sort((a, b) => a - b));
  assert.equal(new Set(dates).size, dates.length);
  for (const collection of schedule) {
    assert.ok(collection.types.length > 0);
    for (const type of collection.types) assert.ok(bins[type], `Unknown bin type: ${type}`);
  }
});

test('today remains next before noon and rolls over at noon', () => {
  const beforeNoon = getUpcomingCollections(schedule, new Date(2026, 8, 23, 11, 59));
  const atNoon = getUpcomingCollections(schedule, new Date(2026, 8, 23, 12, 0));
  assert.equal(beforeNoon[0].date.getTime(), new Date(2026, 8, 23).getTime());
  assert.equal(atNoon[0].date.getTime(), new Date(2026, 8, 30).getTime());
});

test('the final supplied collection disappears at noon without inventing another date', () => {
  const beforeNoon = getUpcomingCollections(schedule, new Date(2027, 7, 25, 11, 59));
  const atNoon = getUpcomingCollections(schedule, new Date(2027, 7, 25, 12, 0));
  assert.equal(beforeNoon.length, 1);
  assert.equal(beforeNoon[0].date.getTime(), new Date(2027, 7, 25).getTime());
  assert.deepEqual(atNoon, []);
});

test('tomorrow wording changes at 18:00', () => {
  assert.equal(dayLabel(1, 17), 'Collection tomorrow');
  assert.equal(dayLabel(1, 18), 'Put your bins out tonight');
});

test('the next screen refresh covers 18:00, midnight, and noon', () => {
  assert.equal(nextRefreshTime(new Date(2026, 8, 22, 17, 59)).getTime(), new Date(2026, 8, 22, 18, 0, 2).getTime());
  assert.equal(nextRefreshTime(new Date(2026, 8, 22, 18, 1)).getTime(), new Date(2026, 8, 23, 0, 0, 2).getTime());
  assert.equal(nextRefreshTime(new Date(2026, 8, 23, 8, 0)).getTime(), new Date(2026, 8, 23, 12, 0, 2).getTime());
});

test('Christmas bank holiday revisions keep original and revised dates', () => {
  const byDate = Object.fromEntries(rawSchedule.map(c=>[c.date,c]));
  assert.deepEqual(byDate['2026-12-23'].types, ['food','garden','general']);
  assert.equal(byDate['2026-12-30'], undefined);
  assert.equal(byDate['2026-12-31'].originalDate, '2026-12-30');
  assert.deepEqual(byDate['2026-12-31'].types, ['food','recycling']);
  assert.equal(byDate['2027-01-06'], undefined);
  assert.equal(byDate['2027-01-07'].originalDate, '2027-01-06');
  assert.deepEqual(byDate['2027-01-07'].types, ['food','general']);
  assert.match(byDate['2027-01-07'].note, /Garden waste: no service/);
  assert.deepEqual(byDate['2027-01-13'].types, ['food','glass','recycling']);
  assert.deepEqual(byDate['2027-01-20'].types, ['food','garden','general']);
});
