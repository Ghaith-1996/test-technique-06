// Tests d'acceptation PUBLICS : ils vérifient le contrat de base de l'API.
// Ils ne couvrent PAS toutes les règles de l'énoncé ; la suite utilisée pour
// l'évaluation est plus complète. Écrivez aussi vos propres tests !
//
// Lancer (votre API doit être démarrée) :
//   node --test acceptance/public.test.mjs
//   BASE_URL=http://localhost:8080 node --test acceptance/public.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { api, booking, calendar, expectError, expectStatus } from './helpers.mjs';

const { at, day, fresh } = calendar(0);
const post = (input) => api('POST', '/bookings', input);
const list = (roomId, d) => api('GET', `/bookings?roomId=${roomId}&date=${day(d)}`);

test('GET /rooms liste les salles de rooms.json', async () => {
  const res = await api('GET', '/rooms');
  expectStatus(res, 200);
  assert.ok(Array.isArray(res.body), 'la réponse doit être un tableau');
  assert.equal(res.body.length, 4);
  const atelier = res.body.find((room) => room.id === 'atelier');
  assert.ok(atelier, 'la salle « atelier » doit être présente');
  assert.equal(atelier.name, "L'Atelier");
  assert.equal(atelier.capacity, 8);
});

test('POST /bookings crée une réservation (201)', async () => {
  const d = fresh();
  const input = booking({ start: at(d, '09:00'), end: at(d, '10:30') });
  const res = await post(input);
  expectStatus(res, 201);
  assert.ok(res.body?.id !== undefined && res.body.id !== null && res.body.id !== '', 'la réservation doit avoir un id');
  for (const field of Object.keys(input)) {
    assert.deepEqual(res.body[field], input[field], `le champ « ${field} » doit être renvoyé tel quel`);
  }
});

test('POST /bookings sans titre → 400 VALIDATION_ERROR', async () => {
  const d = fresh();
  const { title, ...input } = booking({ start: at(d, '09:00'), end: at(d, '10:00') });
  expectError(await post(input), 400, 'VALIDATION_ERROR');
});

test('POST /bookings avec end avant start → 400 VALIDATION_ERROR', async () => {
  const d = fresh();
  expectError(await post(booking({ start: at(d, '11:00'), end: at(d, '10:00') })), 400, 'VALIDATION_ERROR');
});

test('POST /bookings sur une salle inconnue → 404 NOT_FOUND', async () => {
  const d = fresh();
  expectError(await post(booking({ roomId: 'cave', start: at(d, '09:00'), end: at(d, '10:00') })), 404, 'NOT_FOUND');
});

test('deux réservations qui se chevauchent dans la même salle → 409 CONFLICT', async () => {
  const d = fresh();
  expectStatus(await post(booking({ start: at(d, '09:00'), end: at(d, '10:30') })), 201);
  expectError(await post(booking({ start: at(d, '10:00'), end: at(d, '11:00') })), 409, 'CONFLICT');
});

test('des réservations bout à bout (fin = début) sont acceptées', async () => {
  const d = fresh();
  expectStatus(await post(booking({ start: at(d, '09:00'), end: at(d, '10:00') })), 201);
  expectStatus(await post(booking({ start: at(d, '10:00'), end: at(d, '11:00') })), 201);
  expectStatus(await post(booking({ start: at(d, '08:00'), end: at(d, '09:00') })), 201);
});

test('le même créneau dans deux salles différentes est accepté', async () => {
  const d = fresh();
  expectStatus(await post(booking({ roomId: 'atelier', start: at(d, '09:00'), end: at(d, '10:00') })), 201);
  expectStatus(await post(booking({ roomId: 'bocal', start: at(d, '09:00'), end: at(d, '10:00') })), 201);
});

test('GET /bookings?roomId=&date= : seulement cette salle ce jour-là, triées par début', async () => {
  const d = fresh();
  const other = fresh();
  expectStatus(await post(booking({ roomId: 'atelier', start: at(d, '14:00'), end: at(d, '15:00') })), 201);
  expectStatus(await post(booking({ roomId: 'atelier', start: at(d, '09:00'), end: at(d, '10:00') })), 201);
  expectStatus(await post(booking({ roomId: 'bocal', start: at(d, '09:00'), end: at(d, '10:00') })), 201);
  expectStatus(await post(booking({ roomId: 'atelier', start: at(other, '09:00'), end: at(other, '10:00') })), 201);

  const res = await list('atelier', d);
  expectStatus(res, 200);
  assert.ok(Array.isArray(res.body), 'la réponse doit être un tableau');
  assert.deepEqual(
    res.body.map((b) => [b.roomId, b.start]),
    [
      ['atelier', at(d, '09:00')],
      ['atelier', at(d, '14:00')],
    ],
  );
});

test('DELETE /bookings/:id → 204, puis la réservation disparaît de la liste', async () => {
  const d = fresh();
  const created = await post(booking({ start: at(d, '09:00'), end: at(d, '10:00') }));
  expectStatus(created, 201);
  expectStatus(await api('DELETE', `/bookings/${created.body.id}`), 204);
  const res = await list('atelier', d);
  expectStatus(res, 200);
  assert.deepEqual(res.body, []);
});
