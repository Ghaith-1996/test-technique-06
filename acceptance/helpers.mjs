// Utilitaires des tests d'acceptation. Aucune dépendance : Node.js 18+ suffit.
import assert from 'node:assert/strict';

export const BASE_URL = (process.env.BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/** Appelle l'API et renvoie { status, body (JSON ou undefined), text }. */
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
    throw new Error(
      `Impossible de joindre l'API sur ${BASE_URL}. Est-elle démarrée ? (${err.cause?.code ?? err.message})`,
    );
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
 * Chaque exécution tire au hasard une plage de 50 jours entre 2030 et 2087 :
 * on peut relancer les tests sans vider la base. `lane` sépare les fichiers
 * de tests qui tournent en parallèle pour qu'ils n'utilisent jamais les mêmes jours.
 */
export function calendar(lane = 0) {
  const slot = Math.floor(Math.random() * 140);
  const base = ORIGIN + (slot * 3 + lane) * 50 * DAY_MS;
  let next = 0;
  const day = (n) => new Date(base + n * DAY_MS).toISOString().slice(0, 10);
  const at = (n, hhmm) => `${day(n)}T${hhmm}`;
  /** Renvoie un jour encore jamais utilisé par ce fichier de tests. */
  const fresh = () => {
    if (next >= 50) throw new Error('Plus de jours libres dans cette plage de test.');
    return next++;
  };
  return { day, at, fresh };
}

let counter = 0;

/** Un corps de réservation valide ; `start` et `end` sont à fournir. */
export function booking(fields = {}) {
  counter += 1;
  return {
    roomId: 'atelier',
    title: `Réunion de test ${counter}`,
    organizer: 'Camille',
    attendees: 4,
    ...fields,
  };
}

export function expectStatus(res, status) {
  assert.equal(res.status, status, `statut HTTP attendu : ${status}, reçu : ${res.status}. Corps : ${res.text}`);
}

export function expectError(res, status, code) {
  expectStatus(res, status);
  assert.equal(res.body?.error?.code, code, `error.code attendu : « ${code} ». Corps reçu : ${res.text}`);
}

/** Garde seulement start et end de chaque plage libre (les champs en plus sont tolérés). */
export function freeSlots(res) {
  assert.ok(Array.isArray(res.body?.free), `« free » doit être un tableau. Corps reçu : ${res.text}`);
  return res.body.free.map(({ start, end }) => ({ start, end }));
}
