# assignment-2

Event & Ticket Booking Platform backend built with Node.js, TypeScript (strict), Express 5, PostgreSQL (raw `pg` Pool, parameterized SQL), bcrypt, JWT and Zod.

- **Live Deployment:** `https://eventhiveapi.vercel.app/`
- **Interview Video:** `https://drive.google.com/drive/folders/1QSbagNgiseJTd-OmxGvWAAf2eJqCzUSQ?usp=sharing`

## Tech Stack

| Technology | Usage |
| :--- | :--- |
| Node.js 22/24 | Runtime |
| TypeScript | Strict mode |
| Express 5 | Modular, layered architecture (route → controller → service) |
| PostgreSQL + `pg` | Raw parameterized SQL, no ORM |
| bcrypt | Password hashing (12 salt rounds) |
| jsonwebtoken | JWT auth (`{ id, role }` payload) |
| Zod | Request validation middleware |

## Project Structure

```text
├── README.md
├── package.json
├── tsconfig.json
├── .env.example
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middleware/
    │   ├── auth.middleware.ts
    │   ├── error.middleware.ts
    │   ├── logger.middleware.ts
    │   └── validate.middleware.ts
    ├── types/
    │   ├── express.d.ts
    │   └── index.ts
    ├── utils/
    │   ├── AppError.ts
    │   └── sendResponse.ts
    └── modules/
        ├── auth/
        │   ├── auth.controller.ts
        │   ├── auth.interface.ts
        │   ├── auth.route.ts
        │   ├── auth.service.ts
        │   └── auth.validation.ts
        ├── event/
        │   ├── event.controller.ts
        │   ├── event.interface.ts
        │   ├── event.route.ts
        │   ├── event.service.ts
        │   └── event.validation.ts
        └── booking/
            ├── booking.controller.ts
            ├── booking.interface.ts
            ├── booking.route.ts
            ├── booking.service.ts
            └── booking.validation.ts
```

## Setup

```bash
npm install
cp .env.example .env
```

Fill in your `.env` values before starting the server.

```bash
npm run dev
```

Tables (`users`, `events`, `bookings`) are created automatically on startup with `CHECK`, `UNIQUE`, `NOT NULL` and foreign key constraints.

### Environment Variables

```env
PORT=
DATABASE_URL=
JWT_SECRET=
JWT_EXPIRES_IN=
```

### Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | Start with hot reload (`tsx watch`) |
| `npm run build` | Type-check and compile to `dist` |
| `npm start` | Run the compiled server (`node dist/server.js`) |

## Authentication

Protected endpoints accept `Authorization: Bearer <JWT_TOKEN>` or `Authorization: <JWT_TOKEN>`.

- Missing / malformed / expired / invalid token → `401`
- Valid token, wrong role → `403`

## API Endpoints

| # | Method | Endpoint | Access |
| :--- | :--- | :--- | :--- |
| 1 | `POST` | `/api/v1/auth/signup` | Public |
| 2 | `POST` | `/api/v1/auth/login` | Public |
| 3 | `POST` | `/api/v1/events` | `organizer` |
| 4 | `GET` | `/api/v1/events?search=` | Public |
| 5 | `GET` | `/api/v1/events/:id` | Public |
| 6 | `PATCH` | `/api/v1/events/:id` | Owner organizer |
| 7 | `DELETE` | `/api/v1/events/:id` | Owner organizer |
| 8 | `POST` | `/api/v1/bookings` | `attendee`, `organizer` |
| 9 | `GET` | `/api/v1/bookings` | Authenticated user |
| 10 | `PATCH` | `/api/v1/bookings/:id/cancel` | Booking owner |

### 1. Signup — `POST /api/v1/auth/signup`

```json
{ "name": "Sarah Connor", "email": "sarah@eventhive.com", "password": "securePassword123", "role": "organizer" }
```

`role` is optional (`attendee` default). Responses: `201` · `400` validation · `409` email already registered.

### 2. Login — `POST /api/v1/auth/login`

```json
{ "email": "sarah@eventhive.com", "password": "securePassword123" }
```

Returns `{ token, user: { id, name, email, role } }`. Responses: `200` · `400` · `401` invalid email or password.

### 3. Create Event — `POST /api/v1/events`

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

`organizer_id` comes from the token; `available_seats = total_seats`. Responses: `201` · `400` · `401` · `403`.

### 4. Get All Events — `GET /api/v1/events?search=TypeScript`

Optional `search` does a case-insensitive match on `title` or `description`. Ordered newest first. Responses: `200` (empty list returns `[]`).

### 5. Get Single Event — `GET /api/v1/events/:id`

Includes a nested `organizer` object `{ id, name, email }`. Responses: `200` · `400` invalid id · `404`.

### 6. Update Event — `PATCH /api/v1/events/:id`

Any of `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one). When `total_seats` changes, `available_seats = total_seats - confirmed tickets sold`; a negative result is rejected. Responses: `200` · `400` · `401` · `403` · `404`.

### 7. Delete Event — `DELETE /api/v1/events/:id`

Blocked with `400` when the event has confirmed bookings; cancelled bookings are cascade-deleted. Responses: `200` (`data: null`) · `400` · `401` · `403` · `404`.

### 8. Book Tickets — `POST /api/v1/bookings`

```json
{ "event_id": 1, "tickets_booked": 2 }
```

Rules: event must exist (`404`), organizer cannot book own event (`403`), event must not have passed (`400`), enough seats must be available (`400`). `total_price = price * tickets_booked`. Runs in a transaction with row locking. Responses: `201` · `400` · `401` · `403` · `404`.

### 9. My Bookings — `GET /api/v1/bookings`

Returns the caller's bookings, newest first, each with a nested `event { id, title, date, location }`. Responses: `200` · `401`.

### 10. Cancel Booking — `PATCH /api/v1/bookings/:id/cancel`

Rules: booking must exist (`404`) and belong to caller (`403`), must not already be cancelled (`409`), event must not have passed (`400`). Seats are returned to the event. Responses: `200` · `400` · `401` · `403` · `404` · `409`.

## Response Format

```json
{ "success": true, "message": "Operation description", "data": {} }
```

```json
{ "success": false, "message": "Validation Error", "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }] }
```

## Deployment

Deploy to Render, Railway or Vercel with a PostgreSQL database on NeonDB, Supabase or Aiven. Set the environment variables above on the hosting platform.

- **Render / Railway:** Build command `npm install && npm run build`, start command `npm start`.

Requires Node.js 22.x or 24.x (LTS).
