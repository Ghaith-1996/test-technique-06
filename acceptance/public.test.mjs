// PUBLIC acceptance tests: they check the basic API contract.
// They do NOT cover every rule in the brief; the suite we use for evaluation
// is more complete. Write your own tests too!
//
// Run (your API must be running):
//   node --test acceptance/public.test.mjs
//   BASE_URL=http://localhost:8080 node --test acceptance/public.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { api, booking, calendar, expectError, expectStatus } from './helpers.mjs';

const { at, day, fresh } = calendar(0);
const post = (input) => api('POST', '/bookings', input);
const list = (roomId, d) => api('GET', `/bookings?roomId=${roomId}&date=${day(d)}`);

test('GET /rooms lists the rooms from rooms.json', async () => {
  const res = await api('GET', '/rooms');
  expectStatus(res, 200);
  assert.ok(Array.isArray(res.body), 'the response must be an array');
  assert.equal(res.body.length, 4);
  const atelier = res.body.find((room) => room.id === 'atelier');
  assert.ok(atelier, 'the "atelier" room must be listed');
  assert.equal(atelier.name, "L'Atelier");
  assert.equal(atelier.capacity, 8);
});

test('POST /bookings creates a booking (201)', async () => {
  const d = fresh();
  const input = booking({ start: at(d, '09:00'), end: at(d, '10:30') });
  const res = await post(input);
  expectStatus(res, 201);
  assert.ok(res.body?.id !== undefined && res.body.id !== null && res.body.id !== '', 'the booking must have an id');
  for (const field of Object.keys(input)) {
    assert.deepEqual(res.body[field], input[field], `the "${field}" field must be returned unchanged`);
  }
});

test('POST /bookings without a title → 400 VALIDATION_ERROR', async () => {
  const d = fresh();
  const { title, ...input } = booking({ start: at(d, '09:00'), end: at(d, '10:00') });
  expectError(await post(input), 400, 'VALIDATION_ERROR');
});

test('POST /bookings with end before start → 400 VALIDATION_ERROR', async () => {
  const d = fresh();
  expectError(await post(booking({ start: at(d, '11:00'), end: at(d, '10:00') })), 400, 'VALIDATION_ERROR');
});

test('POST /bookings for an unknown room → 404 NOT_FOUND', async () => {
  const d = fresh();
  expectError(await post(booking({ roomId: 'cave', start: at(d, '09:00'), end: at(d, '10:00') })), 404, 'NOT_FOUND');
});

test('two overlapping bookings in the same room → 409 CONFLICT', async () => {
  const d = fresh();
  expectStatus(await post(booking({ start: at(d, '09:00'), end: at(d, '10:30') })), 201);
  expectError(await post(booking({ start: at(d, '10:00'), end: at(d, '11:00') })), 409, 'CONFLICT');
});

test('back-to-back bookings (end = start) are accepted', async () => {
  const d = fresh();
  expectStatus(await post(booking({ start: at(d, '09:00'), end: at(d, '10:00') })), 201);
  expectStatus(await post(booking({ start: at(d, '10:00'), end: at(d, '11:00') })), 201);
  expectStatus(await post(booking({ start: at(d, '08:00'), end: at(d, '09:00') })), 201);
});

test('the same time slot in two different rooms is accepted', async () => {
  const d = fresh();
  expectStatus(await post(booking({ roomId: 'atelier', start: at(d, '09:00'), end: at(d, '10:00') })), 201);
  expectStatus(await post(booking({ roomId: 'bocal', start: at(d, '09:00'), end: at(d, '10:00') })), 201);
});

test('GET /bookings?roomId=&date= returns only that room on that day, sorted by start', async () => {
  const d = fresh();
  const other = fresh();
  expectStatus(await post(booking({ roomId: 'atelier', start: at(d, '14:00'), end: at(d, '15:00') })), 201);
  expectStatus(await post(booking({ roomId: 'atelier', start: at(d, '09:00'), end: at(d, '10:00') })), 201);
  expectStatus(await post(booking({ roomId: 'bocal', start: at(d, '09:00'), end: at(d, '10:00') })), 201);
  expectStatus(await post(booking({ roomId: 'atelier', start: at(other, '09:00'), end: at(other, '10:00') })), 201);

  const res = await list('atelier', d);
  expectStatus(res, 200);
  assert.ok(Array.isArray(res.body), 'the response must be an array');
  assert.deepEqual(
    res.body.map((b) => [b.roomId, b.start]),
    [
      ['atelier', at(d, '09:00')],
      ['atelier', at(d, '14:00')],
    ],
  );
});

test('DELETE /bookings/:id → 204, then the booking is gone from the list', async () => {
  const d = fresh();
  const created = await post(booking({ start: at(d, '09:00'), end: at(d, '10:00') }));
  expectStatus(created, 201);
  expectStatus(await api('DELETE', `/bookings/${created.body.id}`), 204);
  const res = await list('atelier', d);
  expectStatus(res, 200);
  assert.deepEqual(res.body, []);
});
