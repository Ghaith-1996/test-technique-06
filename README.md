# Technical test · Development internship

> **Target time: 2.5 to 3 hours, 4 hours max.** Use any language and tools you like.

## Context

A creative studio makes several rooms available to its teams: a meeting room, a photo studio, a large room for presentations… Today, bookings live in a shared spreadsheet, and double bookings happen all the time.

Your mission has two parts:

1. a small **API** that manages bookings and prevents conflicts;
2. a very simple **web page** to use it.

## In short

- **Any language and framework.** Pick what you know best.
- **Storage:** in memory is perfectly fine. A database (SQLite, PostgreSQL…) is a bonus.
- The API listens on port **3000**, or on the port set by the `PORT` environment variable.
- Rooms are loaded at startup from [`rooms.json`](rooms.json). No API is needed to create or edit rooms.
- **Start with the API**: it's the priority. If something is still missing after 4 hours, hand in what you have and explain in `SOLUTION.md` what's missing. A partial but clean solution beats a complete but sloppy one.

## Getting started

1. **Fork this repository** to your GitHub account, using the "Fork" button at the top right of [github.com/OZEX-ca/test-technique-06](https://github.com/OZEX-ca/test-technique-06).
2. **Clone your fork** and work in it: all your code goes in this repository.
3. **Commit as you go** and push to your fork.
4. When you're done, **send us the link to your fork** by replying to the email that brought you this test. No need to open a pull request.

---

## Part 1 · The API (about 1.5 hours)

### Conventions

| | |
|---|---|
| Format | JSON in and out |
| Date-time | `YYYY-MM-DDTHH:mm`, local time, no time zone. Example: `2031-03-12T09:30` |
| Date | `YYYY-MM-DD`. Example: `2031-03-12` |
| IDs | any format (string or number) |

Tip: in a web page, `<input type="date">` and `<input type="time">` produce exactly these formats (`2031-03-12` and `09:30`).

Every error has the same shape:

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "This time slot is already booked."
  }
}
```

| Status | `code` | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Invalid data |
| 404 | `NOT_FOUND` | The room or booking doesn't exist |
| 409 | `CONFLICT` | The time slot overlaps an existing booking |

The `message` is up to you: it should help a human understand the problem. Your web page will display it.

### Resources

**Room** (provided in `rooms.json`)

```json
{ "id": "atelier", "name": "L'Atelier", "capacity": 8 }
```

**Booking**

```json
{
  "id": "b7c1e0d2",
  "roomId": "atelier",
  "title": "Sprint 12 retro",
  "organizer": "Camille",
  "attendees": 5,
  "start": "2031-03-12T09:00",
  "end": "2031-03-12T10:30"
}
```

### Endpoints

| Method | Route | Success | Possible errors |
|---|---|---|---|
| `GET` | `/rooms` | `200`: the list of rooms | |
| `GET` | `/bookings?roomId=…&date=…` | `200`: the list of bookings | |
| `POST` | `/bookings` | `201`: the created booking, with its `id` | 400, 404, 409 |
| `DELETE` | `/bookings/:id` | `204` (empty body) | 404 |

- **`GET /bookings`**: two optional filters that can be combined, `roomId` (one room) and `date` (bookings that start on that day). Results are **sorted by start time**.
- **`POST /bookings`**: the body contains every booking field except `id`. The response returns the full booking, including its `id`.
- **`DELETE /bookings/:id`**: cancels the booking. It disappears from the lists and its time slot becomes free again.

### Rules

A booking is rejected with `400 VALIDATION_ERROR` if:

1. a field is missing: `roomId`, `title`, `organizer`, `attendees`, `start` and `end` are all required, and `title` and `organizer` can't be empty;
2. `attendees` isn't a whole number between 1 and the room's capacity;
3. `start` or `end` isn't in the right format, or `end` isn't after `start`;
4. it doesn't fit within a single day, between 08:00 and 18:00.

If the room doesn't exist: `404 NOT_FOUND`.

And the most important rule: **two bookings for the same room can't overlap** (`409 CONFLICT`). A booking that ends at 10:00 and another that starts at 10:00 don't overlap.

### Provided tests

The `acceptance/` folder contains tests that call your API over HTTP. They work whatever language you use: you only need Node.js 18 or later to run them.

```bash
# your API must be running
node --test acceptance/public.test.mjs

# if it listens on another address
BASE_URL=http://localhost:8080 node --test acceptance/public.test.mjs
```

They use random dates in the future, so you can rerun them without restarting your API.

⚠️ They do **not** cover every rule. We'll evaluate your work with a more complete suite, so write your own tests too.

---

## Part 2 · The interface (about 1 hour)

A single web page that lets you:

1. **pick a room and a date**;
2. **see that room's bookings** for that day, in order, with times, title and organizer;
3. **create a booking**: title, organizer, number of attendees, start time, end time;
4. **cancel a booking**;
5. **show the outcome clearly**: a confirmation when it works, and the API's error message when it fails (for example, a slot that's already taken).

The list updates after a booking is created or cancelled, without reloading the page.

- **Technology:** plain HTML, CSS and JavaScript are enough, and that's actually what we recommend. React, Vue, Svelte… are fine if you're comfortable with them.
- **Simplest option:** have your API serve the page (a static file at `/`). If you run the interface separately, remember to allow CORS on the API.
- **Design:** not expected. Clean and readable is perfect.
- No automated tests are expected for the interface.

---

## What to hand in

The link to **your fork**, containing:

1. **the code** for the API and the interface;
2. **your tests** for the API;
3. a **`SOLUTION.md`** file at the root that explains:
   - how to run the API, the interface and your tests;
   - your choices, and what's missing;
   - if you used AI tools: which ones, and what for.

You can write `SOLUTION.md` in English or French. Leave this README as is: it's the brief.

Your commit history helps us understand how you worked: commit as you go, with meaningful messages. One big commit at the end tells us much less.

## Bonus, if you have time left

None of this is expected.

- **Availability**: `GET /rooms/:id/availability?date=YYYY-MM-DD` returns the room's free time slots between 08:00 and 18:00, and the interface shows them. For example, with bookings from 09:00 to 10:30 and from 13:00 to 14:00:

  ```json
  {
    "roomId": "atelier",
    "date": "2031-03-12",
    "free": [
      { "start": "2031-03-12T08:00", "end": "2031-03-12T09:00" },
      { "start": "2031-03-12T10:30", "end": "2031-03-12T13:00" },
      { "start": "2031-03-12T14:00", "end": "2031-03-12T18:00" }
    ]
  }
  ```

  A fully booked day returns `"free": []`. If `date` is missing: 400. If the room doesn't exist: 404.
- **A database**, with a script that creates the schema.
- **A polished interface**: the day shown as a timeline, fields checked before sending…

## What we look at

1. **The API works**: the contract and the rules are respected.
2. **The interface is usable**: you can book and cancel without a second thought, and errors are clear.
3. **The code is clear**: it's easy to find your way around.
4. **The API is tested**, especially the edge cases.
5. **Your approach is easy to follow**: your commit history and your explanations in `SOLUTION.md`.

We'll evaluate your work from your repository. If we have questions, we'll ask you by email.

## AI tools

They're allowed: they're a tool like any other. But the code you hand in must be yours, and you should be able to explain every part of it. Tell us in `SOLUTION.md` how you used them.

## Questions?

Just reply to the email that brought you this test. If something seems ambiguous, you can also make a reasonable choice and explain it in `SOLUTION.md`.

Happy coding!
