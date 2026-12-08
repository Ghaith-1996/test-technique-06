const filters = document.querySelector('#filters');
const room = document.querySelector('#room');
const date = document.querySelector('#date');
const capacity = document.querySelector('#capacity');
const agendaState = document.querySelector('#agenda-state');
const list = document.querySelector('#bookings');
const form = document.querySelector('#booking-form');
const fields = document.querySelector('#booking-fields');
const attendees = document.querySelector('#attendees');
const createFeedback = document.querySelector('#create-feedback');
const cancelFeedback = document.querySelector('#cancel-feedback');

let rooms = [];
let pendingList;
let saving = false;

const today = new Date();
const month = String(today.getMonth() + 1).padStart(2, '0');
const day = String(today.getDate()).padStart(2, '0');
date.value = `${today.getFullYear()}-${month}-${day}`;

function updateControls() {
  filters.disabled = saving || rooms.length === 0;
  fields.disabled = filters.disabled || !date.value;
  for (const button of list.querySelectorAll('button')) button.disabled = saving;
}

function showMessage(element, message = '', kind = '') {
  element.dataset.kind = kind;
  element.textContent = message;
}

async function request(path, options) {
  let response;
  try {
    response = await fetch(path, options);
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Le serveur est inaccessible. Réessayez dans un instant.');
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error?.message ?? 'La demande a échoué.');
  }
  if (response.status !== 204) return response.json();
}

function renderBooking(booking) {
  const item = document.createElement('li');
  item.className = 'booking';

  const time = document.createElement('p');
  time.className = 'booking-time';
  time.textContent = `${booking.start.slice(11)} – ${booking.end.slice(11)}`;

  const details = document.createElement('div');
  const title = document.createElement('p');
  title.className = 'booking-title';
  title.textContent = booking.title;
  const organizer = document.createElement('p');
  organizer.className = 'booking-meta';
  organizer.textContent = booking.organizer;
  details.append(title, organizer);

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'secondary';
  cancel.textContent = 'Annuler';
  cancel.setAttribute('aria-label', `Annuler la réservation ${booking.title}`);
  cancel.addEventListener('click', () => {
    changeBooking(cancelFeedback, 'Réservation annulée.', () => {
      return request(`/bookings/${encodeURIComponent(booking.id)}`, { method: 'DELETE' });
    });
  });

  item.append(time, details, cancel);
  return item;
}

async function refreshBookings() {
  pendingList?.abort();
  list.replaceChildren();
  if (!date.value) {
    showMessage(agendaState, 'Choisissez une date pour afficher les réservations.');
    return;
  }

  const controller = new AbortController();
  pendingList = controller;
  const query = new URLSearchParams({ roomId: room.value, date: date.value });
  showMessage(agendaState, 'Chargement du planning…');

  try {
    const bookings = await request(`/bookings?${query}`, { signal: controller.signal });
    if (controller.signal.aborted) return;
    list.replaceChildren(...bookings.map(renderBooking));
    showMessage(agendaState, bookings.length ? '' : 'Aucune réservation pour cette salle à cette date.');
    updateControls();
  } catch (error) {
    if (!controller.signal.aborted) showMessage(agendaState, error.message, 'error');
  }
}

function changeSelection() {
  const selected = rooms.find(({ id }) => id === room.value);
  attendees.max = selected.capacity;
  capacity.textContent = `Capacité : ${selected.capacity} personnes`;
  showMessage(createFeedback);
  showMessage(cancelFeedback);
  updateControls();
  refreshBookings();
}

async function changeBooking(feedback, confirmation, send) {
  if (saving) return;
  saving = true;
  updateControls();
  showMessage(createFeedback);
  showMessage(cancelFeedback);

  try {
    await send();
    showMessage(feedback, confirmation, 'success');
    await refreshBookings();
  } catch (error) {
    showMessage(feedback, error.message, 'error');
  } finally {
    saving = false;
    updateControls();
  }
}

room.addEventListener('change', changeSelection);
date.addEventListener('change', changeSelection);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (fields.disabled) return;
  const values = new FormData(form);
  const booking = {
    roomId: room.value,
    title: values.get('title').trim(),
    organizer: values.get('organizer').trim(),
    attendees: Number(values.get('attendees')),
    start: `${date.value}T${values.get('start')}`,
    end: `${date.value}T${values.get('end')}`,
  };

  changeBooking(createFeedback, 'Réservation créée.', async () => {
    await request('/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(booking),
    });
    form.reset();
  });
});

async function initialize() {
  try {
    rooms = await request('/rooms');
    if (rooms.length === 0) {
      showMessage(agendaState, 'Aucune salle n’est configurée.');
      room.replaceChildren(new Option('Aucune salle', ''));
      return;
    }
    room.replaceChildren(...rooms.map(({ name, id }) => new Option(name, id)));
    changeSelection();
  } catch (error) {
    room.replaceChildren(new Option('Salles indisponibles', ''));
    showMessage(agendaState, error.message, 'error');
  }
}

initialize();
