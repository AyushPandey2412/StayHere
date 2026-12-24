# Stays project

This repository has a Next.js TypeScript client and a Fastify CLI TypeScript API. It follows the CRM layout: Fastify routes call feature controllers, controllers call services, and services use Sequelize raw SQL. The client uses pages, views, TanStack Query hooks, API services, and Axios.

For frontend styling reference, see [STYLING_GUIDE.md](STYLING_GUIDE.md).

For the database schema and a CRUD implementation handoff, see [DATABASE_AND_CRUD_HANDOFF.md](DATABASE_AND_CRUD_HANDOFF.md).

## Local setup

Requires Node.js, npm, and PostgreSQL. Redis is optional during the first stage.

1. Copy `backend/.env.example` to `backend/.env` and set your PostgreSQL password and a JWT secret. Set `SEED_DEMO=true` if you want the sample host and listing.
2. From `backend`, run `npm install` and `npm run db:setup`. The script creates the database if needed, applies `sql/schema.sql`, and upserts the seed data. It is safe to run again.
3. From the repository root, run `npm install` and `npm run dev`. Concurrently starts the API on port 3001 and the client on port 3000. Check `http://localhost:3001/health` and open `http://localhost:3000`.

The local `backend/.env` and `frontend/.env.local` files are already created on this machine and are ignored by Git. The backend JWT secret is randomly generated. When setting up another machine, copy the example files and fill in local values.

The demo host is `host@example.com` with password `DemoHost123!`. It is for local development only. Authentication endpoints are not implemented yet.

For SQL learning, run `npm run db:practice` to create the separate `practice_db` dataset. See [PRACTICE_DB.md](PRACTICE_DB.md).

## Database design

`users`, `listings`, `listing_images`, `amenities`, `listing_amenities`, `availability_blocks`, `bookings`, `favorites`, and `reviews` are created by the setup script. Foreign keys, checks, and indexes are in `backend/sql/schema.sql`. Database triggers prevent overlapping active bookings and blocked dates for one listing, including concurrent requests. Dates use check-in inclusive and check-out exclusive.

The schema file is the current schema definition, not an automatic migration system. `CREATE TABLE IF NOT EXISTS` does not alter existing tables. When the schema changes later, add an explicit SQL upgrade step for existing databases and update this schema file for new databases.

## Current scope

The first end-to-end listing read path is implemented. JWT and Redis plugins are connected, but authentication, booking APIs, search filters, image upload, payments, and host management are future features.
