import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { BookingError, createBookingStore } from './bookings.mjs';

const errorStatus = {
  VALIDATION_ERROR: 400,
  NOT_FOUND: 404,
  CONFLICT: 409,
};

const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/styles.css', ['styles.css', 'text/css']],
]);

function sendJson(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(body));
}

async function readJson(request) {
  request.setEncoding('utf8');
  let body = '';
  for await (const chunk of request) body += chunk;

  try {
    return JSON.parse(body);
  } catch {
    throw new BookingError('VALIDATION_ERROR', 'Envoyez un corps JSON valide.');
  }
}

export function createBookingServer() {
  const rooms = JSON.parse(readFileSync(new URL('./rooms.json', import.meta.url), 'utf8'));
  const bookings = createBookingStore(rooms);

  return createServer(async (request, response) => {
    try {
      const { pathname, searchParams } = new URL(request.url, 'http://localhost');
      const asset = assets.get(pathname);
      if (request.method === 'GET' && asset) {
        const [file, contentType] = asset;
        const content = await readFile(new URL(`./public/${file}`, import.meta.url));
        response.writeHead(200, { 'Content-Type': `${contentType}; charset=utf-8` });
        return response.end(content);
      }
      if (request.method === 'GET' && pathname === '/rooms') {
        return sendJson(response, 200, rooms);
      }
      if (request.method === 'GET' && pathname === '/bookings') {
        const roomId = searchParams.get('roomId');
        const date = searchParams.get('date');
        return sendJson(response, 200, bookings.list({ roomId, date }));
      }
      if (request.method === 'POST' && pathname === '/bookings') {
        const input = await readJson(request);
        return sendJson(response, 201, bookings.create(input));
      }
      const bookingPath = /^\/bookings\/([^/]+)$/.exec(pathname);
      if (request.method === 'DELETE' && bookingPath) {
        bookings.cancel(bookingPath[1]);
        response.writeHead(204);
        return response.end();
      }
      throw new BookingError('NOT_FOUND', 'Cette adresse n’existe pas.');
    } catch (error) {
      if (error instanceof BookingError) {
        const { code, message } = error;
        return sendJson(response, errorStatus[code], { error: { code, message } });
      }
      console.error(error);
      sendJson(response, 500, { error: { code: 'INTERNAL_ERROR', message: 'Une erreur est survenue.' } });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 3000);
  const server = createBookingServer();
  server.listen(port, () => console.log(`Réservations : http://localhost:${server.address().port}`));
}
