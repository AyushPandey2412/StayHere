# StayHere database and CRUD handoff

Use this document when asking another developer or coding assistant to implement the API. The authoritative schema is [`backend/sql/schema.sql`](backend/sql/schema.sql). This describes the **current** repository and local database, not completed features.

## Project shape

- Frontend: Next.js App Router, TypeScript, Axios, TanStack Query. Runs on `http://localhost:3000`.
- Backend: Fastify CLI, TypeScript, `@fastify/autoload`. Runs on `http://localhost:3001`.
- Database: PostgreSQL database named `airbnb_clone`.
- Data access: Sequelize v6 as a connection/query runner; write **raw, parameterized SQL** with `sequelize.query`. There are no Sequelize models or migrations.
- Redis: optional plugin scaffold. Do not make core CRUD depend on Redis until a Redis use case is implemented.
- Auth: JWT plugin scaffold exists. Registration, login, and protected routes are **not implemented**.
- Separate learning database: `practice_db` contains unrelated synthetic commerce data; **do not use it for StayHere CRUD**. See [`PRACTICE_DB.md`](PRACTICE_DB.md).

Do not share `backend/.env`: it contains a local PostgreSQL password and JWT secret. Use `backend/.env.example` as the configuration template.

## Start and setup

From the repository root:

```powershell
npm install
npm run db:setup
npm run dev
```

The root `dev` command starts the frontend and backend concurrently. `db:setup` creates `airbnb_clone` if absent, runs `backend/sql/schema.sql`, seeds eight amenities, and optionally seeds a demo host/listing when `SEED_DEMO=true`. The setup script is rerunnable for the existing schema and seed rows. **It is not a migration tool:** `CREATE TABLE IF NOT EXISTS` does not update existing columns or constraints. For future schema changes, write an explicit SQL upgrade and keep `schema.sql` correct for fresh databases.

Useful checks:

```powershell
npm test --prefix backend
curl.exe http://localhost:3001/health
curl.exe http://localhost:3001/api/v1/listings
```

## Existing API implementation

Only `GET /health` and `GET /api/v1/listings` exist. The listing endpoint returns `{ "data": [...] }`, selects at most 50 published listings ordered by newest first, and includes the first image URL by `sort_order`. It has no filters, pagination, detail endpoint, or mutation endpoints yet.

Follow the CRM-inspired backend path:

```text
backend/src/routes/api/v1/<feature>/index.ts
  -> backend/src/features/<feature>/<feature>.controller.ts
  -> backend/src/features/<feature>/<feature>.service.ts
  -> sequelize.query(parameterized SQL)
```

The frontend path is `app page -> view -> TanStack Query hook -> utils/services API function -> Axios`. Existing listing files show the pattern. Keep routes and controllers thin; put validation/business rules in the feature layer and use Fastify request schemas for HTTP input.

## Relationship map

```text
users (host) 1 ── * listings 1 ── * listing_images
                              1 ── * availability_blocks
                              * ── * amenities (through listing_amenities)
users (guest) 1 ── * bookings * ── 1 listings
users         * ── * listings (through favorites)
bookings      1 ── 0..1 reviews
listings      1 ── * reviews
```

All nine tables are in PostgreSQL's `public` schema. UUID IDs default to `gen_random_uuid()` except `amenities.id`, which is an identity integer.

## Tables and columns

`?` below means nullable. Money is `numeric`, returned as a **string** by PostgreSQL/Sequelize in JavaScript. Use decimal-safe calculations; do not use binary floating point for price arithmetic.

### `users`

| Column | Type | Rule |
| --- | --- | --- |
| `id` | uuid | primary key |
| `email` | text | required, unique, lowercase check |
| `password_hash` | text | required; store a password hash, never plaintext |
| `full_name` | text | required |
| `role` | text | `guest`, `host`, or `admin`; default `guest` |
| `created_at`, `updated_at` | timestamptz | default `now()` |

### `listings`

| Column | Type | Rule |
| --- | --- | --- |
| `id` | uuid | primary key |
| `host_id` | uuid | required FK to `users`, delete restricted |
| `title` | text | trimmed length 5–150 |
| `description` | text | required, default empty string |
| `property_type` | text | `apartment`, `house`, `villa`, `cabin`, `room` |
| `status` | text | `draft`, `published`, `archived`; default `draft` |
| `address_line`, `city`, `country` | text | required |
| `region?`, `postal_code?` | text | optional |
| `latitude?`, `longitude?` | numeric(9,6) | valid coordinate ranges |
| `max_guests` | smallint | 1–50 |
| `bedrooms` | smallint | 0–50 |
| `beds` | smallint | 1–100 |
| `bathrooms` | numeric(3,1) | 0.5–50 |
| `nightly_price` | numeric(12,2) | greater than 0 |
| `cleaning_fee` | numeric(12,2) | nonnegative, default 0 |
| `currency` | char(3) | default `INR` |
| `minimum_nights` | smallint | at least 1, default 1 |
| `maximum_nights` | smallint | at least `minimum_nights`, default 365 |
| `created_at`, `updated_at` | timestamptz | default `now()` |

Indexes: `(status, country, city)` and `(host_id)`. An image is stored separately; do not put image URLs in `listings`.

### `listing_images`

`id` uuid primary key; `listing_id` uuid FK to listings with cascade delete; `image_url` required text; `alt_text` required text default `''`; `sort_order` nonnegative integer default 0. `(listing_id, sort_order)` is unique. Image upload/storage is not implemented; currently this table stores URLs only.

### `amenities` and `listing_amenities`

`amenities`: `id` identity integer primary key, unique `slug`, required `label`. Seed slugs: `wifi`, `kitchen`, `parking`, `air-conditioning`, `washer`, `pool`, `workspace`, `pets-allowed`.

`listing_amenities`: composite primary key `(listing_id, amenity_id)`; both are FKs with cascade delete. Use it to attach existing amenities to listings rather than storing comma-separated text.

### `availability_blocks`

`id` uuid primary key; `listing_id` uuid FK with cascade delete; `start_date` and `end_date` are required dates; `reason?` is optional text. `end_date > start_date`. A block stops bookings for that interval.

### `bookings`

| Column | Type | Rule |
| --- | --- | --- |
| `id` | uuid | primary key |
| `listing_id` | uuid | required FK to listings, delete restricted |
| `guest_id` | uuid | required FK to users, delete restricted |
| `check_in`, `check_out` | date | required; check-out after check-in |
| `guest_count` | smallint | greater than 0 |
| `status` | text | `pending`, `confirmed`, `cancelled`, `completed`; default `pending` |
| `nightly_price`, `cleaning_fee`, `total_price` | numeric(12,2) | booking-time price snapshot; nightly and total positive, cleaning nonnegative |
| `currency` | char(3) | booking-time currency snapshot |
| `created_at`, `updated_at` | timestamptz | default `now()` |

Indexes: `(guest_id, created_at DESC)` and `(listing_id, created_at DESC)`. `total_price` is stored, so calculate it on the server from the listing price, number of nights, and cleaning fee. Never accept a client-supplied total as authoritative.

### `favorites`

Composite primary key `(user_id, listing_id)`, both FKs with cascade delete; `created_at` default `now()`. A user can favorite a listing once.

### `reviews`

`id` uuid primary key; `booking_id` required and unique FK to bookings; `listing_id` required FK to listings; `author_id` required FK to users; `rating` smallint 1–5; `comment` text default `''`; `created_at` default `now()`. One review per booking is enforced by the unique key. The service must verify that the author is the booking's guest and the booking is completed, because those rules are not DB constraints.

## Booking availability rule

Dates are half-open intervals: `[check_in, check_out)`. A guest checks out on `check_out`, so another booking can start on that same date. Only `pending` and `confirmed` bookings occupy dates; `cancelled` and `completed` bookings do not. Availability blocks also occupy dates.

Two PostgreSQL triggers, `bookings_dates_guard` and `blocks_dates_guard`, reject overlaps with SQLSTATE `23P01`. Their functions take a per-listing transaction advisory lock before checking, to handle concurrent inserts. Catch `23P01` in the API and return an HTTP `409 Conflict` with a useful message. The backend smoke test checks overlapping bookings.

Current schema policy detail: a `completed` booking no longer holds its dates. Keep that behavior in mind when implementing status changes; if historical bookings must always reserve their dates, change the trigger policy with an explicit SQL upgrade and tests.

Additional rules belong in service code: require a published listing, ensure guest count does not exceed `max_guests`, enforce min/max nights, prevent a host from booking their own listing, check date policy, and calculate prices on the server. Status transitions and permissions also need explicit service checks. `updated_at` is not automatically refreshed on update; set it in update SQL.

## Suggested CRUD endpoints to implement

These are a **plan**, not existing routes. Use `/api/v1` as the prefix and consistent JSON responses. Validate path IDs, query parameters, and bodies. Paginate collection endpoints.

| Feature | Endpoints | Access/rules |
| --- | --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` | Normalize email, hash passwords, issue/verify JWT. Never return `password_hash`. |
| Listings | `GET /listings`, `GET /listings/:id`, `POST /listings`, `PATCH /listings/:id`, `DELETE /listings/:id` | Public sees published; host edits only own listing. Prefer archive over physical delete when bookings exist. |
| Listing images | `POST /listings/:id/images`, `PATCH /listings/:id/images/:imageId`, `DELETE /listings/:id/images/:imageId` | Host owns listing; preserve unique sort order. Actual upload needs storage design. |
| Amenities | `GET /amenities`, `PUT /listings/:id/amenities` | Host owns listing; replace join rows in a transaction. |
| Availability blocks | `GET /listings/:id/blocks`, `POST /listings/:id/blocks`, `DELETE /listings/:id/blocks/:blockId` | Host owns listing; map overlap error to 409. |
| Bookings | `POST /bookings`, `GET /bookings/me`, `GET /host/bookings`, `GET /bookings/:id`, `PATCH /bookings/:id/status` | Guest creates; guest/host can read permitted bookings; status changes need clear policy. |
| Favorites | `GET /favorites`, `POST /favorites/:listingId`, `DELETE /favorites/:listingId` | Authenticated user only; use composite key. |
| Reviews | `GET /listings/:id/reviews`, `POST /bookings/:id/review`, `PATCH /reviews/:id`, `DELETE /reviews/:id` | Completed booking guest authors review; enforce one per booking and ownership. |

Start with listing detail and host listing CRUD, then auth, booking, favorites, and reviews. Add search filters and pagination to the existing listing endpoint. Define the API contract before wiring TanStack Query hooks.

## Implementation rules for the coding assistant

1. Inspect the repository before editing. Preserve Fastify CLI autoload and the existing route/controller/service pattern.
2. Use `sequelize.query` with **bind parameters or safe replacements** for all user input. Never concatenate user input into SQL identifiers or values.
3. Use DB transactions for multi-table writes such as listing + images + amenities and booking creation/status changes.
4. Enforce ownership and roles in the backend, not just the Next.js UI. Validate IDs and request bodies at the route boundary.
5. Keep the existing database schema unless a feature requires a change. If it does, supply explicit SQL for already-created databases and update `backend/sql/schema.sql` for fresh setup; do not rely on `sync()` or migrations.
6. Do not alter `practice_db` for StayHere features. Do not commit `.env` files or real credentials.
7. Add meaningful tests for permissions, price calculation, booking conflicts, and status transitions. Run backend tests and frontend build/lint before reporting completion.

## Copyable task prompt

> Implement StayHere CRUD using `DATABASE_AND_CRUD_HANDOFF.md` and `backend/sql/schema.sql` as the contract. First inspect the existing route/controller/service and frontend hook/service examples. Keep Sequelize raw SQL and Fastify CLI autoload. Start with [name one feature], implement its endpoints, validation, authorization, frontend data hooks if needed, and focused tests. Report schema changes and API behavior. Do not touch `practice_db` or commit secrets.
