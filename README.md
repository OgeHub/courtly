# Courtly

Courtly is a full-stack sports facility booking platform that allows users to browse courts, check availability, and create and manage bookings, while administrators manage courts and monitor bookings.

## Project Structure

- `apps/backend` — NestJS REST API
- `apps/frontend` — React application powered by Vite

## Features

- User authentication and role-based access control.
- Browse available sports courts.
- Check court availability and available booking slots.
- Create and cancel bookings.
- View personal booking history.
- Admin management of courts, including creating, updating, and deactivating courts.
- Admin overview of daily bookings and expected revenue.

## How to Run Courtly

### Prerequisites

- Git
- Docker Desktop with Docker Compose
- Docker Engine running

### 1. Clone the repository

```bash
git clone https://github.com/OgeHub/courtly.git
cd courtly
```

### 2. Configure environment variables

Copy the example environment file:

```bash
cp .env.example .env
```

Open `.env` and provide the required values:

- `DB_PASSWORD` — Database password.
- `JWT_SECRET` — A secure secret used for signing JWTs.

### 3. Start the application

```bash
docker compose up --build
```

Docker Compose builds and starts the database, runs database migrations and seeders, and starts the backend and frontend services.

## Application URLs

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3000 |
| Swagger API Documentation | http://localhost:3000/api/docs |

## Seeded Login Credentials

The following accounts are available for testing:

**Admin**

- Email: `admin@example.com`
- Password: `AdminPassword123!`

**User**

- Email: `jane.smith@example.com`
- Password: `UserPassword123!`

## Technology Stack

### Frontend — React with Vite

I chose React because Courtly is primarily an interactive booking platform. React's component-based architecture makes it easy to build reusable UI components and manage interactive user experiences, particularly around court browsing, availability selection, and booking management. Combined with Vite, it provides a lightweight development and build environment for a frontend that communicates with a separate backend API.

### Backend — NestJS

Courtly has several features, including authentication, court management, and bookings, which require a modular and structured backend architecture. NestJS provides architectural conventions and tools such as dependency injection, guards, pipes, and DTO validation that help maintain separation of concerns and make the application easier to build, maintain, and extend. NestJS is designed around TypeScript and provides first-class TypeScript support, making it a natural fit for the challenge's requirement to use TypeScript with strict mode enabled.

### Database — PostgreSQL

In Courtly, the entities are interconnected, resulting in an application with highly relational data involving users, courts, and bookings. PostgreSQL provides relational constraints and transaction support, which are important for maintaining data consistency and handling concurrent booking requests to prevent issues such as double bookings.

## Preventing Double Bookings

To prevent double bookings, I implemented a PostgreSQL exclusion constraint at the database level. This ensures that two confirmed bookings cannot overlap for the same court, even when booking requests are submitted simultaneously.

First, I enabled the `btree_gist` extension:

```typescript
await queryInterface.sequelize.query(
  'CREATE EXTENSION IF NOT EXISTS btree_gist;',
);
```

`btree_gist` is an extension that allows GiST indexes to support B-tree-like operators, including equality comparisons for certain data types.

Then, I added the exclusion constraint:

```sql
ALTER TABLE "bookings"
ADD CONSTRAINT "bookings_no_overlap"
EXCLUDE USING GIST (
  "courtId" WITH =,
  tstzrange("startTime", "endTime", '[)') WITH &&
)
WHERE ("status" = 'CONFIRMED');
```

This constraint checks that two bookings do not have the same `courtId` and overlapping time ranges when their status is `CONFIRMED`.

- `WITH =` checks whether the court IDs are equal.
- `WITH &&` checks whether the booking time ranges overlap.
- `[)` includes the start time but excludes the end time, allowing consecutive bookings.
- The `WHERE` clause ensures that only confirmed bookings are subject to the constraint.

Finally, in the booking service, I catch the PostgreSQL exclusion constraint violation and return an appropriate conflict response:

```typescript
// PostgreSQL exclusion constraint violation.
const dbError = error as {
  original?: { code?: string };
  parent?: { code?: string };
};

const errorCode = dbError.original?.code ?? dbError.parent?.code;

if (errorCode === '23P01') {
  throw new ConflictException(
    'This court is already booked for the selected time',
  );
}

throw error;
```

PostgreSQL error code `23P01` represents an exclusion constraint violation. I translate this into an HTTP `409 Conflict` response so the user receives a meaningful message when the selected court and time are no longer available.

## Running Backend Tests

Navigate to the backend directory:

```bash
cd apps/backend
```

Run the backend test suite:

```bash
npm test
```

The critical booking scenarios to verify include:

- Prevention of overlapping bookings.
- Enforcement of the booking cancellation window.
- Validation of court opening hours.

## Future Improvements

- **Booking Waitlist:** Implement a waitlist that allows users to join a queue when a court or time slot is fully booked. When a confirmed booking is cancelled, the next eligible user on the waitlist can be notified and given the opportunity to book the newly available slot.

- **Online Payments:** Integrate a payment provider to allow users to pay for court bookings online, with payment verification and transaction tracking.

- **Booking Notifications:** Introduce email notifications to keep users informed about booking confirmations, cancellations, and changes, as well as waitlist availability.

- **Frontend Improvements:** Further improve the user interface and experience, particularly around responsiveness, accessibility, loading states, and error handling.

- **Expanded Automated Testing:** Extend test coverage to include authentication, authorization, court management, and other booking workflows.