// Helpers for the acceptance tests. No dependencies: Node.js 18+ is all you need.
import assert from 'node:assert/strict';

export const BASE_URL = (process.env.BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/** Calls the API and returns { status, body (parsed JSON or undefined), text }. */
export async function api(method, path, body) {
  const init = { method, headers: {} };
  if (body !== undefined) {
    init.headers['content-type'] = 'application/json';
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(BASE_URL + path, init);
  } catch (err) {
    throw new Error(`Can't reach the API at ${BASE_URL}. Is it running? (${err.cause?.code ?? err.message})`);
  }
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = undefined;
  }
  return { status: res.status, body: json, text };
}

const DAY_MS = 86_400_000;
const ORIGIN = Date.UTC(2030, 0, 1);

/**
 * Each run picks a random 50-day range between 2030 and 2087, so you can rerun
 * the tests without resetting your data. `lane` keeps test files that run in
 * parallel from ever using the same days.
 */
export function calendar(lane = 0) {
  const slot = Math.floor(Math.random() * 140);
  const base = ORIGIN + (slot * 3 + lane) * 50 * DAY_MS;
  let next = 0;
  const day = (n) => new Date(base + n * DAY_MS).toISOString().slice(0, 10);
  const at = (n, hhmm) => `${day(n)}T${hhmm}`;
  /** Returns a day this test file hasn't used yet. */
  const fresh = () => {
    if (next >= 50) throw new Error('No free days left in this test range.');
    return next++;
  };
  return { day, at, fresh };
}

let counter = 0;

/** A valid booking body; pass `start` and `end` yourself. */
export function booking(fields = {}) {
  counter += 1;
  return {
    roomId: 'atelier',
    title: `Test meeting ${counter}`,
    organizer: 'Camille',
    attendees: 4,
    ...fields,
  };
}

export function expectStatus(res, status) {
  assert.equal(res.status, status, `expected HTTP status ${status}, got ${res.status}. Body: ${res.text}`);
}

export function expectError(res, status, code) {
  expectStatus(res, status);
  assert.equal(res.body?.error?.code, code, `expected error.code "${code}". Body: ${res.text}`);
}

/** Keeps only start and end of each free slot (extra fields are fine). */
export function freeSlots(res) {
  assert.ok(Array.isArray(res.body?.free), `"free" must be an array. Body: ${res.text}`);
  return res.body.free.map(({ start, end }) => ({ start, end }));
}
